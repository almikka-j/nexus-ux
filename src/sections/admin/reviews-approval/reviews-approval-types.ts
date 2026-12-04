import type { LegalDocDraft } from '../legal/legal-types';
import type { AddressParts } from '../application-profile/application-profile';

// Reviews and Approval (docs/218-reviews-and-approval.md): collateral the committee asks to add (an
// amendment the client agrees to or not) and the Approval Letter — downloaded for the call with the
// client, then For Signing → Signed (2026-12-04; no longer generated in a modal).

/** For Client Agreement → Agreed (on Proceed to Legal — joins the Offered Collateral) / Rejected
 * (the Amendment Rejected decision). */
export type CollateralAmendmentStatus = 'pending' | 'agreed' | 'rejected';

export type CollateralAmendment = {
  id: string;
  /** The Offered Collateral's fields (Type, TCT / Ref. No., Market Value, Location). */
  type: string;
  refNo: string;
  marketValue: string;
  location: string;
  locationParts?: AddressParts;
  status: CollateralAmendmentStatus;
  /** Why the client did not agree (Amendment Rejected). */
  remarks: string;
  addedAt: string;
  addedBy: string | null;
  decidedAt: string | null;
};

/** The client's response to the Approval Letter (2026-12-04) — its own card: Accept, Defer (on
 * hold; can still change) or Decline. */
export type ClientResponse = '' | 'accepted' | 'deferred' | 'declined';

/** The step's decision: Proceed to Legal (the signed letter and the client accepted), Revise Credit
 * Approval (the Credit Approval is revised and the process loops — Report Approvals, the
 * Presentation, back here), or Amendment Rejected (the client would not add the collateral). */
export type ReviewsApprovalDecision = '' | 'proceed-legal' | 'revise-credit-approval' | 'amendment-rejected';

/** A Revise Credit Approval round (2026-12-04) — kept when the step starts over. */
export type CreditApprovalRevision = { reason: string; requestedAt: string; requestedBy: string | null };

export type ReviewsApprovalDraft = {
  decision: ReviewsApprovalDecision;
  /** The reason (Amendment Rejected). */
  remarks: string;
  decidedAt: string | null;
  decidedBy: string | null;
  clientResponse: ClientResponse;
  /** The reason (Defer / Decline). */
  clientRemarks: string;
  clientRespondedAt: string | null;
  clientRespondedBy: string | null;
  collateralAmendments: CollateralAmendment[];
  /** key 'approval-letter' (2026-12-04): Ready ('requested' — downloaded as it stands) → For
   * Signing (the letter as sent is kept in `fields`) → Signed (the uploaded copy). No Generate. */
  approvalLetter: LegalDocDraft;
  /** Every Revise Credit Approval so far, oldest first. */
  revisions: CreditApprovalRevision[];
  sampleData: boolean;
};
