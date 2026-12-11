// Presentation (Application → Presentation) — docs/215-presentation.md and
// docs/superpowers/specs/2026-11-26-presentation-design.md. After the Credit
// Approval is approved, the loan is presented to the committee named as its
// Required Approval Authority; that committee's present attendees vote.
// There is no outcome rule yet (2026-11-26): votes are recorded, never
// turned into an overall Approved / Declined.

export type Committee = 'smt' | 'crecom' | 'execom';

export type AttendeeAvailability = '' | 'present' | 'absent';
// Deferred added 2026-11-26 (Approved / Declined / Deferred).
export type AttendeeVote = '' | 'approved' | 'declined' | 'deferred';

export type PresentationAttendee = {
  id: string;
  /** The attendee's name (blank on the default roster until known). */
  name?: string;
  /** The position (e.g. Credit Head). */
  role: string;
  availability: AttendeeAvailability;
  vote: AttendeeVote;
  remarks: string;
  updatedAt: string | null;
  /** Added by the manager (removable); the default roster is not. */
  added?: boolean;
};

export type PresentationFile = { fileName: string; fileData: string; uploadedAt: string; uploadedBy: string | null };

/** The result (2026-12-10), recorded by the Admin / AO on Minutes & Directives once the vote is in
 * and the Legal Notes are submitted: Approved (→ Reviews and Approval, the Approval Letter fills in
 * there), Disapproved (the application stops; Negative List) or Deferred (then one of the
 * `PresentationDeferAction`s). */
export type PresentationDecision = '' | 'approved' | 'disapproved' | 'deferred';
/** After Deferred: back to the Requirement Checklist or the Credit Approval (the Presentation
 * starts over — the round kept in `rounds`), or the Negative List (ends). */
export type PresentationDeferAction = '' | 'requirement-checklist' | 'credit-approval' | 'negative-list';
/** The Presentation's stages, one screen (2026-12-10): set the attendees → Proceed → the vote
 * (moves on by itself once the last attendee votes) → Legal Notes (Submit) → Minutes & Directives
 * and the Result → decided. */
export type PresentationStage = 'attendees' | 'voting' | 'legal-notes' | 'result' | 'decided';
/** The floating settings' process views (2026-12-10) — one per process, the whole page in each:
 * Admin (default, read-only) · Attendees (add / remove, Proceed) · Voting (Your Vote) · Legal
 * Notes (write, Submit) · Minutes & Directives (write, then the Result). */
export type PresentationProcessView = 'admin' | 'attendees' | 'voting' | 'legal' | 'minutes';
/** A round sent back by Defer (Requirement Checklist / Credit Approval), kept when the
 * Presentation starts over. */
export type PresentationRound = {
  attendees: Record<Committee, PresentationAttendee[]>;
  minutes: string;
  directives: string;
  legalNotes: string;
  remarks: string;
  deferAction: PresentationDeferAction;
  decidedAt: string | null;
  decidedBy: string | null;
};

export type PresentationDraft = {
  file: PresentationFile | null;
  /** HTML (RichTextField). */
  minutes: string;
  directives: string;
  attendees: Record<Committee, PresentationAttendee[]>;
  decision: PresentationDecision;
  decidedAt: string | null;
  decidedBy: string | null;
  /** The reason for Disapproved / Deferred (required). */
  remarks: string;
  /** After Deferred (2026-12-10). */
  deferAction: PresentationDeferAction;
  /** Proceed — the attendees are set and the vote opens (2026-12-10). */
  sentToVoteAt: string | null;
  sentToVoteBy: string | null;
  /** HTML (RichTextField) — notes for the legal team (2026-12-02). */
  legalNotes: string;
  /** Submit — the Legal Notes are in; Minutes & Directives and the Result open (2026-12-10). */
  legalNotesSubmittedAt: string | null;
  legalNotesSubmittedBy: string | null;
  /** Rounds sent back by Defer, oldest first. */
  rounds: PresentationRound[];
  sampleData: boolean;
  /** 2 = a sample without votes (older samples had sample votes — reset on load). */
  sampleVersion: number;
};

// No "Mark as presented" step (2026-11-26): once the Credit Approval is approved it is For Approval.
export type PresentationStatus = 'not-ready' | 'for-approval';
