import type { Committee, PresentationDraft } from './presentation-types';

import { DEFAULT_NAMES, SAMPLE_VERSION } from './presentation-state';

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
  };
}
