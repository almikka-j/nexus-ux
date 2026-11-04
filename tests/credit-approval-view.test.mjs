import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });
const plain = (value) => JSON.parse(JSON.stringify(value));

const BLANK_DRAFT = {
  dosri: '', loanCycle: '', creditStrengths: '', racCompliance: '', productPolicyCompliance: '', regulatoryCompliance: '',
  policyDeviationReference: '', riskClassification: '', classificationBasis: '', creditConditions: '', legalDocuments: '',
  otherPreReleaseConditions: '', aoJustification: '', approvalAuthority: '', decision: '', decisionRemarks: '',
  decidedAt: null, decidedBy: null,
};

const REPORT = {
  facilitySummary: [['Loan Purpose', '—'], ['Mode of Payments', 'Post Dated Check']],
  assessment: [{ key: 'callReport', source: '2. Call Report Validation', covers: 'Identity', status: 'not-started', summary: '—' }],
  indicators: [{ label: 'DSCR', result: '—', policy: 'Cash flow' }],
  recommendation: { loanAmount: '—', interestRate: '—', term: '—' },
  risks: '—',
  mitigants: '—',
};

function render({ draft = BLANK_DRAFT, states = [] } = {}) {
  const calls = [];
  const record = (name) => (...args) => calls.push([name, ...args]);
  const queue = [...states];
  const actions = [];
  const modules = {
    react: { useState: (initial) => [queue.length ? queue.shift() : initial, record('setState')], useMemo: (fn) => fn() },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'src/routes/paths': { paths: { admin: Object.fromEntries(['creditChecking', 'callReport', 'creditInvestigation', 'appraisal', 'financialEvaluation', 'creditScoring'].map((key) => [key, (id) => `/${key}/${id}`])) } },
    'src/routes/components': { RouterLink: 'RouterLink' },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review: { creditApproval: draft },
        setCreditApproval: record('set'),
        decideCreditApproval: record('decide'),
        reopenCreditApproval: record('reopen'),
        fillCreditApprovalSample: record('fill'),
        clearCreditApprovalSample: record('clear'),
      }),
    },
    'src/auth/registration-context': {
      useRegistration: () => ({ signUpData: { email: 'maria@x.com' }, application: { assignedOfficer: 'Ramon Cruz' } }),
    },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/admin-ui': {
      FieldTable: 'FieldTable', StatusBadge: 'StatusBadge', AdminNotice: 'AdminNotice', AdminSignOff: 'AdminSignOff',
      FieldTableRow: 'FieldTableRow', AdminFactChip: 'AdminFactChip', AdminFactChipRow: 'AdminFactChipRow',
      AdminDecisionCard: 'AdminDecisionCard', AdminSegmentedControl: 'AdminSegmentedControl',
      AdminNumberedSectionHeader: 'AdminNumberedSectionHeader',
      adminPageSx: {}, adminCardSx: {}, ADMIN_CARD_STACK_SPACING: 2,
      adminTypographySx: { cardTitle: {}, denseSubtitle: {}, meta: {} },
    },
    'src/layouts/admin/page-actions-context': { useRegisterPageActions: (list) => actions.push(...list) },
    '../application-review-header': { ApplicationReviewHeader: 'ApplicationReviewHeader' },
    './credit-approval-state': { isCreditApprovalLocked: (value) => value.decision !== '' },
    './credit-approval-report': { buildCreditApprovalReport: () => REPORT },
    './credit-approval-source': {
      collectCreditApprovalSource: () => ({ applicationNo: 'PGF-1', loanProduct: '', subLoanFacility: '', facilityType: '', date: 'Nov 5, 2026', pep: 'No' }),
    },
  };
  const source = readFileSync(new URL('../src/sections/admin/credit-approval/credit-approval-view.tsx', import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(
    ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    {
      exports,
      require(name) {
        if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
        assert.ok(name in modules, `Unexpected import: ${name}`);
        return modules[name];
      },
    }
  );
  return { tree: exports.CreditApprovalView(), calls, actions };
}

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return findAll(node.type(node.props), predicate);
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
}
const byType = (tree, type) => findAll(tree, (node) => node.type === type);
// The local ChoiceInput wrapper, found before it expands, then its control.
function rawAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => rawAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  const self = predicate(node) ? [node] : [];
  const inner = typeof node.type === 'function' ? node.type(node.props) : node.props?.children;
  return [...self, ...rawAll(inner, predicate)];
}
const segmented = (tree, label) =>
  byType(rawAll(tree, (node) => node.type?.name === 'ChoiceInput' && node.props.label === label)[0], 'AdminSegmentedControl')[0];

test('sections I–VII follow the PDF order and use the report table', () => {
  const { tree } = render();
  assert.deepEqual(byType(tree, 'AdminNumberedSectionHeader').map((h) => [h.props.index, h.props.title]), [
    ['I', 'Credit Facility Summary'],
    ['II', 'Consolidated Credit Assessment'],
    ['III', 'Key Credit Indicators'],
    ['IV', 'Credit Risk & Policy Review'],
    ['V', 'Other Terms & Conditions'],
    ['VI', 'Account Officer Recommendation'],
    ['VII', 'Final Credit Approval Facility'],
  ]);
  const pairs = byType(tree, 'FieldTableRow').flatMap((row) => row.props.pairs.map(([label, value]) => [label, typeof value === 'string' ? value : 'node']));
  assert.ok(pairs.some(([label, value]) => label === 'Loan Purpose' && value === '—'));
  assert.ok(pairs.some(([label, value]) => label === 'Mode of Payments' && value === 'Post Dated Check'));
  assert.equal(byType(tree, 'ApplicationReviewHeader')[0].props.reviewStep, 'creditApproval');
});

test('compliance choices save straight to the draft', () => {
  const { tree, calls } = render();
  segmented(tree, 'Risk Acceptance Criteria (RAC)').props.onChange('deviation');
  assert.deepEqual(plain(calls), [['set', { racCompliance: 'deviation' }]]);
  assert.deepEqual(plain(segmented(tree, 'Required Approval Authority').props.options.map((o) => o.label)), ['SMT Approval', 'CRECOM Approval', 'EXECOM Approval']);
});

test('Save Decision needs remarks for anything but Approved', () => {
  const declined = byType(render({ states: ['declined', ''] }).tree, 'AdminDecisionCard')[0];
  assert.equal(declined.props.primary.disabled, true);
  const approved = byType(render({ states: ['approved', ''] }).tree, 'AdminDecisionCard')[0];
  assert.equal(approved.props.primary.disabled, false);
  const { tree, calls } = render({ states: ['returned', 'Need ITR'] });
  byType(tree, 'AdminDecisionCard')[0].props.primary.onClick();
  assert.deepEqual(plain(calls)[0], ['decide', 'returned', 'Need ITR', 'Jaime Reyes']);
});

test('a decided report locks every input and offers Reopen', () => {
  const draft = { ...BLANK_DRAFT, decision: 'declined', decisionRemarks: 'Weak DSCR', decidedBy: 'Jaime Reyes', decidedAt: '2026-11-05T00:00:00Z' };
  const { tree, calls } = render({ draft });
  assert.ok(byType(tree, 'TextField').every((input) => input.props.disabled === true));
  assert.ok(byType(tree, 'AdminSegmentedControl').every((control) => control.props.disabled === true));
  const card = byType(tree, 'AdminDecisionCard')[0];
  assert.equal(card.props.primary, undefined);
  assert.equal(card.props.resolved.message, 'Declined: Weak DSCR');
  card.props.resolved.action.onClick();
  assert.deepEqual(plain(calls), [['reopen']]);
});

test('floating settings toggles sample data and never decides', () => {
  assert.equal(render().actions[0].label, 'Fill with Sample Data');
  assert.equal(render({ draft: { ...BLANK_DRAFT, aoJustification: 'x' } }).actions[0].label, 'Remove Sample Data');
});
