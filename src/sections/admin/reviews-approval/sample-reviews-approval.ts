import { createLegalDoc } from '../legal/legal-state';
import { prefillFields, type LegalContext } from '../legal/legal-templates';

import { EMPTY_ADDRESS, composeAddress, type AddressParts } from '../application-profile/application-profile';

import type { CollateralAmendment, ReviewsApprovalDraft } from './reviews-approval-types';

// Fill with Sample Data (docs/218-reviews-and-approval.md): the Approval Letter generated — not yet
// signed, so For Document Signing and Upload Signed can be tried (2026-12-03) — and five additional collateral waiting on the client (three Real
// Estate with their location in parts — so Edit opens them filled — one Chattel, one Machineries;
// 2026-12-03) — the Decision is left to make, so Proceed to Legal, Revise Credit Approval and
// Amendment Rejected all show and can be tried.

const SAMPLE_AMENDMENTS: { type: string; refNo: string; marketValue: string; parts?: AddressParts; hoursAgo: number }[] = [
  { type: 'Real Estate', refNo: 'TCT-2024-01277', marketValue: '850000', parts: { street: 'Lot 9 Block 4, Rizal Street', barangay: 'Barangay Poblacion', city: 'Makati', province: 'Metro Manila', zip: '1200' }, hoursAgo: 30 },
  { type: 'Real Estate', refNo: 'TCT-2023-08841', marketValue: '1250000', parts: { street: 'Lot 3 Block 12, Mabini Street', barangay: 'Barangay Holy Spirit', city: 'Quezon City', province: 'Metro Manila', zip: '1121' }, hoursAgo: 29 },
  { type: 'Real Estate', refNo: 'TCT-2022-11502', marketValue: '640000', parts: { street: 'Lot 15, Acacia Road', barangay: 'Barangay Lahug', city: 'Cebu City', province: 'Cebu', zip: '6000' }, hoursAgo: 28 },
  { type: 'Chattel', refNo: 'PLT-NDQ-7431', marketValue: '520000', hoursAgo: 27 },
  { type: 'Machineries', refNo: 'SN-KMT-PC200-55821', marketValue: '1800000', hoursAgo: 26 },
];

export function buildSampleReviewsApproval(context: LegalContext, collateral: string, officer: string | null): ReviewsApprovalDraft {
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
  const prefilled = prefillFields('approval-letter', { ...context, collateral });
  const fields = {
    ...prefilled,
    rate: prefilled.rate || '18',
    conditions: 'Real Estate Mortgage annotated on both titles; fire insurance endorsed to the lender before release.',
  };
  return {
    decision: '',
    remarks: '',
    decidedAt: null,
    decidedBy: null,
    collateralAmendments: amendments,
    approvalLetter: {
      ...createLegalDoc('approval-letter'),
      // Generated, not yet out for signing (2026-12-03) — For Document Signing / Upload Signed can be tried.
      status: 'generated',
      fields: Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, value || '—'])),
      generatedAt: at(20),
      updatedAt: at(20),
    },
    sampleData: true,
  };
}
