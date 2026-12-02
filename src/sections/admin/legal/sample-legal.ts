import { createLegalDoc } from './legal-state';
import { mortgageTypeFor, createAnnotationFee } from './annotation-fee';

import type { PaymentDetails } from 'src/auth/admin-context';
import { prefillFields, type LegalContext } from './legal-templates';

import type { LegalDraft } from './legal-types';
import type { LegalDocument } from '../credit-approval/credit-approval-types';

// Fill with Sample Data (2026-11-26) — every requested document generated (fields prefilled,
// the blank ones filled) — in progress (2026-12-03): all generated but the last, nothing signed yet.
// No Legal Decision ("wag agad i-Docs in Order") — the officer decides.

const SAMPLE_PDF = '/assets/documents/sample-local-pdf.pdf';
// Values for fields the application doesn't give (or gives blank) — so the sample fills everything.
const EXTRA: Record<string, string> = { charges: '12500', signatory: 'Maria Santos', rate: '18', spouse: 'Jose Santos', surety: 'Jose Santos', tct: 'TCT-2024-00981', chattel: 'Toyota Hilux 2022, Plate ABC 1234', assigned: 'Receivables from Santos General Merchandise', location: 'Lot 5 Block 2, Mabini Street, Poblacion, Makati' };

/** Sample Offered Collateral for the Legal page (2026-12-03) — several titles, two types — so the
 * Annotation Fee has collateral to select. Added to the Application Profile with the sample (only
 * the ones not there yet) and removed with it (the `sample-legal-col-` ids). */
const SUBDIVISION = 'Hyacinth St. cor. Iris St., Sta. Cecilia Subdivision, Brgy. Mulawin, Tanza, Cavite';
export const SAMPLE_LEGAL_COLLATERAL_PREFIX = 'sample-legal-col-';
export const SAMPLE_LEGAL_COLLATERALS = [
  { refNo: 'TCT 057-2015030190', lot: 'Lot 1 Blk 9', value: '1850000' },
  { refNo: 'TCT 057-2015030191', lot: 'Lot 2 Blk 9', value: '1850000' },
  { refNo: 'TCT 057-2015030192', lot: 'Lot 6 Blk 9', value: '1920000' },
  { refNo: 'TCT 057-2015030185', lot: 'Lot 3 Blk 9', value: '1780000' },
  { refNo: 'TCT 057-2015030186', lot: 'Lot 4 Blk 9', value: '1780000' },
  { refNo: 'TCT 057-2015030187', lot: 'Lot 5 Blk 9', value: '1800000' },
]
  .map((item, index) => ({
    id: `${SAMPLE_LEGAL_COLLATERAL_PREFIX}${index + 1}`,
    type: 'Real Estate',
    refNo: item.refNo,
    marketValue: item.value,
    location: `${item.lot}, ${SUBDIVISION}`,
  }))
  .concat([
    { id: `${SAMPLE_LEGAL_COLLATERAL_PREFIX}7`, type: 'Chattel', refNo: 'Plate NBC 4521', marketValue: '1250000', location: 'Toyota Hilux 2022 — Tanza, Cavite' },
    { id: `${SAMPLE_LEGAL_COLLATERAL_PREFIX}8`, type: 'Chattel', refNo: 'Plate NAB 7730', marketValue: '980000', location: 'Isuzu Traviz 2021 — Tanza, Cavite' },
  ]);

export function buildSampleLegal(
  requested: LegalDocument[],
  context: LegalContext,
  officer: string | null,
  collaterals: { id: string; type: string; refNo: string }[] = []
): LegalDraft {
  const now = Date.now();
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 60 * 60 * 1000).toISOString();
  const documents: LegalDraft['documents'] = {};
  // In progress, not finished (2026-12-03): every document generated except the last, still
  // Requested — nothing out for signing yet, so Generate, then For Document Signing, are next.
  requested.forEach((key, index) => {
    if (index === requested.length - 1 && requested.length > 1) return;
    const prefilled = prefillFields(key, context);
    const fields = Object.fromEntries(Object.entries(prefilled).map(([name, value]) => [name, value || EXTRA[name] || '—']));
    documents[key] = { ...createLegalDoc(key), status: 'generated', fields, generatedAt: at(48 - index), updatedAt: at(48 - index) };
  });
  // The Annotation Fee (2026-12-03): one annotation over two Real Estate titles, approved and paid
  // — the other titles stay free to select.
  const firstType = collaterals.find((item) => item.type === 'Real Estate')?.type ?? collaterals[0]?.type ?? '';
  const annotated = collaterals.filter((item) => item.type === firstType).slice(0, 2);
  const annotationFee = {
    ...createAnnotationFee('sample-annotation-1'),
    collateralIds: annotated.map((item) => item.id),
    collateralType: firstType || 'Real Estate',
    mortgageType: mortgageTypeFor(firstType || 'Real Estate'),
    propertyOwner: context.borrower || 'Maria Santos',
    propertyDescription: annotated.map((item) => item.refNo).filter(Boolean).join(', ') || context.tct || EXTRA.tct,
    loanAmount: context.amount || '500000',
    inputs: { certifiedTrueCopy: '500', taxMapping: '300', representation: '1500', itEntryFee: '50', legalResearchFund: '60', judicialFormFees: '330', cancellationFee: '0', transportation: '800', others: '0' },
    status: 'approved' as const,
    submittedAt: at(30),
    approvedAt: at(26),
    payment: {
      ...createAnnotationFee().payment,
      paymentMethod: 'bank-transfer' as PaymentDetails['paymentMethod'],
      orNumber: 'OR-2026-01842',
      orDate: at(24).slice(0, 10),
      attachmentFileName: 'annotation-fee-receipt.pdf',
      attachmentFileUrl: SAMPLE_PDF,
      remarks: 'Paid at the Registry of Deeds.',
      submittedAt: at(24),
      submittedBy: officer,
      paidAt: at(20),
    },
  };
  return {
    documents,
    annotationFees: [annotationFee],
    // Left for the officer to decide (2026-12-03).
    decision: '',
    remarks: '',
    decidedAt: null,
    decidedBy: null,
    sampleData: true,
  };
}
