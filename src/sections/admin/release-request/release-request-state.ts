import type { SemanticTone } from 'src/components/admin-ui';

import {
  hydrateApproval,
  createInitialApproval,
  LOAN_PROCESSING_APPROVAL_COPY,
  type LoanProcessingApproval,
} from '../loan-processing/loan-processing-approval';
import { round2 } from '../amortization-schedule/amortization-state';

// Request Release (docs/260-loan-availment.md § Request Release, 2026-12-29). Loan Processing's fourth
// page, after the PN & Disclosure: the Request for Loan Release / Booking / Interest Repricing. Every
// figure is the Amortization Schedule's (no second encoding); the officer sets the Request Type, who the
// check is payable to, the instructions, and whether the requirements are in order. One Submit, then
// Check → Note → Approve in Report Approvals. Its approval is what moves the application to Loan Release.

/** As in the current system's title and its sample — to confirm with Credit Ops. */
export const REQUEST_TYPE_OPTIONS = ['New Release', 'Booking', 'Interest Repricing', 'Restructuring'];

export type ReleaseRemarks = 'in-order' | 'with-exception' | '';

export const REMARKS_OPTIONS: { value: Exclude<ReleaseRemarks, ''>; label: string }[] = [
  { value: 'in-order', label: 'In-Order' },
  { value: 'with-exception', label: 'With Exception' },
];

export type ReleaseRequestDraft = {
  requestType: string;
  /** The check's payees — one or more (2026-12-29). Empty → one: the business name, else the borrower. */
  checkPayees: string[];
  instructions: string;
  remarks: ReleaseRemarks;
  /** Required when the remarks are With Exception. */
  exceptions: string;
  startedAt: string | null;
  preparedBy: string | null;
  submittedAt: string | null;
  submittedBy: string | null;
  /** Check → Note → Approve in Report Approvals. */
  approval: LoanProcessingApproval;
  sampleData?: boolean;
};

export function createInitialReleaseRequest(): ReleaseRequestDraft {
  return {
    requestType: '',
    checkPayees: [],
    instructions: '',
    remarks: '',
    exceptions: '',
    startedAt: null,
    preparedBy: null,
    submittedAt: null,
    submittedBy: null,
    approval: createInitialApproval(),
  };
}

export function hydrateReleaseRequest(value: Partial<ReleaseRequestDraft> | null | undefined): ReleaseRequestDraft {
  const base = createInitialReleaseRequest();
  if (!value || typeof value !== 'object') return base;
  // Older drafts kept one payee in `checkPayableTo`.
  const legacy = (value as { checkPayableTo?: unknown }).checkPayableTo;
  const checkPayees = Array.isArray(value.checkPayees)
    ? value.checkPayees.map((payee) => String(payee ?? ''))
    : typeof legacy === 'string' && legacy.trim()
      ? [legacy]
      : [];
  const { checkPayableTo: _legacy, ...rest } = value as Partial<ReleaseRequestDraft> & { checkPayableTo?: unknown };
  return { ...base, ...rest, checkPayees, approval: hydrateApproval(value.approval, !!value.submittedAt) };
}

// ----------------------------------------------------------------------

/** IV. Approved Credit Facilities — the credit line against this release. Outstanding is the unpaid
 * loans the schedule pays off; the basis of each column is to confirm with Finance. */
export function creditFacility({ creditLine, outstanding, availment }: { creditLine: number; outstanding: number; availment: number }) {
  const available = round2(Math.max(0, creditLine - outstanding));
  return {
    creditLine,
    outstanding: round2(outstanding),
    available,
    availment: round2(availment),
    lineAvailable: round2(Math.max(0, available - availment)),
  };
}

/** Date Expired — a year after approval, as on the current system's sample (to confirm with Credit Ops). */
export function creditLineExpiry(approvedAt: string | null): string {
  if (!approvedAt) return '';
  const date = new Date(approvedAt);
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString();
}

// ----------------------------------------------------------------------

/** What Submit still needs ('' when ready). Nothing before this page is waited on: at Request Release
 * every earlier step counts as done — only the page's own inputs. */
export function releaseRequestMissing(draft: ReleaseRequestDraft, payees: string[]): string {
  const missing = [
    !draft.requestType && 'Request Type',
    (!payees.length || payees.some((payee) => !payee.trim())) && 'Check Payable To',
    !draft.remarks && 'Remarks',
    draft.remarks === 'with-exception' && !draft.exceptions.trim() && 'Exception / Deficiencies',
  ].filter(Boolean) as string[];
  return missing.length ? `Fill in ${missing.join(', ')}` : '';
}

export function releaseRequestStatus(draft: ReleaseRequestDraft): { label: string; tone: SemanticTone } {
  if (draft.approval.status !== 'not-submitted') return LOAN_PROCESSING_APPROVAL_COPY[draft.approval.status];
  if (draft.submittedAt) return LOAN_PROCESSING_APPROVAL_COPY['for-checking'];
  if (draft.startedAt) return { label: 'In Progress', tone: 'warning' };
  return { label: 'Ready', tone: 'info' };
}

/** Fill with Sample Data — every input, so nothing on the page or the report is blank. */
export function sampleReleaseRequest(current: ReleaseRequestDraft, officer: string | null): ReleaseRequestDraft {
  return {
    ...current,
    requestType: current.requestType || 'New Release',
    checkPayees: current.checkPayees,
    instructions:
      current.instructions ||
      'Release the net proceeds by check on the release date. Deduct the outright charges and pay off the unpaid loan shown in the Amortization Schedule.',
    remarks: current.remarks || 'with-exception',
    exceptions: current.exceptions || 'Original TCT to be submitted within 30 days of release; the spouse’s ID is still for verification.',
    startedAt: current.startedAt ?? new Date().toISOString(),
    preparedBy: current.preparedBy ?? officer,
    sampleData: true,
  };
}
