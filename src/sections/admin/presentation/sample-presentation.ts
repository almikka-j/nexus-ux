import type { Committee, PresentationDraft } from './presentation-types';

import { DEFAULT_NAMES, SAMPLE_VERSION } from './presentation-state';

/** Legal Notes for the legal team (2026-12-02). */
const SAMPLE_LEGAL_NOTES =
  "<p>Collateral is a residential lot in the borrower's name — check the TCT for liens and annotations before the Real Estate Mortgage is drafted.</p>" +
  '<ul><li>Spouse to sign the Real Estate Mortgage and the Promissory Note (conjugal property)</li>' +
  "<li>Secretary's Certificate needed for the business account</li>" +
  '<li>Fire insurance on the collateral, endorsed to the lender, before release</li></ul>';

// Fill with Sample Data — minutes, directives, Legal Notes and every attendee's availability (the
// required committee present). It fills the text only and never moves the stage (2026-12-10): the
// officer still Proceeds, Submits the Legal Notes and records the Result. No votes.

export function buildSamplePresentation(prev: PresentationDraft, committees: Committee[], officer: string | null): PresentationDraft {
  // Every attendee gets an availability (the required committee present).
  const attendees = { ...prev.attendees };
  (Object.keys(attendees) as Committee[]).forEach((key) => {
    attendees[key] = prev.attendees[key].map((attendee) => ({
      ...attendee,
      name: attendee.name || DEFAULT_NAMES[attendee.role] || '',
      availability: committees.includes(key) ? ('present' as const) : attendee.availability || ('present' as const),
    }));
  });
  return {
    ...prev,
    sampleData: true,
    sampleVersion: SAMPLE_VERSION,
    minutes:
      prev.minutes ||
      '<p>The account officer presented the borrower profile, the Credit Investigation and Appraisal results, and the Credit Approval recommendation.</p><ul><li>Repayment capacity reviewed against the verified cash flow</li><li>Collateral value and LTV confirmed from the appraisal report</li><li>No adverse bureau findings</li></ul>',
    directives:
      prev.directives ||
      '<ul><li>Annotate the real estate mortgage on the title before release</li><li>Submit the endorsed fire insurance policy</li><li>Review the account after the first six amortizations</li></ul>',
    legalNotes: prev.legalNotes || SAMPLE_LEGAL_NOTES,
    attendees,
  };
}

/** The Legal View's auto-fill (2026-12-10): the vote completed — sent to the vote if it was not,
 * and every attendee who has not voted yet votes Approved (a remark, stamped a minute apart). Votes
 * already cast are kept. */
export function completeVotes(prev: PresentationDraft, officer: string | null): PresentationDraft {
  const keys: Committee[] = ['smt', 'crecom', 'execom'];
  const now = Date.now();
  let index = 0;
  const attendees = { ...prev.attendees };
  keys.forEach((key) => {
    attendees[key] = prev.attendees[key].map((attendee) => {
      if (attendee.vote) return attendee;
      index += 1;
      return {
        ...attendee,
        name: attendee.name || DEFAULT_NAMES[attendee.role] || '',
        availability: 'present' as const,
        vote: 'approved' as const,
        remarks: 'Supported — repayment capacity and collateral cover are adequate.',
        updatedAt: new Date(now - (10 - index) * 60 * 1000).toISOString(),
      };
    });
  });
  return { ...prev, attendees, sentToVoteAt: prev.sentToVoteAt ?? new Date(now - 15 * 60 * 1000).toISOString(), sentToVoteBy: prev.sentToVoteBy ?? officer };
}

/** The process views' auto-fill (2026-12-10): opening a later view finishes the steps before it —
 * `voting` sends it to the vote; `legal-notes` also completes the vote (`completeVotes`); `result`
 * also submits the Legal Notes (the sample notes when none are written). Never after the result. */
export function completeThrough(prev: PresentationDraft, target: 'voting' | 'legal-notes' | 'result', officer: string | null): PresentationDraft {
  if (prev.decision) return prev;
  if (target === 'voting')
    return prev.sentToVoteAt ? prev : { ...prev, sentToVoteAt: new Date().toISOString(), sentToVoteBy: officer };
  const voted = completeVotes(prev, officer);
  if (target === 'legal-notes' || voted.legalNotesSubmittedAt) return voted;
  const written = voted.legalNotes.replace(/<[^>]*>/g, '').trim() ? voted.legalNotes : SAMPLE_LEGAL_NOTES;
  return { ...voted, legalNotes: written, legalNotesSubmittedAt: new Date().toISOString(), legalNotesSubmittedBy: officer };
}

// Fill with Sample Votes — the presentation sample, sent to the vote (2026-12-10), then every
// attendee present and voted (2026-11-26): all approve except the last two — one defers, the last declines,
// each with a remark — so the tables and counts show each result. Votes are stamped a few minutes apart.
export function buildSampleVotes(prev: PresentationDraft, committees: Committee[], officer: string | null): PresentationDraft {
  const base = buildSamplePresentation(prev, committees, officer);
  const keys: Committee[] = ['smt', 'crecom', 'execom'];
  const total = keys.reduce((count, key) => count + base.attendees[key].length, 0);
  let index = 0;
  const attendees = { ...base.attendees };
  keys.forEach((key) => {
    attendees[key] = base.attendees[key].map((attendee) => {
      index += 1;
      const declined = index === total;
      const deferred = index === total - 1;
      return {
        ...attendee,
        availability: 'present' as const,
        vote: declined ? ('declined' as const) : deferred ? ('deferred' as const) : ('approved' as const),
        remarks: declined
          ? 'Declined — existing obligations leave too little room for this amortization.'
          : deferred
            ? 'Defer until the updated ITR and the latest bank statements are submitted.'
            : 'Supported — repayment capacity and collateral cover are adequate.',
        updatedAt: new Date(Date.now() - (total - index) * 5 * 60 * 1000).toISOString(),
      };
    });
  });
  // Every attendee voted: the stage moves on to the Legal Notes — the Result is the Admin / AO's
  // (2026-12-10; no decision recorded here).
  const now = new Date().toISOString();
  return { ...base, attendees, sentToVoteAt: base.sentToVoteAt ?? now, sentToVoteBy: base.sentToVoteBy ?? officer };
}
