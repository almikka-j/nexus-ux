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

/** A file the presenter attaches to the presentation (Attach Additional Files, 2026-11-26). */
export type PresentationAttachment = {
  id: string;
  /** The name the presenter gives the document (e.g. Presentation Deck); older files may lack it. */
  documentName?: string;
  fileName: string; fileData: string; uploadedAt: string; uploadedBy: string | null };

/** The presenter's decision (2026-11-26): Proceed (to Legal), or take it to CRECOM / EXECOM —
 * their attendees are added to the vote and the presentation waits for their votes. */
export type PresentationDecision = '' | 'proceed' | 'proceed-crecom' | 'proceed-execom';
export type PresentationEscalation = { committee: 'crecom' | 'execom'; attendees: string[]; at: string; by: string | null };

export type PresentationDraft = {
  file: PresentationFile | null;
  /** HTML (RichTextField). */
  minutes: string;
  directives: string;
  attendees: Record<Committee, PresentationAttendee[]>;
  decision: PresentationDecision;
  decidedAt: string | null;
  decidedBy: string | null;
  /** Every Proceed to CRECOM / EXECOM, oldest first. */
  escalations: PresentationEscalation[];
  /** Additional files attached by the presenter; approvers view them. */
  attachments: PresentationAttachment[];
  sampleData: boolean;
  /** 2 = a sample without votes (older samples had sample votes — reset on load). */
  sampleVersion: number;
};

// No "Mark as presented" step (2026-11-26): once the Credit Approval is approved it is For Approval.
export type PresentationStatus = 'not-ready' | 'for-approval';
