import type { SemanticTone } from 'src/components/admin-ui';

// Loan Processing's Check → Approve (docs/260-loan-availment.md § Check and Approve, 2026-12-14). The
// Processing Slip and the Amortization Schedule each go: the officer Submits → For Checking → a checker
// Marks as Checked (Report Approvals) → For Approval → an approver Approves → Approved. The checker or
// the approver can Return it with a reason: the form reopens for the officer, who fixes and Submits
// again. No Decline — the loan itself was approved at Credit Approval; this checks the computation.
//
// Who checks / approves is to confirm with Credit Ops / Finance; in the demo it is whoever is signed in
// (one login, so checker ≠ preparer and approver ≠ checker are not enforced).
//
// Noted step (2026-12-29): the Request Release adds For Noting between checking and approval —
// Check → Note → Approve, matching its four sign-offs (Processed, Checked, Noted, Approved By).

export type LoanProcessingDoc = 'loanAvailment' | 'amortization' | 'pnDisclosure' | 'releaseRequest';

/** The documents with the Noted step. */
export const NOTED_DOCS: LoanProcessingDoc[] = ['releaseRequest'];

export type LoanProcessingApprovalStatus = 'not-submitted' | 'for-checking' | 'for-noting' | 'for-approval' | 'approved' | 'returned';

export type LoanProcessingApproval = {
  status: LoanProcessingApprovalStatus;
  checkedAt: string | null;
  checkedBy: string | null;
  notedAt: string | null;
  notedBy: string | null;
  approvedAt: string | null;
  approvedBy: string | null;
  /** The last Return — shown to the officer until they Submit again. */
  returnedAt: string | null;
  returnedBy: string | null;
  returnReason: string | null;
  /** At which step it was returned. */
  returnedAtStep: 'checking' | 'noting' | 'approval' | null;
};

const STATUSES: LoanProcessingApprovalStatus[] = ['not-submitted', 'for-checking', 'for-noting', 'for-approval', 'approved', 'returned'];

export function createInitialApproval(): LoanProcessingApproval {
  return {
    status: 'not-submitted',
    checkedAt: null,
    checkedBy: null,
    notedAt: null,
    notedBy: null,
    approvedAt: null,
    approvedBy: null,
    returnedAt: null,
    returnedBy: null,
    returnReason: null,
    returnedAtStep: null,
  };
}

/** A document saved before Check → Approve existed: submitted means For Checking. */
export function hydrateApproval(value: Partial<LoanProcessingApproval> | null | undefined, submitted: boolean): LoanProcessingApproval {
  const base = createInitialApproval();
  if (!value || typeof value !== 'object') return submitted ? { ...base, status: 'for-checking' } : base;
  const status = STATUSES.includes(value.status as LoanProcessingApprovalStatus) ? (value.status as LoanProcessingApprovalStatus) : base.status;
  return { ...base, ...value, status };
}

/** At Report Approvals a document is decided without waiting for the officer's Submit (2026-12-29 —
 * at a stage every earlier step counts as done): Not Submitted reads as For Checking there. */
export const atReview = (current: LoanProcessingApproval): LoanProcessingApproval =>
  current.status === 'not-submitted' ? { ...current, status: 'for-checking' } : current;

/** Submit (or Submit again after a Return): For Checking; the earlier check / approval / return clear. */
export const submittedApproval = (): LoanProcessingApproval => ({ ...createInitialApproval(), status: 'for-checking' });

/** Checked → For Approval, or For Noting for a document with the Noted step. */
export const checkedApproval = (current: LoanProcessingApproval, by: string, withNoting = false): LoanProcessingApproval =>
  atReview(current).status === 'for-checking' ? { ...current, status: withNoting ? 'for-noting' : 'for-approval', checkedAt: new Date().toISOString(), checkedBy: by } : current;

export const notedApproval = (current: LoanProcessingApproval, by: string): LoanProcessingApproval =>
  current.status === 'for-noting' ? { ...current, status: 'for-approval', notedAt: new Date().toISOString(), notedBy: by } : current;

export const approvedApproval = (current: LoanProcessingApproval, by: string): LoanProcessingApproval =>
  current.status === 'for-approval' ? { ...current, status: 'approved', approvedAt: new Date().toISOString(), approvedBy: by } : current;

export const returnedApproval = (raw: LoanProcessingApproval, by: string, reason: string): LoanProcessingApproval => {
  const current = atReview(raw);
  return current.status === 'for-checking' || current.status === 'for-noting' || current.status === 'for-approval'
    ? {
        ...createInitialApproval(),
        status: 'returned',
        returnedAt: new Date().toISOString(),
        returnedBy: by,
        returnReason: reason,
        returnedAtStep: current.status === 'for-checking' ? 'checking' : current.status === 'for-noting' ? 'noting' : 'approval',
      }
    : raw;
};

export const LOAN_PROCESSING_APPROVAL_COPY: Record<LoanProcessingApprovalStatus, { label: string; tone: SemanticTone }> = {
  'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
  'for-checking': { label: 'For Checking', tone: 'warning' },
  'for-noting': { label: 'For Noting', tone: 'warning' },
  'for-approval': { label: 'For Approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  returned: { label: 'Returned', tone: 'error' },
};

export const LOAN_PROCESSING_DOC_LABEL: Record<LoanProcessingDoc, string> = {
  loanAvailment: 'Processing Slip',
  amortization: 'Amortization Schedule',
  // One approval for both documents (2026-12-16).
  pnDisclosure: 'PN & Disclosure',
  releaseRequest: 'Request Release',
};
