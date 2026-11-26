import type { CreditApprovalStatus } from '../credit-approval/credit-approval-types';
import type { Committee, PresentationDraft, PresentationStatus, PresentationAttendee } from './presentation-types';

// Pure helpers for review.presentation (AdminContext). No outcome rule:
// nothing here turns votes into an overall decision (2026-11-26).

/** The default attendees (roles from the staging page) — the real roster is pending from the business. */
export const DEFAULT_ROSTER: Record<Committee, string[]> = {
  smt: ['AMD Head', 'General Manager'],
  crecom: ['Credit Head'],
  execom: ['General Manager', 'Legal Head'],
};
const COMMITTEE_KEYS: Committee[] = ['smt', 'crecom', 'execom'];

/** Prototype names for the default positions — replaced by the real roster from the business. */
export const DEFAULT_NAMES: Record<string, string> = {
  'AMD Head': 'Ana Dizon',
  'General Manager': 'Roberto Lim',
  'Credit Head': 'Jaime Reyes',
  'Legal Head': 'Carmela Santos',
};

export const newAttendeeId = () =>
  typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : `att-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

export function createAttendee(role: string, added = false, name = ''): PresentationAttendee {
  return { id: newAttendeeId(), name, role, availability: '', vote: '', remarks: '', updatedAt: null, ...(added && { added: true }) };
}

/** "Name" with the position under it — or just the position while the name is blank. */
export const attendeeName = (attendee: PresentationAttendee) => attendee.name?.trim() || attendee.role;

const defaultAttendees = (): Record<Committee, PresentationAttendee[]> => ({
  smt: DEFAULT_ROSTER.smt.map((role) => createAttendee(role, false, DEFAULT_NAMES[role])),
  crecom: DEFAULT_ROSTER.crecom.map((role) => createAttendee(role, false, DEFAULT_NAMES[role])),
  execom: DEFAULT_ROSTER.execom.map((role) => createAttendee(role, false, DEFAULT_NAMES[role])),
});

export function createInitialPresentation(): PresentationDraft {
  return { file: null, minutes: '', directives: '', attendees: defaultAttendees(), attachments: [], decision: '', decidedAt: null, decidedBy: null, escalations: [], sampleData: false, sampleVersion: 0 };
}

/** The current sample version — a sample has no votes (2026-11-26). */
export const SAMPLE_VERSION = 2;

export function hydratePresentation(value: Partial<PresentationDraft> | null | undefined): PresentationDraft {
  const initial = createInitialPresentation();
  const stored = Object.fromEntries(Object.entries(value ?? {}).filter(([key]) => key in initial)) as Partial<PresentationDraft>;
  const attendees = { ...initial.attendees };
  COMMITTEE_KEYS.forEach((committee) => {
    const list = stored.attendees?.[committee];
    // A stored default attendee without a name gets its prototype name.
    if (Array.isArray(list))
      attendees[committee] = list.map((attendee) => (attendee.name || attendee.added ? attendee : { ...attendee, name: DEFAULT_NAMES[attendee.role] ?? '' }));
  });
  const draft = {
    ...initial,
    ...stored,
    attendees,
    attachments: Array.isArray(stored.attachments) ? stored.attachments : [],
    escalations: Array.isArray(stored.escalations) ? stored.escalations : [],
  };
  // An older sample carried sample votes: load it back without them.
  if (draft.sampleData && draft.sampleVersion !== SAMPLE_VERSION) {
    COMMITTEE_KEYS.forEach((committee) => {
      draft.attendees[committee] = draft.attendees[committee].map((attendee) => ({ ...attendee, vote: '', remarks: '', updatedAt: null }));
    });
    return { ...draft, sampleVersion: SAMPLE_VERSION };
  }
  return draft;
}

/** Always open — For Approval (2026-11-26): the Presentation and its vote no longer wait
 * for the Credit Approval (the prototype shows both screens with data at any time). */
export function presentationStatus(_draft: PresentationDraft, _creditApproval: CreditApprovalStatus): PresentationStatus {
  return 'for-approval';
}

/** Every attendee, with their committee — all of them vote (2026-11-26: no Availability any more). */
export function presentVoters(draft: PresentationDraft) {
  return COMMITTEE_KEYS.flatMap((committee) => draft.attendees[committee].map((attendee) => ({ committee, attendee })));
}

/** The fixed simulated approver of the other approval pages (no per-user login in the prototype). */
export const PRESENTATION_APPROVER = 'Jaime Reyes';

/** The approver's own attendee row — they vote as themselves, no picking (2026-11-26). */
export function approverVoter(draft: PresentationDraft, name: string = PRESENTATION_APPROVER) {
  const key = name.trim().toLowerCase();
  for (const committee of COMMITTEE_KEYS) {
    const attendee = draft.attendees[committee].find((item) => item.name?.trim().toLowerCase() === key);
    if (attendee) return { committee, attendee };
  }
  return null;
}

/** "Approved n/m" — the Present attendees (m) and how many of them approved (n), across committees. */
export function approvedCount(draft: PresentationDraft) {
  const present = presentVoters(draft);
  return { approved: present.filter(({ attendee }) => attendee.vote === 'approved').length, present: present.length };
}

/** Every attendee has voted — the presenter can Proceed (2026-11-26). */
export function allVoted(draft: PresentationDraft) {
  const voters = presentVoters(draft);
  return voters.length > 0 && voters.every(({ attendee }) => !!attendee.vote);
}
