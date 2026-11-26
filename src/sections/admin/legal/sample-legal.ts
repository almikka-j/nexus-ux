import { createLegalDoc } from './legal-state';
import { prefillFields, type LegalContext } from './legal-templates';

import type { LegalDraft } from './legal-types';
import type { LegalDocument } from '../credit-approval/credit-approval-types';

// Fill with Sample Data (2026-11-26) — every requested document generated (fields prefilled,
// the blank ones filled), all signed with the app's sample PDF, and the decision Docs in Order.

const SAMPLE_PDF = '/assets/documents/sample-local-pdf.pdf';
const EXTRA: Record<string, string> = { charges: '12500', signatory: 'Maria Santos' };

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
  return {
    documents,
    decision: 'docs-in-order',
    remarks: 'All legal documents signed and notarized; originals filed with the loan folder.',
    decidedAt: at(1),
    decidedBy: officer,
    sampleData: true,
  };
}
