import { createLegalDoc } from '../legal/legal-state';
import { securityHtml } from './approval-letter-fields';

import { EMPTY_ADDRESS, composeAddress, type AddressParts } from '../application-profile/application-profile';

import type { CollateralAmendment, ReviewsApprovalDraft, CreditApprovalRevision } from './reviews-approval-types';

// Fill with Sample Data (docs/218-reviews-and-approval.md): the Approval Letter Ready (2026-12-04 —
// auto-populated, so Download, For Document Signing and Upload Signed can all be tried) and five
// additional collateral waiting on the client (three Real Estate with their location in parts — so
// Edit opens them filled — one Chattel, one Machineries) — the Client's Response and the Decision
// are left to make, so Accept / Defer / Decline and Proceed to Legal (after Upload Signed and
// Accept), Revise Credit Approval and Amendment Rejected can all be tried. Earlier Revise rounds are
// kept.

const SAMPLE_AMENDMENTS: { type: string; refNo: string; marketValue: string; parts?: AddressParts; hoursAgo: number }[] = [
  { type: 'Real Estate', refNo: 'TCT-2024-01277', marketValue: '850000', parts: { street: 'Lot 9 Block 4, Rizal Street', barangay: 'Barangay Poblacion', city: 'Makati', province: 'Metro Manila', zip: '1200' }, hoursAgo: 30 },
  { type: 'Real Estate', refNo: 'TCT-2023-08841', marketValue: '1250000', parts: { street: 'Lot 3 Block 12, Mabini Street', barangay: 'Barangay Holy Spirit', city: 'Quezon City', province: 'Metro Manila', zip: '1121' }, hoursAgo: 29 },
  { type: 'Real Estate', refNo: 'TCT-2022-11502', marketValue: '640000', parts: { street: 'Lot 15, Acacia Road', barangay: 'Barangay Lahug', city: 'Cebu City', province: 'Cebu', zip: '6000' }, hoursAgo: 28 },
  { type: 'Chattel', refNo: 'PLT-NDQ-7431', marketValue: '520000', hoursAgo: 27 },
  { type: 'Machineries', refNo: 'SN-KMT-PC200-55821', marketValue: '1800000', hoursAgo: 26 },
];

export function buildSampleReviewsApproval(officer: string | null, revisions: CreditApprovalRevision[] = []): ReviewsApprovalDraft {
  const now = Date.now();
  const at = (hoursAgo: number) => new Date(now - hoursAgo * 60 * 60 * 1000).toISOString();
  const amendments: CollateralAmendment[] = SAMPLE_AMENDMENTS.map((item, index) => {
    const parts = item.parts ?? EMPTY_ADDRESS;
    return {
      id: `sample-amendment-${index + 1}`,
      type: item.type,
      refNo: item.refNo,
      marketValue: item.marketValue,
      location: composeAddress(parts),
      locationParts: parts,
      status: 'pending',
      remarks: '',
      addedAt: at(item.hoursAgo),
      addedBy: officer,
      decidedAt: null,
    };
  });
  return {
    decision: '',
    remarks: '',
    decidedAt: null,
    decidedBy: null,
    clientResponse: '',
    clientRemarks: '',
    clientRespondedAt: null,
    clientRespondedBy: null,
    collateralAmendments: amendments,
    // Ready — not yet out for signing — so For Document Signing / Upload Signed can be tried.
    approvalLetter: createLegalDoc('approval-letter'),
    revisions,
    sampleData: true,
  };
}

// With sample data on, a letter field the application can't fill yet (no Credit Approval or
// Appraisal Report) reads a sample value, so the downloaded letter has no blanks.
const SAMPLE_LETTER: Record<string, string> = {
  borrower: 'Juan Dela Cruz',
  address: '123 Sample Street, Barangay Poblacion, Makati, Metro Manila',
  facility: 'Term Loan',
  amount: '₱1,500,000.00',
  term: '36 months',
  security: securityHtml([
    { tct: 'TCT-2026-00001', owner: 'Juan Dela Cruz', location: 'Lot 7, Mabini Street, Quezon City, Metro Manila', lotArea: '250 sq.m.' },
  ]),
  legal_documents: 'Promissory Note, Disclosure Statement, Real Estate Mortgage',
};

export function withSampleLetterFields(fields: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries({ ...SAMPLE_LETTER, ...fields }).map(([key, value]) => [key, value.trim() ? value : (SAMPLE_LETTER[key] ?? value)]));
}
