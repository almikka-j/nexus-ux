import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });
const PERIODS = ['2024', '2025', '2026', 'interim', 'projected'];
const LABELS = { 2024: '2024', 2025: '2025', 2026: '2026', interim: 'Interim', projected: 'Projected' };

function load(path, modules = {}, jsxOn = false) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, ...(jsxOn ? { jsx: ts.JsxEmit.ReactJSX } : {}) },
    }).outputText,
    {
      exports,
      require(name) {
        if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
        assert.ok(name in modules, `Unexpected import: ${name}`);
        return modules[name];
      },
    }
  );
  return exports;
}

const model = load('../src/sections/admin/financial-statement-model.ts');
const calcs = load('../src/sections/admin/financial-summary-calcs.ts', {
  './financial-statement-model': model,
  'src/auth/admin-context': { FINANCIAL_PERIODS: PERIODS },
});
const approvals = load('../src/sections/admin/financial-report-approvals.ts');

function blankPeriod() {
  return {
    grossSales: '', salesReturns: '', costOfGoodsSold: '', operatingExpenses: '', otherIncomeExpense: '',
    interestExpense: '', provisionForTaxes: '', depreciation: '', balanceSheetSaved: false,
    balanceSheet: model.createBlankBalanceSheet(),
  };
}

function render({ status = 'not-submitted', filled = true, productLine = 'Retail', decidedBy = null } = {}) {
  const calls = [];
  const statement = Object.fromEntries(PERIODS.map((p) => [p, blankPeriod()]));
  if (filled) statement['2024'].grossSales = '1000';
  const reportApprovals = approvals.createInitialFinancialReportApprovals();
  reportApprovals['financial-statement'] = { ...reportApprovals['financial-statement'], status, decidedBy, decidedAt: decidedBy ? '2026-10-28T00:00:00.000Z' : null };
  const review = {
    financialStatement: statement,
    financialStatementDetails: { productLine, amd: '', remarks: '<p>ok</p>', submittedAt: null },
    financialReportApprovals: reportApprovals,
  };
  const record = (name) => (...args) => calls.push([name, ...args]);
  const modules = {
    react: { useState: (initial) => [initial, () => {}], useRef: (current) => ({ current }) },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review,
        adminUser: { firstName: 'Ana', lastName: 'Cruz' },
        setFinancialStatementField: record('field'),
        setBalanceSheetValue: record('balance'),
        setFinancialStatementDetails: record('details'),
        submitFinancialReportForApproval: record('submit'),
        resetFinancialReportApproval: record('reset'),
      }),
      FINANCIAL_PERIODS: PERIODS,
      FINANCIAL_PERIOD_LABELS: LABELS,
    },
    'src/auth/registration-context': {
      useRegistration: () => ({
        signUpData: { firstName: 'Maria', lastName: 'Santos' },
        application: { financialInfo: { desiredLoanAmount: 250000 } },
      }),
    },
    'src/auth/financial-statement-details': {
      submitFinancialStatementDetails: (current, submittedAt) => ({ ...current, submittedAt }),
    },
    'src/utils/format-number': { fCurrency: (value) => `₱${value}` },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/rich-text-field': { RichTextField: 'RichTextField' },
    'src/components/admin-ui': { formatAdminDate: (value) => String(value ?? ''),
      adminCardSx: { marker: 'card' },
      adminTypographySx: { cardTitle: { marker: 'card-title' }, denseSubtitle: { marker: 'dense' } },
      ADMIN_CARD_STACK_SPACING: 2,
      AdminFactChip: 'AdminFactChip',
      AdminFactChipRow: 'AdminFactChipRow',
      AdminSignOff: 'AdminSignOff',
      AdminDataGrid: 'AdminDataGrid',
      AdminDataGridSectionRow: 'AdminDataGridSectionRow',
      AdminDataGridInputRow: 'AdminDataGridInputRow',
      AdminDataGridComputedRow: 'AdminDataGridComputedRow',
      AdminDataGridStatusRow: 'AdminDataGridStatusRow',
    },
    './financial-statement-model': model,
    './financial-summary-calcs': calcs,
    './financial-report-approvals': approvals,
    './financial-statement-report': { FinancialStatementComputedReport: 'FinancialStatementComputedReport' },
  };
  const { FinancialStatementModal } = load('../src/sections/admin/financial-statement-modal.tsx', modules, true);
  return { tree: FinancialStatementModal({ open: true, onClose: () => {} }), calls };
}

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return findAll(node.type(node.props), predicate);
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
}
const textOf = (node) =>
  Array.isArray(node) ? node.map(textOf).join('') : node && typeof node === 'object' ? textOf(node.props?.children) : node == null || typeof node === 'boolean' ? '' : String(node);
const byType = (tree, type) => findAll(tree, (node) => node.type === type);
const plain = (value) => JSON.parse(JSON.stringify(value));

test('the sticky header holds Submit for Approval; applicant facts sit in the body', () => {
  const { tree } = render();
  assert.equal(tree.type, 'Dialog');
  assert.equal(tree.props.maxWidth, 'xl');
  const title = byType(tree, 'DialogTitle')[0];
  assert.equal(title.props.sx.position, 'sticky');
  assert.equal(byType(title, 'AdminFactChip').length, 0);
  assert.ok(byType(title, 'Button').some((button) => textOf(button).includes('Submit for Approval')));
  const body = byType(tree, 'DialogContent')[0];
  assert.deepEqual(byType(body, 'AdminFactChip').map((chip) => chip.props.label), ['Applicant', 'Amount Applied']);
});

test('the income statement grid lists inputs and computed rows in reference order', () => {
  const { tree } = render();
  const grid = byType(tree, 'AdminDataGrid')[0];
  assert.deepEqual(plain(grid.props.columns).map((column) => column.key), PERIODS);
  assert.equal(grid.props.columns[0].sublabel, '12 Mos.');
  const rows = findAll(grid, (node) => node.type === 'AdminDataGridInputRow' || node.type === 'AdminDataGridComputedRow').map(
    (node) => node.props.label
  );
  assert.deepEqual(rows, [
    'Gross Sales / Net Sales',
    'Less: Cost of Goods Sold',
    'Gross Profit',
    'Less: Operating Expenses',
    'Operating Income Before Other Income (Expenses)',
    'Other Income / (Expense)',
    'Operating Income',
    'Less: Interest Expense',
    'Net Income Before Tax',
    'Less: Provision for Taxes',
    'Net Income After Tax',
    'Add back: Depreciation',
    'EBITDA',
  ]);
});

test('the balance sheet lists every fixed row under its band with totals and a tally', () => {
  const { tree } = render();
  const grid = byType(tree, 'AdminDataGrid')[1];
  assert.deepEqual(byType(grid, 'AdminDataGridSectionRow').map((row) => row.props.label), [
    'Current Assets', 'Non-Current Assets', 'Current Liabilities', 'Non-Current Liabilities', 'Equity',
  ]);
  assert.equal(byType(grid, 'AdminDataGridInputRow').length, 41);
  const totals = byType(grid, 'AdminDataGridComputedRow').map((row) => row.props.label);
  assert.ok(totals.includes('Total Current Assets'));
  assert.ok(totals.includes('Total Assets'));
  assert.ok(totals.includes('Total Liabilities & Equity'));
  assert.equal(byType(grid, 'AdminDataGridStatusRow')[0].props.label, 'Tally');
});

test('committing a figure saves it, and resets an approved statement', () => {
  const approved = render({ status: 'approved', decidedBy: 'Jaime Reyes' });
  const cash = byType(approved.tree, 'AdminDataGridInputRow').find((row) => row.props.label === 'Cash');
  cash.props.onCommit('2024', '500');
  assert.deepEqual(plain(approved.calls), [['balance', '2024', 'cash', '500'], ['reset', 'financial-statement']]);

  const draft = render();
  byType(draft.tree, 'AdminDataGridInputRow').find((row) => row.props.label === 'Less: Cost of Goods Sold').props.onCommit('2025', '20');
  assert.deepEqual(plain(draft.calls), [['field', '2025', 'costOfGoodsSold', '20']]);
});

test('financial ratios list 17 rows under five bands with growth columns', () => {
  const { tree } = render();
  const grid = byType(tree, 'AdminDataGrid')[2];
  assert.deepEqual(plain(grid.props.columns).map((column) => column.label), [
    '2024', '2025', 'Growth %', '2026', 'Growth %', 'Interim', 'Growth %', 'Projected', 'Growth %',
  ]);
  assert.deepEqual(byType(grid, 'AdminDataGridSectionRow').map((row) => row.props.label), [
    'Liquidity Ratios', 'Activity Ratios', 'Profitability Ratios', 'Leverage Ratios', 'Solvency Ratios',
  ]);
  const rows = byType(grid, 'AdminDataGridComputedRow');
  assert.equal(rows.length, 17);
  // An empty statement has no current liabilities → no current ratio.
  assert.equal(rows.find((row) => row.props.label === 'Current Ratio').props.values['2024'], '—');
});

test('computed report, remarks and sign-off follow the ratios', () => {
  const pending = render({ status: 'pending-approval' });
  assert.equal(byType(pending.tree, 'FinancialStatementComputedReport').length, 1);
  assert.equal(byType(pending.tree, 'RichTextField')[0].props.value, '<p>ok</p>');
  const signOff = plain(byType(pending.tree, 'AdminSignOff')[0].props.entries);
  assert.equal(signOff[0].label, 'Prepared By');
  assert.equal(signOff[0].name, 'Ana Cruz');
  assert.equal(signOff[1].label, 'Noted By');
  assert.equal(signOff[1].pending, true);

  const approved = plain(byType(render({ status: 'approved', decidedBy: 'Jaime Reyes' }).tree, 'AdminSignOff')[0].props.entries);
  assert.equal(approved[1].name, 'Jaime Reyes');
  assert.equal(approved[1].pending, false);
});

test('Submit for Approval validates Product Line, then submits; disabled when unfilled or pending', () => {
  const ok = render();
  const submit = byType(ok.tree, 'Button').find((button) => textOf(button).includes('Submit for Approval'));
  submit.props.onClick();
  assert.deepEqual(plain(ok.calls).map((call) => call[0]), ['details', 'submit']);

  const missing = render({ productLine: '  ' });
  byType(missing.tree, 'Button').find((button) => textOf(button).includes('Submit for Approval')).props.onClick();
  assert.deepEqual(plain(missing.calls), []);

  const unfilled = byType(render({ filled: false }).tree, 'Button').find((button) => textOf(button).includes('Submit for Approval'));
  assert.equal(unfilled.props.disabled, true);
  const pending = byType(render({ status: 'pending-approval' }).tree, 'Button').find((button) => textOf(button).includes('For Approval'));
  assert.equal(pending.props.disabled, true);
});
