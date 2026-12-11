import { createLegalDoc } from '../legal/legal-state';

import type { SemanticTone } from 'src/components/admin-ui';

import type { LegalDocDraft } from '../legal/legal-types';
import type { Committee, PresentationDraft } from '../presentation/presentation-types';
import type {
  CreditApprovalRevision,
  ClientResponse,
  MemorandumFields,
  ApprovalMemorandum,
  ReviewsApprovalDraft,
  ReviewsApprovalDecision,
  CollateralAmendmentStatus,
} from './reviews-approval-types';

// Pure helpers for review.reviewsApproval (docs/218-reviews-and-approval.md).
//
// The flow (2026-12-10, the business's Application Process chart): the officer reads the Approval
// Letter to the client →
//   Accepted → (signed letter) Proceed to Legal
//   Declined → the Negative List; the application ends
//   Deferred → the Memorandum Approval (written here, endorsed, voted by the Presentation's voters)
//     Approved    → add the collateral → Endorse to Appraisal (the loop: Appraisal → Credit
//                   Approval → Presentation → back here)
//     Disapproved → Retain Credit Approval? Yes → the client is asked again on the first letter
//                                           No  → Approved – Not Availed (ends)

const NO_CLIENT_RESPONSE = { clientResponse: '', clientRemarks: '', clientRespondedAt: null, clientRespondedBy: null } as const;
const NO_DECISION = { decision: '', remarks: '', decidedAt: null, decidedBy: null } as const;

const COMMITTEE_KEYS: Committee[] = ['smt', 'crecom', 'execom'];
const noAttendees = (): ApprovalMemorandum['attendees'] => ({ smt: [], crecom: [], execom: [] });

export const EMPTY_MEMORANDUM_FIELDS: MemorandumFields = {
  memoTo: '',
  memoFrom: '',
  date: '',
  subject: '',
  background: '',
  request: '',
  recommendation: '',
  preparedBy: '',
  endorsedBy: '',
};

export function createMemorandum(): ApprovalMemorandum {
  return { ...EMPTY_MEMORANDUM_FIELDS, submittedAt: null, submittedBy: null, attendees: noAttendees() };
}

export function createInitialReviewsApproval(): ReviewsApprovalDraft {
  return {
    ...NO_DECISION,
    ...NO_CLIENT_RESPONSE,
    memorandum: createMemorandum(),
    collateralAmendments: [],
    approvalLetter: createLegalDoc('approval-letter'),
    revisions: [],
    retentions: [],
    sampleData: false,
  };
}

function hydrateMemorandum(value: Partial<ApprovalMemorandum> | undefined): ApprovalMemorandum {
  const initial = createMemorandum();
  if (!value || typeof value !== 'object') return initial;
  const attendees = noAttendees();
  COMMITTEE_KEYS.forEach((committee) => {
    const list = value.attendees?.[committee];
    if (Array.isArray(list)) attendees[committee] = list;
  });
  return { ...initial, ...value, attendees };
}

export function hydrateReviewsApproval(value: Partial<ReviewsApprovalDraft> | null | undefined): ReviewsApprovalDraft {
  const initial = createInitialReviewsApproval();
  const stored = Object.fromEntries(Object.entries(value ?? {}).filter(([key]) => key in initial)) as Partial<ReviewsApprovalDraft>;
  // Drafts from the 2026-12-04 flow: Amendment Rejected reads as Approved – Not Availed.
  const decision = (stored.decision as string) === 'amendment-rejected' ? 'not-availed' : (stored.decision as string) === 'revise-credit-approval' ? '' : stored.decision;
  return {
    ...initial,
    ...stored,
    decision: decision ?? '',
    memorandum: hydrateMemorandum(stored.memorandum),
    collateralAmendments: Array.isArray(stored.collateralAmendments) ? stored.collateralAmendments : [],
    approvalLetter: hydrateLetter(stored.approvalLetter) ?? initial.approvalLetter,
    revisions: Array.isArray(stored.revisions) ? stored.revisions : [],
    retentions: Array.isArray(stored.retentions) ? stored.retentions : [],
  };
}

/** A letter "Generated" under the old flow (before 2026-12-04) reads as Ready again. */
function hydrateLetter(letter: LegalDocDraft | undefined): LegalDocDraft | null {
  if (letter?.key !== 'approval-letter') return null;
  return letter.status === 'generated' ? { ...letter, status: 'requested', fields: {}, generatedAt: null } : letter;
}

/** Endorse to Appraisal (2026-12-10; Revise Credit Approval before it): the step starts over for
 * the next round — the letter, the client's decision, the memo and the decision cleared; the round (with its memo) kept in `revisions`; the collateral stays. */
export function restartForRevision(
  draft: ReviewsApprovalDraft,
  reason: string,
  now: string,
  by: string | null,
  kind: NonNullable<CreditApprovalRevision['kind']> = 'endorsed-appraisal'
): ReviewsApprovalDraft {
  return {
    ...draft,
    ...NO_DECISION,
    ...NO_CLIENT_RESPONSE,
    memorandum: createMemorandum(),
    approvalLetter: createLegalDoc('approval-letter'),
    revisions: [...draft.revisions, { reason, requestedAt: now, requestedBy: by, kind, ...(kind !== 'revise-credit-approval' && { memorandum: draft.memorandum }) }],
  };
}

/** Retain Credit Approval (2026-12-10): back to the client on the letter as first approved — the
 * client's decision and the memo cleared (the memo kept in `retentions`).
 * The letter stays as it is. */
export function retainCreditApproval(draft: ReviewsApprovalDraft, now: string, by: string | null): ReviewsApprovalDraft {
  const memo = draft.memorandum.submittedAt || hasMemoText(draft.memorandum) ? draft.memorandum : null;
  return {
    ...draft,
    ...NO_CLIENT_RESPONSE,
    memorandum: createMemorandum(),
    retentions: [...draft.retentions, { at: now, by, memorandum: memo }],
  };
}

export const REVIEWS_APPROVAL_DECISION_COPY: Record<Exclude<ReviewsApprovalDecision, ''>, { label: string; tone: SemanticTone }> = {
  'proceed-legal': { label: 'Accepted', tone: 'success' },
  'not-availed': { label: 'Approved – Not Availed', tone: 'neutral' },
  declined: { label: 'Declined by Client', tone: 'error' },
};

/** Additional collateral not yet endorsed. */
export const pendingAmendments = (draft: ReviewsApprovalDraft) => draft.collateralAmendments.filter((item) => item.status === 'pending');

/** Proceed to Legal — the client accepted. The Approval Letter is no longer signed (2026-12-10):
 * it is read to the client on the call, View / Download only. */
export const canProceedToLegal = (draft: ReviewsApprovalDraft) => draft.clientResponse === 'accepted';

/** The step has its outcome (Legal / Not Availed / Declined) — nothing more to record. */
export const isSettled = (draft: ReviewsApprovalDraft) => draft.decision !== '';

/** The client's decision can be recorded until the step is decided; a Deferred one can be changed
 * until its memo is endorsed. */
export const canRespond = (draft: ReviewsApprovalDraft) => !isSettled(draft) && !draft.memorandum.submittedAt;

export const CLIENT_RESPONSE_COPY: Record<Exclude<ClientResponse, ''>, { label: string; tone: SemanticTone }> = {
  accepted: { label: 'Accepted', tone: 'success' },
  deferred: { label: 'Deferred', tone: 'warning' },
  declined: { label: 'Declined', tone: 'error' },
};

export const AMENDMENT_STATUS_COPY: Record<CollateralAmendmentStatus, { label: string; tone: SemanticTone }> = {
  pending: { label: 'To Endorse', tone: 'warning' },
  agreed: { label: 'Endorsed', tone: 'success' },
  rejected: { label: 'Not Availed', tone: 'neutral' },
};

// ---------------------------------------------------------------- Memorandum Approval

const textOf = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
const hasMemoText = (memo: MemorandumFields) => Object.values({ ...memo, preparedBy: '', date: '' }).some((value) => typeof value === 'string' && textOf(value));

/** Memo To (2026-12-10) — a multiple select: the committees the memo goes to. Stored as one string,
 * the picks joined with ", " in the options' order (`memoToList` reads it back). */
export const MEMO_TO_OPTIONS = ['Senior Management Team (SMT)', 'Credit Committee (CRECOM)', 'Executive Committee (EXECOM)'];
export const MEMO_TO_SHORT: Record<string, string> = { 'Senior Management Team (SMT)': 'SMT', 'Credit Committee (CRECOM)': 'CRECOM', 'Executive Committee (EXECOM)': 'EXECOM' };
const MEMO_TO_SEPARATOR = ', ';
/** A stored Memo To as its picks; free text from before the dropdown stays one pick. */
export const memoToList = (value: string) => {
  const parts = value.split(MEMO_TO_SEPARATOR).map((part) => part.trim()).filter(Boolean);
  return parts.every((part) => MEMO_TO_OPTIONS.includes(part)) ? parts : value.trim() ? [value.trim()] : [];
};
export const memoToValue = (picks: string[]) => picks.join(MEMO_TO_SEPARATOR);

/** Endorse needs Memo To, the subject and the request (Memo From, Date, Prepared by and Endorsed by
 * are stamped on Endorse — the officer and the day, 2026-12-10). */
export const memoReady = (memo: MemorandumFields) => !!memo.memoTo.trim() && !!memo.subject.trim() && !!textOf(memo.request);

/** What Endorse stamps on the memo — not typed in the form (2026-12-10). */
export function memoEndorsementStamp(by: string | null, at: Date = new Date()): Pick<MemorandumFields, 'memoFrom' | 'date' | 'preparedBy' | 'endorsedBy'> {
  const name = by?.trim() || 'Account Officer';
  const date = `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
  return { memoFrom: name, date, preparedBy: name, endorsedBy: name };
}

/** Everyone who votes on the memo, with their committee. */
export function memoVoters(memo: ApprovalMemorandum) {
  return COMMITTEE_KEYS.flatMap((committee) => memo.attendees[committee].map((attendee) => ({ committee, attendee })));
}

/** Endorse: the Presentation's voters (every attendee, by committee) vote again on the memo — their
 * votes cleared. */
export function memoAttendeesFrom(presentation: PresentationDraft): ApprovalMemorandum['attendees'] {
  const attendees = noAttendees();
  COMMITTEE_KEYS.forEach((committee) => {
    attendees[committee] = presentation.attendees[committee].map((attendee) => ({ ...attendee, vote: '', remarks: '', updatedAt: null }));
  });
  return attendees;
}

export type MemorandumStatus = 'draft' | 'for-approval' | 'approved' | 'disapproved';

/** Draft (not endorsed) → For Approval → once everyone voted: Approved when most approved, else
 * Disapproved (2026-12-10). */
export function memorandumStatus(memo: ApprovalMemorandum): MemorandumStatus {
  if (!memo.submittedAt) return 'draft';
  const voters = memoVoters(memo);
  if (!voters.length || voters.some(({ attendee }) => !attendee.vote)) return 'for-approval';
  const approved = voters.filter(({ attendee }) => attendee.vote === 'approved').length;
  return approved * 2 > voters.length ? 'approved' : 'disapproved';
}

export function memoCount(memo: ApprovalMemorandum) {
  const voters = memoVoters(memo);
  return { approved: voters.filter(({ attendee }) => attendee.vote === 'approved').length, total: voters.length };
}

export const MEMORANDUM_STATUS_COPY: Record<MemorandumStatus, { label: string; tone: SemanticTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  'for-approval': { label: 'For Approval', tone: 'info' },
  approved: { label: 'Approved', tone: 'success' },
  disapproved: { label: 'Disapproved', tone: 'error' },
};

/** Where the step stands (the Decision card follows it). */
export type ReviewsApprovalStage =
  | 'settled'
  | 'awaiting-client'
  | 'accepted'
  | 'memorandum'
  | 'memo-approved'
  | 'retain';

export function reviewsApprovalStage(draft: ReviewsApprovalDraft): ReviewsApprovalStage {
  if (isSettled(draft)) return 'settled';
  if (draft.clientResponse === 'accepted') return 'accepted';
  if (draft.clientResponse !== 'deferred') return 'awaiting-client';
  const status = memorandumStatus(draft.memorandum);
  if (status === 'approved') return 'memo-approved';
  if (status === 'disapproved') return 'retain';
  return 'memorandum';
}

/** The Memorandum card shows once the client deferred. */
export const memorandumOpen = (draft: ReviewsApprovalDraft) => draft.clientResponse === 'deferred';
