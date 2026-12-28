import type { SemanticTone } from 'src/components/admin-ui';

import { computedFees } from '../legal/annotation-fee';
import {
  hydrateApproval,
  createInitialApproval,
  LOAN_PROCESSING_APPROVAL_COPY,
  type LoanProcessingApproval,
} from '../loan-processing/loan-processing-approval';
import type { LoanAvailmentDraft, LoanAvailmentTermUnit } from '../loan-availment/loan-availment-state';
import { withComakerName, hydrateComaker, createComakerEntry, type Comaker } from '../comakers/comaker';

// Amortization Schedule (docs/260-loan-availment.md § Amortization Schedule, 2026-12-14). Under Loan
// Processing, after the Processing Slip: the officer completes the loan details (prefilled from the
// slip — Principal, Computation, Rate, Term, Processing Fee, Insurance), the Release Date, the penalty /
// past-due rates, the outright charges and the co-makers; the schedule generates (and regenerates) on
// its own. Sub-facility and Loan Cycle are the Credit Approval's — values. Every cell of the generated table can be edited; an edit re-spreads the rows
// below it so the balance still ends at zero. Grey items on the business's screenshot (Account
// Details, Maturity Value, Monthly Amortization, Documentary Stamp, Net Proceeds…) are computed —
// values, never fields.

export type PaymentInterval = 'Weekly' | 'Semi-Monthly' | 'Monthly' | 'Quarterly' | 'Semi-Annual' | 'Annual';

export const PAYMENT_INTERVAL_OPTIONS: PaymentInterval[] = ['Weekly', 'Semi-Monthly', 'Monthly', 'Quarterly', 'Semi-Annual', 'Annual'];

// Insurance Type (2026-12-14, the business's list for the schedule): MRI, CLI, Mortgage.
export const AMORTIZATION_INSURANCE_OPTIONS = ['MRI', 'CLI', 'Mortgage'];

/** The Processing Slip's insurance, read as one of the schedule's options ('' when none matches). */
export const insuranceFromSlip = (value: string) =>
  /\bMRI\b/.test(value) ? 'MRI' : /\bCLI\b/.test(value) ? 'CLI' : /mortgage/i.test(value) ? 'Mortgage' : '';

/** A co-maker on the loan (2026-12-14) — prefilled from the Call Report's co-makers, any number. */
// The universal co-maker (2026-12-28) — the same fields as the Call Report's.
export type AmortizationComaker = Comaker;

export const createAmortizationComaker = (): AmortizationComaker => ({
  ...createComakerEntry(),
});

export const RATE_FIELDS = [
  { key: 'serviceCharge', label: 'Service Charge Rate', short: 'Service Charge' },
  { key: 'opportunityLoss', label: 'Opportunity Loss Rate', short: 'Opportunity Loss' },
  { key: 'principalPenalty', label: 'Principal Penalty Rate', short: 'Principal Penalty' },
  { key: 'amortizationPenalty', label: 'Amortization Penalty Rate', short: 'Amort. Penalty' },
  { key: 'pastdueInterest', label: 'Pastdue Interest Rate', short: 'Pastdue Interest' },
  { key: 'pastduePenalty', label: 'Pastdue Penalty Rate', short: 'Pastdue Penalty' },
] as const;

export type RateKey = (typeof RATE_FIELDS)[number]['key'];

export type ScheduleRow = {
  /** yyyy-mm-dd */
  date: string;
  principal: number;
  interest: number;
};

export type AmortizationSchedule = {
  rows: ScheduleRow[];
  /** The rows as generated — Reset to Generated restores them. */
  generated: ScheduleRow[];
  /** Row indexes the officer changed. */
  edited: number[];
  generatedAt: string;
  /** The inputs the schedule was generated from — a change regenerates it (2026-12-14). */
  signature: string;
};

export type AmortizationDraft = {
  /** Others. yyyy-mm-dd; replaces the screenshot's Value Date. Empty → the slip's Expected Date of Release.
   * Sub-facility and Loan Cycle are values (2026-12-14) — the Credit Approval's, never fields. */
  releaseDate: string;
  /** Loan Details. Empty → the Processing Slip's value. */
  principal: string;
  computationType: string;
  /** % per month, like the slip. */
  interestRate: string;
  term: string;
  termUnit: LoanAvailmentTermUnit | '';
  /** Empty → from the term and the payment interval. */
  numberOfAmortization: string;
  paymentInterval: PaymentInterval | '';
  paymentMethod: string;
  /** Salary Deduction only (2026-12-28): the employer that deducts it. */
  gslCompany: string;
  /** yyyy-mm-dd. Empty → one interval after the release date. */
  startOfPayment: string;
  rates: Record<RateKey, string>;
  /** Outright Charges. */
  processingFeeRate: string;
  /** Typed (2026-12-15). Empty → computed: Discounted loans, Principal × Rate × Term; others ₱0. */
  interestDiscounted: string;
  /** MRI / CLI / Mortgage. Empty → the slip's, when it is one of them. */
  insuranceType: string;
  insuranceDescription: string;
  insurancePremium: string;
  otherCharges: string;
  otherChargesRemarks: string;
  /** The borrower's unpaid PGFC loans (2026-12-15): the selected ones, with any amounts the officer
   * changed in the Unpaid Loans modal, make the Loan Balance. Empty → the borrower's records
   * (DEMO_UNPAID_LOANS until the loan system is connected). */
  unpaidLoans: UnpaidLoan[];
  /** null → the Call Report's co-makers; a list once the officer adds, edits or removes one. */
  comakers: AmortizationComaker[] | null;
  schedule: AmortizationSchedule | null;
  startedAt: string | null;
  preparedBy: string | null;
  submittedAt: string | null;
  submittedBy: string | null;
  /** Check → Approve in Report Approvals (2026-12-14). */
  approval: LoanProcessingApproval;
  sampleData?: boolean;
};

// ----------------------------------------------------------------------
// Unpaid loans (2026-12-15) — the borrower's earlier PGFC loans, paid off from this loan's proceeds.
// Their list comes from the loan records (the backend, to connect — confirm with Finance / Credit
// Ops); in the demo only the sample data has any.

/** The amounts the officer may change in the modal (OS Balance stays as recorded). */
export const UNPAID_LOAN_AMOUNTS = [
  { key: 'interestBalance', label: 'Interest Balance', short: 'Int. Balance' },
  { key: 'additionalInterest', label: 'Additional Interest', short: 'Add’l Interest' },
  { key: 'serviceCharge', label: 'Service Charge', short: 'Service Charge' },
  { key: 'penalty', label: 'Penalty', short: 'Penalty' },
  { key: 'other', label: 'Other', short: 'Other' },
] as const;

export type UnpaidLoanAmountKey = (typeof UNPAID_LOAN_AMOUNTS)[number]['key'];

export type UnpaidLoan = {
  id: string;
  pnNo: string;
  loanAmount: number;
  osBalance: number;
  /** As recorded. */
  original: Record<UnpaidLoanAmountKey, number>;
  /** As the officer left them (equal to `original` until changed). */
  amounts: Record<UnpaidLoanAmountKey, number>;
  selected: boolean;
};

export const unpaidLoanTotal = (loan: UnpaidLoan) =>
  Math.round((loan.osBalance + UNPAID_LOAN_AMOUNTS.reduce((sum, { key }) => sum + (loan.amounts[key] || 0), 0)) * 100) / 100;

export const unpaidLoanEdited = (loan: UnpaidLoan, key: UnpaidLoanAmountKey) => Math.abs((loan.amounts[key] || 0) - (loan.original[key] || 0)) > 0.004;

/** Loan Balance: the selected unpaid loans' totals. */
export const loanBalanceOf = (loans: UnpaidLoan[]) =>
  Math.round(loans.filter((loan) => loan.selected).reduce((sum, loan) => sum + unpaidLoanTotal(loan), 0) * 100) / 100;

function sampleUnpaidLoan(id: string, pnNo: string, loanAmount: number, osBalance: number, amounts: Record<UnpaidLoanAmountKey, number>, selected: boolean): UnpaidLoan {
  return { id, pnNo, loanAmount, osBalance, original: { ...amounts }, amounts: { ...amounts }, selected };
}

/** The borrower's unpaid loans until the loan system is connected (to confirm with Finance / Credit
 * Ops): demo records, none selected — the officer ticks the ones this loan pays off. */
export const DEMO_UNPAID_LOANS: UnpaidLoan[] = [
  sampleUnpaidLoan('demo-unpaid-1', 'PGFC2024-005591', 500000, 182450, { interestBalance: 9850, additionalInterest: 1250.5, serviceCharge: 1500, penalty: 0, other: 0 }, false),
  sampleUnpaidLoan('demo-unpaid-2', 'PGFC2023-004112', 300000, 45200, { interestBalance: 1200, additionalInterest: 0, serviceCharge: 500, penalty: 850, other: 0 }, false),
];

const emptyRates = (): Record<RateKey, string> =>
  Object.fromEntries(RATE_FIELDS.map((field) => [field.key, ''])) as Record<RateKey, string>;

export function createInitialAmortization(): AmortizationDraft {
  return {
    releaseDate: '',
    principal: '',
    computationType: '',
    interestRate: '',
    term: '',
    termUnit: '',
    numberOfAmortization: '',
    paymentInterval: '',
    paymentMethod: '',
    gslCompany: '',
    startOfPayment: '',
    rates: emptyRates(),
    processingFeeRate: '',
    interestDiscounted: '',
    insuranceType: '',
    insuranceDescription: '',
    insurancePremium: '',
    otherCharges: '',
    otherChargesRemarks: '',
    unpaidLoans: [],
    comakers: null,
    schedule: null,
    startedAt: null,
    preparedBy: null,
    submittedAt: null,
    submittedBy: null,
    approval: createInitialApproval(),
  };
}

export function hydrateAmortization(value: Partial<AmortizationDraft> | null | undefined): AmortizationDraft {
  const base = createInitialAmortization();
  if (!value || typeof value !== 'object') return base;
  const schedule = value.schedule && Array.isArray(value.schedule.rows) ? value.schedule : null;
  const comakers = Array.isArray(value.comakers) ? value.comakers.map(hydrateComaker) : null;
  const unpaidLoans = Array.isArray(value.unpaidLoans) ? value.unpaidLoans : [];
  return { ...base, ...value, comakers, unpaidLoans, rates: { ...base.rates, ...(value.rates ?? {}) }, schedule, approval: hydrateApproval(value.approval, !!value.submittedAt) };
}

// ----------------------------------------------------------------------
// The effective inputs — the officer's value, else the one carried over from the earlier steps.

export type AmortizationDefaults = {
  slip: LoanAvailmentDraft;
  /** The Credit Approval's Loan Cycle label (New / Renewal / Restructured), or ''. */
  loanCycle: string;
  /** The Credit Approval's Sub-Loan Facility, or ''. */
  subFacility: string;
  /** The Call Report's co-makers. */
  comakers: AmortizationComaker[];
  /** The approved loan (Credit Approval / application) — amount, % per month, months — so sample data
   * agrees with the header's Approved Loan Amount and Rate · Term (2026-12-29). */
  approved?: { amount: string; rate: string; term: string };
};

const num = (raw: string | number | undefined | null) => {
  const value = Number(String(raw ?? '').replace(/[^\d.-]/g, ''));
  return raw !== '' && raw != null && Number.isFinite(value) ? value : 0;
};

export const round2 = (value: number) => Math.round(value * 100) / 100;

const MONTHS_PER_PERIOD: Record<PaymentInterval, number> = {
  Weekly: 12 / 52,
  'Semi-Monthly': 0.5,
  Monthly: 1,
  Quarterly: 3,
  'Semi-Annual': 6,
  Annual: 12,
};

export function addInterval(date: string, interval: PaymentInterval, times = 1): string {
  if (!date) return '';
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  if (interval === 'Weekly') d.setDate(d.getDate() + 7 * times);
  else if (interval === 'Semi-Monthly') {
    // Two payments a month: the same day and 15 days later, month after month.
    const months = Math.floor(times / 2);
    d.setMonth(d.getMonth() + months);
    if (times % 2) d.setDate(d.getDate() + 15);
  } else d.setMonth(d.getMonth() + MONTHS_PER_PERIOD[interval] * times);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function effectiveAmortization(draft: AmortizationDraft, { slip, loanCycle, subFacility, comakers }: AmortizationDefaults) {
  const termUnit = (draft.termUnit || slip.termUnit || 'Months') as LoanAvailmentTermUnit;
  const term = draft.term || slip.term;
  const paymentInterval = (draft.paymentInterval || 'Monthly') as PaymentInterval;
  const termMonths = num(term) * (termUnit === 'Years' ? 12 : termUnit === 'Days' ? 1 / 30 : 1);
  const computedCount = termMonths > 0 ? Math.max(1, Math.round(termMonths / MONTHS_PER_PERIOD[paymentInterval])) : 0;
  const releaseDate = draft.releaseDate || slip.expectedReleaseDate;
  return {
    releaseDate,
    subFacility,
    loanCycle,
    principal: draft.principal || slip.loanableAmount,
    computationType: draft.computationType || slip.computationType,
    interestRate: draft.interestRate || slip.interestRate,
    term,
    termUnit,
    termMonths,
    paymentInterval,
    paymentMethod: draft.paymentMethod,
    gslCompany: draft.paymentMethod === 'Salary Deduction' ? draft.gslCompany : '',
    numberOfAmortization: draft.numberOfAmortization || (computedCount ? String(computedCount) : ''),
    startOfPayment: draft.startOfPayment || addInterval(releaseDate, paymentInterval),
    processingFeeRate: draft.processingFeeRate || slip.processingFee,
    insuranceType: draft.insuranceType || insuranceFromSlip(slip.insuranceType),
    comakers: draft.comakers ?? comakers,
    unpaidLoans: draft.unpaidLoans?.length ? draft.unpaidLoans : DEMO_UNPAID_LOANS,
  };
}

export type EffectiveAmortization = ReturnType<typeof effectiveAmortization>;

// ----------------------------------------------------------------------
// The schedule.

/** The interest rate for one payment period, as a fraction (the rate is % per month). */
const periodRate = (inputs: EffectiveAmortization) => (num(inputs.interestRate) / 100) * MONTHS_PER_PERIOD[inputs.paymentInterval];

export const scheduleSignature = (inputs: EffectiveAmortization) =>
  [inputs.principal, inputs.computationType, inputs.interestRate, inputs.termMonths, inputs.numberOfAmortization, inputs.paymentInterval, inputs.startOfPayment].join('|');

/** What Generate still needs ('' when it can run). */
export function generateMissing(inputs: EffectiveAmortization): string {
  const missing = [
    !num(inputs.principal) && 'Principal Amount',
    !inputs.computationType && 'Computation Type',
    !inputs.interestRate && 'Interest Rate',
    !num(inputs.term) && 'Term',
    !num(inputs.numberOfAmortization) && 'No. of Amortization',
    !inputs.startOfPayment && 'Start of Payment',
  ].filter(Boolean) as string[];
  return missing.length ? `Fill in ${missing.join(', ')}` : '';
}

/**
 * Spread `balance` over `count` rows starting at `from`, per the computation type — the same formulas
 * as the Call Report's loan package (call-report-loan-calcs.ts), per payment period.
 * - Diminishing Balance: a level payment; interest on the running balance.
 * - Add-on: equal principal; the add-on interest split evenly.
 * - Discounted: equal principal; the interest was deducted upfront, so none here.
 * - Balloon: interest only; the principal falls due on the last row.
 */
function spread(balance: number, count: number, inputs: EffectiveAmortization, addOnInterestPerRow: number): Pick<ScheduleRow, 'principal' | 'interest'>[] {
  const r = periodRate(inputs);
  const out: Pick<ScheduleRow, 'principal' | 'interest'>[] = [];
  let left = round2(balance);
  const type = inputs.computationType;
  const payment = type === 'Diminishing Balance' ? (r === 0 ? left / count : (left * r) / (1 - (1 + r) ** -count)) : 0;
  for (let i = 0; i < count; i += 1) {
    const last = i === count - 1;
    let principal: number;
    let interest: number;
    if (type === 'Diminishing Balance') {
      interest = round2(left * r);
      principal = last ? left : round2(payment - interest);
    } else if (type === 'Balloon') {
      interest = round2(left * r);
      principal = last ? left : 0;
    } else {
      interest = type === 'Add-on' ? round2(addOnInterestPerRow) : 0;
      principal = last ? left : round2(balance / count);
    }
    principal = Math.min(Math.max(principal, 0), left);
    left = round2(left - principal);
    out.push({ principal, interest });
  }
  return out;
}

const addOnPerRow = (inputs: EffectiveAmortization) =>
  inputs.computationType === 'Add-on' ? (num(inputs.principal) * (num(inputs.interestRate) / 100) * inputs.termMonths) / Math.max(num(inputs.numberOfAmortization), 1) : 0;

export function generateSchedule(inputs: EffectiveAmortization): ScheduleRow[] {
  const count = Math.round(num(inputs.numberOfAmortization));
  if (generateMissing(inputs) || count < 1) return [];
  return spread(num(inputs.principal), count, inputs, addOnPerRow(inputs)).map((row, i) => ({
    ...row,
    date: addInterval(inputs.startOfPayment, inputs.paymentInterval, i),
  }));
}

/** The principal still owed after each row. */
export const balancesOf = (principal: number, rows: ScheduleRow[]) => {
  let left = principal;
  return rows.map((row) => {
    left = round2(left - row.principal);
    return left;
  });
};

export type ScheduleCell = 'date' | 'principal' | 'interest' | 'total';

/**
 * An edited cell, and what it does to the rows below (2026-12-14, "kapag pinalitan dapat mag-aadjust
 * yung nasa baba"):
 * - Principal / Total: that row's principal changes; the balance left is re-spread over the rows
 *   below (still ending at zero), their interest recomputed.
 * - Interest: that row's interest (and total) only — the balance is principal, so nothing below moves.
 * - Date: the rows below follow, one payment interval apart.
 */
export function editScheduleCell(
  schedule: AmortizationSchedule,
  index: number,
  cell: ScheduleCell,
  raw: string,
  inputs: EffectiveAmortization
): AmortizationSchedule {
  const rows = schedule.rows.map((row) => ({ ...row }));
  const row = rows[index];
  if (!row) return schedule;
  const edited = new Set(schedule.edited);
  edited.add(index);

  if (cell === 'date') {
    if (!raw) return schedule;
    row.date = raw;
    for (let j = index + 1; j < rows.length; j += 1) {
      rows[j].date = addInterval(raw, inputs.paymentInterval, j - index);
      edited.delete(j);
    }
    return { ...schedule, rows, edited: Array.from(edited).sort((a, b) => a - b) };
  }

  const value = round2(Math.max(num(raw), 0));
  if (cell === 'interest') {
    row.interest = value;
    return { ...schedule, rows, edited: Array.from(edited).sort((a, b) => a - b) };
  }

  const before = index === 0 ? num(inputs.principal) : balancesOf(num(inputs.principal), rows)[index - 1];
  const principal = Math.min(cell === 'total' ? Math.max(value - row.interest, 0) : value, round2(before));
  row.principal = round2(principal);
  const left = round2(before - row.principal);
  const below = rows.length - index - 1;
  if (below > 0) {
    // The rows below are re-spread — their own earlier edits give way.
    spread(left, below, inputs, addOnPerRow(inputs)).forEach((next, k) => {
      rows[index + 1 + k] = { ...rows[index + 1 + k], ...next };
      edited.delete(index + 1 + k);
    });
  }
  return { ...schedule, rows, edited: Array.from(edited).sort((a, b) => a - b) };
}

// ----------------------------------------------------------------------
// The computed values (grey on the screenshot).

/** Interest Discounted when none is typed: Discounted loans deduct the interest upfront
 * (Principal × monthly rate × term in months); other computation types ₱0. */
export function computedInterestDiscounted(inputs: EffectiveAmortization) {
  return inputs.computationType === 'Discounted'
    ? round2(num(inputs.principal) * (num(inputs.interestRate) / 100) * inputs.termMonths)
    : 0;
}

export function amortizationFigures(draft: AmortizationDraft, inputs: EffectiveAmortization) {
  const principal = num(inputs.principal);
  const rows = draft.schedule?.rows ?? generateSchedule(inputs);
  const total = (row: ScheduleRow) => row.principal + row.interest;
  const maturityValue = round2(rows.reduce((sum, row) => sum + total(row), 0));
  const totalInterest = round2(rows.reduce((sum, row) => sum + row.interest, 0));
  // A field since 2026-12-15: the typed amount, else the computed one.
  const typedDiscount = (draft.interestDiscounted ?? '').trim();
  const interestDiscounted = typedDiscount ? round2(num(typedDiscount)) : computedInterestDiscounted(inputs);
  const processingFee = round2(principal * (num(inputs.processingFeeRate) / 100));
  // DST — the Annotation Fee's sample rate (₱40 on the first ₱5,000, ₱20 per ₱5,000 after) until
  // Finance confirms it (2026-12-14).
  const documentaryStamp = computedFees(principal).dst;
  const insurancePremium = round2(num(draft.insurancePremium));
  const otherCharges = round2(num(draft.otherCharges));
  // Loan Balance (2026-12-15): the unpaid loans selected in the Unpaid Loans modal.
  const loanBalance = loanBalanceOf(inputs.unpaidLoans);
  const totalOutright = round2(interestDiscounted + processingFee + documentaryStamp + insurancePremium + otherCharges + loanBalance);
  return {
    principal,
    rows,
    maturityValue,
    totalInterest,
    amortization: rows.length ? round2(total(rows[0])) : 0,
    maturityDate: rows.length ? rows[rows.length - 1].date : '',
    interestDiscounted,
    processingFee,
    documentaryStamp,
    insurancePremium,
    otherCharges,
    loanBalance,
    totalOutright,
    netProceeds: round2(principal - totalOutright),
  };
}

export const NEGATIVE_PROCEEDS = 'The outright charges exceed the principal — Net Proceeds is below zero';

export const DST_NOTE = 'Documentary Stamp uses the Annotation Fee’s sample rate until Finance confirms it.';

/** What Submit still needs. */
export function amortizationMissing(draft: AmortizationDraft, inputs: EffectiveAmortization): string {
  const missing = [
    !inputs.releaseDate && 'Release Date',
    !inputs.paymentMethod && 'Payment Method',
    inputs.paymentMethod === 'Salary Deduction' && !inputs.gslCompany && 'GSL Company',
  ].filter(Boolean) as string[];
  const generate = generateMissing(inputs);
  if (missing.length) return `Fill in ${missing.join(', ')}`;
  if (generate) return generate;
  // Generated and regenerated on their own (2026-12-14) — these only hold for the moment in between.
  if (!draft.schedule || draft.schedule.signature !== scheduleSignature(inputs)) return 'Wait for the schedule to update';
  const left = balancesOf(num(inputs.principal), draft.schedule.rows).at(-1) ?? 0;
  if (Math.abs(left) > 0.009) return 'The schedule must pay the principal down to zero';
  // Net Proceeds shown as it is, even below zero (2026-12-15) — never hidden as ₱0.
  if (amortizationFigures(draft, inputs).netProceeds < 0) return NEGATIVE_PROCEEDS;
  return '';
}

export function amortizationStatus(draft: AmortizationDraft): { label: string; tone: SemanticTone } {
  // Check → Approve (2026-12-14): For Checking → For Approval → Approved; Returned reopens the form.
  if (draft.approval.status !== 'not-submitted') return LOAN_PROCESSING_APPROVAL_COPY[draft.approval.status];
  if (draft.submittedAt) return LOAN_PROCESSING_APPROVAL_COPY['for-checking'];
  // The schedule generates on its own, so only the officer's own input marks it In Progress.
  if (draft.startedAt) return { label: 'In Progress', tone: 'warning' };
  return { label: 'Ready for Schedule', tone: 'info' };
}

/** The schedule, freshly generated from the inputs (null while they are incomplete). */
export function freshSchedule(inputs: EffectiveAmortization): AmortizationSchedule | null {
  if (generateMissing(inputs)) return null;
  const rows = generateSchedule(inputs);
  return { rows, generated: rows, edited: [], generatedAt: new Date().toISOString(), signature: scheduleSignature(inputs) };
}

/** Fill with Sample Data — every field, and the schedule generated. */
export function sampleAmortization(current: AmortizationDraft, defaults: AmortizationDefaults, officer: string | null): AmortizationDraft {
  const release = defaults.slip.expectedReleaseDate || (() => {
    const d = new Date();
    d.setDate(d.getDate() + 8);
    return d.toISOString().slice(0, 10);
  })();
  const next: AmortizationDraft = {
    ...current,
    releaseDate: release,
    // The approved loan's figures first (2026-12-29), so the sample matches the header chips.
    principal: defaults.slip.loanableAmount || defaults.approved?.amount || '150000',
    computationType: defaults.slip.computationType || 'Diminishing Balance',
    interestRate: defaults.slip.interestRate || defaults.approved?.rate || '1.5',
    term: defaults.slip.term || defaults.approved?.term || '24',
    termUnit: defaults.slip.term ? defaults.slip.termUnit || 'Months' : 'Months',
    numberOfAmortization: '',
    paymentInterval: 'Monthly',
    paymentMethod: 'Post Dated Check',
    startOfPayment: '',
    rates: { serviceCharge: '1', opportunityLoss: '2', principalPenalty: '3', amortizationPenalty: '3', pastdueInterest: '2', pastduePenalty: '3' },
    processingFeeRate: defaults.slip.processingFee || '3',
    insuranceType: insuranceFromSlip(defaults.slip.insuranceType) || 'MRI',
    insuranceDescription: 'Mortgage Redemption Insurance on the borrower, for the full term of the loan',
    insurancePremium: '1800',
    otherCharges: '1500',
    otherChargesRemarks: 'Notarial and courier fees',
    interestDiscounted: '',
    unpaidLoans: [
      // Sized to the sample loan (2026-12-29): the balance deducted stays well under the principal.
      sampleUnpaidLoan('sample-unpaid-1', 'PGFC2024-005591', 80000, 24450, { interestBalance: 1850, additionalInterest: 250.5, serviceCharge: 500, penalty: 0, other: 0 }, true),
      sampleUnpaidLoan('sample-unpaid-2', 'PGFC2023-004112', 50000, 12200, { interestBalance: 600, additionalInterest: 0, serviceCharge: 250, penalty: 350, other: 0 }, false),
    ],
    comakers: defaults.comakers.length
      ? null
      : [
          withComakerName({
            ...createAmortizationComaker(),
            prefix: 'Mr.',
            firstName: 'Jose',
            middleName: 'Reyes',
            lastName: 'Santos',
            relationshipToBorrower: 'Spouse',
            birthday: '1986-03-21',
            birthplace: 'Makati City',
            citizenship: 'Filipino',
            civilStatus: 'Married',
            contactNumber: '09181234567',
            monthlyIncome: '38000',
            completeAddress: '123 Rizal Avenue, Brgy. San Antonio, Makati City, Metro Manila',
            occupationEmployerName: 'Santos Trading',
            yearsInEmploymentBusiness: '8',
            primaryIdTypeAndNumber: 'UMID — 0111-2233445-6',
            secondaryIdTypeAndNumber: "Driver's License — N02-34-567890",
          }),
        ],
    startedAt: current.startedAt ?? new Date().toISOString(),
    preparedBy: current.preparedBy ?? officer,
    sampleData: true,
  };
  next.schedule = freshSchedule(effectiveAmortization(next, defaults));
  return next;
}
