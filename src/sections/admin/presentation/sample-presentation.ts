import type { Committee, PresentationDraft } from './presentation-types';

// Fill with Sample Data — nothing left blank: the deck, minutes, directives,
// every attendee's availability, the required committee present and voted,
// presented yesterday. No outcome is derived from it.

const SAMPLE_DECK = '/assets/documents/sample-local-pdf.pdf';

export function buildSamplePresentation(prev: PresentationDraft, committee: Committee | '', officer: string | null): PresentationDraft {
  const day = 24 * 60 * 60 * 1000;
  const presentedAt = new Date(Date.now() - day).toISOString();
  const uploadedAt = new Date(Date.now() - 2 * day).toISOString();
  // Every attendee gets an availability; the required committee is present and has
  // voted (nothing reads "No vote yet" in a sample — the approver can still change it).
  const attendees = { ...prev.attendees };
  (Object.keys(attendees) as Committee[]).forEach((key) => {
    attendees[key] = prev.attendees[key].map((attendee) =>
      key === committee
        ? {
            ...attendee,
            availability: 'present' as const,
            vote: attendee.vote || ('approved' as const),
            remarks: attendee.remarks || 'Supported — repayment capacity and collateral cover are adequate.',
            updatedAt: attendee.updatedAt ?? presentedAt,
          }
        : { ...attendee, availability: attendee.availability || ('present' as const) }
    );
  });
  return {
    ...prev,
    sampleData: true,
    file: prev.file ?? { fileName: 'credit-presentation-deck.pdf', fileData: SAMPLE_DECK, uploadedAt, uploadedBy: officer },
    minutes:
      prev.minutes ||
      '<p>The account officer presented the borrower profile, the Credit Investigation and Appraisal results, and the Credit Approval recommendation.</p><ul><li>Repayment capacity reviewed against the verified cash flow</li><li>Collateral value and LTV confirmed from the appraisal report</li><li>No adverse bureau findings</li></ul>',
    directives:
      prev.directives ||
      '<ul><li>Annotate the real estate mortgage on the title before release</li><li>Submit the endorsed fire insurance policy</li><li>Review the account after the first six amortizations</li></ul>',
    attendees,
    // Only with a required committee (otherwise nobody could vote).
    presentedAt: prev.presentedAt ?? (committee ? presentedAt : null),
  };
}
