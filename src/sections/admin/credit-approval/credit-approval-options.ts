import type {
  ComplianceStatus,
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
