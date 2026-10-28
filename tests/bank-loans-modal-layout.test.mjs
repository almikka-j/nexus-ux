import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });
const plain = (value) => JSON.parse(JSON.stringify(value));

function blankRow(id, data = {}) {
  return {
    id, institution: '', facility: '', approvedAmount: '', amountPreviousYear: '', amountOutstanding: '',
    balanceAsOfDate: '', projectionAmount: '', security: '', dateGranted: '', expiry: '', term: '',
    interestRate: '', principalPaid: '', paymentHandling: '', principalAmortizationPerMonth: '',
    interestAmortizationPerMonth: '', principalPaymentAsOf: '', interestPaymentAsOf: '',
    projectedPrincipalPaymentDec: '', projectedInterestDec: '', ...data,
  };
}

const parseNum = (raw) => {
  const n = Number(String(raw ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};

function render({ states = [] } = {}) {
  const calls = [];
  const record = (name) => (...args) => calls.push([name, ...args]);
  const queue = [...states];
  const bankLoans = {
    bankRows: [
      blankRow('b1', { institution: 'BDO', facility: 'Term Loan', amountOutstanding: '600', approvedAmount: '1000', projectionAmount: '50' }),
      blankRow('b2', { amountOutstanding: '400' }),
    ],
    pgfcRows: [blankRow('p1', { amountOutstanding: '100' })],
    proposed: { projectionAmount: '', interestRate: '', principalPaymentAsOfDate: '', interestPaymentAsOfDate: '', projectedPrincipalPaymentDec: '', projectedInterestDec: '' },
  };
  const modules = {
    react: { useState: (initial) => [queue.length ? queue.shift() : initial, record('setState')] },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'react-number-format': { NumericFormat: 'NumericFormat' },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review: { bankLoans, financialHighlights: {}, financialStatement: {} },
        addBankLoanRow: record('add'),
        updateBankLoanRow: record('update'),
        removeBankLoanRow: record('remove'),
        setPgfcProposedLoan: record('proposed'),
      }),
    },
    'src/auth/registration-context': {
      useRegistration: () => ({
        signUpData: { firstName: 'Maria', lastName: 'Santos' },
        application: { financialInfo: { desiredLoanAmount: 250000 } },
      }),
    },
    'src/utils/format-number': { fCurrency: (value) => `₱${value}` },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/admin-ui': {
      TONE_COLORS: { info: { solid: '#3448B0' } },
      adminCardSx: { marker: 'card' },
      adminTypographySx: { cardTitle: { marker: 'card-title' }, denseSubtitle: { marker: 'dense' }, fieldLabel: { marker: 'field' } },
      outlinedNavyButtonSx: { marker: 'outlined' },
      ADMIN_CARD_STACK_SPACING: 2,
      AdminFactChip: 'AdminFactChip',
      AdminFactChipRow: 'AdminFactChipRow',
      AdminTypePill: 'AdminTypePill',
      AdminFormGroupLabel: 'AdminFormGroupLabel',
      AdminSegmentedControl: 'AdminSegmentedControl',
    },
    './financial-summary-calcs': {
      parseNum,
      fRatio: (value) => (value === null ? '—' : value.toFixed(2)),
      computeDscr: () => ({ asOf: { pct100: 1.5 } }),
      computeBankLoanTotals: (rows) => ({
        approvedAmount: rows.reduce((t, r) => t + parseNum(r.approvedAmount), 0),
        amountPreviousYear: 0,
        amountOutstanding: rows.reduce((t, r) => t + parseNum(r.amountOutstanding), 0),
        projectionAmount: rows.reduce((t, r) => t + parseNum(r.projectionAmount), 0),
      }),
    },
    './bank-loan-report': { BankLoanReportContent: 'BankLoanReportContent' },
  };
  const source = readFileSync(new URL('../src/sections/admin/bank-loans-modal.tsx', import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(
    ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    {
      exports,
      crypto: { randomUUID: () => 'new-id' },
      require(name) {
        if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
        assert.ok(name in modules, `Unexpected import: ${name}`);
        return modules[name];
      },
    }
  );
  return { tree: exports.BankLoansModal({ open: true, onClose: () => {} }), calls, exports };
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
const buttonNamed = (tree, label) => byType(tree, 'Button').find((button) => textOf(button).trim() === label);

test('wide dialog, sticky title, applicant facts in the body', () => {
  const { tree } = render();
  assert.equal(tree.props.maxWidth, 'xl');
  const title = byType(tree, 'DialogTitle')[0];
  assert.equal(title.props.sx.position, 'sticky');
  assert.equal(byType(title, 'AdminFactChip').length, 0);
  const body = byType(tree, 'DialogContent')[0];
  const facts = byType(body, 'AdminFactChip').slice(0, 4).map((chip) => [chip.props.label, chip.props.value]);
  assert.deepEqual(facts, [
    ['Applicant', 'Maria Santos'],
    ['Amount Applied', '₱250000'],
    ['Existing Loan Balance', '₱1100'],
    ['DSCR (100%, as of date)', '1.50'],
  ]);
});

test('loans card: filter with counts, totals for the filter, a card per loan', () => {
  const { tree } = render();
  const filter = byType(tree, 'AdminSegmentedControl')[0];
  assert.deepEqual(plain(filter.props.options), [
    { value: 'all', label: 'All', count: 3 },
    { value: 'bank', label: 'Bank Loans', count: 2 },
    { value: 'pgfc', label: 'PGFC Loan Balance', count: 1 },
  ]);
  const labels = byType(tree, 'AdminFactChip').map((chip) => chip.props.label);
  assert.ok(['Outstanding', 'Projection', 'Approved'].every((label) => labels.includes(label)));
  assert.deepEqual(byType(tree, 'AdminTypePill').map((pill) => pill.props.label), ['BANK', 'BANK', 'PGFC']);
  assert.equal(findAll(tree, (node) => node.type === 'Typography' && textOf(node) === 'BDO — Term Loan').length, 1);

  const bankOnly = render({ states: ['bank'] }).tree;
  assert.deepEqual(byType(bankOnly, 'AdminTypePill').map((pill) => pill.props.label), ['BANK', 'BANK']);
  assert.equal(byType(bankOnly, 'AdminFactChip').find((chip) => chip.props.label === 'Outstanding').props.value, '₱1000');
});

test('Remove deletes that loan; Edit and Add loan open the editor', () => {
  const { tree, calls } = render();
  byType(tree, 'Button').filter((button) => textOf(button).trim() === 'Remove')[2].props.onClick();
  byType(tree, 'Button').filter((button) => textOf(button).trim() === 'Edit')[0].props.onClick();
  buttonNamed(tree, 'Add loan').props.onClick();
  const plainCalls = plain(calls);
  assert.deepEqual(plainCalls[0], ['remove', 'pgfc', 'p1']);
  assert.equal(plainCalls[1][1].id, 'b1');
  assert.equal(plainCalls[1][1].values.institution, 'BDO');
  assert.deepEqual([plainCalls[2][1].id, plainCalls[2][1].kind], [null, 'bank']);
});

test('the new-loan editor has four numbered groups and saves through addBankLoanRow', () => {
  const { id: _id, ...values } = blankRow('x', { institution: 'PGFC' });
  const editor = { id: null, kind: 'pgfc', values };
  const { tree, calls } = render({ states: ['all', editor] });
  assert.deepEqual(byType(tree, 'AdminFormGroupLabel').map((label) => label.props.title).slice(0, 4), [
    'Loan', 'Terms', 'Balances', 'Payments',
  ]);
  const kind = byType(tree, 'AdminSegmentedControl')[1];
  assert.deepEqual(plain(kind.props.options).map((option) => option.label), ['Bank Loan', 'PGFC Loan Balance']);
  assert.equal(kind.props.value, 'pgfc');
  const save = byType(tree, 'Button').filter((button) => textOf(button).trim() === 'Add loan').at(-1);
  save.props.onClick();
  const [name, rowKind, data] = plain(calls).find((call) => call[0] === 'add');
  assert.deepEqual([name, rowKind, data.institution, 'id' in data], ['add', 'pgfc', 'PGFC', false]);
});

test('editing an existing loan saves through updateBankLoanRow', () => {
  const editor = { id: 'b2', kind: 'bank', values: blankRow('b2', { term: '12' }) };
  const { tree, calls } = render({ states: ['all', editor] });
  assert.equal(byType(tree, 'AdminSegmentedControl').length, 1);
  buttonNamed(tree, 'Save').props.onClick();
  const update = plain(calls).find((call) => call[0] === 'update');
  assert.deepEqual([update[1], update[2], update[3].term], ['bank', 'b2', '12']);
});

test('PGFC proposed loan and the inline Bank Loan Report follow the loans', () => {
  const { tree, calls } = render();
  const titles = findAll(tree, (node) => node.type === 'Typography' && node.props.sx?.marker === 'card-title').map(textOf);
  assert.deepEqual(titles.slice(1), ['Loans', 'PGFC Proposed Loan', 'Bank Loan Report']);
  const proposed = byType(tree, 'NumericFormat').find((input) => input.props.inputProps?.['aria-label'] === 'Projection Amount');
  proposed.props.onValueChange({ value: '5000' });
  assert.deepEqual(plain(calls).at(-1), ['proposed', { projectionAmount: '5000' }]);
  assert.equal(byType(tree, 'BankLoanReportContent').length, 1);
});
