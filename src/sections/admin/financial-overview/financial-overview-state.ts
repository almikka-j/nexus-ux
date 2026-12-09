// src/sections/admin/financial-overview/financial-overview-state.ts
//
// Financial Evaluation Overview — labels, create / hydrate / sample, and the
// auto values read from the earlier steps (docs/120-financial-evaluation.md,
// "Financial Evaluation Overview"). Pure helpers; AdminContext owns the state.
// Nothing derived is stored: bureau results, the bank analysis totals, the
// constructed cash flow, the collateral rows and the weighted score are all
// recomputed on render.

import type {
  BankStatement,
  RequirementDoc,
  CicContract,
  CibiResult,
  BureauReportFile,
  CashFlowStatement,
  AppraisalTctGroup,
  AppraisalReportBundle,
  PgfcExposureRecord,
} from 'src/auth/admin-context';
import type { CreditScoringDraft } from 'src/sections/admin/credit-scoring/credit-scoring-types';

import { CREDIT_SCORING_CRITERIA } from '../credit-scoring/credit-scoring-config';
import { calculateCreditScoring } from '../credit-scoring/credit-scoring-calculations';

import {
  computeNetIncome,
  computeTotalIncome,
  computeTotalExpenses,
  computeTotalOtherLoans,
  computeExpenseSubtotal,
  computeDebtServiceRatio,
  computeMonthlyAmortization,
  computeAdjustedExpenseAmount,
  computeIncomeAvailableForDebtService,
} from '../cash-flow-statement';

import type {
  FiveC,
  RiskFlag,
  AssessmentKey,
  BankSummaryMonth,
  ChecklistItem,
  CapitalCheckKey,
  ApprovalRouting,
  CharacterCheckKey,
  ConditionCheckKey,
  OverallDisposition,
  AnalystRecommendation,
  FinancialEvaluationOverview,
} from './financial-overview-types';

// ----------------------------------------------------------------------
// Labels

export const FIVE_C: { key: FiveC; label: string }[] = [
  { key: 'character', label: 'Character' },
  { key: 'capacity', label: 'Capacity' },
  { key: 'capital', label: 'Capital' },
  { key: 'collateral', label: 'Collateral' },
  { key: 'conditions', label: 'Conditions' },
];

export const RISK_FLAG_OPTIONS: { value: Exclude<RiskFlag, ''>; label: string; tone: 'error' | 'success' | 'warning' }[] = [
  { value: 'red-flag', label: 'Red Flag', tone: 'error' },
  { value: 'standard', label: 'Standard Risk', tone: 'success' },
  { value: 'elevated', label: 'Elevated Risk – Policy Deviation – Endorsable', tone: 'warning' },
];

export const APPROVAL_ROUTING_OPTIONS: { value: Exclude<ApprovalRouting, ''>; label: string }[] = [
  { value: 'crecom', label: 'CRECOM – For Approval' },
  { value: 'execom', label: 'EXECOM – For Approval' },
];

export const DISPOSITION_OPTIONS: { value: Exclude<OverallDisposition, ''>; label: string }[] = [
  { value: 'endorsable', label: 'Endorsable' },
  { value: 'endorsable-with-conditions', label: 'Endorsable with Conditions' },
  { value: 'not-endorsable', label: 'Not Endorsable' },
];

export const RECOMMENDATION_OPTIONS: { value: Exclude<AnalystRecommendation, ''>; label: string }[] = [
  { value: 'approve', label: 'Approve' },
  { value: 'approve-with-conditions', label: 'Approve with Conditions' },
  { value: 'decline', label: 'Decline' },
];

/** `auto` = the result comes from the uploaded bureau reports; otherwise the analyst types it. */
export const CHARACTER_CHECKS: { key: CharacterCheckKey; label: string; source: string; auto: boolean }[] = [
  { key: 'cmap', label: 'CMAP', source: 'Initial Credit Checking', auto: true },
  { key: 'nfisBap', label: 'NFIS / BAP', source: 'Initial Credit Checking', auto: true },
  { key: 'cibiCrif', label: 'CIBI CRIF', source: 'CIBI report', auto: true },
  { key: 'cibiExposure', label: 'CIBI Exposure', source: 'CIBI report', auto: true },
  { key: 'cic', label: 'CIC', source: 'CIC report', auto: true },
  { key: 'loandex', label: 'Loandex', source: 'Loandex report', auto: true },
  { key: 'pgfcPastDue', label: 'Existing PGFC Past Due', source: 'PGFC exposure', auto: true },
  { key: 'residenceVerification', label: 'Residence Verification', source: 'Credit Investigation', auto: false },
  { key: 'businessVerification', label: 'Business Verification', source: 'Credit Investigation', auto: false },
  { key: 'reputation', label: 'Borrower Reputation', source: 'Supplier / customer / CI', auto: false },
];

export const CAPITAL_CHECKS: { key: CapitalCheckKey; label: string; standard: string }[] = [
  { key: 'fs', label: 'Financial Statements', standard: 'Latest 2 years, signed by the borrower' },
  { key: 'itr', label: 'Income Tax Return', standard: 'Latest year, BIR-stamped' },
  { key: 'auditedFs', label: 'Audited Financial Statements', standard: 'Required for loans above the AFS threshold' },
  { key: 'bankCert', label: 'Bank Certificate', standard: 'ADB and account standing, within 30 days' },
  { key: 'bankAuthorization', label: 'Bank Authorization', standard: 'Signed authority to verify accounts' },
  { key: 'businessPermit', label: "Business / Mayor's Permit", standard: 'Current year' },
  { key: 'dtiSec', label: 'DTI / SEC Registration', standard: 'Valid registration and articles' },
  { key: 'gis', label: 'General Information Sheet', standard: 'Latest GIS (corporations)' },
  { key: 'supplierRefs', label: 'Supplier References', standard: 'At least 2, verified' },
  { key: 'customerRefs', label: 'Customer References', standard: 'At least 2, verified' },
];

export const CONDITION_CHECKS: { key: ConditionCheckKey; label: string }[] = [
  { key: 'kyc', label: 'KYC completed' },
  { key: 'aml', label: 'AML screening cleared' },
  { key: 'loanDocs', label: 'Complete loan documents' },
  { key: 'committeeApproval', label: 'Committee approval' },
  { key: 'insurance', label: 'Insurance (Heir Bond / MRI / CLI / Fire)' },
  { key: 'pdcs', label: "Post-dated checks (PDCs)" },
  { key: 'crossDefault', label: 'Cross default clause' },
  { key: 'dacionEnPago', label: 'Pre-signed dacion en pago' },
  { key: 'noticeOfDishonor', label: 'Pre-signed Notice of Dishonor' },
  { key: 'jointSuretyship', label: 'Joint suretyship (corporate)' },
  { key: 'secretaryCert', label: "Secretary's Certificate (corporate)" },
  { key: 'cenomar', label: 'CENOMAR (single borrower)' },
  { key: 'familyHome', label: 'Affidavit of Family Home (residential collateral)' },
  { key: 'others', label: 'Others' },
];

export const ASSESSMENT_LABELS: Record<AssessmentKey, string> = {
  dashboard: 'Credit Assessment',
  character: 'Character — Credit Assessment',
  capacity: 'Capacity — Credit Assessment',
  collateral: 'Collateral — Credit Assessment',
  capital: 'Capital — Credit Assessment',
  conditions: 'Conditions — Credit Assessment',
};

export const label = <T extends string>(options: { value: T; label: string }[], value: T | '') =>
  options.find((option) => option.value === value)?.label ?? '';

// ----------------------------------------------------------------------
// Create / hydrate

function keyed<K extends string, V>(keys: { key: K }[], make: () => V): Record<K, V> {
  return Object.fromEntries(keys.map(({ key }) => [key, make()])) as Record<K, V>;
}

const blankCheck = (): ChecklistItem => ({ checked: false, remarks: '' });

export function createInitialFinancialOverview(): FinancialEvaluationOverview {
  return {
    approvalRouting: '',
    overallDisposition: '',
    capacityBasis: { bankAnalysis: false, constructedCashflow: false, fsIncome: false },
    bankDebits: Array.from({ length: 6 }, () => ''),
    collateralRelationship: '',
    collateralConditions: '',
    capital: keyed(CAPITAL_CHECKS, blankCheck),
    conditions: keyed(CONDITION_CHECKS, blankCheck),
    assessments: { dashboard: '', character: '', capacity: '', collateral: '', capital: '', conditions: '' },
    decision: { recommendation: '', recommendedAmount: '', tenorStructure: '', interestRate: '', rationale: '' },
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object';
const str = (value: unknown) => (typeof value === 'string' ? value : '');

/** Merges a stored overview over the blank one, so older sessions and partial records load. */
export function hydrateFinancialOverview(stored: unknown): FinancialEvaluationOverview {
  const base = createInitialFinancialOverview();
  if (!isRecord(stored)) return base;
  const pick = <T extends Record<string, unknown>>(fallback: T, value: unknown): T => {
    if (!isRecord(value)) return fallback;
    return Object.fromEntries(
      Object.entries(fallback).map(([key, current]) => {
        const next = value[key];
        if (typeof current === 'boolean') return [key, typeof next === 'boolean' ? next : current];
        if (typeof current === 'string') return [key, typeof next === 'string' ? next : current];
        return [key, pick(current as Record<string, unknown>, next)];
      })
    ) as T;
  };
  const merged = pick(base as unknown as Record<string, unknown>, { ...stored, bankDebits: undefined });
  // Earlier records kept whole Bank Summary rows; only the debits are still typed.
  const legacy = Array.isArray(stored.bankSummary) ? stored.bankSummary.map((row) => (isRecord(row) ? str(row.debits) : '')) : [];
  const debits = Array.isArray(stored.bankDebits) ? stored.bankDebits.map(str) : legacy;
  return {
    ...(merged as unknown as FinancialEvaluationOverview),
    bankDebits: base.bankDebits.map((blank, index) => debits[index] ?? blank),
  };
}

/** Filled in once the analyst has typed or ticked anything. */
export function isFinancialOverviewFilled(overview: FinancialEvaluationOverview): boolean {
  const any = (value: unknown): boolean => {
    if (typeof value === 'string') return value.trim() !== '';
    if (typeof value === 'boolean') return value;
    if (Array.isArray(value)) return value.some(any);
    return isRecord(value) && Object.values(value).some(any);
  };
  return any(overview);
}

// ----------------------------------------------------------------------
// Auto values

export function parseAmount(raw: string | undefined | null): number {
  const parsed = Number(String(raw ?? '').replace(/[₱,\s]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function peso(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return `₱${value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

type BureauSources = {
  cmapFiles: BureauReportFile[];
  nfisBapFiles: BureauReportFile[];
  cicFiles: BureauReportFile[];
  loandexFiles: BureauReportFile[];
  pgfcExposureFiles: BureauReportFile[];
  cibiForm: { reportFiles: BureauReportFile[] };
};

const rowsOf = <T>(files: BureauReportFile[]) => files.flatMap((file) => file.rows) as unknown as T[];

/** The auto result of each bureau check; '' while no report is uploaded. */
export function characterAutoResults(review: BureauSources): Partial<Record<CharacterCheckKey, string>> {
  const none = (files: BureauReportFile[], empty: string, found: (count: number) => string) => {
    if (files.length === 0) return '';
    const count = files.reduce((sum, file) => sum + file.rows.length, 0);
    return count === 0 ? empty : found(count);
  };
  const cibi = rowsOf<CibiResult>(review.cibiForm.reportFiles);
  const cic = rowsOf<CicContract>(review.cicFiles);
  const pgfc = rowsOf<PgfcExposureRecord>(review.pgfcExposureFiles);
  const cibiOverdue = cibi.reduce((sum, row) => sum + parseAmount(row.overdueAmount), 0);
  const cicOverdue = cic.reduce((sum, row) => sum + parseAmount(row.overdueAmount), 0);
  const pastDue = pgfc.filter((row) => /past\s*due|overdue|delinquent/i.test(row.paymentStatus));
  return {
    cmap: none(review.cmapFiles, 'No case found', (n) => plural(n, 'case') + ' found'),
    nfisBap: none(review.nfisBapFiles, 'No record found', (n) => plural(n, 'record') + ' found'),
    cibiCrif: review.cibiForm.reportFiles.length
      ? `${plural(cibi.length, 'account')}${cibiOverdue > 0 ? ` · ${peso(cibiOverdue)} overdue` : ' · no overdue'}`
      : '',
    cibiExposure: review.cibiForm.reportFiles.length
      ? `${peso(cibi.reduce((sum, row) => sum + parseAmount(row.outstandingBalance), 0))} outstanding`
      : '',
    cic: review.cicFiles.length
      ? `${plural(cic.length, 'contract')}${cicOverdue > 0 ? ` · ${peso(cicOverdue)} overdue` : ' · no overdue'}`
      : '',
    loandex: none(review.loandexFiles, 'No record found', (n) => plural(n, 'record') + ' found'),
    pgfcPastDue: review.pgfcExposureFiles.length
      ? pastDue.length
        ? `${plural(pastDue.length, 'account')} past due`
        : 'None'
      : '',
  };
}

export function bankSummaryTotals(months: BankSummaryMonth[]) {
  const filled = months.filter((month) => month.month || month.credits || month.debits || month.adb);
  const sum = (pick: (month: (typeof months)[number]) => string) => filled.reduce((total, month) => total + parseAmount(pick(month)), 0);
  const credits = sum((month) => month.credits);
  const debits = sum((month) => month.debits);
  const adb = sum((month) => month.adb);
  const n = filled.length || 1;
  return { count: filled.length, credits, debits, adb, avgCredits: credits / n, avgDebits: debits / n, avgAdb: adb / n };
}

export type BankAnalysisValues = {
  grossIncome: string;
  totalExpenses: string;
  externalAmort: string;
  existingPgfcAmort: string;
  proposedPgfcAmort: string;
};

/** A. Based in Bank Analysis — Operating Income, Net Income and DSCR. */
export function bankAnalysisResult(inputs: BankAnalysisValues) {
  const gross = parseAmount(inputs.grossIncome);
  const expenses = parseAmount(inputs.totalExpenses);
  const operatingIncome = gross - expenses;
  const external = parseAmount(inputs.externalAmort);
  const existing = parseAmount(inputs.existingPgfcAmort);
  const proposed = parseAmount(inputs.proposedPgfcAmort);
  const debtService = external + existing + proposed;
  const netIncome = operatingIncome - debtService;
  const dscr = debtService > 0 ? operatingIncome / debtService : null;
  return { gross, expenses, operatingIncome, external, existing, proposed, netIncome, dscr };
}

export const fx = (value: number | null) => (value == null ? '—' : `${value.toFixed(2)}x`);
const pct = (value: number | null) => (value == null ? '—' : `${value.toFixed(2)}%`);

/** B. Constructed Cashflow — the Cash Flow Statement's Combined column, with a plain interpretation. */
export function constructedCashflowRows(cashFlow: CashFlowStatement): [string, string, string][] {
  if (!cashFlow.savedAt) return [];
  const income = computeTotalIncome(
    cashFlow.fixedIncomeCombined,
    cashFlow.variableIncomeCombined,
    cashFlow.otherIncomeCombined,
    cashFlow.lessDeductionsCombined
  );
  const subtotal = computeExpenseSubtotal(
    cashFlow.fixedExpenseCombined,
    cashFlow.utilitiesCombined,
    cashFlow.transportCombined,
    cashFlow.otherExpenseCombined,
    cashFlow.miscExpensesCombined
  );
  const expenses = computeTotalExpenses(subtotal, computeAdjustedExpenseAmount(subtotal, cashFlow.adjustedExpensePercentCombined));
  const available = computeIncomeAvailableForDebtService(income, expenses);
  const otherLoans = computeTotalOtherLoans(cashFlow.otherLoans, 'combined');
  const amort = computeMonthlyAmortization(
    cashFlow.computationType,
    cashFlow.principalCombined,
    cashFlow.interestRateCombined,
    cashFlow.termCombined
  );
  const net = computeNetIncome(available, otherLoans, amort);
  const dsr = computeDebtServiceRatio(amort, otherLoans, available);
  let dsrRead = 'No proposed amortization yet';
  if (dsr != null) dsrRead = dsr <= 50 ? 'Within the 50% debt-service ceiling' : 'Above the 50% debt-service ceiling';
  return [
    ['Total Monthly Income', peso(income), 'Combined household / business income'],
    ['Total Monthly Expenses', peso(expenses), 'Including the adjusted-expense allowance'],
    ['Income Available for Debt Service', peso(available), available > 0 ? 'Positive free cash flow' : 'No free cash flow'],
    ['Other Loans (monthly)', peso(otherLoans), otherLoans > 0 ? 'Existing obligations serviced' : 'No other obligations'],
    ['Proposed Monthly Amortization', peso(amort), amort == null ? 'Proposed amount not set' : 'From the proposed amount, rate and term'],
    ['Net Disposable Income', peso(net), net >= 0 ? 'Covers all obligations' : 'Shortfall after obligations'],
    ['Debt Service Ratio', pct(dsr), dsrRead],
  ];
}

/** The Cash Flow Statement's debt service ratio (Combined), %; null until saved with a proposed amount. */
export function cashflowDsr(cashFlow: CashFlowStatement): number | null {
  if (!cashFlow.savedAt) return null;
  const income = computeTotalIncome(
    cashFlow.fixedIncomeCombined,
    cashFlow.variableIncomeCombined,
    cashFlow.otherIncomeCombined,
    cashFlow.lessDeductionsCombined
  );
  const subtotal = computeExpenseSubtotal(
    cashFlow.fixedExpenseCombined,
    cashFlow.utilitiesCombined,
    cashFlow.transportCombined,
    cashFlow.otherExpenseCombined,
    cashFlow.miscExpensesCombined
  );
  const expenses = computeTotalExpenses(subtotal, computeAdjustedExpenseAmount(subtotal, cashFlow.adjustedExpensePercentCombined));
  const amort = computeMonthlyAmortization(cashFlow.computationType, cashFlow.principalCombined, cashFlow.interestRateCombined, cashFlow.termCombined);
  return computeDebtServiceRatio(amort, computeTotalOtherLoans(cashFlow.otherLoans, 'combined'), computeIncomeAvailableForDebtService(income, expenses));
}

export type OverviewCollateralRow = {
  titleNo: string;
  taxDec: string;
  registeredOwner: string;
  type: string;
  address: string;
  area: string;
  appraisedValue: string;
  maxLoanableValue: string;
  annotation: string;
};

const TYPE_LABEL: Record<AppraisalTctGroup['collateralType'], string> = {
  'real-estate': 'Real Estate',
  chattel: 'Chattel',
  machineries: 'Machineries',
};

/** One row per appraised property, from the Appraisal Reports. */
export function overviewCollateralRows(
  groups: AppraisalTctGroup[],
  bundles: AppraisalReportBundle[]
): OverviewCollateralRow[] {
  return groups.flatMap((group) => {
    const bundle = bundles.find((item) => item.id === group.reportId || item.tctGroupIds.includes(group.id));
    if (!bundle) return [];
    if (group.collateralType === 'chattel') {
      const report = bundle.chattelReport;
      if (!report.appraisedValue) return [];
      return [
        {
          titleNo: report.plateNo || group.tctNumber || '—',
          taxDec: report.crNo || '—',
          registeredOwner: report.registeredOwner || '—',
          type: [TYPE_LABEL.chattel, [report.make, report.series, report.yearModel].filter(Boolean).join(' ')].filter(Boolean).join(' — '),
          address: report.address || '—',
          area: '—',
          appraisedValue: peso(parseAmount(report.appraisedValue)),
          maxLoanableValue: report.loanableAmount ? peso(parseAmount(report.loanableAmount)) : '—',
          annotation: report.encumbrancesRemarks || 'None',
        },
      ];
    }
    if (group.collateralType === 'machineries') {
      const report = bundle.machineriesReport;
      if (!report.totalAppraisedValueRoundOff) return [];
      return [
        {
          titleNo: group.tctNumber || '—',
          taxDec: '—',
          registeredOwner: '—',
          type: [TYPE_LABEL.machineries, report.descriptionOfEquipments].filter(Boolean).join(' — '),
          address: '—',
          area: '—',
          appraisedValue: peso(parseAmount(report.totalAppraisedValueRoundOff)),
          maxLoanableValue: report.loanableAmount ? peso(parseAmount(report.loanableAmount)) : '—',
          annotation: report.qualificationRemarks || 'None',
        },
      ];
    }
    const report = bundle.realEstateReport;
    if (!report.appraisedValue) return [];
    const title = report.landTitles.find((item) => item.tctGroupId === group.id);
    return [
      {
        titleNo: title?.titleNo || group.tctNumber || '—',
        taxDec: title?.lotNo ? `Lot ${title.lotNo}` : '—',
        registeredOwner: report.registeredOwner || '—',
        type: TYPE_LABEL[group.collateralType],
        address: report.locationOfProperty || '—',
        area: title?.areaSize ? `${title.areaSize} sqm` : '—',
        appraisedValue: peso(parseAmount(report.appraisedValue)),
        maxLoanableValue: report.leasableAmount ? peso(parseAmount(report.leasableAmount)) : '—',
        annotation: report.encumbrancesRemarks || 'None',
      },
    ];
  });
}

const FACTOR_OF: Record<FiveC, string[]> = {
  character: ['character'],
  capacity: ['capacity'],
  capital: ['capital'],
  collateral: ['collateral'],
  conditions: ['business', 'relationship', 'rac'],
};

/**
 * Weighted score per 5C — from the submitted Credit Scoring, else computed live from its draft
 * (`preliminary`); null while the scorecard has no product yet.
 */
export function weightedScores(
  creditScoring: CreditScoringDraft
): { scores: Record<FiveC, string>; preliminary: boolean } | null {
  const submitted = creditScoring.submittedSnapshot?.computed;
  const computed = submitted ?? (creditScoring.profile.product ? calculateCreditScoring(creditScoring) : null);
  if (!computed) return null;
  const factors = computed.factors as Record<string, { score: number; weight: number; applicable: boolean }>;
  const scores = Object.fromEntries(
    FIVE_C.map(({ key }) => {
      const parts = FACTOR_OF[key].map((id) => factors[id]).filter((factor) => factor?.applicable);
      if (!parts.length) return [key, 'N/A'];
      const score = parts.reduce((sum, factor) => sum + factor.score, 0);
      const weight = parts.reduce((sum, factor) => sum + factor.weight, 0);
      return [key, `${score.toFixed(2)} / ${weight}`];
    })
  ) as Record<FiveC, string>;
  return { scores, preliminary: !submitted };
}

const VERIFICATION_CRITERIA: Partial<Record<CharacterCheckKey, string>> = {
  residenceVerification: 'residence-verification',
  businessVerification: 'business-verification',
  reputation: 'borrower-reputation',
};

/** Residence / business verification and reputation, as selected on the Credit Scoring scorecard. */
export function characterScoringResults(creditScoring: CreditScoringDraft): Partial<Record<CharacterCheckKey, string>> {
  const criteria = creditScoring.criteria as Record<string, { value: unknown } | undefined>;
  return Object.fromEntries(
    Object.entries(VERIFICATION_CRITERIA).flatMap(([key, id]) => {
      const value = criteria[id as string]?.value;
      const option = (CREDIT_SCORING_CRITERIA as Record<string, { options?: readonly { value: string; label: string }[] }>)[id as string]?.options?.find(
        (item) => item.value === value
      );
      return option ? [[key, option.label]] : [];
    })
  );
}

// ----------------------------------------------------------------------
// Auto-fill — the analyst's typed value wins; a blank field shows the auto
// value from the earlier steps (docs/120, "Financial Evaluation Overview").

export const pickAuto = (typed: string, auto: string) => (typed.trim() ? typed : auto);

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** P'000 with up to one decimal. */
export const thousands = (value: number) =>
  (value / 1000).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 1 });

/** Bank Summary auto rows — credits from the deposits and ADB from the daily balances, latest 6 months. */
export function autoBankSummary(statements: BankStatement[]): BankSummaryMonth[] {
  const months = new Map<string, { credits: number; balances: number[] }>();
  const at = (key: string) => {
    if (!months.has(key)) months.set(key, { credits: 0, balances: [] });
    return months.get(key)!;
  };
  const monthKey = (date: string) => (/^\d{4}-\d{2}/.test(date) ? date.slice(0, 7) : '');
  statements.forEach((statement) => {
    statement.deposits.forEach((deposit) => {
      const key = monthKey(deposit.date);
      if (key) at(key).credits += parseAmount(deposit.amount);
    });
    statement.dailyBalances.forEach((balance) => {
      const from = monthKey(balance.periodFrom);
      const to = monthKey(balance.periodTo) || from;
      if (!from) return;
      let [year, month] = from.split('-').map(Number);
      for (let guard = 0; guard < 24; guard += 1) {
        const key = `${year}-${String(month).padStart(2, '0')}`;
        at(key).balances.push(parseAmount(balance.balance));
        if (key >= to) break;
        month += 1;
        if (month > 12) {
          month = 1;
          year += 1;
        }
      }
    });
  });
  const rows = Array.from(months.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([key, value]) => ({
      month: MONTH_NAMES[Number(key.slice(5, 7)) - 1] ?? key,
      credits: value.credits ? thousands(value.credits) : '',
      debits: '',
      adb: value.balances.length ? thousands(value.balances.reduce((sum, n) => sum + n, 0) / value.balances.length) : '',
    }));
  while (rows.length < 6) rows.push({ month: '', credits: '', debits: '', adb: '' });
  return rows;
}

/** The Bank Summary: the auto rows with the analyst's debits. */
export function effectiveBankSummary(auto: BankSummaryMonth[], debits: string[]): BankSummaryMonth[] {
  return auto.map((row, index) => ({ ...row, debits: debits[index] ?? '' }));
}

const whole = (value: number | null) => (value == null || value === 0 ? '' : String(Math.round(value * 100) / 100));

/** A. Bank Analysis auto inputs — averages of the Bank Summary (P'000 → ₱), the Cash Flow loans, PGFC exposure. */
export function autoBankAnalysis(
  summary: BankSummaryMonth[],
  cashFlow: CashFlowStatement,
  pgfcExposureFiles: BureauReportFile[]
): BankAnalysisValues {
  const totals = bankSummaryTotals(summary);
  const hasDebits = summary.some((row) => row.debits.trim());
  const pgfc = rowsOf<PgfcExposureRecord>(pgfcExposureFiles).reduce((sum, row) => sum + parseAmount(row.monthlyAmortization), 0);
  return {
    grossIncome: totals.count ? whole(totals.avgCredits * 1000) : '',
    totalExpenses: hasDebits ? whole(totals.avgDebits * 1000) : '',
    externalAmort: cashFlow.savedAt ? whole(computeTotalOtherLoans(cashFlow.otherLoans, 'combined')) : '',
    existingPgfcAmort: whole(pgfc),
    proposedPgfcAmort: whole(
      computeMonthlyAmortization(cashFlow.computationType, cashFlow.principalCombined, cashFlow.interestRateCombined, cashFlow.termCombined)
    ),
  };
}

/** Capital requirements that Requirement Checklist collects: their document status. */
export const CAPITAL_DOC_KEYS: Partial<Record<CapitalCheckKey, string>> = {
  itr: 'incomeTaxReturn',
  bankCert: 'sixMonthsBankStatement',
  bankAuthorization: 'bankAuthForm',
};

const DOC_STATUS_LABEL: Record<RequirementDoc['status'], string> = {
  verified: 'Verified in Requirement Checklist',
  'needs-review': 'Received — for review',
  missing: 'Not yet submitted',
};

export function autoCapital(documents: RequirementDoc[]): Partial<Record<CapitalCheckKey, { verified: boolean; note: string }>> {
  return Object.fromEntries(
    Object.entries(CAPITAL_DOC_KEYS).flatMap(([key, docKey]) => {
      const doc = documents.find((item) => item.key === docKey);
      return doc ? [[key, { verified: doc.status === 'verified', note: DOC_STATUS_LABEL[doc.status] }]] : [];
    })
  );
}

export type DecisionAutoSource = {
  cashFlow: CashFlowStatement;
  desiredLoanAmount?: number;
  incomeSource?: string;
  scoringClassification?: string;
  collateralType?: string;
};

export type DecisionAuto = {
  recommendedAmount: string;
  tenorStructure: string;
  interestRate: string;
  riskClassification: string;
  primaryRepayment: string;
  secondaryRepayment: string;
};

export function autoDecision(source: DecisionAutoSource): DecisionAuto {
  const { cashFlow } = source;
  return {
    recommendedAmount: cashFlow.principalCombined.trim() || (source.desiredLoanAmount ? String(source.desiredLoanAmount) : ''),
    tenorStructure: cashFlow.termCombined.trim()
      ? `${cashFlow.termCombined} months, ${cashFlow.computationType === 'add-on' ? 'add-on' : 'diminishing balance'}`
      : '',
    interestRate: cashFlow.interestRateCombined.trim() ? `${cashFlow.interestRateCombined}% p.a.` : '',
    riskClassification: source.scoringClassification ?? '',
    primaryRepayment: source.incomeSource ?? '',
    secondaryRepayment: source.collateralType ? `Collateral — ${source.collateralType}` : '',
  };
}

// ----------------------------------------------------------------------
// Sample

export function buildSampleFinancialOverview(): FinancialEvaluationOverview {
  const base = createInitialFinancialOverview();
  const checked = (remarks = ''): ChecklistItem => ({ checked: true, remarks });
  return {
    ...base,
    approvalRouting: 'crecom',
    overallDisposition: 'endorsable-with-conditions',
    // Credits and ADB come from the Bank Statement; only the debits are typed (P'000).
    bankDebits: ['150', '141', '160', '133', '171', '144'],
    capacityBasis: { bankAnalysis: true, constructedCashflow: true, fsIncome: true },
    collateralRelationship: 'Borrower (owner)',
    collateralConditions:
      'Submit an updated real estate tax receipt before release\nAnnotate the REM on the title in favor of PGFC\nFire insurance endorsed to PGFC for the appraised improvements',
    capital: {
      fs: checked('2024 and 2025 submitted'),
      itr: base.capital.itr,
      auditedFs: { checked: false, remarks: 'To follow — deviation noted' },
      bankCert: base.capital.bankCert,
      bankAuthorization: base.capital.bankAuthorization,
      businessPermit: checked('2026 permit'),
      dtiSec: checked(),
      gis: { checked: false, remarks: 'Not applicable — sole proprietorship' },
      supplierRefs: checked('2 verified'),
      customerRefs: checked('2 verified'),
    },
    conditions: {
      kyc: checked(),
      aml: checked(),
      loanDocs: checked(),
      committeeApproval: checked('CRECOM'),
      insurance: checked('MRI and Fire'),
      pdcs: checked('36 PDCs'),
      crossDefault: checked(),
      dacionEnPago: checked(),
      noticeOfDishonor: checked(),
      jointSuretyship: { checked: false, remarks: 'Not applicable' },
      secretaryCert: { checked: false, remarks: 'Not applicable' },
      cenomar: { checked: false, remarks: 'Married borrower' },
      familyHome: checked(),
      others: { checked: false, remarks: '' },
    },
    assessments: {
      dashboard: '<p>Overall risk is standard with one capital deviation (Audited FS to follow). Endorsable to CRECOM with conditions.</p>',
      character: '<p>Character is acceptable: clean bureau results, positive residence and business verification.</p>',
      capacity: '<p>Bank analysis supports repayment; DSCR stays above 1.25x after the proposed amortization.</p>',
      collateral: '<p>Collateral is adequate; the recommended amount is within the maximum loanable value.</p>',
      capital: '<p>Capital documents complete except the Audited FS, which is a deviation to be cleared before release.</p>',
      conditions: '<p>Standard credit controls apply; PDCs and insurance to be in place before release.</p>',
    },
    decision: {
      ...base.decision,
      recommendation: 'approve-with-conditions',
      rationale:
        '<p>Stable business with verified cash flow and clean credit history. Recommended subject to submission of the Audited FS and annotation of the REM.</p>',
    },
  };
}
