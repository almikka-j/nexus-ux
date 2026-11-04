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
  decidedAt: null, decidedBy: null, submittedAt: null, submittedSnapshot: null, sampleProfile: '',
};

const REPORT = {
  facilitySummary: [['Loan Purpose', '—'], ['Mode of Payments', 'Post Dated Check']],
  assessment: [{ key: 'callReport', source: '2. Call Report Validation', covers: 'Identity', status: 'not-started', summary: '—' }],
  indicators: [{ label: 'DSCR', result: '—', policy: 'Cash flow' }],
  recommendation: { loanAmount: '—', interestRate: '—', term: '—' },
  risks: '—',
  mitigants: '—',
  negativeFindings: [],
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
  CREDIT_APPROVAL_STATUS_COPY: {
    'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
    'for-review': { label: 'For Review', tone: 'warning' },
    approved: { label: 'Approved', tone: 'success' },
    returned: { label: 'Returned / Deferred', tone: 'warning' },
    declined: { label: 'Declined', tone: 'error' },
  },
};
const statusOf = (draft) => draft.decision || (draft.submittedAt ? 'for-review' : 'not-submitted');

function load(file, { draft = BLANK_DRAFT, states = [], confirm = () => true, report = REPORT } = {}) {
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
      FieldTable: 'FieldTable', StatusBadge: 'StatusBadge', AdminSignOff: 'AdminSignOff', FieldTableRow: 'FieldTableRow',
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
    './credit-approval-report': { buildCreditApprovalReport: () => report },
    './credit-approval-source': { resolveCreditApprovalSource: () => SOURCE },
    'src/components/custom-dialog': { ConfirmDialog: 'ConfirmDialog', confirmDialogActionToneSx: { default: {} } },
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

const SUBMITTED = { ...BLANK_DRAFT, aoJustification: 'x', riskClassification: 'standard', approvalAuthority: 'smt', submittedAt: '2026-11-05T00:00:00Z', submittedSnapshot: { source: { ...SOURCE, applicationNo: 'FROZEN' }, report: { ...REPORT, risks: 'Frozen risks' } } };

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
  const draft = { ...BLANK_DRAFT, riskClassification: 'standard', approvalAuthority: 'crecom' };
  const { tree, calls } = renderView({ draft });
  const card = byType(tree, 'AdminDecisionCard')[0];
  assert.equal(card.props.primary.disabled, false);
  assert.equal(card.props.primary.label, 'Submit for Review');
  const authority = byType(card.props.notice, 'ChoiceInput')[0];
  assert.equal(authority.props.label, 'Required Approval Authority');
  card.props.primary.onClick();
  assert.deepEqual(plain(calls), [['submit', { source: SOURCE, report: REPORT }, '']]);
});

test('negative findings need a justification on Submit for Review', () => {
  const report = { ...REPORT, negativeFindings: ['DSCR 0.86x is below 1.00x'] };
  const draft = { ...BLANK_DRAFT, riskClassification: 'high-endorsable', approvalAuthority: 'crecom' };
  const first = renderView({ draft, report });
  const card = byType(first.tree, 'AdminDecisionCard')[0];
  assert.ok(textOf(byType(card.props.notice, 'AdminNotice')[0]).includes('DSCR 0.86x'));
  card.props.primary.onClick();
  assert.deepEqual(plain(first.calls), [['setState', ''], ['setState', true]]);
  const open = renderView({ draft, report, states: [false, true, ''] });
  const dialog = byType(open.tree, 'ConfirmDialog')[0];
  assert.equal(dialog.props.open, true);
  assert.equal(dialog.props.action.props.disabled, true);
  const justified = renderView({ draft, report, states: [false, true, 'Collateral covers twice the exposure'] });
  byType(justified.tree, 'ConfirmDialog')[0].props.action.props.onClick();
  assert.deepEqual(plain(justified.calls)[0], ['submit', { source: SOURCE, report }, 'Collateral covers twice the exposure']);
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

test('floating settings fills a positive or negative sample; removing a submitted report asks first', () => {
  const fresh = renderView();
  assert.deepEqual(plain(fresh.actions.map((action) => action.label)), ['Fill Sample — Positive Application', 'Fill Sample — Negative Application']);
  fresh.actions[1].onClick();
  assert.deepEqual(plain(fresh.calls), [['fill', 'negative']]);
  assert.equal(renderView({ draft: { ...BLANK_DRAFT, sampleProfile: 'positive' } }).actions[0].label, 'Remove Sample Data');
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

test('the open report has fill-in fields in place that save as you type', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const changes = [];
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft: BLANK_DRAFT, applicantId: 'maria', assignedOfficer: null,
    editable: true, onChange: (data) => changes.push(data),
  });
  assert.deepEqual(byType(tree, 'AdminNumberedSectionHeader').map((h) => h.props.index), ['I', 'II', 'III', 'IV', 'V']);
  const inputs = [...byType(tree, 'TextInput'), ...byType(tree, 'ChoiceInput')].map((input) => input.props.label);
  for (const label of ['DOSRI', 'Loan Cycle', 'Credit Strengths', 'Risk Acceptance Criteria (RAC)', 'Risk Classification', 'Credit Conditions']) {
    assert.ok(inputs.includes(label), label);
  }
  assert.ok(!inputs.includes('Account Officer Justification'));
  assert.ok(!inputs.includes('Required Approval Authority'));
  byType(tree, 'TextInput').find((input) => input.props.label === 'Loan Cycle').props.onChange('3');
  byType(tree, 'ChoiceInput').find((input) => input.props.label === 'Risk Acceptance Criteria (RAC)').props.onChange('deviation');
  assert.deepEqual(plain(changes), [{ loanCycle: '3' }, { racCompliance: 'deviation' }]);
  const pairs = Object.fromEntries(byType(tree, 'FieldTableRow').flatMap((row) => row.props.pairs.filter(([, v]) => typeof v === 'string')));
  assert.equal(pairs['Mode of Payments'], 'Post Dated Check');
  assert.equal(pairs['Credit Strengths'], undefined);
});

test('a decided report reads every entered value back, with no fields', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const draft = { ...BLANK_DRAFT, loanCycle: '2', dosri: 'no', racCompliance: 'deviation', approvalAuthority: 'crecom', decision: 'approved', submittedAt: 's' };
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
  assert.deepEqual(byType(tree, 'AdminNumberedSectionHeader').map((h) => h.props.index), ['I', 'II', 'III', 'IV', 'V', 'VII']);
});

test('VI Account Officer Recommendation appears in the report once a justification exists', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const draft = { ...BLANK_DRAFT, aoJustification: 'Collateral covers twice the exposure', submittedAt: 's' };
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: { ...REPORT, negativeFindings: ['DSCR 0.86x is below 1.00x'] }, draft,
    applicantId: 'maria', assignedOfficer: null, editable: false, onChange: () => {},
  });
  assert.deepEqual(byType(tree, 'AdminNumberedSectionHeader').map((h) => h.props.index), ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']);
  const pairs = Object.fromEntries(byType(tree, 'FieldTableRow').flatMap((row) => row.props.pairs.filter(([, v]) => typeof v === 'string')));
  assert.equal(pairs['Negative Findings'], 'DSCR 0.86x is below 1.00x');
  assert.equal(pairs['Account Officer Justification'], 'Collateral covers twice the exposure');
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
