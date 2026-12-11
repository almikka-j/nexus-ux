import { securityHtml } from './approval-letter-fields';
import { COMMITTEE_MEMBERS, createAttendee } from '../presentation/presentation-state';
import { memoVoters, memorandumOpen, memoAttendeesFrom, reviewsApprovalStage } from './reviews-approval-state';

import type { PresentationDraft } from '../presentation/presentation-types';
import type { MemorandumFields, ApprovalMemorandum, ReviewsApprovalDraft } from './reviews-approval-types';

// Fill with Sample Data (docs/218-reviews-and-approval.md, 2026-12-10): fills whatever form is open
// **where the step stands — it never starts the step over**: the Memorandum Approval's form while it
// is a draft (the client Deferred), the vote while it is out (no Collateral Amendments since
// 2026-12-10 — the approved memo goes to the Requirement Checklist or the Credit Approval). With sample data on, a
// blank Approval Letter field reads a sample value. The decisions are left to make.

/** The memo's sample (Fill with Sample Data while the memo is a draft). */
export const sampleMemoFields = (officer: string | null, today: string): MemorandumFields => ({
  memoTo: 'Credit Committee (CRECOM), Executive Committee (EXECOM)',
  memoFrom: officer ?? 'Account Officer',
  date: today,
  subject: 'Request for amendment — additional collateral on the approved loan',
  background:
    '<p>The loan was approved by the committee at the Presentation and the Approval Letter was read to the client by phone. The client deferred: they asked to amend the terms before signing.</p>',
  request:
    '<p>The client asks for a higher loan amount against additional collateral — three real estate properties, one vehicle and one unit of heavy equipment (to be added in the Requirement Checklist once approved).</p>',
  recommendation:
    '<p>Recommend approval. The additional collateral covers the requested increase at the policy loan-to-value; the properties are to be appraised before the Credit Approval is revised.</p>',
  preparedBy: officer ?? 'Account Officer',
  endorsedBy: officer ?? 'Account Officer',
});

/** Every memo voter votes. Approved: all approve but the last, who declines. Disapproved: all
 * decline but the first, who approves (2026-12-10 — to try Retain / Not Availed). */
export function buildSampleMemoVotes(memo: ApprovalMemorandum, outcome: 'approved' | 'disapproved' = 'approved'): ApprovalMemorandum {
  const voters = memoVoters(memo);
  const now = Date.now();
  const votes = new Map(
    voters.map(({ attendee }, index) => {
      const odd = voters.length > 1 && (outcome === 'approved' ? index === voters.length - 1 : index === 0);
      const declines = outcome === 'approved' ? odd : !odd;
      return [
        attendee.id,
        {
          vote: declines ? ('declined' as const) : ('approved' as const),
          remarks: declines ? 'The added collateral should be appraised first before any increase is considered.' : 'Supported — the added collateral covers the higher amount.',
          updatedAt: new Date(now - (voters.length - index) * 4 * 60 * 1000).toISOString(),
        },
      ];
    })
  );
  const attendees = Object.fromEntries(
    Object.entries(memo.attendees).map(([committee, list]) => [committee, list.map((attendee) => ({ ...attendee, ...votes.get(attendee.id) }))])
  ) as ApprovalMemorandum['attendees'];
  return { ...memo, attendees };
}

/** Fill with Sample Data — the open form filled, the step's progress kept. */
export function fillReviewsApprovalSampleInPlace(draft: ReviewsApprovalDraft, officer: string | null): ReviewsApprovalDraft {
  const stage = reviewsApprovalStage(draft);
  const memoDraft = memorandumOpen(draft) && !draft.memorandum.submittedAt && stage === 'memorandum';
  const memorandum = memoDraft ? { ...draft.memorandum, ...sampleMemoFields(officer, new Date().toISOString().slice(0, 10)) } : draft.memorandum;
  // While the memo is out for the vote: the vote is filled — Disapproved (2026-12-10), to try Retain
  // Credit Approval / Approved – Not Availed; Fill with Sample Votes gives Approved.
  const voted = draft.memorandum.submittedAt && stage === 'memorandum' ? buildSampleMemoVotes(memorandum, 'disapproved') : memorandum;
  return { ...draft, memorandum: voted, sampleData: true };
}

// With sample data on, a letter field the application can't fill yet (no Credit Approval or
// Appraisal Report) reads a sample value, so the downloaded letter has no blanks.
const SAMPLE_LETTER: Record<string, string> = {
  borrower: 'Juan Dela Cruz',
  address: '123 Sample Street, Barangay Poblacion, Makati, Metro Manila',
  facility: 'Term Loan',
  amount: '₱1,500,000.00',
  term: '36 months',
  security: securityHtml([
    { tct: 'TCT-2026-00001', owner: 'Juan Dela Cruz', location: 'Lot 7, Mabini Street, Quezon City, Metro Manila', lotArea: '250 sq.m.' },
  ]),
  legal_documents: 'Promissory Note, Disclosure Statement, Real Estate Mortgage',
};

export function withSampleLetterFields(fields: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries({ ...SAMPLE_LETTER, ...fields }).map(([key, value]) => [key, value.trim() ? value : (SAMPLE_LETTER[key] ?? value)]));
}

/** The Memorandum Approval admin page's floating settings (2026-12-10): Ongoing Vote / Approved /
 * Declined — a simulation that works whatever the step's state. The client Deferred, the memo filled
 * (blank fields only) and endorsed, the decision cleared; then the votes: Ongoing — only the first
 * voter has voted; Approved / Declined — everyone voted (buildSampleMemoVotes). With nobody on the
 * Presentation's roster, CRECOM's members vote. */
export function simulateMemorandumOutcome(
  draft: ReviewsApprovalDraft,
  presentation: PresentationDraft,
  outcome: 'ongoing' | 'approved' | 'disapproved',
  officer: string | null
): ReviewsApprovalDraft {
  const now = new Date().toISOString();
  const sample = sampleMemoFields(officer, now.slice(0, 10));
  const filled = Object.fromEntries(
    Object.entries(sample).map(([key, value]) => {
      const own = draft.memorandum[key as keyof typeof sample];
      return [key, own && own.replace(/<[^>]*>/g, '').trim() ? own : value];
    })
  ) as MemorandumFields;
  let attendees = memoAttendeesFrom(presentation);
  if (!Object.values(attendees).some((list) => list.length))
    attendees = { ...attendees, crecom: COMMITTEE_MEMBERS.crecom.map((member) => ({ ...createAttendee(member.position, false, member.name), availability: 'present' as const })) };
  const endorsed: ApprovalMemorandum = { ...draft.memorandum, ...filled, submittedAt: draft.memorandum.submittedAt ?? now, submittedBy: draft.memorandum.submittedBy ?? officer, attendees };
  let memorandum = endorsed;
  if (outcome === 'ongoing') {
    const first = memoVoters(endorsed)[0]?.attendee.id;
    const voted = buildSampleMemoVotes(endorsed, 'approved');
    memorandum = {
      ...endorsed,
      attendees: Object.fromEntries(
        Object.entries(voted.attendees).map(([committee, list]) => [committee, list.map((attendee) => (attendee.id === first ? attendee : { ...attendee, vote: '' as const, remarks: '', updatedAt: null }))])
      ) as ApprovalMemorandum['attendees'],
    };
  } else memorandum = buildSampleMemoVotes(endorsed, outcome);
  return {
    ...draft,
    decision: '',
    remarks: '',
    decidedAt: null,
    decidedBy: null,
    clientResponse: 'deferred',
    clientRemarks: '',
    clientRespondedAt: draft.clientResponse === 'deferred' ? draft.clientRespondedAt : now,
    clientRespondedBy: draft.clientResponse === 'deferred' ? draft.clientRespondedBy : officer,
    memorandum,
    sampleData: true,
  };
}
