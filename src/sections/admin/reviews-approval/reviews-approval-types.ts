import type { LegalDocDraft } from '../legal/legal-types';
import type { AddressParts } from '../application-profile/application-profile';

// Reviews and Approval (docs/218-reviews-and-approval.md, 2026-12-03): collateral the committee
// asks to add (an amendment the client agrees to or not) and the Approval Letter — made by the
// shared generator (the Legal page's Generate → For Signing → Signed).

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

/** The step's decision (2026-12-03): Proceed to Legal, Revise Credit Approval (back to the
 * officer, re-approved in Report Approvals), or Amendment Rejected (the client would not add the
 * collateral). */
export type ReviewsApprovalDecision = '' | 'proceed-legal' | 'revise-credit-approval' | 'amendment-rejected';

export type ReviewsApprovalDraft = {
  decision: ReviewsApprovalDecision;
  /** The reason (Revise Credit Approval / Amendment Rejected). */
  remarks: string;
  decidedAt: string | null;
  decidedBy: string | null;
  collateralAmendments: CollateralAmendment[];
  /** key 'approval-letter' — the same document draft the Legal page keeps per legal document. */
  approvalLetter: LegalDocDraft;
  sampleData: boolean;
};
