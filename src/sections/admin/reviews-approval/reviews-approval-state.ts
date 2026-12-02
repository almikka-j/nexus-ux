import { createLegalDoc } from '../legal/legal-state';

import type { SemanticTone } from 'src/components/admin-ui';

import type { ReviewsApprovalDraft, ReviewsApprovalDecision, CollateralAmendmentStatus } from './reviews-approval-types';

// Pure helpers for review.reviewsApproval (docs/218-reviews-and-approval.md).

export function createInitialReviewsApproval(): ReviewsApprovalDraft {
  return { decision: '', remarks: '', decidedAt: null, decidedBy: null, collateralAmendments: [], approvalLetter: createLegalDoc('approval-letter'), sampleData: false };
}

export function hydrateReviewsApproval(value: Partial<ReviewsApprovalDraft> | null | undefined): ReviewsApprovalDraft {
  const initial = createInitialReviewsApproval();
  const stored = Object.fromEntries(Object.entries(value ?? {}).filter(([key]) => key in initial)) as Partial<ReviewsApprovalDraft>;
  return {
    ...initial,
    ...stored,
    collateralAmendments: Array.isArray(stored.collateralAmendments) ? stored.collateralAmendments : [],
    approvalLetter: stored.approvalLetter?.key === 'approval-letter' ? stored.approvalLetter : initial.approvalLetter,
  };
}

/** The Approval Letter is generated (any step after Requested). */
export const letterReady = (draft: ReviewsApprovalDraft) => draft.approvalLetter.status !== 'requested';

export const REVIEWS_APPROVAL_DECISION_COPY: Record<Exclude<ReviewsApprovalDecision, ''>, { label: string; tone: SemanticTone }> = {
  'proceed-legal': { label: 'Proceeded to Legal', tone: 'success' },
  'revise-credit-approval': { label: 'Credit Approval for Revision', tone: 'warning' },
  'amendment-rejected': { label: 'Amendment Rejected', tone: 'error' },
};

/** Additional collateral still waiting on the client. */
export const pendingAmendments = (draft: ReviewsApprovalDraft) => draft.collateralAmendments.filter((item) => item.status === 'pending');

/** Proceed to Legal — once the Approval Letter is generated (the Inform Borrower card was removed,
 * 2026-12-03; collateral amendments are optional). */
export const canProceedToLegal = (draft: ReviewsApprovalDraft) => letterReady(draft);

export const AMENDMENT_STATUS_COPY: Record<CollateralAmendmentStatus, { label: string; tone: SemanticTone }> = {
  pending: { label: 'For Client Agreement', tone: 'warning' },
  agreed: { label: 'Agreed', tone: 'success' },
  rejected: { label: 'Amendment Rejected', tone: 'error' },
};

/** The Offered Collateral as one line for the Approval Letter — "Real Estate — TCT-… — Makati; …". */
export const collateralLine = (items: { type: string; refNo: string; location: string }[]) =>
  items
    .map((item) => [item.type, item.refNo, item.location].filter((part) => part.trim()).join(' — '))
    .filter(Boolean)
    .join('; ');
