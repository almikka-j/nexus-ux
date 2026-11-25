import type { Committee, PresentationDraft } from './presentation-types';

// Fill with Sample Data — nothing left blank (the deck, minutes, directives,
// the required committee present, presented yesterday) and a mix of votes so
// the approver screen has something to show: the first present attendee has
// approved, the rest have not voted yet. No outcome is derived from it.

const SAMPLE_DECK = '/assets/documents/sample-local-pdf.pdf';

export function buildSamplePresentation(prev: PresentationDraft, committee: Committee | '', officer: string | null): PresentationDraft {
  const day = 24 * 60 * 60 * 1000;
  const presentedAt = new Date(Date.now() - day).toISOString();
  const uploadedAt = new Date(Date.now() - 2 * day).toISOString();
  const attendees = { ...prev.attendees };
  if (committee) {
    attendees[committee] = prev.attendees[committee].map((attendee, index) => ({
      ...attendee,
      availability: 'present' as const,
      vote: index === 0 ? ('approved' as const) : attendee.vote,
      remarks: index === 0 ? 'Supported — repayment capacity and collateral cover are adequate.' : attendee.remarks,
      updatedAt: presentedAt,
    }));
  }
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
    presentedAt: prev.presentedAt ?? presentedAt,
  };
}
