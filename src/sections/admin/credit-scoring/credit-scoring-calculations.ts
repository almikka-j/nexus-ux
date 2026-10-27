import {
  CREDIT_SCORE_BANDS,
  CREDIT_SCORING_CRITERIA,
  CREDIT_SCORING_FACTORS,
} from './credit-scoring-config';

import type {
  AutomaticAssessment,
  CreditCriterionResult,
  CreditFactorResult,
  CreditRecommendation,
  CreditScoringComputedResult,
  CreditScoringCriterionId,
  CreditScoringCriterionValue,
  CreditScoringDraft,
  CreditScoringFinalAssessment,
  CreditScoringProfile,
  CreditScoringReportSnapshot,
  FinalCreditClassification,
  ResidualRiskRating,
  SuggestedSelection,
} from './credit-scoring-types';

function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function numberMap(value: CreditScoringCriterionValue): Record<string, number | null> {
  return value && typeof value === 'object' ? value : {};
}

function scoreOption(value: unknown, map: Record<string, number>) {
  return typeof value === 'string' ? (map[value] ?? 0) : 0;
}

export function scoreCreditCriterion(
  id: CreditScoringCriterionId,
  value: CreditScoringCriterionValue,
  profile: Partial<CreditScoringProfile> = {}
): CreditCriterionResult {
  const definition = CREDIT_SCORING_CRITERIA[id];
  const product = profile.product;
  const applicable = !product || definition.applicable.includes(product as 'personal' | 'business');
  if (!applicable) return { id, score: 0, max: definition.max, status: 'na', applicable: false };
  if (definition.max === 0) return { id, score: 0, max: 0, status: 'input-only', applicable: true };
  if (value === null || value === '') {
    if (id === 'pgfc-conduct' && profile.accountType === 'new') {
      return { id, score: 2, max: definition.max, status: 'clear', applicable: true };
    }
    return { id, score: 0, max: definition.max, status: 'missing', applicable: true };
  }

  const n = finiteNumber(value);
  let score = 0;

  switch (id) {
    case 'credit-bureau': score = scoreOption(value, { clean: 7, 'minor-cured': 4, 'adverse-pending': 0 }); break;
    case 'cmap-checking': score = scoreOption(value, { clear: 3, 'active-pending': 0 }); break;
    case 'pgfc-conduct':
      if (profile.accountType === 'new') score = 2;
      else if (n !== null && n === 0) score = 4;
      else if (n !== null && n <= 7) score = 3;
      else if (n !== null && n <= 30) score = 2;
      else score = 0;
      break;
    case 'trade-checking': score = scoreOption(value, { positive: 2, mixed: 1, 'negative-pending': 0 }); break;
    case 'residence-verification':
    case 'business-verification': score = scoreOption(value, { positive: 1, 'negative-pending': 0 }); break;
    case 'borrower-reputation': score = scoreOption(value, { 'no-material-adverse': 2, 'minor-contextual': 1, 'material-pending': 0 }); break;
    case 'dscr': score = n === null ? 0 : n >= 2 ? 15 : n >= 1.5 ? 12 : n >= 1.25 ? 9 : n >= 1 ? 6 : 0; break;
    case 'verified-bank-statements': score = scoreOption(value, { 'verified-six-months': 5, partial: 2, 'not-verified': 0 }); break;
    case 'cash-flow-trend': score = n === null ? 0 : n >= 0 ? 5 : n >= -10 ? 3 : 1; break;
    case 'income-stability': score = scoreOption(value, { 'stable-verified': 5, moderate: 3, volatile: 1, 'not-verified': 0 }); break;
    case 'salary-amortization': score = n === null ? 0 : n <= 20 ? 15 : n <= 25 ? 12 : n <= 30 ? 9 : 0; break;
    case 'salary-payroll-deductions': score = n === null ? 0 : n <= 35 ? 10 : n <= 40 ? 8 : n <= 50 ? 5 : 0; break;
    case 'employment-tenure': score = n === null ? 0 : n >= 3 ? 5 : n >= 2 ? 4 : n >= 1 ? 3 : 0; break;
    case 'current-ratio': score = n === null ? 0 : n >= 2 ? 5 : n >= 1.5 ? 4 : n >= 1 ? 3 : n >= 0.8 ? 1 : 0; break;
    case 'debt-to-equity': score = n === null ? 0 : n <= 1 ? 5 : n <= 2 ? 4 : n <= 3 ? 3 : n <= 4 ? 1 : 0; break;
    case 'profitability-net-worth': {
      const values = numberMap(value);
      const current = finiteNumber(values.currentNetIncome) ?? 0;
      const prior = finiteNumber(values.priorNetIncome) ?? 0;
      const netWorth = finiteNumber(values.currentNetWorth) ?? 0;
      score = netWorth <= 0 ? 0 : current <= 0 ? 1 : prior <= 0 ? 3 : current < prior ? 4 : 5;
      break;
    }
    case 'actual-ltv': score = n === null ? 0 : n <= 70 ? 8 : n <= 80 ? 7 : n <= 90 ? 5 : n <= 100 ? 3 : 0; break;
    case 'saleability':
    case 'marketability': score = scoreOption(value, { positive: 2, limited: 1, 'negative-pending': 0 }); break;
    case 'ownership-enforceability': score = scoreOption(value, { 'clean-valid': 1, curable: 0.5, 'disputed-pending': 0 }); break;
    case 'transferability': score = scoreOption(value, { yes: 1, conditional: 0.5, 'no-pending': 0 }); break;
    case 'independent-valuation': score = scoreOption(value, { compliant: 1, 'not-compliant': 0 }); break;
    case 'operating-history': score = n === null ? 0 : n >= 5 ? 4 : n >= 3 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0; break;
    case 'revenue-change': score = n === null ? 0 : n >= 0 ? 3 : n >= -10 ? 2 : n >= -20 ? 1 : 0; break;
    case 'customer-concentration': score = n === null ? 0 : n <= 25 ? 3 : n <= 40 ? 2 : n <= 60 ? 1 : 0; break;
    case 'relationship-conduct': {
      const values = numberMap(value);
      const maxDpd = finiteNumber(values.maxDpd);
      if (profile.accountType === 'new') score = 3;
      else if (maxDpd === null) score = 0;
      else if (maxDpd > 90) score = 0;
      else if (maxDpd > 30) score = 2;
      else if ((profile.relationshipMonths ?? 0) >= 24 && maxDpd === 0) score = 5;
      else if ((profile.relationshipMonths ?? 0) >= 12) score = 4;
      else score = 3;
      break;
    }
    case 'rac-policy': {
      const values = numberMap(value);
      const administrative = finiteNumber(values.administrative) ?? 0;
      const bounded = finiteNumber(values.bounded) ?? 0;
      const material = finiteNumber(values.material) ?? 0;
      score = material > 0 || bounded >= 2 ? 0 : bounded === 1 ? 3 : administrative > 0 ? 4 : 5;
      break;
    }
    default: score = 0;
  }

  const holdValues = new Set(['adverse-pending', 'active-pending', 'negative-pending', 'material-pending', 'not-verified', 'disputed-pending', 'no-pending', 'not-compliant']);
  const status = typeof value === 'string' && holdValues.has(value) ? 'hold' : 'clear';
  return { id, score, max: definition.max, status, applicable: true };
}

const residualRank: Record<ResidualRiskRating, number> = { Low: 0, Moderate: 1, Elevated: 2, High: 3 };
const classificationRank: Record<FinalCreditClassification, number> = { Acceptable: 0, 'Acceptable with Conditions': 1, 'High-Risk Endorsable': 2, Unacceptable: 3 };
const recommendationRank: Record<CreditRecommendation, number> = { Approve: 0, 'Approve with Conditions': 1, Endorse: 2, Decline: 3 };

function worse<T extends string>(a: T, b: T, rank: Record<T, number>): T {
  return rank[a] >= rank[b] ? a : b;
}

function approvalLane(recommendation: CreditRecommendation) {
  return {
    Approve: 'Standard credit approval',
    'Approve with Conditions': 'CRECOM endorsement',
    Endorse: 'CRECOM endorsement + EXECOM approval',
    Decline: 'No approval lane — decline recommended',
  }[recommendation];
}

export function deriveAutomaticAssessment(totalScore: number, hardStop: boolean, overlayCount: number): AutomaticAssessment {
  const band = CREDIT_SCORE_BANDS.find((candidate) => totalScore >= candidate.min) ?? CREDIT_SCORE_BANDS.at(-1)!;
  if (hardStop) {
    return {
      preliminaryGrade: band.preliminaryGrade,
      residualRisk: 'High', finalClassification: 'Unacceptable', creditRecommendation: 'Decline',
      approvalLane: approvalLane('Decline'),
    };
  }
  const overlayResidual: ResidualRiskRating = overlayCount >= 3 ? 'High' : 'Elevated';
  const residualRisk = overlayCount > 0 ? worse(band.residualRisk, overlayResidual, residualRank) : band.residualRisk;
  const finalClassification = overlayCount > 0
    ? worse(band.finalClassification, 'High-Risk Endorsable', classificationRank)
    : band.finalClassification;
  const creditRecommendation = overlayCount > 0
    ? worse(band.creditRecommendation, 'Endorse', recommendationRank)
    : band.creditRecommendation;
  return { preliminaryGrade: band.preliminaryGrade, residualRisk, finalClassification, creditRecommendation, approvalLane: approvalLane(creditRecommendation) };
}

function mergeSuggested<T extends string>(current: SuggestedSelection<T>, suggested: T): SuggestedSelection<T> {
  return current.overridden
    ? { ...current, suggested }
    : { suggested, selected: suggested, overridden: false };
}

export function calculateCreditScoring(draft: CreditScoringDraft): CreditScoringComputedResult {
  const aggregateExposure = (draft.profile.requestedAmount ?? 0) + (draft.profile.existingPgfcExposure ?? 0);
  const collateralValue = finiteNumber(draft.criteria['appraised-collateral-value'].value);
  const actualLtv = collateralValue && collateralValue > 0 ? round2((aggregateExposure / collateralValue) * 100) : null;

  const criterionValues = { ...draft.criteria };
  criterionValues['actual-ltv'] = { ...criterionValues['actual-ltv'], value: actualLtv };
  criterionValues['profitability-net-worth'] = {
    ...criterionValues['profitability-net-worth'],
    value: {
      currentNetIncome: finiteNumber(criterionValues['current-net-income'].value),
      priorNetIncome: finiteNumber(criterionValues['prior-net-income'].value),
      currentNetWorth: finiteNumber(criterionValues['current-net-worth'].value),
    },
  };
  criterionValues['rac-policy'] = {
    ...criterionValues['rac-policy'],
    value: {
      administrative: finiteNumber(criterionValues['administrative-exceptions'].value),
      bounded: finiteNumber(criterionValues['bounded-rac-exceptions'].value),
      material: finiteNumber(criterionValues['material-policy-deviations'].value),
    },
  };

  const criteria = {} as CreditScoringComputedResult['criteria'];
  for (const id of Object.keys(CREDIT_SCORING_CRITERIA) as CreditScoringCriterionId[]) {
    criteria[id] = scoreCreditCriterion(id, criterionValues[id].value, draft.profile);
  }

  const factors = {} as CreditScoringComputedResult['factors'];
  let applicableMax = 0;
  let earnedPoints = 0;
  for (const factor of CREDIT_SCORING_FACTORS) {
    const factorApplicable = factor.applicable.includes(draft.profile.product as 'personal' | 'business');
    if (!factorApplicable) {
      factors[factor.id] = { id: factor.id, score: 0, weight: factor.weight, applicable: false, status: 'na' };
      continue;
    }
    const scoringRows = factor.criteria.map((id) => criteria[id]).filter((row) => row.applicable && row.max > 0);
    const rawMax = scoringRows.reduce((sum, row) => sum + row.max, 0);
    const rawEarned = scoringRows.reduce((sum, row) => sum + row.score, 0);
    const factorScore = rawMax > 0 ? round2((rawEarned / rawMax) * factor.weight) : 0;
    const hasHold = scoringRows.some((row) => row.status === 'hold');
    const hasMissing = scoringRows.some((row) => row.status === 'missing');
    factors[factor.id] = { id: factor.id, score: factorScore, weight: factor.weight, applicable: true, status: hasHold ? 'hold' : hasMissing ? 'incomplete' : 'clear' };
    applicableMax += factor.weight;
    earnedPoints += factorScore;
  }

  earnedPoints = round2(earnedPoints);
  const totalScore = applicableMax > 0 ? round2((earnedPoints / applicableMax) * 100) : 0;
  const hardStop = draft.redFlags.some((flag) => flag.result === 'yes');
  const overlayCount = draft.overlays.filter((overlay) => overlay.answer).length;
  const automatic = deriveAutomaticAssessment(totalScore, hardStop, overlayCount);
  const finalAssessment: CreditScoringFinalAssessment = {
    ...draft.finalAssessment,
    residualRisk: mergeSuggested(draft.finalAssessment.residualRisk, automatic.residualRisk),
    finalClassification: mergeSuggested(draft.finalAssessment.finalClassification, automatic.finalClassification),
    creditRecommendation: mergeSuggested(draft.finalAssessment.creditRecommendation, automatic.creditRecommendation),
  };

  return {
    ...automatic,
    criteria,
    factors,
    applicableMax,
    earnedPoints,
    totalScore,
    aggregateExposure,
    actualLtv,
    overlayCount,
    hardStop,
    finalAssessment,
  };
}

export function buildCreditScoringSnapshot(
  draft: CreditScoringDraft,
  computed: CreditScoringComputedResult,
  submittedAt: string
): CreditScoringReportSnapshot {
  const detachedDraft = JSON.parse(JSON.stringify({ ...draft, submittedSnapshot: null }));
  const detachedComputed = JSON.parse(JSON.stringify(computed));
  return { draft: detachedDraft, computed: detachedComputed, submittedAt };
}
