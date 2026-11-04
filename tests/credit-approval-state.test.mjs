import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const plain = (value) => JSON.parse(JSON.stringify(value));
const cache = new Map();
function loadTsModule(path) {
  const absolute = resolve(path);
  if (cache.has(absolute)) return cache.get(absolute);
  const { outputText } = ts.transpileModule(readFileSync(absolute, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const exports = {};
  cache.set(absolute, exports);
  runInNewContext(outputText, {
    exports,
    module: { exports },
    require(specifier) {
      const base = resolve(dirname(absolute), specifier);
      const target = [base, `${base}.ts`].find(existsSync);
      assert.ok(target, `Cannot resolve ${specifier} from ${absolute}`);
      return loadTsModule(target);
    },
  });
  return exports;
}

const root = fileURLToPath(new URL('../src/sections/admin/credit-approval/', import.meta.url));
const state = loadTsModule(resolve(root, 'credit-approval-state.ts'));
const report = loadTsModule(resolve(root, 'credit-approval-report.ts'));
const sample = loadTsModule(resolve(root, 'sample-credit-approval.ts'));

const STEP_KEYS = ['initialChecking', 'callReport', 'creditInvestigation', 'appraisal', 'financialEvaluation', 'creditScoring'];

function blankSource() {
  return {
    applicationNo: 'PGF-001', date: '', accountName: '', address: '', contactNo: '', natureOfWork: '',
    loanProduct: '', subLoanFacility: '', facilityType: '', pep: '', loanType: '', loanPurpose: '', repaymentSource: '',
    requestedAmount: null, proposedAmount: null, interestRate: '', loanTermMonths: null,
    steps: Object.fromEntries(STEP_KEYS.map((key) => [key, { status: 'not-started', summary: '' }])),
    dscr: null, scoring: null, paymentHistory: '', riskDrivers: [], keyCondition: '',
  };
}

test('blank draft and hydration of old storage', () => {
  const blank = plain(state.createInitialCreditApproval());
  assert.equal(blank.decision, '');
  assert.equal(blank.decidedAt, null);
  assert.deepEqual([blank.submittedAt, blank.submittedSnapshot, blank.sampleProfile], [null, null, '']);
  assert.equal(blank.racCompliance, '');
  assert.deepEqual(plain(state.hydrateCreditApproval(undefined)), blank);
  assert.deepEqual(plain(state.hydrateCreditApproval({ loanCycle: '2' })), { ...blank, loanCycle: '2' });
});

test('submit for review freezes the report and locks it; only a review can decide', () => {
  const snapshot = { source: { applicationNo: 'PGF-1' }, report: { risks: 'Capacity' } };
  const draft = state.createInitialCreditApproval();
  assert.equal(state.creditApprovalStatus(draft), 'not-submitted');
  assert.equal(state.decideCreditApprovalDraft(draft, 'approved', '', 'Jaime Reyes', 't'), draft);
  const submitted = state.submitCreditApprovalDraft(draft, snapshot, '2026-11-05T00:00:00Z', '  Proceed: collateral covers 2x  ');
  assert.deepEqual([submitted.submittedAt, plain(submitted.submittedSnapshot)], ['2026-11-05T00:00:00Z', snapshot]);
  assert.equal(submitted.aoJustification, 'Proceed: collateral covers 2x');
  assert.equal(state.creditApprovalStatus(submitted), 'for-review');
  assert.equal(state.isCreditApprovalLocked(submitted), true);
  assert.equal(state.submitCreditApprovalDraft(submitted, snapshot, 'later', ''), submitted);
});

test('a decision other than Approved needs remarks; Returned and Declined reopen for revision', () => {
  const submitted = state.submitCreditApprovalDraft(state.createInitialCreditApproval(), { source: {}, report: {} }, 's', '');
  assert.equal(state.decideCreditApprovalDraft(submitted, 'declined', '  ', 'Jaime Reyes', 't'), submitted);
  assert.equal(state.decideCreditApprovalDraft(submitted, '', '', 'Jaime Reyes', 't'), submitted);
  const approved = state.decideCreditApprovalDraft(submitted, 'approved', '', 'Jaime Reyes', '2026-11-05T00:00:00Z');
  assert.deepEqual([approved.decision, approved.decidedBy, approved.decidedAt], ['approved', 'Jaime Reyes', '2026-11-05T00:00:00Z']);
  assert.equal(state.creditApprovalStatus(approved), 'approved');
  assert.equal(state.isCreditApprovalLocked(approved), true);
  assert.equal(state.decideCreditApprovalDraft(approved, 'declined', 'late', 'x', 't'), approved);
  const returned = state.decideCreditApprovalDraft(submitted, 'returned', ' Need updated ITR ', 'Jaime Reyes', 't');
  assert.equal(returned.decisionRemarks, 'Need updated ITR');
  assert.equal(state.isCreditApprovalLocked(returned), false);
  const resubmitted = state.submitCreditApprovalDraft(returned, { source: {}, report: {} }, 's2', '');
  assert.deepEqual([resubmitted.decision, resubmitted.decisionRemarks, resubmitted.decidedBy, resubmitted.submittedAt], ['', '', null, 's2']);
});

test('positive and negative samples fill the officer inputs and the whole report, never submitting', () => {
  const positive = sample.buildSampleCreditApproval(state.createInitialCreditApproval(), 'positive');
  const negative = sample.buildSampleCreditApproval(state.createInitialCreditApproval(), 'negative');
  assert.deepEqual([positive.sampleProfile, negative.sampleProfile], ['positive', 'negative']);
  for (const filled of [positive, negative]) {
    assert.deepEqual([filled.decision, filled.submittedAt, filled.aoJustification], ['', null, '']);
    assert.ok(filled.racCompliance && filled.riskClassification && filled.approvalAuthority);
  }
  const base = { ...blankSource(), accountName: 'Maria Santos', applicationNo: 'PGF-9' };
  const good = report.buildCreditApprovalReport(sample.buildSampleCreditApprovalSource('positive', base));
  const bad = report.buildCreditApprovalReport(sample.buildSampleCreditApprovalSource('negative', base));
  assert.equal(sample.buildSampleCreditApprovalSource('positive', base).accountName, 'Maria Santos');
  assert.ok(good.indicators.every((row) => row.result !== '—'));
  assert.ok(good.assessment.every((row) => row.status === 'complete'));
  assert.equal(good.negativeFindings.length, 0);
  assert.ok(bad.negativeFindings.length >= 2);
});

test('negative findings come from declined steps, DSCR below 1, delayed payments, elevated risk and PEP', () => {
  const steps = Object.fromEntries(STEP_KEYS.map((key) => [key, { status: 'complete', summary: 'ok' }]));
  steps.initialChecking = { status: 'declined', summary: 'Bureau: Negative findings' };
  const built = plain(report.buildCreditApprovalReport({
    ...blankSource(), steps, dscr: 0.82, paymentHistory: 'Major Delays', pep: 'Yes',
    scoring: { riskBasedPricing: null, appraisedValue: null, aggregateExposure: 0, ltv: null, residualRisk: 'High', mitigants: '' },
  }));
  assert.deepEqual(built.negativeFindings, [
    'Initial Checking: Bureau: Negative findings',
    'DSCR 0.82x is below 1.00x',
    'Payment history: Major Delays',
    'Overall credit risk: High',
    'Politically exposed person (PEP)',
  ]);
  assert.deepEqual(plain(report.buildCreditApprovalReport(blankSource()).negativeFindings), []);
});

test('report builder shows — for every missing upstream value without throwing', () => {
  const built = plain(report.buildCreditApprovalReport(blankSource()));
  assert.deepEqual(built.facilitySummary.map(([label]) => label), [
    'Loan Purpose', 'Loan Type', 'Final Recommended Amount', 'Interest Rate', 'Loan Term', 'Mode of Payments',
  ]);
  assert.deepEqual(built.facilitySummary.map(([, value]) => value), ['—', '—', '—', '—', '—', 'Post Dated Check']);
  assert.deepEqual(built.assessment.map((row) => row.source), [
    '1. Initial Checking', '2. Call Report Validation', '3. Credit Investigation', '4. Appraisal Reports', '5. Financial Evaluation', '6. Credit Scoring',
  ]);
  assert.ok(built.assessment.every((row) => row.status === 'not-started' && row.summary === '—'));
  assert.deepEqual(built.indicators.map((row) => row.label), ['DSCR', 'Appraised Collateral Value', 'Total Secured Exposure / LTV', 'Payment History', 'Overall Credit Risk']);
  assert.ok(built.indicators.every((row) => row.result === '—'));
  assert.deepEqual(built.recommendation, { loanAmount: '—', interestRate: '—', term: '—' });
  assert.deepEqual([built.risks, built.mitigants], ['—', '—']);
});

test('report builder prefers the scorecard, then the call report, then the application', () => {
  const source = {
    ...blankSource(),
    loanType: 'Business', loanPurpose: 'Additional Working Capital', requestedAmount: 500000, proposedAmount: 450000,
    interestRate: '1.5% monthly', loanTermMonths: 24, dscr: 1.456, paymentHistory: 'On time',
    riskDrivers: ['Capacity', 'Collateral'], keyCondition: 'Assign receivables',
    scoring: {
      riskBasedPricing: 18, appraisedValue: 1200000, aggregateExposure: 600000, ltv: 50, residualRisk: 'Moderate', mitigants: 'REM on Lot 12',
    },
  };
  const built = plain(report.buildCreditApprovalReport(source));
  assert.deepEqual(built.facilitySummary.map(([, value]) => value).slice(0, 5), [
    'Additional Working Capital', 'Business', '₱450,000.00', '18% p.a.', '24 months',
  ]);
  assert.deepEqual(built.indicators.map((row) => row.result), ['1.46x', '₱1,200,000.00', '₱600,000.00 · LTV 50.00%', 'On time', 'Moderate']);
  assert.deepEqual(built.recommendation, { loanAmount: '₱450,000.00', interestRate: '18% p.a.', term: '24 months' });
  assert.equal(built.risks, 'Capacity, Collateral');
  assert.equal(built.mitigants, 'REM on Lot 12');
  const noScore = plain(report.buildCreditApprovalReport({ ...source, scoring: null, proposedAmount: null }));
  assert.deepEqual(noScore.recommendation, { loanAmount: '₱500,000.00', interestRate: '1.5% monthly', term: '24 months' });
  assert.equal(noScore.mitigants, 'Assign receivables');
});
