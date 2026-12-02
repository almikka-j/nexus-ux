import type { Committee, PresentationDraft } from './presentation-types';

import { DEFAULT_NAMES, SAMPLE_VERSION } from './presentation-state';

/** Legal Notes for the legal team (2026-12-02). */
const SAMPLE_LEGAL_NOTES =
  "<p>Collateral is a residential lot in the borrower's name — check the TCT for liens and annotations before the Real Estate Mortgage is drafted.</p>" +
  '<ul><li>Spouse to sign the Real Estate Mortgage and the Promissory Note (conjugal property)</li>' +
  "<li>Secretary's Certificate needed for the business account</li>" +
  '<li>Fire insurance on the collateral, endorsed to the lender, before release</li></ul>';

// Fill with Sample Data — minutes, directives and every attendee's
// availability (the required committee present). No votes: the committee votes
// in Report Approvals (there is no "presented" step, 2026-11-26).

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

// Fill with Sample Votes — the presentation sample, then every attendee present and
// voted (2026-11-26): all approve except the last two — one defers, the last declines,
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
  // Every attendee voted: the sample has proceeded to Reviews and Approval (nothing left pending).
  const decided = base.decision
    ? {}
    : { decision: 'proceed' as const, decidedAt: new Date().toISOString(), decidedBy: officer };
  return { ...base, attendees, ...decided };
}
