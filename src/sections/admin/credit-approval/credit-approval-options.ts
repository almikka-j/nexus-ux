import type { SemanticTone } from 'src/components/admin-ui';

import type { CreditApprovalStatus, CreditApprovalDecision } from './credit-approval-types';

// Decision copy shared by the report and Report Approvals.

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
