import { svgProofDoc } from '../sample-applications';

import type { DecisionHistoryEntry } from 'src/auth/admin-context';

// ----------------------------------------------------------------------
// Sample Sales Reject + Reconsideration for the live application, so the
// Call Report's "Reconsidered after Failed Initial Credit Checking" note
// (and the Initial Credit Checking report's Reason for Failure /
// Reconsideration) can be seen without going through the flow. Seeded with
// the Call Report's sample data; ids start with "sample-" so Remove Sample
// Data takes them out again. Fabricated demo content only.
// ----------------------------------------------------------------------

export const SAMPLE_REJECT_REASON =
  'Poor credit history — Past-due personal loan reported in LOANDEX (2025).';

export function buildSampleReconsideration(officer: string): DecisionHistoryEntry[] {
  const day = 24 * 60 * 60 * 1000;
  return [
    {
      id: 'sample-sales-reject',
      kind: 'sales-reject',
      step: 'Initial Credit Checking',
      at: new Date(Date.now() - 2 * day).toISOString(),
      by: officer,
      remarks: SAMPLE_REJECT_REASON,
      files: [],
    },
    {
      id: 'sample-reconsideration',
      kind: 'reconsideration',
      step: 'Reconsideration',
      at: new Date(Date.now() - day).toISOString(),
      by: officer,
      remarks:
        'Borrower settled the past-due account in full; certificate of full payment and the updated LOANDEX printout are attached.',
      files: [
        { fileName: 'certificate-of-full-payment.svg', fileData: svgProofDoc('Certificate of Full Payment (sample)') },
        { fileName: 'loandex-updated-printout.svg', fileData: svgProofDoc('Updated LOANDEX Printout (sample)') },
      ],
    },
  ];
}

export const isSampleDecision = (entry: DecisionHistoryEntry) => entry.id.startsWith('sample-');
