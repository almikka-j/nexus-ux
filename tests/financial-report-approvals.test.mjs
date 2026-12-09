import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function load() {
  const source = readFileSync(new URL('../src/sections/admin/financial-report-approvals.ts', import.meta.url), 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  runInNewContext(output, { exports, require: (name) => assert.fail(`Unexpected import: ${name}`) });
  return exports;
}

const plain = (value) => JSON.parse(JSON.stringify(value));
const PERIODS = ['2023', '2024', '2025', 'interim', 'projected'];
const emptyStatementPeriod = () => ({
  grossSales: '', salesReturns: '', costOfGoodsSold: '', operatingExpenses: '', otherIncomeExpense: '',
  interestExpense: '', provisionForTaxes: '', depreciation: '',
  currentAssets: [], nonCurrentAssets: [], currentLiabilities: [], nonCurrentLiabilities: [], equity: [],
  balanceSheetSaved: false,
});
const emptyHighlightsPeriod = () => ({
  daysInventory: '', daysReceivable: '', daysPayable: '', ebitda: '', totalLoans: '',
  annualDebtService: '', rating: '', adjustedRate: '',
});
function emptyReview() {
  return {
    financialStatement: Object.fromEntries(PERIODS.map((p) => [p, emptyStatementPeriod()])),
    financialHighlights: Object.fromEntries(PERIODS.map((p) => [p, emptyHighlightsPeriod()])),
    cashFlowStatement: { savedAt: null },
    financialEvaluationOverview: { dashboard: { character: { riskFlag: '', assessment: '' } }, capital: { fs: { checked: false, remarks: '' } } },
  };
}

test('fresh approvals are all not submitted', () => {
  const { createInitialFinancialReportApprovals, FINANCIAL_REPORT_PARTS } = load();
  assert.deepEqual(plain(FINANCIAL_REPORT_PARTS), [
    { key: 'financial-statement', label: 'Financial Statement' },
    { key: 'financial-highlights', label: 'Financial Highlights' },
    { key: 'overview', label: 'Financial Evaluation Overview' },
    { key: 'cash-flow', label: 'Cash Flow Statement' },
  ]);
  const initial = plain(createInitialFinancialReportApprovals());
  for (const part of ['financial-statement', 'financial-highlights', 'overview', 'cash-flow']) {
    assert.deepEqual(initial[part], { status: 'not-submitted', submittedAt: null, decidedAt: null, decidedBy: null, declineReason: null });
  }
});

test('hydrate fills missing parts and ignores junk', () => {
  const { hydrateFinancialReportApprovals } = load();
  assert.equal(plain(hydrateFinancialReportApprovals(undefined))['cash-flow'].status, 'not-submitted');
  const hydrated = plain(
    hydrateFinancialReportApprovals({
      'financial-statement': { status: 'approved', submittedAt: 'a', decidedAt: 'b', decidedBy: 'Jaime Reyes', declineReason: null },
      'financial-highlights': { status: 'bogus' },
      junk: true,
    })
  );
  assert.equal(hydrated['financial-statement'].status, 'approved');
  assert.equal(hydrated['financial-statement'].decidedBy, 'Jaime Reyes');
  assert.equal(hydrated['financial-highlights'].status, 'not-submitted');
  assert.equal(hydrated['cash-flow'].status, 'not-submitted');
  assert.equal(hydrated.junk, undefined);
});

test('filled predicates per part', () => {
  const { isFinancialReportPartFilled } = load();
  const review = emptyReview();
  for (const part of ['financial-statement', 'financial-highlights', 'overview', 'cash-flow']) {
    assert.equal(isFinancialReportPartFilled(part, review), false, part);
  }
  review.financialStatement['2024'].grossSales = '100000';
  review.financialHighlights.interim.rating = 'A';
  review.cashFlowStatement.savedAt = '2026-10-28T00:00:00.000Z';
  review.financialEvaluationOverview.capital.fs.checked = true;
  for (const part of ['financial-statement', 'financial-highlights', 'overview', 'cash-flow']) {
    assert.equal(isFinancialReportPartFilled(part, review), true, part);
  }
  const linesOnly = emptyReview();
  linesOnly.financialStatement['2023'].equity = [{ id: 'x', label: 'Capital', value: '5000' }];
  assert.equal(isFinancialReportPartFilled('financial-statement', linesOnly), true);
});

function withApprovals(review, statuses) {
  const { createInitialFinancialReportApprovals } = load();
  const approvals = createInitialFinancialReportApprovals();
  for (const [part, status] of Object.entries(statuses)) approvals[part] = { ...approvals[part], status };
  return { ...review, financialReportApprovals: approvals };
}

test('gate: none filled blocks with none-filled', () => {
  const { getFinancialEndorsementGate } = load();
  const gate = plain(getFinancialEndorsementGate(withApprovals(emptyReview(), {})));
  assert.deepEqual(gate, { canEndorse: false, filledParts: [], blockingParts: [], reason: 'none-filled' });
});

test('gate: filled parts must all be approved', () => {
  const { getFinancialEndorsementGate } = load();
  const review = emptyReview();
  review.financialStatement['2024'].grossSales = '1';
  review.cashFlowStatement.savedAt = 'now';
  const blocked = plain(getFinancialEndorsementGate(withApprovals(review, { 'financial-statement': 'approved', 'cash-flow': 'pending-approval' })));
  assert.deepEqual(blocked, {
    canEndorse: false,
    filledParts: ['financial-statement', 'cash-flow'],
    blockingParts: ['cash-flow'],
    reason: 'awaiting-approval',
  });
  const open = plain(getFinancialEndorsementGate(withApprovals(review, { 'financial-statement': 'approved', 'cash-flow': 'approved' })));
  assert.equal(open.canEndorse, true);
  assert.equal(open.reason, null);
});

test('gate: unfilled parts never block', () => {
  const { getFinancialEndorsementGate } = load();
  const review = emptyReview();
  review.financialHighlights['2025'].ebitda = '10';
  const gate = plain(getFinancialEndorsementGate(withApprovals(review, { 'financial-highlights': 'approved', 'cash-flow': 'declined' })));
  assert.equal(gate.canEndorse, true);
  assert.deepEqual(gate.filledParts, ['financial-highlights']);
});
