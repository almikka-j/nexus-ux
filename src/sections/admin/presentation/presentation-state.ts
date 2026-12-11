import type { CreditApprovalStatus } from '../credit-approval/credit-approval-types';
import type { Committee, PresentationDraft, PresentationStage, PresentationStatus, PresentationAttendee } from './presentation-types';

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
  return {
    file: null,
    minutes: '',
    directives: '',
    attendees: defaultAttendees(),
    decision: '',
    decidedAt: null,
    decidedBy: null,
    remarks: '',
    deferAction: '',
    sentToVoteAt: null,
    sentToVoteBy: null,
    legalNotes: '',
    legalNotesSubmittedAt: null,
    legalNotesSubmittedBy: null,
    rounds: [],
    sampleData: false,
    sampleVersion: 0,
  };
}

/** The current sample version — a sample has no votes (2026-11-26). */
export const SAMPLE_VERSION = 2;

export function hydratePresentation(value: Partial<PresentationDraft> | null | undefined): PresentationDraft {
  const initial = createInitialPresentation();
  const raw = (value ?? {}) as Partial<PresentationDraft> & { decision?: string };
  const stored = Object.fromEntries(Object.entries(raw).filter(([key]) => key in initial)) as Partial<PresentationDraft>;
  const attendees = { ...initial.attendees };
  COMMITTEE_KEYS.forEach((committee) => {
    const list = stored.attendees?.[committee];
    // A stored default attendee without a name gets its prototype name.
    if (Array.isArray(list))
      attendees[committee] = list.map((attendee) => (attendee.name || attendee.added ? attendee : { ...attendee, name: DEFAULT_NAMES[attendee.role] ?? '' }));
  });
  // The decisions before the staged flow (2026-12-10): Proceed to Reviews and Approval → Approved,
  // Decline → Disapproved; Proceed to CRECOM / EXECOM (removed) → no decision.
  const legacy = raw.decision as string | undefined;
  const decision = legacy === 'proceed' ? 'approved' : legacy === 'declined' ? 'disapproved' : legacy === 'approved' || legacy === 'disapproved' || legacy === 'deferred' ? legacy : '';
  const draft: PresentationDraft = {
    ...initial,
    ...stored,
    attendees,
    decision,
    rounds: Array.isArray(stored.rounds) ? stored.rounds : [],
  };
  if (legacy && !decision) Object.assign(draft, { decidedAt: null, decidedBy: null, remarks: '' });
  // Votes (or a result) from before the staged flow: it was already sent to the vote; a result
  // means the Legal Notes were in too.
  const votes = presentVoters(draft).map(({ attendee }) => attendee.updatedAt).filter((at): at is string => !!at).sort();
  if (!draft.sentToVoteAt && (votes.length || draft.decision)) draft.sentToVoteAt = votes[0] ?? draft.decidedAt ?? new Date().toISOString();
  if (!draft.legalNotesSubmittedAt && draft.decision) draft.legalNotesSubmittedAt = draft.decidedAt;
  // An older sample carried sample votes: load it back without them.
  if (draft.sampleData && draft.sampleVersion !== SAMPLE_VERSION) {
    COMMITTEE_KEYS.forEach((committee) => {
      draft.attendees[committee] = draft.attendees[committee].map((attendee) => ({ ...attendee, vote: '', remarks: '', updatedAt: null }));
    });
    return { ...draft, sentToVoteAt: draft.decision ? draft.sentToVoteAt : null, sampleVersion: SAMPLE_VERSION };
  }
  return draft;
}

/** Always open — For Approval (2026-11-26): the Presentation and its vote no longer wait
 * for the Credit Approval (the prototype shows both screens with data at any time). */
export function presentationStatus(_draft: PresentationDraft, _creditApproval: CreditApprovalStatus): PresentationStatus {
  return 'for-approval';
}

/** Every attendee, with their committee — all of them vote (2026-11-26: no Availability any more). */
export function presentVoters(draft: Pick<PresentationDraft, 'attendees'>) {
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

/** Who can be selected to attend when the presentation proceeds to CRECOM / EXECOM — prototype
 * names until the business gives the real rosters (like DEFAULT_ROSTER). */
export const COMMITTEE_MEMBERS: Record<'crecom' | 'execom', { name: string; position: string }[]> = {
  crecom: [
    { name: 'Jaime Reyes', position: 'Credit Head' },
    { name: 'Ana Dizon', position: 'AMD Head' },
    { name: 'Roberto Lim', position: 'General Manager' },
    { name: 'Miguel Torres', position: 'Risk Management Head' },
    { name: 'Grace Villanueva', position: 'Finance Head' },
  ],
  execom: [
    { name: 'Roberto Lim', position: 'General Manager' },
    { name: 'Carmela Santos', position: 'Legal Head' },
    { name: 'Antonio Cruz', position: 'President & COO' },
    { name: 'Teresa Gomez', position: 'Chief Finance Officer' },
  ],
};

/** Everyone who can be suggested in Add Attendee (2026-12-02): the default roster and the
 * CRECOM / EXECOM members, once each — prototype names until the business gives the real list. */
export const PEOPLE_DIRECTORY: { name: string; position: string }[] = [
  ...Object.entries(DEFAULT_NAMES).map(([position, name]) => ({ name, position })),
  ...COMMITTEE_MEMBERS.crecom,
  ...COMMITTEE_MEMBERS.execom,
].filter((person, index, all) => all.findIndex((other) => other.name === person.name) === index);

/** Disapproved and Deferred need a reason. */
export const canDecline = (remarks: string) => remarks.trim().length > 0;

/** Every attendee has voted — the presenter can Proceed (2026-11-26). */
export function allVoted(draft: PresentationDraft) {
  const voters = presentVoters(draft);
  return voters.length > 0 && voters.every(({ attendee }) => !!attendee.vote);
}

const hasText = (html: string) => html.replace(/<[^>]*>/g, '').trim().length > 0;

/** Where the Presentation stands (2026-12-10) — one screen, the cards open in turn: the attendees
 * (until Proceed) → the vote (until the last attendee votes) → the Legal Notes (until Submit) →
 * Minutes & Directives and the Result (until decided; a Deferred one until its next step is
 * picked) → decided. */
export function presentationStage(draft: PresentationDraft): PresentationStage {
  if (draft.decision && (draft.decision !== 'deferred' || draft.deferAction)) return 'decided';
  if (!draft.sentToVoteAt) return 'attendees';
  if (!allVoted(draft)) return 'voting';
  if (!draft.legalNotesSubmittedAt) return 'legal-notes';
  return 'result';
}

/** Proceed — at least one attendee, not yet sent. */
export const canSendToVote = (draft: PresentationDraft) => !draft.sentToVoteAt && presentVoters(draft).length > 0;

/** Votes are cast (and can be changed) once the vote is open, until the result is recorded. */
export const votingOpen = (draft: PresentationDraft) => !!draft.sentToVoteAt && !draft.decision;

/** Submit the Legal Notes — every attendee voted and something is written. */
export const canSubmitLegalNotes = (draft: PresentationDraft) => presentationStage(draft) === 'legal-notes' && hasText(draft.legalNotes);

/** The Presentation starts over after Defer → Requirement Checklist / Credit Approval: the same
 * attendees with their votes cleared, the round kept in `rounds`. */
export function restartPresentation(draft: PresentationDraft, deferAction: 'requirement-checklist' | 'credit-approval', now: string, by: string | null): PresentationDraft {
  const initial = createInitialPresentation();
  const cleared = Object.fromEntries(
    COMMITTEE_KEYS.map((committee) => [committee, draft.attendees[committee].map((attendee) => ({ ...attendee, vote: '' as const, remarks: '', updatedAt: null }))])
  ) as PresentationDraft['attendees'];
  return {
    ...initial,
    attendees: cleared,
    rounds: [
      ...draft.rounds,
      { attendees: draft.attendees, minutes: draft.minutes, directives: draft.directives, legalNotes: draft.legalNotes, remarks: draft.remarks, deferAction, decidedAt: now, decidedBy: by },
    ],
    sampleData: draft.sampleData,
    sampleVersion: draft.sampleVersion,
  };
}
