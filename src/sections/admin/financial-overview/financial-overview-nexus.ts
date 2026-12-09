// src/sections/admin/financial-overview/financial-overview-nexus.ts
//
// NEXUS — the system's assessment in the Financial Evaluation Overview
// (docs/120-financial-evaluation.md, "Financial Evaluation Overview").
// Deterministic rules over the data the earlier steps already hold — no
// external service or model, same convention as every other "AI" read in
// this app. Produces the NEXUS Assessment of each Character check and each
// 5C dimension with its risk flag and principal basis, and the NEXUS System
// Validation (key risks / mitigating factors). Nothing here is stored.

import type {
  CicContract,
  CibiResult,
  BapNfisRecord,
  LoandexRecord,
  BureauReportFile,
  PgfcExposureRecord,
} from 'src/auth/admin-context';

import { fx, peso, parseAmount, CAPITAL_CHECKS, CONDITION_CHECKS, CHARACTER_CHECKS } from './financial-overview-state';

import type { OverviewCollateralRow } from './financial-overview-state';
import type { FiveC, RiskFlag, CharacterCheckKey, CapitalCheckKey, ConditionCheckKey } from './financial-overview-types';

export type NexusStatus = 'clear' | 'deviation' | 'pending';

export type NexusRead = { status: NexusStatus; text: string };

/** A 5C dimension's read, with the system's risk flag and the data it rests on. */
export type NexusDimension = NexusRead & { flag: RiskFlag; basis: string };

export type NexusInput = {
  cmapFiles: BureauReportFile[];
  nfisBapFiles: BureauReportFile[];
  cicFiles: BureauReportFile[];
  loandexFiles: BureauReportFile[];
  pgfcExposureFiles: BureauReportFile[];
  cibiFiles: BureauReportFile[];
  /** Verification / reputation results (typed or from the scorecard). */
  verification: Partial<Record<CharacterCheckKey, string>>;
  dscr: number | null;
  /** Debt service ratio from the Cash Flow Statement, %. */
  dsr: number | null;
  capitalComplied: Record<CapitalCheckKey, boolean>;
  conditionsComplied: Record<ConditionCheckKey, boolean>;
  collateral: OverviewCollateralRow[];
  recommendedAmount: number;
  /** A Credit Scoring hard-stop screening answered Yes. */
  hardStop: boolean;
  /** The capacity basis the analyst ticked (labels). */
  capacityBasis: string[];
};

const rows = <T>(files: BureauReportFile[]) => files.flatMap((file) => file.rows) as unknown as T[];
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const ADVERSE = /past\s*due|overdue|delinquent|default|written|litigation|closed\s*-?\s*bad/i;

function overdueRead(files: BureauReportFile[], overdue: number, count: number, what: string): NexusRead {
  if (!files.length) return { status: 'pending', text: `No ${what} report uploaded yet.` };
  if (count === 0) return { status: 'clear', text: `No ${what} account on record.` };
  if (overdue > 0) return { status: 'deviation', text: `${peso(overdue)} overdue across ${plural(count, 'account')} — deviation; obtain the borrower's explanation.` };
  return { status: 'clear', text: `${plural(count, 'account')}, all current — no overdue.` };
}

function verificationRead(result: string | undefined, what: string): NexusRead {
  if (!result || !result.trim()) return { status: 'pending', text: `${what} not yet recorded.` };
  if (/negative|pending|material|adverse/i.test(result)) return { status: 'deviation', text: `${what}: ${result} — deviation; validate before approval.` };
  return { status: 'clear', text: `${what} positive (${result}).` };
}

/** The NEXUS Assessment of each Character check. */
export function nexusCharacter(input: NexusInput): Record<CharacterCheckKey, NexusRead> {
  const cmap = rows<{ status?: string }>(input.cmapFiles);
  const nfis = rows<BapNfisRecord>(input.nfisBapFiles);
  const cibi = rows<CibiResult>(input.cibiFiles);
  const cic = rows<CicContract>(input.cicFiles);
  const loandex = rows<LoandexRecord>(input.loandexFiles);
  const pgfc = rows<PgfcExposureRecord>(input.pgfcExposureFiles);
  const sum = <T>(list: T[], pick: (row: T) => string) => list.reduce((total, row) => total + parseAmount(pick(row)), 0);

  const nfisAdverse = nfis.filter((row) => ADVERSE.test(`${row.paymentHistory} ${row.statusRemarks}`));
  const loandexOverdue = sum(loandex, (row) => row.overdueAmount);
  const pgfcPastDue = pgfc.filter((row) => ADVERSE.test(row.paymentStatus));
  const exposure = sum(cibi, (row) => row.outstandingBalance);

  let cmapRead: NexusRead = { status: 'pending', text: 'No CMAP report uploaded yet.' };
  if (input.cmapFiles.length) {
    cmapRead = cmap.length
      ? { status: 'deviation', text: `${plural(cmap.length, 'case')} on record — review the nature and status before approval.` }
      : { status: 'clear', text: 'No adverse case on record.' };
  }
  let nfisRead: NexusRead = { status: 'pending', text: 'No NFIS / BAP report uploaded yet.' };
  if (input.nfisBapFiles.length) {
    if (nfisAdverse.length) nfisRead = { status: 'deviation', text: `${plural(nfisAdverse.length, 'record')} with adverse payment history — deviation.` };
    else nfisRead = { status: 'clear', text: nfis.length ? `${plural(nfis.length, 'record')}, payment history satisfactory.` : 'No negative record.' };
  }
  let exposureRead: NexusRead = { status: 'pending', text: 'No CIBI report uploaded yet.' };
  if (input.cibiFiles.length) {
    const share = input.recommendedAmount > 0 ? exposure / input.recommendedAmount : null;
    exposureRead = {
      status: 'clear',
      text: `Total outstanding ${peso(exposure)}${share != null ? ` (${(share * 100).toFixed(0)}% of the recommended amount)` : ''} — considered in capacity.`,
    };
  }
  let pgfcRead: NexusRead = { status: 'pending', text: 'No PGFC exposure report uploaded yet.' };
  if (input.pgfcExposureFiles.length) {
    pgfcRead = pgfcPastDue.length
      ? { status: 'deviation', text: `${plural(pgfcPastDue.length, 'PGFC account')} past due — deviation; settle before release.` }
      : { status: 'clear', text: pgfc.length ? 'Existing PGFC accounts are current.' : 'No existing PGFC exposure.' };
  }

  return {
    cmap: cmapRead,
    nfisBap: nfisRead,
    cibiCrif: overdueRead(input.cibiFiles, sum(cibi, (row) => row.overdueAmount), cibi.length, 'CIBI'),
    cibiExposure: exposureRead,
    cic: overdueRead(input.cicFiles, sum(cic, (row) => row.overdueAmount), cic.length, 'CIC'),
    loandex: overdueRead(input.loandexFiles, loandexOverdue, loandex.length, 'Loandex'),
    pgfcPastDue: pgfcRead,
    residenceVerification: verificationRead(input.verification.residenceVerification, 'Residence verification'),
    businessVerification: verificationRead(input.verification.businessVerification, 'Business verification'),
    reputation: verificationRead(input.verification.reputation, 'Borrower reputation'),
  };
}

const labelOf = (key: CharacterCheckKey) => CHARACTER_CHECKS.find((check) => check.key === key)?.label ?? key;

/** The NEXUS Assessment of each 5C dimension, built on the checks above. */
export function nexusDashboard(input: NexusInput, character: Record<CharacterCheckKey, NexusRead>): Record<FiveC, NexusDimension> {
  const entries = Object.entries(character) as [CharacterCheckKey, NexusRead][];
  const deviations = entries.filter(([, read]) => read.status === 'deviation').map(([key]) => labelOf(key));
  const pending = entries.filter(([, read]) => read.status === 'pending').map(([key]) => labelOf(key));
  let characterRead: NexusRead = { status: 'clear', text: `Clean — no deviation across ${entries.length} checks.` };
  if (deviations.length) characterRead = { status: 'deviation', text: `${plural(deviations.length, 'deviation')}: ${deviations.join(', ')}.` };
  else if (pending.length) characterRead = { status: 'pending', text: `No deviation so far; pending: ${pending.join(', ')}.` };

  // DSCR bands follow the Credit Scoring scorecard (credit-scoring-config.ts, "DSCR").
  let capacity: NexusRead = { status: 'pending', text: 'Bank analysis incomplete — DSCR not yet computed.' };
  if (input.dscr != null) {
    const dsr = input.dsr != null ? `; debt service ratio ${input.dsr.toFixed(2)}%` : '';
    if (input.dscr >= 1.25) capacity = { status: 'clear', text: `DSCR ${fx(input.dscr)} — adequate repayment capacity${dsr}.` };
    else if (input.dscr >= 1) capacity = { status: 'deviation', text: `DSCR ${fx(input.dscr)} — thin coverage (1.00–1.24x)${dsr}.` };
    else capacity = { status: 'deviation', text: `DSCR ${fx(input.dscr)} — below 1.00x, income does not cover debt service${dsr}.` };
  }

  const capitalMissing = CAPITAL_CHECKS.filter((check) => !input.capitalComplied[check.key]).map((check) => check.label);
  const capital: NexusRead = capitalMissing.length
    ? { status: 'deviation', text: `${plural(capitalMissing.length, 'requirement')} outstanding: ${capitalMissing.join(', ')}.` }
    : { status: 'clear', text: `All ${CAPITAL_CHECKS.length} requirements complied.` };

  let collateral: NexusRead = { status: 'pending', text: 'No submitted Appraisal Report yet.' };
  if (input.collateral.length) {
    const loanable = input.collateral.reduce((sum, row) => sum + parseAmount(row.maxLoanableValue), 0);
    const appraised = input.collateral.reduce((sum, row) => sum + parseAmount(row.appraisedValue), 0);
    const ltv = appraised > 0 && input.recommendedAmount > 0 ? (input.recommendedAmount / appraised) * 100 : null;
    const ltvText = ltv != null ? ` (LTV ${ltv.toFixed(2)}%)` : '';
    const annotated = input.collateral.filter((row) => row.annotation && row.annotation !== 'None');
    if (loanable > 0 && input.recommendedAmount > loanable) {
      collateral = { status: 'deviation', text: `Recommended amount exceeds the max loanable value of ${peso(loanable)}${ltvText} — deviation.` };
    } else if (annotated.length) {
      collateral = { status: 'deviation', text: `${plural(annotated.length, 'title')} with an existing annotation / lien — clear before release${ltvText}.` };
    } else {
      collateral = { status: 'clear', text: `Appraised at ${peso(appraised)}; recommended amount within the loanable value${ltvText}.` };
    }
  }

  const controlsMissing = CONDITION_CHECKS.filter((check) => check.key !== 'others' && !input.conditionsComplied[check.key]);
  const conditions: NexusRead = controlsMissing.length
    ? { status: 'pending', text: `${plural(controlsMissing.length, 'control')} not yet in place: ${controlsMissing.map((check) => check.label).join(', ')}.` }
    : { status: 'clear', text: 'All credit controls in place.' };

  const reads: Record<FiveC, NexusRead> = { character: characterRead, capacity, capital, collateral, conditions };

  // Risk flag: clear → Standard Risk; deviation → Elevated Risk (policy deviation, endorsable);
  // pending → none yet. Red Flag: a Credit Scoring hard stop (Character) or DSCR below 1.00x (Capacity).
  const flagOf = (key: FiveC, read: NexusRead): RiskFlag => {
    if (key === 'character' && input.hardStop) return 'red-flag';
    if (key === 'capacity' && input.dscr != null && input.dscr < 1) return 'red-flag';
    if (read.status === 'deviation') return 'elevated';
    return read.status === 'clear' ? 'standard' : '';
  };

  const bureaus = (
    [
      [input.cmapFiles, 'CMAP'],
      [input.nfisBapFiles, 'NFIS / BAP'],
      [input.cibiFiles, 'CIBI'],
      [input.cicFiles, 'CIC'],
      [input.loandexFiles, 'Loandex'],
      [input.pgfcExposureFiles, 'PGFC exposure'],
    ] as [BureauReportFile[], string][]
  )
    .filter(([files]) => files.length)
    .map(([, name]) => name);
  const verified = Object.values(input.verification).some((value) => value && value.trim());
  const capitalCount = CAPITAL_CHECKS.filter((check) => input.capitalComplied[check.key]).length;
  const controlCount = CONDITION_CHECKS.filter((check) => check.key !== 'others' && input.conditionsComplied[check.key]).length;
  const capacityBasis = input.capacityBasis.length
    ? input.capacityBasis
    : [input.dscr != null && 'Bank Analysis', input.dsr != null && 'Constructed Cashflow'].filter(Boolean);
  const basis: Record<FiveC, string> = {
    character: [...bureaus, verified && 'CI verification'].filter(Boolean).join(', ') || 'No bureau report yet',
    capacity: capacityBasis.join(', ') || 'No bank analysis yet',
    capital: `Requirement Checklist; ${capitalCount} of ${CAPITAL_CHECKS.length} complied`,
    collateral: input.collateral.length
      ? `Appraisal Report — ${input.collateral.map((row) => row.titleNo).join(', ')}`
      : 'No Appraisal Report yet',
    conditions: `Credit controls; ${controlCount} of ${CONDITION_CHECKS.length - 1} in place`,
  };

  return Object.fromEntries(
    (Object.entries(reads) as [FiveC, NexusRead][]).map(([key, read]) => [key, { ...read, flag: flagOf(key, read), basis: basis[key] }])
  ) as Record<FiveC, NexusDimension>;
}

/** Risk Classification from the 5C flags — the worst flag set. */
export function nexusRiskClassification(dashboard: Record<FiveC, NexusDimension>): string {
  const flags = Object.values(dashboard).map((read) => read.flag);
  if (flags.includes('red-flag')) return 'Red Flag';
  if (flags.includes('elevated')) return 'Elevated Risk – Policy Deviation – Endorsable';
  return flags.every((flag) => flag === 'standard') ? 'Standard Risk' : '';
}

/** NEXUS System Validation — every deviation is a key risk; every clear dimension a mitigating factor. */
export function nexusValidation(dashboard: Record<FiveC, NexusDimension>, character: Record<CharacterCheckKey, NexusRead>) {
  const keyRisks = [
    ...(Object.entries(character) as [CharacterCheckKey, NexusRead][])
      .filter(([, read]) => read.status === 'deviation')
      .map(([key, read]) => `${labelOf(key)}: ${read.text}`),
    ...(['capacity', 'capital', 'collateral'] as FiveC[])
      .filter((key) => dashboard[key].status === 'deviation')
      .map((key) => `${key[0].toUpperCase()}${key.slice(1)}: ${dashboard[key].text}`),
  ];
  const mitigatingFactors = (Object.entries(dashboard) as [FiveC, NexusRead][])
    .filter(([, read]) => read.status === 'clear')
    .map(([key, read]) => `${key[0].toUpperCase()}${key.slice(1)}: ${read.text}`);
  return { keyRisks, mitigatingFactors };
}
