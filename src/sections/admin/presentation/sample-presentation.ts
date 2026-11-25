import type { Committee, PresentationDraft } from './presentation-types';

import { SAMPLE_VERSION } from './presentation-state';

// Fill with Sample Data — the deck, minutes, directives and every attendee's
// availability (the required committee present). It does NOT mark it as
// presented (2026-11-26, "wag muna presented yung status"): the status stays
// Preparing and nobody has voted — the manager still clicks Mark as Presented.

const SAMPLE_DECK = '/assets/documents/sample-local-pdf.pdf';

export function buildSamplePresentation(prev: PresentationDraft, committee: Committee | '', officer: string | null): PresentationDraft {
  const day = 24 * 60 * 60 * 1000;
  const uploadedAt = new Date(Date.now() - day).toISOString();
  // Every attendee gets an availability (the required committee present).
  const attendees = { ...prev.attendees };
  (Object.keys(attendees) as Committee[]).forEach((key) => {
    attendees[key] = prev.attendees[key].map((attendee) => ({
      ...attendee,
      availability: key === committee ? ('present' as const) : attendee.availability || ('present' as const),
    }));
  });
  return {
    ...prev,
    sampleData: true,
    sampleVersion: SAMPLE_VERSION,
    file: prev.file ?? { fileName: 'credit-presentation-deck.pdf', fileData: SAMPLE_DECK, uploadedAt, uploadedBy: officer },
    minutes:
      prev.minutes ||
      '<p>The account officer presented the borrower profile, the Credit Investigation and Appraisal results, and the Credit Approval recommendation.</p><ul><li>Repayment capacity reviewed against the verified cash flow</li><li>Collateral value and LTV confirmed from the appraisal report</li><li>No adverse bureau findings</li></ul>',
    directives:
      prev.directives ||
      '<ul><li>Annotate the real estate mortgage on the title before release</li><li>Submit the endorsed fire insurance policy</li><li>Review the account after the first six amortizations</li></ul>',
    attendees,
  };
}
