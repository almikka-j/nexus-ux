import type { LegalDocDraft } from '../legal/legal-types';
import type { Committee, PresentationAttendee } from '../presentation/presentation-types';
import type { AddressParts } from '../application-profile/application-profile';

// Reviews and Approval (docs/218-reviews-and-approval.md): collateral the committee asks to add (an
// amendment the client agrees to or not) and the Approval Letter — downloaded for the call with the
// client, then For Signing → Signed (2026-12-04; no longer generated in a modal).

/** To Endorse → Agreed (Endorse to Appraisal / Proceed to Legal — joins the Offered Collateral).
 * Rejected only on drafts stored under the old Amendment Rejected decision. */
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

/** The client's decision on the Approval Letter (2026-12-10): Accepted (→ Legal), Deferred (the
 * client asks for an amendment → the Memorandum Approval) or Declined (→ the Negative List; the
 * application ends). */
export type ClientResponse = '' | 'accepted' | 'deferred' | 'declined';

/** The step's outcome (2026-12-10): Proceeded to Legal, Approved – Not Availed (the client
 * did not take the loan), or Declined by the client (the Negative List). Endorse to Appraisal and
 * Retain Credit Approval are not outcomes: they start a new round. */
export type ReviewsApprovalDecision = '' | 'proceed-legal' | 'not-availed' | 'declined';

/** The Memorandum Approval's form (2026-12-10, PGFC's memo) — written by the officer on Reviews and
 * Approval; Background / Request / Recommendation are HTML (RichTextField). */
export type MemorandumFields = {
  memoTo: string;
  memoFrom: string;
  /** yyyy-mm-dd */
  date: string;
  subject: string;
  background: string;
  request: string;
  recommendation: string;
  preparedBy: string;
  endorsedBy: string;
};

/** The memo and its vote: once endorsed, everyone who voted on the Presentation votes on it
 * (Request → Report Approvals → Memorandum Approval). */
export type ApprovalMemorandum = MemorandumFields & {
  submittedAt: string | null;
  submittedBy: string | null;
  attendees: Record<Committee, PresentationAttendee[]>;
};

/** A round that sent the application back (kept when the step starts over): Endorse to Appraisal
 * after an approved memo (2026-12-10), or the older Revise Credit Approval (2026-12-04). */
export type CreditApprovalRevision = {
  reason: string;
  requestedAt: string;
  requestedBy: string | null;
  /** 2026-12-10: the approved memo sends it back to the Requirement Checklist or the Credit Approval
   * (`endorsed-appraisal` / `revise-credit-approval` — older rounds). */
  kind?: 'requirement-checklist' | 'credit-approval' | 'endorsed-appraisal' | 'revise-credit-approval';
  /** The approved memo behind the round. */
  memorandum?: ApprovalMemorandum;
};

/** Retain Credit Approval (2026-12-10) — the memo was disapproved; the client is asked again on
 * the letter as first approved. */
export type CreditApprovalRetention = { at: string; by: string | null; memorandum: ApprovalMemorandum | null };

export type ReviewsApprovalDraft = {
  decision: ReviewsApprovalDecision;
  /** The reason (Approved – Not Availed / the client's Decline). */
  remarks: string;
  decidedAt: string | null;
  decidedBy: string | null;
  clientResponse: ClientResponse;
  /** The reason (Defer / Decline). */
  clientRemarks: string;
  clientRespondedAt: string | null;
  clientRespondedBy: string | null;
  /** The Memorandum Approval (the client Deferred → written here → endorsed → voted). */
  memorandum: ApprovalMemorandum;
  collateralAmendments: CollateralAmendment[];
  /** key 'approval-letter' (2026-12-04): Ready ('requested' — downloaded as it stands) → For
   * Signing (the letter as sent is kept in `fields`) → Signed (the uploaded copy). No Generate. */
  approvalLetter: LegalDocDraft;
  /** Every round sent back (Endorse to Appraisal / Revise Credit Approval), oldest first. */
  revisions: CreditApprovalRevision[];
  /** Every Retain Credit Approval, oldest first. */
  retentions: CreditApprovalRetention[];
  sampleData: boolean;
};
