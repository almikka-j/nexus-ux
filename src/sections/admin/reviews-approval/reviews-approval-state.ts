import { createLegalDoc } from '../legal/legal-state';

import type { SemanticTone } from 'src/components/admin-ui';

import type { LegalDocDraft, LegalDocStatus } from '../legal/legal-types';
import type { ClientResponse, ReviewsApprovalDraft, ReviewsApprovalDecision, CollateralAmendmentStatus } from './reviews-approval-types';

// Pure helpers for review.reviewsApproval (docs/218-reviews-and-approval.md).

const NO_CLIENT_RESPONSE = { clientResponse: '', clientRemarks: '', clientRespondedAt: null, clientRespondedBy: null } as const;

export function createInitialReviewsApproval(): ReviewsApprovalDraft {
  return { decision: '', remarks: '', decidedAt: null, decidedBy: null, ...NO_CLIENT_RESPONSE, collateralAmendments: [], approvalLetter: createLegalDoc('approval-letter'), revisions: [], sampleData: false };
}

export function hydrateReviewsApproval(value: Partial<ReviewsApprovalDraft> | null | undefined): ReviewsApprovalDraft {
  const initial = createInitialReviewsApproval();
  const stored = Object.fromEntries(Object.entries(value ?? {}).filter(([key]) => key in initial)) as Partial<ReviewsApprovalDraft>;
  return {
    ...initial,
    ...stored,
    collateralAmendments: Array.isArray(stored.collateralAmendments) ? stored.collateralAmendments : [],
    approvalLetter: hydrateLetter(stored.approvalLetter) ?? initial.approvalLetter,
    revisions: Array.isArray(stored.revisions) ? stored.revisions : [],
  };
}

/** A letter "Generated" under the old flow (before 2026-12-04) reads as Ready again. */
function hydrateLetter(letter: LegalDocDraft | undefined): LegalDocDraft | null {
  if (letter?.key !== 'approval-letter') return null;
  return letter.status === 'generated' ? { ...letter, status: 'requested', fields: {}, generatedAt: null } : letter;
}

/** For Signing — the letter goes to the client with the fields as they stand now (kept, so a
 * later download is the letter that was sent). */
export function sendLetterForSigning(letter: LegalDocDraft, fields: Record<string, string>, now: string): LegalDocDraft {
  return letter.status === 'requested' ? { ...letter, status: 'for-signing', fields, generatedAt: now, updatedAt: now } : letter;
}

export const APPROVAL_LETTER_STATUS_COPY: Record<LegalDocStatus, { label: string; tone: SemanticTone }> = {
  requested: { label: 'Ready', tone: 'info' },
  generated: { label: 'Ready', tone: 'info' },
  'for-signing': { label: 'For Signing', tone: 'warning' },
  signed: { label: 'Signed', tone: 'success' },
};

/** Revise Credit Approval (2026-12-04): the step starts over for the next round — the letter and
 * the decision cleared, the round kept in `revisions`; additional collateral stays. */
export function restartForRevision(draft: ReviewsApprovalDraft, reason: string, now: string, by: string | null): ReviewsApprovalDraft {
  return {
    ...draft,
    decision: '',
    remarks: '',
    decidedAt: null,
    decidedBy: null,
    ...NO_CLIENT_RESPONSE,
    approvalLetter: createLegalDoc('approval-letter'),
    revisions: [...draft.revisions, { reason, requestedAt: now, requestedBy: by }],
  };
}

/** The client signed the Approval Letter (CONFORME) and the copy is uploaded. */
export const letterSigned = (draft: ReviewsApprovalDraft) => draft.approvalLetter.status === 'signed';

export const REVIEWS_APPROVAL_DECISION_COPY: Record<Exclude<ReviewsApprovalDecision, ''>, { label: string; tone: SemanticTone }> = {
  'proceed-legal': { label: 'Proceeded to Legal', tone: 'success' },
  'revise-credit-approval': { label: 'Credit Approval for Revision', tone: 'warning' },
  'amendment-rejected': { label: 'Amendment Rejected', tone: 'error' },
};

/** Additional collateral still waiting on the client. */
export const pendingAmendments = (draft: ReviewsApprovalDraft) => draft.collateralAmendments.filter((item) => item.status === 'pending');

/** Proceed to Legal — the signed Approval Letter uploaded and the client accepted (2026-12-04);
 * collateral amendments are optional. */
export const canProceedToLegal = (draft: ReviewsApprovalDraft) => letterSigned(draft) && draft.clientResponse === 'accepted';

/** The step is decided (Proceed to Legal / Amendment Rejected) — nothing more to record. */
export const isSettled = (draft: ReviewsApprovalDraft) => draft.decision === 'proceed-legal' || draft.decision === 'amendment-rejected';

/** The client's response can be recorded, changed or cleared until the step is decided. */
export const canRespond = (draft: ReviewsApprovalDraft) => !isSettled(draft);

export const CLIENT_RESPONSE_COPY: Record<Exclude<ClientResponse, ''>, { label: string; tone: SemanticTone }> = {
  accepted: { label: 'Accepted', tone: 'success' },
  deferred: { label: 'Deferred', tone: 'warning' },
  declined: { label: 'Declined', tone: 'error' },
};

export const AMENDMENT_STATUS_COPY: Record<CollateralAmendmentStatus, { label: string; tone: SemanticTone }> = {
  pending: { label: 'For Client Agreement', tone: 'warning' },
  agreed: { label: 'Agreed', tone: 'success' },
  rejected: { label: 'Amendment Rejected', tone: 'error' },
};
