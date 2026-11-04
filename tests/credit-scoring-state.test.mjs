import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const cache = new Map();
function loadTsModule(path) {
  const absolute = resolve(path);
  if (cache.has(absolute)) return cache.get(absolute);
  const source = readFileSync(absolute, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const exports = {};
  cache.set(absolute, exports);
  runInNewContext(outputText, {
    exports,
    module: { exports },
    structuredClone,
    require(specifier) {
      const base = resolve(dirname(absolute), specifier);
      const target = [base, `${base}.ts`, `${base}.tsx`].find(existsSync);
      assert.ok(target, `Cannot resolve ${specifier} from ${absolute}`);
      return loadTsModule(target);
    },
  });
  return exports;
}

const root = fileURLToPath(new URL('../src/sections/admin/credit-scoring/', import.meta.url));
const state = loadTsModule(resolve(root, 'credit-scoring-state.ts'));
const prefill = loadTsModule(resolve(root, 'credit-scoring-prefill.ts'));
const sample = loadTsModule(resolve(root, 'sample-credit-scoring.ts'));
const calculations = loadTsModule(resolve(root, 'credit-scoring-calculations.ts'));

test('creates a blank scorecard with every fixed row', () => {
  const draft = state.createInitialCreditScoring();
  assert.equal(draft.redFlags.length, 12);
  assert.equal(draft.overlays.length, 12);
  assert.equal(Object.keys(draft.criteria).length, 35);
  assert.equal(draft.approvalStatus, 'not-submitted');
  assert.equal(draft.submittedSnapshot, null);
});

test('hydrates nested legacy state without losing edits or new defaults', () => {
  const hydrated = state.hydrateCreditScoring({
    profile: { requestedAmount: 500000 },
    redFlags: [{ id: 'red-flag-1', result: 'no', comments: 'Checked' }],
    criteria: { dscr: { value: 1.5 } },
    finalAssessment: { keyConditionsMitigants: 'Maintain deposits' },
  });
  assert.equal(hydrated.profile.requestedAmount, 500000);
  assert.equal(hydrated.profile.borrowerName, '');
  assert.equal(hydrated.redFlags.length, 12);
  assert.equal(hydrated.redFlags[0].comments, 'Checked');
  assert.equal(hydrated.criteria.dscr.value, 1.5);
  assert.equal(hydrated.criteria.dscr.evidenceBasis, '');
  assert.equal(hydrated.finalAssessment.keyConditionsMitigants, 'Maintain deposits');
  assert.equal(hydrated.approvalStatus, 'not-submitted');
});

test('prefill maps deterministic application and bureau values and keeps originals', () => {
  const draft = prefill.buildCreditScoringPrefill({
    borrowerName: 'Cesenia Milleno Santos',
    product: 'personal',
    employmentStatus: 'Employed',
    hasCollateral: 'no',
    desiredLoanAmount: 300000,
    proposedLoanAmount: 345000,
    bureau: {
      allReportsUploaded: true,
      hasAdverseFinding: false,
      cmapUploaded: true,
      cmapStatuses: ['No record found'],
      pgfcPaymentStatuses: ['Current'],
      pgfcExposure: 50000,
    },
  });
  assert.equal(draft.profile.borrowerName, 'Cesenia Milleno Santos');
  assert.equal(draft.profile.requestedAmount, 345000);
  assert.equal(draft.profile.existingPgfcExposure, 50000);
  assert.equal(draft.profile.incomeSource, 'employment-salary');
  assert.equal(draft.profile.collateralType, 'none-unsecured');
  assert.deepEqual(draft.profileOriginal, draft.profile);
  assert.equal(draft.criteria['credit-bureau'].value, 'clean');
  assert.equal(draft.criteria['cmap-checking'].value, 'clear');
  assert.equal(draft.criteria['pgfc-conduct'].value, 0);
});

test('prefill is conservative for incomplete or ambiguous sources', () => {
  const draft = prefill.buildCreditScoringPrefill({
    product: 'business',
    bureau: {
      allReportsUploaded: false,
      hasAdverseFinding: false,
      cmapUploaded: false,
      cmapStatuses: [],
      pgfcPaymentStatuses: ['Past due'],
      pgfcExposure: 0,
    },
    narrativeOnly: {
      residence: '<p>Seems positive</p>',
      saleability: 'Highly marketable based on the visit',
    },
  });
  assert.equal(draft.criteria['credit-bureau'].value, 'adverse-pending');
  assert.equal(draft.criteria['cmap-checking'].value, 'active-pending');
  assert.equal(draft.criteria['pgfc-conduct'].value, null);
  assert.equal(draft.criteria['residence-verification'].value, null);
  assert.equal(draft.criteria.saleability.value, null);
});

test('bank coverage, financial periods, and submitted appraisal values map exactly', () => {
  const draft = prefill.buildCreditScoringPrefill({
    product: 'business',
    bankStatements: [
      { statementFileName: 'bank.pdf', monthFrom: 'January', monthTo: 'June' },
    ],
    financialPeriods: [
      { period: '2023', populated: true, currentRatio: 1.1, debtToEquity: 2.8, netIncome: 80000, netWorth: 200000 },
      { period: '2024', populated: true, currentRatio: 1.5, debtToEquity: 2.1, netIncome: 100000, netWorth: 250000 },
      { period: '2025', populated: false, currentRatio: 0, debtToEquity: 0, netIncome: 0, netWorth: 0 },
    ],
    dscr: 1.5,
    appraisalReports: [
      { submitted: true, value: 2500000, kind: 'real-estate' },
      { submitted: false, value: 9000000, kind: 'chattel' },
    ],
  });
  assert.equal(draft.criteria['verified-bank-statements'].value, 'verified-six-months');
  assert.equal(draft.criteria['current-ratio'].value, 1.5);
  assert.equal(draft.criteria['debt-to-equity'].value, 2.1);
  assert.equal(draft.criteria['current-net-income'].value, 100000);
  assert.equal(draft.criteria['prior-net-income'].value, 80000);
  assert.equal(draft.criteria['current-net-worth'].value, 250000);
  assert.equal(draft.criteria.dscr.value, 1.5);
  assert.equal(draft.criteria['appraised-collateral-value'].value, 2500000);
  assert.equal(draft.profile.collateralType, 'real-estate');
});

test('sample data is deterministic, editable, and never auto-submitted', () => {
  const first = sample.buildSampleCreditScoring(state.createInitialCreditScoring());
  const second = sample.buildSampleCreditScoring(state.createInitialCreditScoring());
  assert.deepEqual(first, second);
  assert.equal(first.approvalStatus, 'not-submitted');
  assert.equal(first.submittedSnapshot, null);
  assert.equal(first.overlays.filter((item) => item.answer).length, 1);
  assert.equal(first.finalAssessment.finalClassification.overridden, true);
  assert.ok(first.criteria.dscr.evidenceBasis);
});

test('sample fill completes every editable scorecard field', () => {
  const draft = sample.buildSampleCreditScoring(state.createInitialCreditScoring());
  const computed = calculations.calculateCreditScoring(draft);

  for (const [id, result] of Object.entries(computed.criteria)) {
    if (result.applicable) assert.notEqual(result.status, 'missing', `${id} remains missing`);
    assert.ok(draft.criteria[id].evidenceBasis.trim(), `${id} has no evidence basis`);
  }
  assert.ok(draft.redFlags.every((item) => item.result !== 'pending' && item.comments.trim()));
  assert.ok(draft.overlays.every((item) => item.details.trim()));
  assert.notEqual(draft.finalAssessment.riskBasedPricing, null);
  assert.ok(draft.finalAssessment.riskAdjustedProfitability);
  assert.ok(draft.finalAssessment.policyRacException);
  assert.ok(draft.finalAssessment.highRiskWatchlistRequired);
  assert.ok(draft.finalAssessment.keyConditionsMitigants.trim());
  assert.equal(draft.finalAssessment.attested, true);
  assert.equal(draft.approvalStatus, 'not-submitted');
});

test('pending drafts are locked and submission stores a detached snapshot', () => {
  const draft = sample.buildSampleCreditScoring(state.createInitialCreditScoring());
  const computed = calculations.calculateCreditScoring(draft);
  const snapshot = calculations.buildCreditScoringSnapshot(draft, computed, '2026-10-27T09:00:00.000Z');
  const submitted = state.submitCreditScoringDraft(draft, snapshot);
  const unchanged = state.patchCreditScoringProfile(submitted, { requestedAmount: 1 });
  assert.equal(submitted.approvalStatus, 'pending-approval');
  assert.equal(submitted.submittedAt, '2026-10-27T09:00:00.000Z');
  assert.equal(unchanged.profile.requestedAmount, submitted.profile.requestedAmount);
  draft.profile.requestedAmount = 1;
  assert.notEqual(submitted.submittedSnapshot.draft.profile.requestedAmount, 1);
});

test('a pending scorecard can be approved or declined; a declined one reopens for revision', () => {
  const draft = sample.buildSampleCreditScoring(state.createInitialCreditScoring());
  assert.deepEqual([draft.decidedAt, draft.decidedBy, draft.declineReason], [null, null, null]);
  const computed = calculations.calculateCreditScoring(draft);
  const snapshot = calculations.buildCreditScoringSnapshot(draft, computed, '2026-10-27T09:00:00.000Z');
  const pending = state.submitCreditScoringDraft(draft, snapshot);

  // Nothing to decide before submission.
  assert.equal(state.approveCreditScoringDraft(draft, 'Jaime Reyes', '2026-11-04T01:00:00.000Z'), draft);

  const approved = state.approveCreditScoringDraft(pending, 'Jaime Reyes', '2026-11-04T01:00:00.000Z');
  assert.deepEqual([approved.approvalStatus, approved.decidedBy, approved.decidedAt], ['approved', 'Jaime Reyes', '2026-11-04T01:00:00.000Z']);
  assert.equal(state.patchCreditScoringProfile(approved, { requestedAmount: 1 }).profile.requestedAmount, approved.profile.requestedAmount);

  const declined = state.declineCreditScoringDraft(pending, 'Collateral not verified', '2026-11-04T02:00:00.000Z');
  assert.deepEqual([declined.approvalStatus, declined.declineReason], ['declined', 'Collateral not verified']);
  assert.equal(declined.submittedSnapshot.computed.totalScore, pending.submittedSnapshot.computed.totalScore);
  assert.equal(state.patchCreditScoringProfile(declined, { requestedAmount: 1 }).profile.requestedAmount, 1);

  const resubmitted = state.submitCreditScoringDraft(declined, snapshot);
  assert.deepEqual([resubmitted.approvalStatus, resubmitted.decidedAt, resubmitted.decidedBy, resubmitted.declineReason], ['pending-approval', null, null, null]);
});
