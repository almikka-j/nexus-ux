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
const SOURCE = {
  applicationNo: 'PGF-1', date: 'Nov 5, 2026', loanProduct: '', subLoanFacility: '', facilityType: '', accountName: 'Maria Santos',
  contactNo: '', address: '', natureOfWork: '', pep: 'No',
};

const OPTIONS = {
  DOSRI_OPTIONS: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }],
  COMPLIANCE_OPTIONS: [{ value: 'compliant', label: 'Compliant' }, { value: 'deviation', label: 'Deviation' }],
  RISK_OPTIONS: [{ value: 'standard', label: 'Standard Risk' }],
  AUTHORITY_OPTIONS: [{ value: 'smt', label: 'SMT Approval' }, { value: 'crecom', label: 'CRECOM Approval' }, { value: 'execom', label: 'EXECOM Approval' }],
  DECISION_OPTIONS: [{ value: 'approved', label: 'Approved' }, { value: 'returned', label: 'Returned / Deferred' }, { value: 'declined', label: 'Declined' }],
  optionLabel: (options, value) => options.find((option) => option.value === value)?.label ?? '—',
};

function load(file, { draft = BLANK_DRAFT, states = [], confirm = () => true } = {}) {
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
      FieldTable: 'FieldTable', StatusBadge: 'StatusBadge', AdminSignOff: 'AdminSignOff', FieldTableRow: 'FieldTableRow',
      AdminDecisionCard: 'AdminDecisionCard', AdminSegmentedControl: 'AdminSegmentedControl',
      AdminNumberedSectionHeader: 'AdminNumberedSectionHeader', TONE_COLORS: { success: { text: '#0C8A4F' } },
      adminPageSx: {}, adminCardSx: {}, ADMIN_CARD_STACK_SPACING: 2, outlinedNavyButtonSx: { marker: 'outlined' },
      adminTypographySx: { cardTitle: { marker: 'card-title' }, denseSubtitle: {}, meta: {} },
    },
    'src/layouts/admin/page-actions-context': { useRegisterPageActions: (list) => actions.push(...list) },
    '../application-review-header': { ApplicationReviewHeader: 'ApplicationReviewHeader' },
    '../application-details-card': { ApplicationDetailsCard: 'ApplicationDetailsCard' },
    './credit-approval-fields': { TextInput: 'TextInput', ChoiceInput: 'ChoiceInput', twoColumnSx: {} },
    './credit-approval-options': OPTIONS,
    './credit-approval-state': { isCreditApprovalLocked: (value) => value.decision !== '' },
    './credit-approval-report': { buildCreditApprovalReport: () => REPORT },
    './credit-approval-source': { collectCreditApprovalSource: () => SOURCE },
    './credit-approval-report-content': { CreditApprovalReportContent: 'CreditApprovalReportContent' },
  };
  const source = readFileSync(new URL(`../src/sections/admin/credit-approval/${file}`, import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(
    ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    {
      exports,
      window: { confirm },
      require(name) {
        if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
        assert.ok(name in modules, `Unexpected import: ${name}`);
        return modules[name];
      },
    }
  );
  return { exports, calls, actions };
}

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return findAll(node.type(node.props), predicate);
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
}
const byType = (tree, type) => findAll(tree, (node) => node.type === type);
const textOf = (node) =>
  Array.isArray(node) ? node.map(textOf).join('') : node && typeof node === 'object' ? textOf(node.props?.children) : node == null || typeof node === 'boolean' ? '' : String(node);

function renderView(options) {
  const { exports, calls, actions } = load('credit-approval-view.tsx', options);
  return { tree: exports.CreditApprovalView(), calls, actions };
}

test('page follows the process-page layout: details card, report card to fill in place, then Decision', () => {
  const { tree } = renderView();
  assert.equal(byType(tree, 'ApplicationReviewHeader')[0].props.reviewStep, 'creditApproval');
  const stack = byType(tree, 'Stack')[0];
  const order = stack.props.children.filter(Boolean).map((child) => (typeof child.type === 'string' ? child.type : 'other'));
  assert.deepEqual(plain(order), ['ApplicationDetailsCard', 'Box', 'AdminDecisionCard']);
  assert.equal(byType(tree, 'ApplicationDetailsCard')[0].props.officerNotesProcess, 'Credit Approval');
  const titles = findAll(tree, (node) => node.type === 'Typography' && node.props.sx?.marker === 'card-title').map(textOf);
  assert.deepEqual(plain(titles), ['Credit Approval Report']);
  const content = byType(tree, 'CreditApprovalReportContent')[0];
  assert.equal(content.props.report.risks, '—');
  assert.equal(content.props.assignedOfficer, 'Ramon Cruz');
  assert.equal(content.props.editable, true);
  assert.equal(byType(tree, 'Button').length, 0);
  assert.ok(!textOf(tree).includes('NEXUS INTEGRATED'));
});

test('Save Decision needs remarks for anything but Approved', () => {
  const declined = byType(renderView({ states: ['declined', ''] }).tree, 'AdminDecisionCard')[0];
  assert.equal(declined.props.primary.disabled, true);
  const approved = byType(renderView({ states: ['approved', ''] }).tree, 'AdminDecisionCard')[0];
  assert.equal(approved.props.primary.disabled, false);
  const { tree, calls } = renderView({ states: ['returned', 'Need ITR'] });
  byType(tree, 'AdminDecisionCard')[0].props.primary.onClick();
  assert.deepEqual(plain(calls)[0], ['decide', 'returned', 'Need ITR', 'Jaime Reyes', { source: SOURCE, report: REPORT }]);
});

test('a decided report turns the fields read-only and offers Reopen', () => {
  const draft = { ...BLANK_DRAFT, decision: 'declined', decisionRemarks: 'Weak DSCR', decidedBy: 'Jaime Reyes', decidedAt: '2026-11-05T00:00:00Z' };
  const { tree, calls } = renderView({ draft });
  assert.equal(byType(tree, 'CreditApprovalReportContent')[0].props.editable, false);
  const card = byType(tree, 'AdminDecisionCard')[0];
  assert.equal(card.props.primary, undefined);
  assert.equal(card.props.resolved.message, 'Declined: Weak DSCR');
  card.props.resolved.action.onClick();
  assert.deepEqual(plain(calls), [['reopen']]);
});

test('floating settings toggles sample data', () => {
  assert.equal(renderView().actions[0].label, 'Fill with Sample Data');
  assert.equal(renderView({ draft: { ...BLANK_DRAFT, aoJustification: 'x' } }).actions[0].label, 'Remove Sample Data');
});

test('the open report has fill-in fields in place that save as you type', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const changes = [];
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft: BLANK_DRAFT, applicantId: 'maria', assignedOfficer: null,
    editable: true, onChange: (data) => changes.push(data),
  });
  assert.deepEqual(byType(tree, 'AdminNumberedSectionHeader').map((h) => h.props.index), ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']);
  const inputs = [...byType(tree, 'TextInput'), ...byType(tree, 'ChoiceInput')].map((input) => input.props.label);
  for (const label of ['DOSRI', 'Loan Cycle', 'Credit Strengths', 'Risk Acceptance Criteria (RAC)', 'Risk Classification', 'Credit Conditions', 'Account Officer Justification', 'Required Approval Authority']) {
    assert.ok(inputs.includes(label), label);
  }
  byType(tree, 'TextInput').find((input) => input.props.label === 'Loan Cycle').props.onChange('3');
  byType(tree, 'ChoiceInput').find((input) => input.props.label === 'Risk Acceptance Criteria (RAC)').props.onChange('deviation');
  assert.deepEqual(plain(changes), [{ loanCycle: '3' }, { racCompliance: 'deviation' }]);
  const pairs = Object.fromEntries(byType(tree, 'FieldTableRow').flatMap((row) => row.props.pairs.filter(([, v]) => typeof v === 'string')));
  assert.equal(pairs['Mode of Payments'], 'Post Dated Check');
  assert.equal(pairs['Credit Strengths'], undefined);
});

test('a decided report reads every entered value back, with no fields', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const draft = { ...BLANK_DRAFT, loanCycle: '2', dosri: 'no', racCompliance: 'deviation', approvalAuthority: 'crecom', decision: 'approved' };
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft, applicantId: 'maria', assignedOfficer: null, editable: false, onChange: () => {},
  });
  assert.equal(byType(tree, 'TextInput').length + byType(tree, 'ChoiceInput').length, 0);
  const pairs = Object.fromEntries(byType(tree, 'FieldTableRow').flatMap((row) => row.props.pairs.filter(([, v]) => typeof v === 'string')));
  assert.equal(pairs['Loan Cycle'], '2');
  assert.equal(pairs.DOSRI, 'No');
  assert.equal(pairs['Risk Acceptance Criteria (RAC)'], 'Deviation');
  assert.equal(pairs['Required Approval Authority'], 'CRECOM Approval');
  assert.equal(pairs.Decision, 'Approved');
  assert.equal(pairs['Credit Strengths'], '—');
});

test('a decided report renders its frozen snapshot, not live figures', () => {
  const frozen = { source: { ...SOURCE, applicationNo: 'FROZEN' }, report: { ...REPORT, risks: 'Frozen risks' } };
  const draft = { ...BLANK_DRAFT, decision: 'approved', decidedBy: 'Jaime Reyes', decidedAt: 't', decidedSnapshot: frozen };
  const content = byType(renderView({ draft }).tree, 'CreditApprovalReportContent')[0];
  assert.equal(content.props.source.applicationNo, 'FROZEN');
  assert.equal(content.props.report.risks, 'Frozen risks');
});

test('Remove Sample Data on a decided report asks first', () => {
  const draft = { ...BLANK_DRAFT, decision: 'approved', decidedBy: 'Jaime Reyes', decidedAt: 't' };
  const declined = load('credit-approval-view.tsx', { draft, confirm: () => false });
  declined.exports.CreditApprovalView();
  declined.actions[0].onClick();
  assert.deepEqual(plain(declined.calls), []);
  const accepted = load('credit-approval-view.tsx', { draft, confirm: () => true });
  accepted.exports.CreditApprovalView();
  accepted.actions[0].onClick();
  assert.deepEqual(plain(accepted.calls), [['clear']]);
});
