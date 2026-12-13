import type { SemanticTone } from 'src/components/admin-ui';

import { PROPOSAL_COMPUTATION_TYPE_OPTIONS } from '../call-report/call-report-types';
import {
  hydrateApproval,
  createInitialApproval,
  LOAN_PROCESSING_APPROVAL_COPY,
  type LoanProcessingApproval,
} from '../loan-processing/loan-processing-approval';

// Loan Availment — the Processing Slip (docs/260-loan-availment.md, 2026-12-11). After the client
// Accepts the Approval Letter in Reviews and Approval (Legal runs in parallel), the officer fills in
// the slip: the amounts, the computation (type, rate, term, processing fee, insurance) and remarks,
// then Submit — the slip then reads as a report (the report modal, like View Call Report). Account Name, Credit Line, Credit Type and Loan Facility
// are auto-filled from the approved loan — values, never fields.

export type LoanAvailmentTermUnit = 'Days' | 'Months' | 'Years';

export type LoanAvailmentDraft = {
  faceValue: string;
  loanableAmount: string;
  /** yyyy-mm-dd */
  expectedReleaseDate: string;
  /** The label of a Call Report computation type (Discounted / Balloon / Diminishing Balance / Add-on). */
  computationType: string;
  interestRate: string;
  term: string;
  termUnit: LoanAvailmentTermUnit;
  processingFee: string;
  insuranceType: string;
  /** Rich text (RichTextField). */
  remarks: string;
  /** When the slip was started (Date of Request) and by whom (Prepared By). */
  requestedAt: string | null;
  preparedBy: string | null;
  /** Submit (2026-12-14): the slip is locked and reads as a report. */
  submittedAt: string | null;
  submittedBy: string | null;
  /** Check → Approve in Report Approvals (2026-12-14). */
  approval: LoanProcessingApproval;
  sampleData?: boolean;
};

/** Same list as the Call Report's / Credit Approval's Interest Type. */
export const COMPUTATION_TYPE_OPTIONS = PROPOSAL_COMPUTATION_TYPE_OPTIONS.map((option) => option.label);

export const TERM_UNIT_OPTIONS: LoanAvailmentTermUnit[] = ['Days', 'Months', 'Years'];

// The insurance covers the Financial Evaluation Overview names (Heir Bond / MRI / CLI / Fire) — a
// stand-in until Credit Policy / Insuretayo confirm the list.
export const INSURANCE_TYPE_OPTIONS = [
  'Mortgage Redemption Insurance (MRI)',
  'Credit Life Insurance (CLI)',
  'Fire Insurance',
  'MRI and Fire',
  'Heir Bond',
  'None',
];

export function createInitialLoanAvailment(): LoanAvailmentDraft {
  return {
    faceValue: '',
    loanableAmount: '',
    expectedReleaseDate: '',
    computationType: '',
    interestRate: '',
    term: '',
    termUnit: 'Months',
    processingFee: '',
    insuranceType: '',
    remarks: '',
    requestedAt: null,
    preparedBy: null,
    submittedAt: null,
    submittedBy: null,
    approval: createInitialApproval(),
  };
}

export function hydrateLoanAvailment(value: Partial<LoanAvailmentDraft> | null | undefined): LoanAvailmentDraft {
  const base = createInitialLoanAvailment();
  if (!value || typeof value !== 'object') return base;
  const termUnit = TERM_UNIT_OPTIONS.includes(value.termUnit as LoanAvailmentTermUnit) ? (value.termUnit as LoanAvailmentTermUnit) : base.termUnit;
  return { ...base, ...value, termUnit, approval: hydrateApproval(value.approval, !!value.submittedAt) };
}

const textOf = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();

/** What Submit still needs ('' when the slip is complete) — the required (*) fields. */
export function loanAvailmentMissing(draft: LoanAvailmentDraft): string {
  const missing = [
    !draft.loanableAmount.trim() && 'Loanable Amount',
    !draft.computationType && 'Type of Computation',
    !draft.interestRate.trim() && 'Interest Rate',
    !draft.term.trim() && 'Term',
    !draft.processingFee.trim() && 'Processing Fee',
    !draft.insuranceType && 'Insurance Type',
    !textOf(draft.remarks) && 'Remarks',
  ].filter(Boolean) as string[];
  return missing.length ? `Fill in ${missing.join(', ')}` : '';
}

/** Fill with Sample Data (floating settings) — every field, agreeing with the approved loan. */
export function sampleLoanAvailment(
  current: LoanAvailmentDraft,
  source: { amount: string; rate: string; term: string },
  officer: string | null
): LoanAvailmentDraft {
  const release = new Date();
  release.setDate(release.getDate() + 8);
  const amount = source.amount || '1500000';
  return {
    ...current,
    faceValue: amount,
    loanableAmount: amount,
    expectedReleaseDate: release.toISOString().slice(0, 10),
    computationType: 'Diminishing Balance',
    interestRate: source.rate || '1.5',
    term: source.term || '18',
    termUnit: 'Months',
    processingFee: '3',
    insuranceType: 'MRI and Fire',
    remarks: '<p>Release upon signing of the loan documents and annotation of the mortgage. Insurance premium to be deducted from the proceeds.</p>',
    requestedAt: current.requestedAt ?? new Date().toISOString(),
    preparedBy: current.preparedBy ?? officer,
    sampleData: true,
  };
}

/** The slip's status — one for the list, the page and Report Approvals (2026-12-14; the page said
 * "Draft" before). Ready for Availment → In Progress (started) → For Checking → For Approval →
 * Approved; Returned when the checker / approver sends it back. */
export function loanAvailmentStatus(draft: LoanAvailmentDraft): { label: string; tone: SemanticTone } {
  if (draft.approval.status !== 'not-submitted') return LOAN_PROCESSING_APPROVAL_COPY[draft.approval.status];
  if (draft.submittedAt) return LOAN_PROCESSING_APPROVAL_COPY['for-checking'];
  if (draft.requestedAt) return { label: 'In Progress', tone: 'warning' };
  return { label: 'Ready for Availment', tone: 'info' };
}
