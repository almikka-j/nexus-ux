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

export const newAttendeeId = () =>
  typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : `att-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

export function createAttendee(role: string, added = false): PresentationAttendee {
  return { id: newAttendeeId(), role, availability: '', vote: '', remarks: '', updatedAt: null, ...(added && { added: true }) };
}

const defaultAttendees = (): Record<Committee, PresentationAttendee[]> => ({
  smt: DEFAULT_ROSTER.smt.map((role) => createAttendee(role)),
  crecom: DEFAULT_ROSTER.crecom.map((role) => createAttendee(role)),
  execom: DEFAULT_ROSTER.execom.map((role) => createAttendee(role)),
});

export function createInitialPresentation(): PresentationDraft {
  return { file: null, minutes: '', directives: '', attendees: defaultAttendees(), sampleData: false, sampleVersion: 0 };
}

/** The current sample version — a sample has no votes (2026-11-26). */
export const SAMPLE_VERSION = 2;

export function hydratePresentation(value: Partial<PresentationDraft> | null | undefined): PresentationDraft {
  const initial = createInitialPresentation();
  const stored = Object.fromEntries(Object.entries(value ?? {}).filter(([key]) => key in initial)) as Partial<PresentationDraft>;
  const attendees = { ...initial.attendees };
  COMMITTEE_KEYS.forEach((committee) => {
    const list = stored.attendees?.[committee];
    if (Array.isArray(list)) attendees[committee] = list;
  });
  const draft = { ...initial, ...stored, attendees };
  // An older sample carried sample votes: load it back without them.
  if (draft.sampleData && draft.sampleVersion !== SAMPLE_VERSION) {
    COMMITTEE_KEYS.forEach((committee) => {
      draft.attendees[committee] = draft.attendees[committee].map((attendee) => ({ ...attendee, vote: '', remarks: '', updatedAt: null }));
    });
    return { ...draft, sampleVersion: SAMPLE_VERSION };
  }
  return draft;
}

/** Open — For Approval — once the Credit Approval is approved (with or without conditions); no separate "presented" step. */
export function presentationStatus(_draft: PresentationDraft, creditApproval: CreditApprovalStatus): PresentationStatus {
  return creditApproval === 'approved' || creditApproval === 'approved-with-conditions' ? 'for-approval' : 'not-ready';
}

/** "Approved n/m" — the required committee's Present attendees (m) and how many of them approved (n). */
export function approvedCount(draft: PresentationDraft, committee: Committee | '') {
  if (!committee) return { approved: 0, present: 0 };
  const present = draft.attendees[committee].filter((attendee) => attendee.availability === 'present');
  return { approved: present.filter((attendee) => attendee.vote === 'approved').length, present: present.length };
}
