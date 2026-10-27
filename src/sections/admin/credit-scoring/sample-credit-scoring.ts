import { hydrateCreditScoring } from './credit-scoring-state';

import type { CreditScoringDraft } from './credit-scoring-types';

export function buildSampleCreditScoring(prefill: CreditScoringDraft): CreditScoringDraft {
  const draft = hydrateCreditScoring(prefill);
  draft.profile = {
    ...draft.profile,
    product: draft.profile.product || 'personal',
    accountType: 'existing',
    incomeSource: draft.profile.incomeSource || 'employment-salary',
    collateralType: draft.profile.collateralType || 'real-estate',
    dscrBasis: 'bank-based',
    requestedAmount: draft.profile.requestedAmount ?? 3450588,
    existingPgfcExposure: draft.profile.existingPgfcExposure ?? 0,
    relationshipMonths: 28,
    evaluationDate: draft.profile.evaluationDate || '2026-10-27',
    borrowerName: draft.profile.borrowerName || 'Cesenia Milleno Santos',
  };
  draft.profileOriginal = { ...draft.profile };

  const values: Partial<Record<keyof CreditScoringDraft['criteria'], unknown>> = {
    'credit-bureau': 'clean',
    'cmap-checking': 'clear',
    'pgfc-conduct': 0,
    'residence-verification': 'positive',
    'borrower-reputation': 'minor-contextual',
    dscr: 1.5,
    'verified-bank-statements': 'verified-six-months',
    'cash-flow-trend': 4,
    'income-stability': 'stable-verified',
    'appraised-collateral-value': 5000000,
    saleability: 'positive',
    marketability: 'limited',
    'ownership-enforceability': 'clean-valid',
    transferability: 'yes',
    'independent-valuation': 'compliant',
    'relationship-conduct': { maxDpd: 0 },
    'administrative-exceptions': 1,
    'bounded-rac-exceptions': 0,
    'material-policy-deviations': 0,
  };
  for (const [id, value] of Object.entries(values)) {
    const key = id as keyof CreditScoringDraft['criteria'];
    draft.criteria[key] = { value: value as never, evidenceBasis: 'Sample supporting evidence' };
  }
  draft.overlays[4] = { ...draft.overlays[4], answer: true, details: 'LTV exception mitigated by additional collateral.' };
  draft.redFlags = draft.redFlags.map((flag) => ({ ...flag, result: 'no', comments: 'Verified in sample review.' }));
  draft.finalAssessment.finalClassification = {
    suggested: 'High-Risk Endorsable',
    selected: 'Acceptable with Conditions',
    overridden: true,
  };
  draft.finalAssessment.keyConditionsMitigants = 'Maintain verified deposits and complete collateral documentation.';
  draft.finalAssessment.attested = false;
  draft.approvalStatus = 'not-submitted';
  draft.submittedAt = null;
  draft.submittedSnapshot = null;
  return draft;
}
