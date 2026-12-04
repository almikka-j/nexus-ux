import { createLegalDoc } from './legal-state';
import { mortgageTypeFor, createAnnotationFee, SAMPLE_ANNOTATION_INPUTS } from './annotation-fee';

import type { PaymentDetails } from 'src/auth/admin-context';
import { templateFor, prefillFields, LEGAL_SIGNATORIES, type LegalContext } from './legal-templates';

import type { LegalDraft } from './legal-types';
import type { LegalDocument } from '../credit-approval/credit-approval-types';

// Fill with Sample Data (2026-11-26) — every requested document generated (fields prefilled,
// the blank ones filled) — in progress (2026-12-03): all generated but the last, nothing signed yet.
// No Legal Decision ("wag agad i-Docs in Order") — the officer decides.

const SAMPLE_PDF = '/assets/documents/sample-local-pdf.pdf';
// Values for fields the application doesn't give (or gives blank) — so the sample fills everything.
// (2026-12-04: the titles, location and vehicles are the sample collateral's — see collateralFields.)
const EXTRA: Record<string, string> = { charges: '12500', signatory: 'Maria Santos', rate: '18', spouse: 'Jose Santos', surety: 'Jose Santos', tct: 'TCT 057-2015030190', chattel: 'Toyota Hilux 2022, Plate NBC 4521', assigned: 'Receivables from Santos General Merchandise', location: 'Lot 1 Blk 9, Hyacinth St. cor. Iris St., Sta. Cecilia Subdivision, Brgy. Mulawin, Tanza, Cavite' };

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
  collaterals: { id: string; type: string; refNo: string; location?: string }[] = []
): LegalDraft {
  // Each mortgage describes its own collateral (2026-12-04): the REM every Real Estate title and where
  // they are; the Chattel Mortgage the vehicles (not the first collateral, a house and lot).
  const realEstate = collaterals.filter((item) => item.type === 'Real Estate');
  const chattels = collaterals.filter((item) => item.type !== 'Real Estate');
  const collateralFields: Partial<Record<LegalDocument, Record<string, string>>> = {
    'real-estate-mortgage': realEstate.length
      ? { tct: realEstate.map((item) => item.refNo).filter(Boolean).join(', '), location: realEstate[0].location || EXTRA.location }
      : {},
    'chattel-mortgage': chattels.length
      ? { chattel: chattels.map((item) => [item.location?.split(' — ')[0], item.refNo].filter(Boolean).join(', ')).join('; ') }
      : {},
  };
  const now = Date.now();
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 60 * 60 * 1000).toISOString();
  const documents: LegalDraft['documents'] = {};
  // In progress, not finished (2026-12-03): every document generated except the last, still
  // Requested — nothing out for signing yet, so Generate, then For Document Signing, are next.
  requested.forEach((key, index) => {
    if (index === requested.length - 1 && requested.length > 1) return;
    const prefilled = prefillFields(key, context);
    // An uploaded template's typed fields (2026-12-04) get a value of their type.
    const kinds = new Map(templateFor(key).fields.map((field) => [field.key, field.kind]));
    const sampleOf = (name: string) => {
      const kind = kinds.get(name);
      if (kind === 'signatory') return LEGAL_SIGNATORIES[0].name;
      if (kind === 'date') return context.date;
      if (kind === 'money') return context.amount || '500000';
      if (kind === 'number') return '1';
      if (kind === 'image') return '[]';
      return EXTRA[name] || '—';
    };
    const own = collateralFields[key as LegalDocument] ?? {};
    const fields = Object.fromEntries(Object.entries(prefilled).map(([name, value]) => [name, own[name] || value || sampleOf(name)]));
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
    inputs: { ...SAMPLE_ANNOTATION_INPUTS },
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
