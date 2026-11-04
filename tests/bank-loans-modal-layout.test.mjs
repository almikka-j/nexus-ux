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

function render({ states = [], onClose = () => {} } = {}) {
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
      TONE_COLORS: { info: { solid: '#3448B0' }, success: { text: '#0C8A4F' } },
      adminCardSx: { marker: 'card' },
      adminTypographySx: { cardTitle: { marker: 'card-title' }, denseSubtitle: { marker: 'dense' }, fieldLabel: { marker: 'field' } },
      outlinedNavyButtonSx: { marker: 'outlined' },
      ADMIN_CARD_STACK_SPACING: 2,
      AdminFactChip: 'AdminFactChip',
      AdminFactChipRow: 'AdminFactChipRow',
      AdminEntryCard: 'AdminEntryCard',
      AdminAddEntryButton: 'AdminAddEntryButton',
      AdminFormGroupLabel: 'AdminFormGroupLabel',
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
  return { tree: exports.BankLoansModal({ open: true, onClose }), calls, exports };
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

test('bank loans and PGFC loan balance are separate cards of entry cards, no filter tabs', () => {
  const { tree } = render();
  assert.equal(byType(tree, 'AdminSegmentedControl').length, 0);
  const titles = findAll(tree, (node) => node.type === 'Typography' && node.props.sx?.marker === 'card-title').map(textOf);
  assert.deepEqual(titles, ['Bank Loans', 'Bank Loans', 'PGFC Loan Balance', 'PGFC Proposed Loan', 'Bank Loan Report']);
  const entries = byType(tree, 'AdminEntryCard');
  assert.deepEqual(entries.map((entry) => [entry.props.label, entry.props.title]), [
    ['Bank Loan 1', 'BDO — Term Loan'],
    ['Bank Loan 2', ''],
    ['PGFC Loan 1', ''],
  ]);
  const outstanding = byType(tree, 'AdminFactChip').filter((chip) => chip.props.label === 'Outstanding');
  assert.deepEqual(outstanding.map((chip) => chip.props.value), ['₱1000', '₱100']);
});

test('each section ends with its Add button; Remove deletes that entry', () => {
  const { tree, calls } = render();
  const adds = byType(tree, 'AdminAddEntryButton');
  assert.deepEqual(adds.map((button) => button.props.label), ['Add Bank Loan', 'Add PGFC Loan']);
  adds[1].props.onClick();
  byType(tree, 'AdminEntryCard')[2].props.onRemove();
  assert.deepEqual(plain(calls), [['add', 'pgfc'], ['remove', 'pgfc', 'p1']]);
});

test('every entry shows four unnumbered groups as inputs that save as you type', () => {
  const { tree, calls } = render();
  const first = byType(tree, 'AdminEntryCard')[0];
  assert.ok(byType(tree, 'AdminFormGroupLabel').every((label) => label.props.index === undefined));
  assert.deepEqual(byType(first, 'AdminFormGroupLabel').map((label) => [label.props.title, label.props.hint]), [
    ['Loan', 'who & what'],
    ['Terms', 'cost & conditions'],
    ['Balances', 'approved · outstanding · projection'],
    ['Payments', 'principal + interest pairs'],
  ]);
  const institution = byType(first, 'TextField').find((input) => input.props.inputProps?.['aria-label'] === 'Bank / Financial Institution');
  assert.equal(institution.props.value, 'BDO');
  institution.props.onChange({ target: { value: 'BPI' } });
  assert.deepEqual(plain(calls), [['update', 'bank', 'b1', { institution: 'BPI' }]]);
});

test('footer shows auto-save and Save and close closes the dialog', () => {
  let closed = 0;
  const { tree } = render({ onClose: () => { closed += 1; } });
  const footer = byType(tree, 'DialogActions')[0];
  assert.ok(textOf(footer).includes('Auto-saved'));
  buttonNamed(footer, 'Save and close').props.onClick();
  assert.equal(closed, 1);
});

test('PGFC proposed payments span the full width and the report renders inline', () => {
  const { tree, calls } = render();
  // The last Projection Amount is the PGFC Proposed Loan's (each loan has one too).
  const proposed = byType(tree, 'NumericFormat').filter((input) => input.props.inputProps?.['aria-label'] === 'Projection Amount').at(-1);
  proposed.props.onValueChange({ value: '5000' });
  assert.deepEqual(plain(calls).at(-1), ['proposed', { projectionAmount: '5000' }]);
  const projected = findAll(tree, (node) => node.type === 'Box' && textOf(node).startsWith('Projected (Dec)'))[0];
  assert.equal(projected.props.sx.maxWidth, undefined);
  assert.equal(byType(tree, 'BankLoanReportContent').length, 1);
});
