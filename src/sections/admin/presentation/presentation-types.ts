// Presentation (Application → Presentation) — docs/215-presentation.md and
// docs/superpowers/specs/2026-11-26-presentation-design.md. After the Credit
// Approval is approved, the loan is presented to the committee named as its
// Required Approval Authority; that committee's present attendees vote.
// There is no outcome rule yet (2026-11-26): votes are recorded, never
// turned into an overall Approved / Declined.

export type Committee = 'smt' | 'crecom' | 'execom';

export type AttendeeAvailability = '' | 'present' | 'absent';
export type AttendeeVote = '' | 'approved' | 'declined';

export type PresentationAttendee = {
  id: string;
  /** A role / position (the default roster) or the name the manager typed. */
  role: string;
  availability: AttendeeAvailability;
  vote: AttendeeVote;
  remarks: string;
  updatedAt: string | null;
  /** Added by the manager (removable); the default roster is not. */
  added?: boolean;
};

export type PresentationFile = { fileName: string; fileData: string; uploadedAt: string; uploadedBy: string | null };

export type PresentationDraft = {
  file: PresentationFile | null;
  /** HTML (RichTextField). */
  minutes: string;
  directives: string;
  attendees: Record<Committee, PresentationAttendee[]>;
  presentedAt: string | null;
  sampleData: boolean;
  /** 2 = a sample that is not marked presented (older samples were — reset on load). */
  sampleVersion: number;
};

export type PresentationStatus = 'not-ready' | 'preparing' | 'for-approval';
