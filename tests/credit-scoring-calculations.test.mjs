import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const moduleCache = new Map();

function loadTsModule(path) {
  const absolute = resolve(path);
  if (moduleCache.has(absolute)) return moduleCache.get(absolute);

  const source = readFileSync(absolute, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  const exports = {};
  moduleCache.set(absolute, exports);

  runInNewContext(outputText, {
    exports,
    module: { exports },
    require(specifier) {
      if (!specifier.startsWith('.')) return require(specifier);
      const base = resolve(dirname(absolute), specifier);
      const target = [base, `${base}.ts`, `${base}.tsx`].find(existsSync);
      assert.ok(target, `Cannot resolve ${specifier} from ${absolute}`);
      return loadTsModule(target);
    },
  });
  return exports;
}

const calculations = loadTsModule(
  fileURLToPath(new URL('../src/sections/admin/credit-scoring/credit-scoring-calculations.ts', import.meta.url))
);
const config = loadTsModule(
  fileURLToPath(new URL('../src/sections/admin/credit-scoring/credit-scoring-config.ts', import.meta.url))
);

const { scoreCreditCriterion, calculateCreditScoring, buildCreditScoringSnapshot } = calculations;
const { createBlankCreditScoringDraft } = config;

function score(id, value, profile = {}) {
  return scoreCreditCriterion(id, value, {
    accountType: 'existing',
    relationshipMonths: 24,
    ...profile,
  }).score;
}

test('numeric criterion boundaries score exactly', () => {
  assert.deepEqual([2, 1.5, 1.25, 1, 0.99].map((v) => score('dscr', v)), [15, 12, 9, 6, 0]);
  assert.deepEqual([20, 25, 30, 30.01].map((v) => score('salary-amortization', v)), [15, 12, 9, 0]);
  assert.deepEqual([35, 40, 50, 50.01].map((v) => score('salary-payroll-deductions', v)), [10, 8, 5, 0]);
  assert.deepEqual([3, 2, 1, 0.99].map((v) => score('employment-tenure', v)), [5, 4, 3, 0]);
  assert.deepEqual([2, 1.5, 1, 0.8, 0.79].map((v) => score('current-ratio', v)), [5, 4, 3, 1, 0]);
  assert.deepEqual([1, 2, 3, 4, 4.01].map((v) => score('debt-to-equity', v)), [5, 4, 3, 1, 0]);
  assert.deepEqual([0, -10, -10.01].map((v) => score('cash-flow-trend', v)), [5, 3, 1]);
  assert.deepEqual([0, -10, -20, -20.01].map((v) => score('revenue-change', v)), [3, 2, 1, 0]);
  assert.deepEqual([25, 40, 60, 60.01].map((v) => score('customer-concentration', v)), [3, 2, 1, 0]);
  assert.deepEqual([5, 3, 2, 1, 0.99].map((v) => score('operating-history', v)), [4, 3, 2, 1, 0]);
});

test('select criteria score their documented options', () => {
  const cases = [
    ['credit-bureau', ['clean', 'minor-cured', 'adverse-pending'], [7, 4, 0]],
    ['cmap-checking', ['clear', 'active-pending'], [3, 0]],
    ['trade-checking', ['positive', 'mixed', 'negative-pending'], [2, 1, 0]],
    ['residence-verification', ['positive', 'negative-pending'], [1, 0]],
    ['business-verification', ['positive', 'negative-pending'], [1, 0]],
    ['borrower-reputation', ['no-material-adverse', 'minor-contextual', 'material-pending'], [2, 1, 0]],
    ['verified-bank-statements', ['verified-six-months', 'partial', 'not-verified'], [5, 2, 0]],
    ['income-stability', ['stable-verified', 'moderate', 'volatile', 'not-verified'], [5, 3, 1, 0]],
    ['saleability', ['positive', 'limited', 'negative-pending'], [2, 1, 0]],
    ['marketability', ['positive', 'limited', 'negative-pending'], [2, 1, 0]],
    ['ownership-enforceability', ['clean-valid', 'curable', 'disputed-pending'], [1, 0.5, 0]],
    ['transferability', ['yes', 'conditional', 'no-pending'], [1, 0.5, 0]],
    ['independent-valuation', ['compliant', 'not-compliant'], [1, 0]],
  ];
  for (const [id, values, expected] of cases) {
    assert.deepEqual(values.map((value) => score(id, value)), expected, id);
  }
});

test('empty differs from numeric zero', () => {
  assert.equal(scoreCreditCriterion('dscr', null, { product: 'business' }).status, 'missing');
  assert.equal(scoreCreditCriterion('dscr', 0, { product: 'business' }).score, 0);
});

test('computed supporting criteria score profitability, LTV, relationship, and RAC', () => {
  assert.equal(score('profitability-net-worth', { currentNetIncome: 10, priorNetIncome: 8, currentNetWorth: 1 }), 5);
  assert.equal(score('profitability-net-worth', { currentNetIncome: 10, priorNetIncome: 12, currentNetWorth: 1 }), 4);
  assert.equal(score('profitability-net-worth', { currentNetIncome: 10, priorNetIncome: 0, currentNetWorth: 1 }), 3);
  assert.equal(score('profitability-net-worth', { currentNetIncome: -1, priorNetIncome: 5, currentNetWorth: 1 }), 1);
  assert.equal(score('profitability-net-worth', { currentNetIncome: 10, priorNetIncome: 5, currentNetWorth: 0 }), 0);

  assert.deepEqual([70, 80, 90, 100, 100.01].map((v) => score('actual-ltv', v)), [8, 7, 5, 3, 0]);
  assert.deepEqual([0, 7, 8, 30, 31, 90, 91].map((v) => score('pgfc-conduct', v)), [4, 3, 2, 2, 0, 0, 0]);
  assert.equal(score('pgfc-conduct', null, { accountType: 'new' }), 2);
  assert.equal(score('relationship-conduct', { maxDpd: 0 }, { accountType: 'existing', relationshipMonths: 24 }), 5);
  assert.equal(score('relationship-conduct', { maxDpd: 30 }, { accountType: 'existing', relationshipMonths: 12 }), 4);
  assert.equal(score('relationship-conduct', { maxDpd: 90 }, { accountType: 'existing', relationshipMonths: 3 }), 2);
  assert.equal(score('rac-policy', { administrative: 0, bounded: 0, material: 0 }), 5);
  assert.equal(score('rac-policy', { administrative: 2, bounded: 0, material: 0 }), 4);
  assert.equal(score('rac-policy', { administrative: 0, bounded: 1, material: 0 }), 3);
  assert.equal(score('rac-policy', { administrative: 0, bounded: 2, material: 0 }), 0);
});

function completePersonalDraft() {
  const draft = createBlankCreditScoringDraft();
  draft.profile.product = 'personal';
  draft.profile.accountType = 'existing';
  draft.profile.relationshipMonths = 28;
  const values = {
    'credit-bureau': 'clean',
    'cmap-checking': 'clear',
    'pgfc-conduct': 0,
    'residence-verification': 'positive',
    'borrower-reputation': 'no-material-adverse',
    dscr: 2,
    'verified-bank-statements': 'verified-six-months',
    'cash-flow-trend': 1,
    'income-stability': 'stable-verified',
    'appraised-collateral-value': 200,
    'actual-ltv': 50,
    saleability: 'positive',
    marketability: 'positive',
    'ownership-enforceability': 'clean-valid',
    transferability: 'yes',
    'independent-valuation': 'compliant',
    'relationship-conduct': { maxDpd: 0 },
    'administrative-exceptions': 0,
    'bounded-rac-exceptions': 0,
    'material-policy-deviations': 0,
    'rac-policy': { administrative: 0, bounded: 0, material: 0 },
  };
  for (const [id, value] of Object.entries(values)) draft.criteria[id].value = value;
  return draft;
}

test('Personal N/A rows rescale Character to full weight and denominator to 75', () => {
  const result = calculateCreditScoring(completePersonalDraft());
  assert.equal(result.factors.character.score, 20);
  assert.equal(result.applicableMax, 75);
  assert.equal(result.totalScore, 100);
});

test('reference-shaped ten of seventy-five normalizes to 13.33', () => {
  const draft = createBlankCreditScoringDraft();
  draft.profile.product = 'personal';
  draft.profile.accountType = 'existing';
  draft.profile.relationshipMonths = 28;
  draft.profile.requestedAmount = 3450588;
  draft.profile.existingPgfcExposure = 0;
  draft.criteria['relationship-conduct'].value = { maxDpd: 0 };
  draft.criteria['administrative-exceptions'].value = 0;
  draft.criteria['bounded-rac-exceptions'].value = 0;
  draft.criteria['material-policy-deviations'].value = 0;
  draft.criteria['rac-policy'].value = { administrative: 0, bounded: 0, material: 0 };
  const result = calculateCreditScoring(draft);
  assert.equal(result.applicableMax, 75);
  assert.equal(result.totalScore, 13.33);
  assert.equal(result.preliminaryGrade, 'Very High / Presumptive Decline');
  assert.equal(result.aggregateExposure, 3450588);
});

test('score bands and residual mapping honor exact boundaries', () => {
  const cases = [
    [80, 'Low', 'Low', 'Acceptable', 'Approve'],
    [79.99, 'Moderate', 'Moderate', 'Acceptable with Conditions', 'Approve with Conditions'],
    [70, 'Moderate', 'Moderate', 'Acceptable with Conditions', 'Approve with Conditions'],
    [69.99, 'High', 'Elevated', 'High-Risk Endorsable', 'Endorse'],
    [60, 'High', 'Elevated', 'High-Risk Endorsable', 'Endorse'],
    [59.99, 'Very High', 'High', 'High-Risk Endorsable', 'Endorse'],
    [50, 'Very High', 'High', 'High-Risk Endorsable', 'Endorse'],
    [49.99, 'Very High / Presumptive Decline', 'High', 'Unacceptable', 'Decline'],
  ];
  for (const [value, grade, residual, classification, recommendation] of cases) {
    const automatic = calculations.deriveAutomaticAssessment(value, false, 0);
    assert.deepEqual(
      [automatic.preliminaryGrade, automatic.residualRisk, automatic.finalClassification, automatic.creditRecommendation],
      [grade, residual, classification, recommendation]
    );
  }
});

test('overlays worsen outcomes and hard stops take precedence', () => {
  const one = calculations.deriveAutomaticAssessment(95, false, 1);
  assert.deepEqual([one.residualRisk, one.finalClassification, one.creditRecommendation], ['Elevated', 'High-Risk Endorsable', 'Endorse']);
  const three = calculations.deriveAutomaticAssessment(95, false, 3);
  assert.equal(three.residualRisk, 'High');
  const hardStop = calculations.deriveAutomaticAssessment(95, true, 0);
  assert.deepEqual([hardStop.residualRisk, hardStop.finalClassification, hardStop.creditRecommendation], ['High', 'Unacceptable', 'Decline']);
});

test('manual outcome overrides survive recalculation and snapshot is detached', () => {
  const draft = completePersonalDraft();
  draft.finalAssessment.residualRisk = { suggested: 'Low', selected: 'High', overridden: true };
  const result = calculateCreditScoring(draft);
  assert.equal(result.finalAssessment.residualRisk.selected, 'High');
  assert.equal(result.finalAssessment.residualRisk.suggested, 'Low');
  const snapshot = buildCreditScoringSnapshot(draft, result, '2026-10-27T08:00:00.000Z');
  draft.profile.requestedAmount = 999;
  assert.notEqual(snapshot.draft.profile.requestedAmount, 999);
  assert.equal(snapshot.submittedAt, '2026-10-27T08:00:00.000Z');
});
