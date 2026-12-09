import { securityHtml } from './approval-letter-fields';
import { memoVoters, memorandumOpen, reviewsApprovalStage } from './reviews-approval-state';

import { EMPTY_ADDRESS, composeAddress, type AddressParts } from '../application-profile/application-profile';

import type { MemorandumFields, ApprovalMemorandum, CollateralAmendment, ReviewsApprovalDraft } from './reviews-approval-types';

// Fill with Sample Data (docs/218-reviews-and-approval.md, 2026-12-10): fills whatever form is open
// **where the step stands — it never starts the step over**: the Memorandum Approval's form while it
// is a draft (the client Deferred), the additional collateral once the memo is approved (five: three
// Real Estate with their location in parts, one Chattel, one Machineries). With sample data on, a
// blank Approval Letter field reads a sample value. The decisions are left to make.

const SAMPLE_AMENDMENTS: { type: string; refNo: string; marketValue: string; parts?: AddressParts; hoursAgo: number }[] = [
  { type: 'Real Estate', refNo: 'TCT-2024-01277', marketValue: '850000', parts: { street: 'Lot 9 Block 4, Rizal Street', barangay: 'Barangay Poblacion', city: 'Makati', province: 'Metro Manila', zip: '1200' }, hoursAgo: 30 },
  { type: 'Real Estate', refNo: 'TCT-2023-08841', marketValue: '1250000', parts: { street: 'Lot 3 Block 12, Mabini Street', barangay: 'Barangay Holy Spirit', city: 'Quezon City', province: 'Metro Manila', zip: '1121' }, hoursAgo: 29 },
  { type: 'Real Estate', refNo: 'TCT-2022-11502', marketValue: '640000', parts: { street: 'Lot 15, Acacia Road', barangay: 'Barangay Lahug', city: 'Cebu City', province: 'Cebu', zip: '6000' }, hoursAgo: 28 },
  { type: 'Chattel', refNo: 'PLT-NDQ-7431', marketValue: '520000', hoursAgo: 27 },
  { type: 'Machineries', refNo: 'SN-KMT-PC200-55821', marketValue: '1800000', hoursAgo: 26 },
];

/** The memo's sample (Fill with Sample Data while the memo is a draft). */
export const sampleMemoFields = (officer: string | null, today: string): MemorandumFields => ({
  memoTo: 'Credit Committee and Executive Committee',
  memoFrom: officer ?? 'Account Officer',
  date: today,
  subject: 'Request for amendment — additional collateral on the approved loan',
  background:
    '<p>The loan was approved by the committee at the Presentation and the Approval Letter was read to the client by phone. The client deferred: they asked to amend the terms before signing.</p>',
  request:
    '<p>The client asks for a higher loan amount against additional collateral — three real estate properties, one vehicle and one unit of heavy equipment (listed in Collateral Amendments once approved).</p>',
  recommendation:
    '<p>Recommend approval. The additional collateral covers the requested increase at the policy loan-to-value; the properties are to be appraised before the Credit Approval is revised.</p>',
  preparedBy: officer ?? 'Account Officer',
  endorsedBy: 'Jaime Reyes — Credit Head',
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
          remarks: declines ? 'The added collateral should be appraised first before any increase is considered.' : '',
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

function sampleAmendments(officer: string | null): CollateralAmendment[] {
  const now = Date.now();
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 60 * 60 * 1000).toISOString();
  return SAMPLE_AMENDMENTS.map((item, index) => {
    const parts = item.parts ?? EMPTY_ADDRESS;
    return {
      id: `sample-amendment-${index + 1}`,
      type: item.type,
      refNo: item.refNo,
      marketValue: item.marketValue,
      location: composeAddress(parts),
      locationParts: parts,
      status: 'pending',
      remarks: '',
      addedAt: at(item.hoursAgo),
      addedBy: officer,
      decidedAt: null,
    };
  });
}

/** Fill with Sample Data — the open form filled, the step's progress kept. */
export function fillReviewsApprovalSampleInPlace(draft: ReviewsApprovalDraft, officer: string | null): ReviewsApprovalDraft {
  const stage = reviewsApprovalStage(draft);
  const memoDraft = memorandumOpen(draft) && !draft.memorandum.submittedAt && stage === 'memorandum';
  const memorandum = memoDraft ? { ...draft.memorandum, ...sampleMemoFields(officer, new Date().toISOString().slice(0, 10)) } : draft.memorandum;
  // The sample collateral joins any already added (each sample once).
  const known = new Set(draft.collateralAmendments.map((item) => item.id));
  const collateralAmendments =
    stage === 'memo-approved' ? [...draft.collateralAmendments, ...sampleAmendments(officer).filter((item) => !known.has(item.id))] : draft.collateralAmendments;
  // While the memo is out for the vote: the vote is filled — Disapproved (2026-12-10), to try Retain
  // Credit Approval / Approved Account Not Availed; Fill with Sample Votes gives Approved.
  const voted = draft.memorandum.submittedAt && stage === 'memorandum' ? buildSampleMemoVotes(memorandum, 'disapproved') : memorandum;
  return { ...draft, memorandum: voted, collateralAmendments, sampleData: true };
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
