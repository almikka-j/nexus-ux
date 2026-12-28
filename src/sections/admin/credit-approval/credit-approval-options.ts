import type { SemanticTone } from 'src/components/admin-ui';

import {
  LOAN_PURPOSE_OPTIONS,
  PROPOSAL_COMPUTATION_TYPE_OPTIONS,
} from '../call-report/call-report-types';

import type {
  LoanCycle,
  LegalDocument,
  ComplianceStatus,
  CreditApprovalStatus,
  ApprovalAuthority,
  RiskClassification,
  CreditApprovalDraft,
  CreditApprovalDecision,
} from './credit-approval-types';

// Option copy shared by the report (selected value) and the Manage form.

export const DOSRI_OPTIONS: { value: CreditApprovalDraft['dosri']; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

// The sheet's loan products (header Facility dropdown).
export const LOAN_PRODUCT_OPTIONS = ['SME Loan', 'Housing Loan', 'Group Salary Loan (GSL)', 'Finance Lease'];

// Mode of Payments: the sheet's Post Dated Check plus the usual collection
// channels, until Credit Policy confirms the list.
export const MODE_OF_PAYMENT_OPTIONS = ['Post Dated Check', 'Auto-Debit Arrangement', 'Over-the-Counter', 'Salary Deduction'];

export const SALARY_DEDUCTION = 'Salary Deduction';

// GSL Company (2026-12-28): the employer that deducts the amortization from salary — asked only for
// Salary Deduction. The list as in the current system's dropdown; to confirm with Credit Ops.
export const GSL_COMPANY_OPTIONS = [
  'ANG-HORTALEZA CORPORATION',
  'BARRIO FIESTA MANUFACTURING CORPORATION',
  'EXECUTIVE OFFICE - AHC',
  'EXECUTIVE OFFICE - PGC',
  'EXECUTIVE OFFICE - PGFC',
  'GV-TECH INNOVATIONS INC.',
  'HBC',
  'PRIME GLOBAL CORPORATION',
  'PRIME GLOBAL FINANCE CORPORATION',
  'PRIME GLOBAL FOOD EXPRESS CORPORATION',
  'RBH, OPC',
];

// How each Credit Facility Summary particular is entered (like the Call
// Report's loan package). Selects store the option label.
export const FACILITY_FIELDS: Record<
  string,
  { kind: 'select' | 'currency' | 'percent' | 'months' | 'text'; options?: string[] }
> = {
  'Loan Purpose': { kind: 'select', options: LOAN_PURPOSE_OPTIONS.map((option) => option.label) },
  'Loan Facility': { kind: 'select', options: ['Business', 'Personal'] },
  'Final Recommended Amount': { kind: 'currency' },
  'Interest Rate': { kind: 'percent' },
  'Interest Type': { kind: 'select', options: PROPOSAL_COMPUTATION_TYPE_OPTIONS.map((option) => option.label) },
  'Loan Term': { kind: 'months' },
  'Mode of Payments': { kind: 'select', options: MODE_OF_PAYMENT_OPTIONS },
  'Agent Commission': { kind: 'percent' },
};

export const LOAN_CYCLE_OPTIONS: { value: LoanCycle; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'renewal', label: 'Renewal' },
  { value: 'restructured', label: 'Restructured' },
];

// Standard set until Credit Policy issues the per-product checklist.
export const LEGAL_DOCUMENT_OPTIONS: { value: LegalDocument; label: string }[] = [
  { value: 'promissory-note', label: 'Promissory Note' },
  { value: 'disclosure-statement', label: 'Disclosure Statement' },
  { value: 'real-estate-mortgage', label: 'Real Estate Mortgage' },
  { value: 'chattel-mortgage', label: 'Chattel Mortgage' },
  { value: 'deed-of-assignment', label: 'Deed of Assignment' },
  { value: 'continuing-suretyship', label: 'Continuing Suretyship Agreement' },
  { value: 'spousal-consent', label: 'Spousal Consent' },
  { value: 'board-resolution', label: "Board Resolution / Secretary's Certificate" },
];

export const COMPLIANCE_OPTIONS: { value: ComplianceStatus; label: string }[] = [
  { value: 'compliant', label: 'Compliant' },
  { value: 'deviation', label: 'Deviation' },
  { value: 'pending-verification', label: 'Pending Verification' },
];

export const RISK_OPTIONS: { value: RiskClassification; label: string }[] = [
  { value: 'standard', label: 'Standard Risk' },
  { value: 'elevated', label: 'Elevated Risk' },
  { value: 'high-endorsable', label: 'High Risk – Endorsable' },
  { value: 'unacceptable', label: 'Unacceptable Risk' },
];

export const AUTHORITY_OPTIONS: { value: ApprovalAuthority; label: string }[] = [
  { value: 'smt', label: 'SMT Approval' },
  { value: 'crecom', label: 'CRECOM Approval' },
  { value: 'execom', label: 'EXECOM Approval' },
];

export const DECISION_OPTIONS: { value: CreditApprovalDecision; label: string }[] = [
  { value: 'approved', label: 'Approved' },
  { value: 'approved-with-conditions', label: 'Approved with Conditions' },
  { value: 'returned', label: 'Returned / Deferred' },
  { value: 'declined', label: 'Declined' },
];

export function optionLabel<T extends string>(options: { value: T; label: string }[], value: T) {
  return options.find((option) => option.value === value)?.label ?? '—';
}

// Status pill copy (officer page, Report Approvals row and detail).
export const CREDIT_APPROVAL_STATUS_COPY: Record<CreditApprovalStatus, { label: string; tone: SemanticTone }> = {
  'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
  'for-review': { label: 'For Review', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  'approved-with-conditions': { label: 'Approved with Conditions', tone: 'success' },
  returned: { label: 'Returned / Deferred', tone: 'warning' },
  declined: { label: 'Declined', tone: 'error' },
};

/** The required approval authorities as shown — "CRECOM Approval, EXECOM Approval", or — when none. */
export const authorityLabels = (values: ApprovalAuthority[]) =>
  AUTHORITY_OPTIONS.filter((option) => values.includes(option.value)).map((option) => option.label).join(', ') || '—';
