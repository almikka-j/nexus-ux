import { createLegalDoc } from './legal-state';
import { prefillFields, type LegalContext } from './legal-templates';

import type { LegalDraft } from './legal-types';
import type { LegalDocument } from '../credit-approval/credit-approval-types';

// Fill with Sample Data (2026-11-26) — every requested document generated (fields prefilled,
// the blank ones filled), all signed with the app's sample PDF, and the decision Docs in Order.

const SAMPLE_PDF = '/assets/documents/sample-local-pdf.pdf';
// Values for fields the application doesn't give (or gives blank) — so the sample fills everything.
const EXTRA: Record<string, string> = { charges: '12500', signatory: 'Maria Santos', rate: '18', spouse: 'Jose Santos', surety: 'Jose Santos', tct: 'TCT-2024-00981', chattel: 'Toyota Hilux 2022, Plate ABC 1234', assigned: 'Receivables from Santos General Merchandise', location: 'Lot 5 Block 2, Mabini Street, Poblacion, Makati' };

export function buildSampleLegal(requested: LegalDocument[], context: LegalContext, officer: string | null): LegalDraft {
  const now = Date.now();
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 60 * 60 * 1000).toISOString();
  const documents: LegalDraft['documents'] = {};
  requested.forEach((key, index) => {
    const prefilled = prefillFields(key, context);
    const fields = Object.fromEntries(Object.entries(prefilled).map(([name, value]) => [name, value || EXTRA[name] || '—']));
    documents[key] = {
      ...createLegalDoc(key),
      status: 'signed',
      fields,
      generatedAt: at(48 - index),
      signedFileName: `${key}-signed.pdf`,
      signedFileData: SAMPLE_PDF,
      signedAt: at(4 - Math.min(index, 3)),
      updatedAt: at(4 - Math.min(index, 3)),
    };
  });
  // Nothing requested in the Credit Approval → Docs in Order can't be decided; the sample says why.
  const none = requested.length === 0;
  return {
    documents,
    decision: none ? 'incomplete' : 'docs-in-order',
    remarks: none
      ? 'No legal documents were requested in the Credit Approval — select them there first.'
      : 'All legal documents signed and notarized; originals filed with the loan folder.',
    decidedAt: at(1),
    decidedBy: officer,
    sampleData: true,
  };
}
