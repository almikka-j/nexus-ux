import { hydrateCreditScoring } from './credit-scoring-state';
import { CREDIT_SCORING_CRITERIA } from './credit-scoring-config';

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
    'trade-checking': 'positive',
    'residence-verification': 'positive',
    'business-verification': 'positive',
    'borrower-reputation': 'minor-contextual',
    dscr: 1.5,
    'verified-bank-statements': 'verified-six-months',
    'cash-flow-trend': 4,
    'income-stability': 'stable-verified',
    'salary-amortization': 18,
    'salary-payroll-deductions': 32,
    'employment-tenure': 5,
    'current-ratio': 1.8,
    'debt-to-equity': 1.4,
    'current-net-income': 580000,
    'prior-net-income': 500000,
    'current-net-worth': 3200000,
    'appraised-collateral-value': 5000000,
    saleability: 'positive',
    marketability: 'limited',
    'ownership-enforceability': 'clean-valid',
    transferability: 'yes',
    'independent-valuation': 'compliant',
    'operating-history': 7,
    'revenue-change': 8,
    'customer-concentration': 22,
    'relationship-conduct': { maxDpd: 0 },
    'administrative-exceptions': 1,
    'bounded-rac-exceptions': 0,
    'material-policy-deviations': 0,
  };
  for (const [id, value] of Object.entries(values)) {
    const key = id as keyof CreditScoringDraft['criteria'];
    draft.criteria[key] = { value: value as never, evidenceBasis: 'Sample supporting evidence' };
  }
  for (const [id, entry] of Object.entries(draft.criteria)) {
    const key = id as keyof CreditScoringDraft['criteria'];
    draft.criteria[key] = {
      ...entry,
      evidenceBasis: entry.evidenceBasis || `Sample: ${CREDIT_SCORING_CRITERIA[key].evidenceLabel}`,
    };
  }
  draft.overlays = draft.overlays.map((overlay, index) => ({
    ...overlay,
    answer: index === 4,
    details: index === 4
      ? 'LTV exception mitigated by additional collateral.'
      : 'Reviewed; no material overlay identified in the sample assessment.',
  }));
  draft.redFlags = draft.redFlags.map((flag) => ({ ...flag, result: 'no', comments: 'Verified in sample review.' }));
  draft.finalAssessment.finalClassification = {
    suggested: 'High-Risk Endorsable',
    selected: 'Acceptable with Conditions',
    overridden: true,
  };
  draft.finalAssessment.riskBasedPricing = 14.5;
  draft.finalAssessment.riskAdjustedProfitability = 'Positive';
  draft.finalAssessment.policyRacException = 'Administrative / Curable';
  draft.finalAssessment.highRiskWatchlistRequired = 'No';
  draft.finalAssessment.keyConditionsMitigants = 'Maintain verified deposits and complete collateral documentation.';
  draft.finalAssessment.attested = true;
  draft.approvalStatus = 'not-submitted';
  draft.submittedAt = null;
  draft.submittedSnapshot = null;
  return draft;
}
