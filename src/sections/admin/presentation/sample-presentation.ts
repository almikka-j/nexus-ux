import type { Committee, PresentationDraft } from './presentation-types';

import { DEFAULT_NAMES, SAMPLE_VERSION, newAttendeeId } from './presentation-state';

// The sample PDF the other samples use (Initial Credit Checking).
const SAMPLE_PDF = '/assets/documents/sample-local-pdf.pdf';

// Fill with Sample Data — minutes, directives and every attendee's
// availability (the required committee present). No votes: the committee votes
// in Report Approvals (there is no "presented" step, 2026-11-26).

export function buildSamplePresentation(prev: PresentationDraft, committee: Committee | '', officer: string | null): PresentationDraft {
  // Every attendee gets an availability (the required committee present).
  const attendees = { ...prev.attendees };
  (Object.keys(attendees) as Committee[]).forEach((key) => {
    attendees[key] = prev.attendees[key].map((attendee) => ({
      ...attendee,
      name: attendee.name || DEFAULT_NAMES[attendee.role] || '',
      availability: key === committee ? ('present' as const) : attendee.availability || ('present' as const),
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
    attendees,
    // Additional files: a deck and the collateral photos (2026-11-26) — kept when files exist.
    attachments: prev.attachments.length
      ? prev.attachments
      : ['Presentation Deck', 'Collateral Photos'].map((documentName, index) => ({
          id: newAttendeeId(),
          documentName,
          fileName: `${documentName.toLowerCase().replace(/ /g, '-')}.pdf`,
          fileData: SAMPLE_PDF,
          uploadedAt: new Date(Date.now() - (2 - index) * 10 * 60 * 1000).toISOString(),
          uploadedBy: officer,
        })),
  };
}

// Fill with Sample Votes — the presentation sample, then every attendee present and
// voted (2026-11-26): all approve except the last two — one defers, the last declines,
// each with a remark — so the tables and counts show each result. Votes are stamped a few minutes apart.
export function buildSampleVotes(prev: PresentationDraft, committee: Committee | '', officer: string | null): PresentationDraft {
  const base = buildSamplePresentation(prev, committee, officer);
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
  return { ...base, attendees };
}
