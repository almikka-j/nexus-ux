import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });
const plain = (value) => JSON.parse(JSON.stringify(value));

const BLANK_DRAFT = {
  otherPreReleaseConditions: '', aoJustification: '', decision: '', decisionRemarks: '',
  decidedAt: null, decidedBy: null, submittedAt: null, submittedSnapshot: null,
};

const REPORT = {
  facilitySummary: [['Loan Purpose', '—'], ['Mode of Payments', 'Post Dated Check']],
  assessment: [{ key: 'callReport', source: '2. Call Report Validation', covers: 'Identity', status: 'not-started', summary: '—' }],
  indicators: [{ label: 'DSCR', result: '—', policy: 'Cash flow' }],
  recommendation: { loanAmount: '—', interestRate: '—', term: '—' },
  risks: '—',
  mitigants: '—',
  dosri: { value: 'No', notInSystem: true },
  loanCycle: { value: '1', notInSystem: true },
  creditStrengths: { value: 'Clean credit bureau findings' },
  racCompliance: { value: 'Compliant' },
  productPolicyCompliance: { value: 'Compliant', notInSystem: true },
  regulatoryCompliance: { value: 'Compliant' },
  policyDeviationReference: { value: 'None' },
  riskClassification: { value: 'Standard Risk' },
  classificationBasis: { value: 'Residual risk Low' },
  creditConditions: { value: 'REM on Lot 12' },
  legalDocuments: { value: 'Promissory Note, Disclosure Statement', notInSystem: true },
  productStandards: { value: 'Pending from Credit Policy', notInSystem: true },
  approvalAuthority: { value: 'CRECOM endorsement', notInSystem: true },
};
const SOURCE = {
  applicationNo: 'PGF-1', date: 'Nov 5, 2026', loanProduct: '', subLoanFacility: '', facilityType: '', accountName: 'Maria Santos',
  contactNo: '', address: '', natureOfWork: '', pep: 'No',
};

const OPTIONS = {
  DECISION_OPTIONS: [{ value: 'approved', label: 'Approved' }, { value: 'returned', label: 'Returned / Deferred' }, { value: 'declined', label: 'Declined' }],
  optionLabel: (options, value) => options.find((option) => option.value === value)?.label ?? '—',
  CREDIT_APPROVAL_STATUS_COPY: {
    'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
    'for-review': { label: 'For Review', tone: 'warning' },
    approved: { label: 'Approved', tone: 'success' },
    returned: { label: 'Returned / Deferred', tone: 'warning' },
    declined: { label: 'Declined', tone: 'error' },
  },
};
const statusOf = (draft) => draft.decision || (draft.submittedAt ? 'for-review' : 'not-submitted');

function load(file, { draft = BLANK_DRAFT, states = [], confirm = () => true } = {}) {
  const calls = [];
  const record = (name) => (...args) => calls.push([name, ...args]);
  const queue = [...states];
  const actions = [];
  const modules = {
    react: { useState: (initial) => [queue.length ? queue.shift() : initial, record('setState')], useMemo: (fn) => fn() },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'src/routes/paths': { paths: { admin: { reportApprovals: '/ra', ...Object.fromEntries(['creditChecking', 'callReport', 'creditInvestigation', 'appraisal', 'financialEvaluation', 'creditScoring'].map((key) => [key, (id) => `/${key}/${id}`])) } } },
    'src/routes/components': { RouterLink: 'RouterLink' },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review: { creditApproval: draft },
        setCreditApproval: record('set'),
        submitCreditApproval: record('submit'),
        decideCreditApproval: record('decide'),
        fillCreditApprovalSample: record('fill'),
        clearCreditApprovalSample: record('clear'),
      }),
    },
    'src/auth/registration-context': {
      useRegistration: () => ({ signUpData: { email: 'maria@x.com' }, application: { assignedOfficer: 'Ramon Cruz' } }),
    },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/admin-ui': {
      FieldTable: 'FieldTable', TONE_COLORS: { error: { solid: '#F04438' } }, StatusBadge: 'StatusBadge', AdminSignOff: 'AdminSignOff', FieldTableRow: 'FieldTableRow',
      AdminDecisionCard: 'AdminDecisionCard', AdminSegmentedControl: 'AdminSegmentedControl',
      AdminNumberedSectionHeader: 'AdminNumberedSectionHeader', AdminNotice: 'AdminNotice',
      AdminApprovalHeaderCard: 'AdminApprovalHeaderCard', AdminTableEmptyState: 'AdminTableEmptyState',
      AdminPreviewCard: 'AdminPreviewCard',
      adminPageSx: {}, adminCardSx: {}, ADMIN_CARD_STACK_SPACING: 2, outlinedNavyButtonSx: { marker: 'outlined' },
      adminTypographySx: { cardTitle: { marker: 'card-title' }, denseSubtitle: {}, meta: {} },
    },
    'src/layouts/admin/page-actions-context': { useRegisterPageActions: (list) => actions.push(...list) },
    '../application-review-header': { ApplicationReviewHeader: 'ApplicationReviewHeader' },
    '../application-details-card': { ApplicationDetailsCard: 'ApplicationDetailsCard' },
    './credit-approval-fields': { TextInput: 'TextInput', ChoiceInput: 'ChoiceInput', twoColumnSx: {} },
    './credit-approval-options': OPTIONS,
    './credit-approval-state': {
      creditApprovalStatus: statusOf,
      isCreditApprovalLocked: (value) => !['not-submitted', 'returned', 'declined'].includes(statusOf(value)),
    },
    './credit-approval-report': { buildCreditApprovalReport: () => REPORT },
    './credit-approval-source': { collectCreditApprovalSource: () => SOURCE },
    './credit-approval-report-content': { CreditApprovalReportContent: 'CreditApprovalReportContent' },
    './credit-approval-preview-dialog': { CreditApprovalPreviewDialog: 'CreditApprovalPreviewDialog' },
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

const SUBMITTED = { ...BLANK_DRAFT, aoJustification: 'x', otherPreReleaseConditions: 'y', submittedAt: '2026-11-05T00:00:00Z', submittedSnapshot: { source: { ...SOURCE, applicationNo: 'FROZEN' }, report: { ...REPORT, risks: 'Frozen risks' } } };

test('page follows the process-page layout: details card, report card to fill in place, then Submit for Review', () => {
  const { tree } = renderView();
  assert.equal(byType(tree, 'ApplicationReviewHeader')[0].props.reviewStep, 'creditApproval');
  const stack = byType(tree, 'Stack')[0];
  const order = stack.props.children.filter(Boolean).map((child) => (typeof child.type === 'string' ? child.type : 'other'));
  assert.deepEqual(plain(order), ['ApplicationDetailsCard', 'Box', 'AdminPreviewCard', 'AdminDecisionCard']);
  assert.equal(byType(tree, 'AdminPreviewCard')[0].props.buttonLabel, 'Preview Credit Approval');
  assert.equal(byType(tree, 'CreditApprovalPreviewDialog')[0].props.open, false);
  const content = byType(tree, 'CreditApprovalReportContent')[0];
  assert.equal(content.props.editable, true);
  assert.equal(content.props.report.risks, '—');
  assert.ok(!textOf(tree).includes('NEXUS INTEGRATED'));
  const card = byType(tree, 'AdminDecisionCard')[0];
  assert.equal(card.props.title, 'Submit for Review');
  assert.equal(card.props.secondary, undefined);
});

test('Submit for Review waits for the required fields, then sends the live report', () => {
  const blocked = byType(renderView().tree, 'AdminDecisionCard')[0];
  assert.equal(blocked.props.primary.disabled, true);
  assert.ok(blocked.props.notice);
  const onlyOne = byType(renderView({ draft: { ...BLANK_DRAFT, aoJustification: 'Strong' } }).tree, 'AdminDecisionCard')[0];
  assert.equal(onlyOne.props.primary.disabled, true);
  const draft = { ...BLANK_DRAFT, aoJustification: 'Strong', otherPreReleaseConditions: 'Title annotation' };
  const { tree, calls } = renderView({ draft });
  const card = byType(tree, 'AdminDecisionCard')[0];
  assert.equal(card.props.primary.disabled, false);
  assert.equal(card.props.primary.label, 'Submit for Review');
  card.props.primary.onClick();
  assert.deepEqual(plain(calls), [['submit', { source: SOURCE, report: REPORT }]]);
});

test('For Review locks the report on its frozen submission with no decision on this page', () => {
  const { tree } = renderView({ draft: SUBMITTED });
  const content = byType(tree, 'CreditApprovalReportContent')[0];
  assert.equal(content.props.editable, false);
  assert.equal(content.props.source.applicationNo, 'FROZEN');
  const card = byType(tree, 'AdminDecisionCard')[0];
  assert.equal(card.props.primary, undefined);
  assert.match(card.props.resolved.message, /awaiting the decision in Report Approvals/);
  assert.equal(byType(tree, 'AdminSegmentedControl').length, 0);
});

test('a returned report reopens with the reason and offers Resubmit', () => {
  const draft = { ...SUBMITTED, decision: 'returned', decisionRemarks: 'Need ITR', decidedBy: 'Jaime Reyes', decidedAt: 't' };
  const { tree } = renderView({ draft });
  assert.equal(byType(tree, 'CreditApprovalReportContent')[0].props.editable, true);
  assert.ok(textOf(byType(tree, 'AdminNotice')[0]).includes('Need ITR'));
  assert.equal(byType(tree, 'AdminDecisionCard')[0].props.primary.label, 'Resubmit for Review');
});

test('floating settings toggles sample data; removing a submitted report asks first', () => {
  assert.equal(renderView().actions[0].label, 'Fill with Sample Data');
  assert.equal(renderView({ draft: { ...BLANK_DRAFT, aoJustification: 'x' } }).actions[0].label, 'Remove Sample Data');
  const kept = load('credit-approval-view.tsx', { draft: SUBMITTED, confirm: () => false });
  kept.exports.CreditApprovalView();
  kept.actions[0].onClick();
  assert.deepEqual(plain(kept.calls), []);
  const removed = load('credit-approval-view.tsx', { draft: SUBMITTED, confirm: () => true });
  removed.exports.CreditApprovalView();
  removed.actions[0].onClick();
  assert.deepEqual(plain(removed.calls), [['clear']]);
});

function renderDetail(options) {
  const { exports, calls } = load('credit-approval-approval-detail-view.tsx', options);
  return { tree: exports.CreditApprovalApprovalDetailView(), calls };
}

test('Report Approvals detail: header card, the submitted report in a card, then the four decisions', () => {
  const { tree } = renderDetail({ draft: SUBMITTED });
  const header = byType(tree, 'AdminApprovalHeaderCard')[0];
  assert.equal(header.props.status.label, 'For Review');
  const content = byType(tree, 'CreditApprovalReportContent')[0];
  assert.deepEqual([content.props.editable, content.props.source.applicationNo], [false, 'FROZEN']);
  assert.deepEqual(plain(byType(byType(tree, 'AdminDecisionCard')[0].props.notice, 'AdminSegmentedControl')[0].props.options.map((o) => o.label)), ['Approved', 'Returned / Deferred', 'Declined']);
  assert.equal(byType(renderDetail().tree, 'AdminTableEmptyState').length, 1);
});

test('Report Approvals detail: remarks are required except for Approved', () => {
  assert.equal(byType(renderDetail({ draft: SUBMITTED, states: ['declined', ''] }).tree, 'AdminDecisionCard')[0].props.primary.disabled, true);
  assert.equal(byType(renderDetail({ draft: SUBMITTED, states: ['approved', ''] }).tree, 'AdminDecisionCard')[0].props.primary.disabled, false);
  const { tree, calls } = renderDetail({ draft: SUBMITTED, states: ['returned', 'Need ITR'] });
  byType(tree, 'AdminDecisionCard')[0].props.primary.onClick();
  assert.deepEqual(plain(calls)[0], ['decide', 'returned', 'Need ITR', 'Jaime Reyes']);
  const decided = renderDetail({ draft: { ...SUBMITTED, decision: 'approved', decidedBy: 'Jaime Reyes', decidedAt: 't' } }).tree;
  const card = byType(decided, 'AdminDecisionCard')[0];
  assert.deepEqual([card.props.primary, card.props.resolved.tone], [undefined, 'success']);
});

const pairsOf = (tree) => Object.fromEntries(byType(tree, 'FieldTableRow').flatMap((row) => row.props.pairs));

test('the open report is auto-populated; only the two AO free-text parts are fields', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const changes = [];
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft: BLANK_DRAFT, applicantId: 'maria', assignedOfficer: null,
    editable: true, onChange: (data) => changes.push(data),
  });
  assert.deepEqual(byType(tree, 'AdminNumberedSectionHeader').map((h) => h.props.index), ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']);
  const inputs = byType(tree, 'TextInput');
  assert.deepEqual(plain(inputs.map((input) => input.props.label)), ['Other Pre-Release Conditions', 'Account Officer Justification']);
  assert.equal(byType(tree, 'ChoiceInput').length, 0);
  inputs[0].props.onChange('Title annotation');
  inputs[1].props.onChange('Strong');
  assert.deepEqual(plain(changes), [{ otherPreReleaseConditions: 'Title annotation' }, { aoJustification: 'Strong' }]);
  const pairs = pairsOf(tree);
  assert.equal(pairs['Mode of Payments'], 'Post Dated Check');
  for (const [label, key] of [['DOSRI', 'dosri'], ['Loan Cycle', 'loanCycle'], ['Credit Strengths', 'creditStrengths'], ['Risk Classification', 'riskClassification'], ['Legal Documents', 'legalDocuments'], ['Required Approval Authority', 'approvalAuthority']]) {
    assert.equal(pairs[label].props.value, REPORT[key], label);
  }
  // Red asterisk only on values not yet in the system, plus the legend.
  const rendered = (node) => textOf(node.type(node.props));
  assert.ok(rendered(pairs.DOSRI).includes('*'));
  assert.ok(!rendered(pairs['Risk Classification']).includes('*'));
  assert.ok(textOf(tree).includes('Not yet in the system'));
});

test('a decided report reads the AO text back, with no fields', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const draft = { ...BLANK_DRAFT, aoJustification: 'Strong', otherPreReleaseConditions: 'Title annotation', decision: 'approved', submittedAt: 's' };
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft, applicantId: 'maria', assignedOfficer: null, editable: false, onChange: () => {},
  });
  assert.equal(byType(tree, 'TextInput').length, 0);
  const pairs = pairsOf(tree);
  assert.equal(pairs['Account Officer Justification'], 'Strong');
  assert.equal(pairs['Other Pre-Release Conditions'], 'Title annotation');
  assert.equal(pairs.Decision, 'Approved');
  assert.equal(pairs['Required Approval Authority'].props.value.value, 'CRECOM endorsement');
});

test('Report Approvals header shows the auto risk classification and approval authority', () => {
  const { exports } = load('credit-approval-approval-detail-view.tsx', { draft: SUBMITTED });
  const header = byType(exports.CreditApprovalApprovalDetailView(), 'AdminApprovalHeaderCard')[0];
  const facts = Object.fromEntries(header.props.chips.map((fact) => [fact.label, fact.value]));
  assert.deepEqual([facts['Risk Classification'], facts['Approval Authority']], ['Standard Risk', 'CRECOM endorsement']);
});

test('Preview Credit Approval opens the preview dialog', () => {
  const { tree, calls } = renderView();
  byType(tree, 'AdminPreviewCard')[0].props.onClick();
  assert.deepEqual(plain(calls), [['setState', true]]);
  assert.equal(byType(renderView({ states: [true] }).tree, 'CreditApprovalPreviewDialog')[0].props.open, true);
});

test('the report document shows the frozen submission once locked, the live report while open', () => {
  const { exports } = load('credit-approval-document.tsx', { draft: SUBMITTED });
  const locked = byType(exports.CreditApprovalDocument(), 'CreditApprovalReportContent')[0];
  assert.deepEqual([locked.props.editable, locked.props.source.applicationNo], [false, 'FROZEN']);
  const open = load('credit-approval-document.tsx').exports.CreditApprovalDocument();
  const live = byType(open, 'CreditApprovalReportContent')[0];
  assert.deepEqual([live.props.editable, live.props.source.applicationNo], [false, 'PGF-1']);
});
