import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });
const plain = (value) => JSON.parse(JSON.stringify(value));

const BLANK_DRAFT = {
  dosri: '', pep: '', loanCycle: '', racCompliance: '', productPolicyCompliance: '', regulatoryCompliance: '',
  riskClassification: '', legalDocuments: [], otherLegalDocuments: [], facilityEdits: {},
  otherPreReleaseConditions: '', aoJustification: '', approvalAuthority: [], decision: '', decisionRemarks: '',
  decidedAt: null, decidedBy: null, submittedAt: null, submittedSnapshot: null,
};

const REPORT = {
  facilitySummary: [['Loan Purpose', '—'], ['Loan Term', '24 months'], ['Mode of Payments', 'Post Dated Check'], ['Agent Commission', '—']],
  assessment: [
    { key: 'callReport', source: '2. Call Report Validation', covers: 'Identity', status: 'in-progress', summary: 'For approval' },
    { key: 'appraisal', source: '4. Appraisal Reports', covers: 'Collateral', status: 'complete', summary: 'Head approved' },
  ],
  indicators: [{ label: 'DSCR', result: '—', policy: 'Cash flow' }],
  recommendation: { loanAmount: '—', interestRate: '—', term: '—' },
  risks: 'Capacity, Collateral',
  mitigants: '—',
  creditConditions: 'REM on Lot 12',
  creditStrengths: 'Clean credit bureau findings',
  policyDeviationReference: 'None',
  classificationBasis: 'Residual risk Low',
  authorityBasis: 'CRECOM endorsement · Recommendation: Approve · DSCR 1.45x',
  complianceNotes: { rac: 'Policy / RAC exception: None', productPolicy: 'Approve — no risk overlays', regulatory: 'PEP: No (Call Report AML / KYC)', deviation: 'No deviation cited' },
};
const SOURCE = {
  applicationNo: 'PGF-1', appraisalReportId: 'bundle-1', date: 'Nov 5, 2026', loanProduct: 'Personal Loan', subLoanFacility: '', facilityType: '', accountName: 'Maria Santos',
  contactNo: '', address: '', natureOfWork: '', pep: 'No', collaterals: [],
};

const OPTIONS = {
  DOSRI_OPTIONS: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }],
  COMPLIANCE_OPTIONS: [{ value: 'compliant', label: 'Compliant' }, { value: 'deviation', label: 'Deviation' }],
  RISK_OPTIONS: [{ value: 'standard', label: 'Standard Risk' }],
  AUTHORITY_OPTIONS: [{ value: 'smt', label: 'SMT Approval' }, { value: 'crecom', label: 'CRECOM Approval' }, { value: 'execom', label: 'EXECOM Approval' }],
  authorityLabels: (values) => ['SMT Approval', 'CRECOM Approval', 'EXECOM Approval'].filter((_, i) => values.includes(['smt', 'crecom', 'execom'][i])).join(', ') || '—',
  FACILITY_FIELDS: {
    'Loan Purpose': { kind: 'select', options: ['Working Capital'] },
    'Loan Term': { kind: 'months' },
    'Mode of Payments': { kind: 'select', options: ['Post Dated Check', 'Auto-Debit Arrangement'] },
    'Agent Commission': { kind: 'percent' },
  },
  LOAN_PRODUCT_OPTIONS: ['SME Loan', 'Housing Loan', 'Group Salary Loan (GSL)', 'Finance Lease'],
  LEGAL_DOCUMENT_OPTIONS: [{ value: 'promissory-note', label: 'Promissory Note' }, { value: 'real-estate-mortgage', label: 'Real Estate Mortgage' }],
  LOAN_CYCLE_OPTIONS: [{ value: 'new', label: 'New' }, { value: 'renewal', label: 'Renewal' }, { value: 'restructured', label: 'Restructured' }],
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

function load(file, { draft = BLANK_DRAFT, states = [], confirm = () => true, open = () => {} } = {}) {
  const calls = [];
  const record = (name) => (...args) => calls.push([name, ...args]);
  const queue = [...states];
  const actions = [];
  const modules = {
    react: { useState: (initial) => [queue.length ? queue.shift() : initial, record('setState')], useMemo: (fn) => fn(), useEffect: () => {} },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'src/routes/paths': { paths: { admin: { reportApprovals: '/ra', ...Object.fromEntries(['creditChecking', 'callReport', 'creditInvestigation', 'appraisal', 'financialEvaluation', 'creditScoring', 'creditCheckingResult', 'callReportResult', 'creditInvestigationResult', 'appraisalReportResult', 'financialEvaluationResult', 'creditScoringResult'].map((key) => [key, (id) => `/${key}/${id}`])) } } },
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
    'src/components/admin-ui': { formatAdminDate: (value) => String(value ?? ''),
      FieldTable: 'FieldTable', formatSignOffDate: (iso) => (iso ? 'DATE' : '—'), StatusBadge: 'StatusBadge', AdminSignOff: 'AdminSignOff', FieldTableRow: 'FieldTableRow', FieldColumnTable: 'FieldColumnTable',
      AdminDecisionCard: 'AdminDecisionCard', AdminSegmentedControl: 'AdminSegmentedControl', AdminChoiceRow: 'AdminChoiceRow', AdminChecklist: 'AdminChecklist', AdminFieldRow: 'AdminFieldRow', AdminLabeledField: 'AdminLabeledField', AdminChoiceTabs: 'AdminChoiceTabs', AdminSectionNav: 'AdminSectionNav', AdminFormGroupLabel: 'AdminFormGroupLabel',
      AdminNumberedSectionHeader: 'AdminNumberedSectionHeader', AdminNotice: 'AdminNotice',
      AdminApprovalHeaderCard: 'AdminApprovalHeaderCard', AdminTableEmptyState: 'AdminTableEmptyState',
      AdminPreviewCard: 'AdminPreviewCard',
      adminPageSx: {}, adminCardSx: {}, ADMIN_CARD_STACK_SPACING: 2, outlinedNavyButtonSx: { marker: 'outlined' },
      adminTypographySx: { cardTitle: { marker: 'card-title' }, denseSubtitle: {}, meta: {} },
    },
    'src/layouts/admin/page-actions-context': { useRegisterPageActions: (list) => actions.push(...list) },
    '../application-review-header': { ApplicationReviewHeader: 'ApplicationReviewHeader' },
    '../application-details-card': { ApplicationDetailsCard: 'ApplicationDetailsCard' },
    './credit-approval-collateral': { CollateralOfferedSection: 'CollateralOfferedSection' },
    './credit-approval-fields': { TextInput: 'TextInput', FacilityField: 'FacilityField', MultiSelectField: 'MultiSelectField' },
    './legal-documents-add-field': { LegalDocumentsAddField: 'LegalDocumentsAddField' },
    './credit-approval-options': OPTIONS,
    './credit-approval-state': {
      creditApprovalStatus: statusOf,
      isCreditApprovalLocked: (value) => !['not-submitted', 'returned', 'declined'].includes(statusOf(value)),
    },
    './credit-approval-report': {
      buildCreditApprovalReport: () => REPORT,
      creditRecommendationSentence: () => 'SENTENCE',
      facilityNumber: (value) => (value === '—' ? '' : value.replace(/[^0-9.]/g, '')),
      withFacilityEdits: (report, edits) => ({ ...report, facilitySummary: report.facilitySummary.map(([label, value]) => [label, label in (edits ?? {}) ? edits[label] || '—' : value]) }),
    },
    './sample-credit-approval': { withSampleValues: (on, live) => (on ? { ...live, source: { ...live.source, accountName: 'Sample Name' } } : live) },
    './credit-approval-source': { collectCreditApprovalSource: () => SOURCE },
    './credit-approval-report-content': {
      CreditApprovalReportContent: 'CreditApprovalReportContent',
      creditApprovalReportLinks: (id) => [{ label: 'Call report', icon: 'i', href: `/callReportResult/${id}` }],
      CREDIT_APPROVAL_SECTIONS: [{ id: 'credit-approval-header', label: 'Account Details' }, { id: 'credit-approval-vii', label: 'Final Approval' }],
    },
    './credit-approval-preview-dialog': { CreditApprovalPreviewDialog: 'CreditApprovalPreviewDialog' },
  };
  const source = readFileSync(new URL(`../src/sections/admin/credit-approval/${file}`, import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(
    ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    {
      exports,
      window: { confirm, open },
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

const SUBMITTED = { ...BLANK_DRAFT, aoJustification: 'x', riskClassification: 'standard', approvalAuthority: ['smt'], submittedAt: '2026-11-05T00:00:00Z', submittedSnapshot: { source: { ...SOURCE, applicationNo: 'FROZEN' }, report: { ...REPORT, risks: 'Frozen risks' } } };

test('page follows the process-page layout: details card, report card to fill in place, then Submit for Review', () => {
  const { tree } = renderView();
  assert.equal(byType(tree, 'ApplicationReviewHeader')[0].props.reviewStep, 'creditApproval');
  // Full width to the page margins (the Application List pattern): the form sits beside the Sections nav.
  assert.equal(tree.props.maxWidth, false);
  assert.deepEqual(plain(tree.props.sx.px), { xs: 2, md: 5 });
  const stack = byType(tree, 'Stack')[0];
  const order = stack.props.children.filter(Boolean).map((child) => (typeof child.type === 'string' ? child.type : 'other'));
  assert.deepEqual(plain(order), ['ApplicationDetailsCard', 'Stack']);
  // Sections nav on the left (the report's sections + Preview & Submit), the report and submit on the right.
  const nav = byType(tree, 'AdminSectionNav')[0];
  assert.deepEqual(plain(nav.props.items.map((item) => item.id)), ['credit-approval-header', 'credit-approval-vii', 'credit-approval-submit']);
  const submit = byType(tree, 'Stack').find((node) => node.props.id === 'credit-approval-submit');
  assert.deepEqual(plain(submit.props.children.filter(Boolean).map((child) => child.type)), ['AdminPreviewCard', 'AdminDecisionCard']);
  assert.equal(byType(tree, 'CreditApprovalReportContent')[0].props.anchors, true);
  assert.equal(byType(tree, 'AdminPreviewCard')[0].props.buttonLabel, 'Preview Credit Approval');
  assert.equal(byType(tree, 'CreditApprovalPreviewDialog')[0].props.open, false);
  const content = byType(tree, 'CreditApprovalReportContent')[0];
  assert.equal(content.props.editable, true);
  assert.equal(content.props.report.risks, 'Capacity, Collateral');
  assert.ok(!textOf(tree).includes('NEXUS INTEGRATED'));
  const card = byType(tree, 'AdminDecisionCard')[0];
  assert.equal(card.props.title, 'Submit for Review');
  assert.equal(card.props.secondary, undefined);
});

test('Submit for Review waits for the required fields, then sends the live report', () => {
  const blocked = byType(renderView().tree, 'AdminDecisionCard')[0];
  assert.equal(blocked.props.primary.disabled, true);
  assert.equal(blocked.props.notice, undefined); // no "Complete before submitting" notice
  const draft = { ...BLANK_DRAFT, aoJustification: 'Strong', riskClassification: 'standard', approvalAuthority: ['crecom'], recommendedDecision: 'approved' };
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

test('the open report has fill-in fields in place that save as you type', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const changes = [];
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft: BLANK_DRAFT, applicantId: 'maria', assignedOfficer: null,
    editable: true, onChange: (data) => changes.push(data),
  });
  // Section headers in the sheet's order, without roman numerals.
  const headers = byType(tree, 'AdminNumberedSectionHeader');
  assert.ok(headers.every((h) => h.props.index === undefined));
  assert.deepEqual(plain(headers.map((h) => h.props.title)), [
    'Credit Facility Summary', 'Consolidated Credit Assessment', 'Key Credit Indicators', 'Credit Risk & Policy Review',
    'Other Terms & Conditions', 'Account Officer Recommendation', 'Final Credit Approval Facility',
  ]);
  const inputs = byType(tree, 'TextInput').map((input) => input.props.label);
  // Facility (the loan products) is the first Credit Facility Summary field; Loan Cycle stays under the header.
  const header = (label) => byType(tree, 'FacilityField').find((input) => input.props.label === label);
  const product = header('Facility');
  assert.deepEqual([product.props.kind, product.props.value, plain(product.props.options)], ['select', '', ['SME Loan', 'Housing Loan', 'Group Salary Loan (GSL)', 'Finance Lease']]);
  const summaryGrid = byType(tree, 'Box').filter((box) => box.props.sx?.display === 'grid').find((box) => byType(box, 'FacilityField').some((f) => f.props.label === 'Loan Purpose'));
  assert.equal(byType(summaryGrid, 'FacilityField')[0].props.label, 'Facility');
  const cycle = header('Loan Cycle');
  assert.deepEqual([cycle.props.kind, cycle.props.value, plain(cycle.props.options)], ['select', '', ['New', 'Renewal', 'Restructured']]);
  assert.equal(byType(tree, 'SelectInput').length, 0);
  assert.deepEqual(plain(inputs), ['Other Pre-Release Conditions', 'Account Officer Justification']);
  // The normal form field (MUI label in the outline).
  assert.deepEqual(byType(tree, 'TextInput').map((input) => [input.props.outlined, input.props.multiline]), [[true, true], [true, true]]);
  // Credit Facility Summary: every particular is a typed field (like the Call Report's loan package), auto-filled ('—' → empty).
  const facility = (label) => byType(tree, 'FacilityField').find((input) => input.props.label === label);
  assert.deepEqual(plain(['Loan Purpose', 'Mode of Payments', 'Loan Term', 'Agent Commission'].map((label) => [facility(label).props.kind, facility(label).props.value])), [
    ['select', ''], ['select', 'Post Dated Check'], ['months', '24'], ['percent', ''],
  ]);
  assert.deepEqual(plain(facility('Mode of Payments').props.options), ['Post Dated Check', 'Auto-Debit Arrangement']);
  // Three per line from md up (forms are three per row), 2 on sm.
  assert.deepEqual(plain(summaryGrid.props.sx.gridTemplateColumns), { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' });
  assert.equal(byType(tree, 'FieldColumnTable').some((t) => t.props.columns[1] === 'NEXUS Assessment'), false);
  // Legal Documents (2026-12-04): added by name — a type-ahead field suggesting the standard set; not a dropdown.
  assert.equal(byType(tree, 'LegalDocumentsAddField').length, 1);
  assert.equal(byType(tree, 'MultiSelectField').filter((field) => field.props.label === 'Legal Documents').length, 0);
  // No choice rows left outside the IV / VII tables.
  assert.equal(byType(tree, 'AdminChoiceRow').length, 0);
  // Credit Conditions is auto-populated, not a field; Legal Documents is a checklist.
  assert.ok(!byType(tree, 'TextInput').some((input) => input.props.label === 'Credit Conditions'));
  assert.equal(Object.fromEntries(byType(tree, 'FieldTableRow').flatMap((row) => row.props.pairs))['Credit Conditions'], 'REM on Lot 12');
  const checklist = byType(tree, 'LegalDocumentsAddField')[0];
  assert.deepEqual(plain(checklist.props.value), []);
  checklist.props.onChange(['promissory-note'], ['Deed of Undertaking']);
  cycle.props.onChange('Renewal');
  product.props.onChange('SME Loan');
  // Loan Cycle, DOSRI and PEP: three dropdowns on one line; PEP starts from the Call Report's answer.
  const line = byType(tree, 'Box').find((box) => box.props.sx?.display === 'grid' && byType(box, 'FacilityField').some((f) => f.props.label === 'Loan Cycle'));
  assert.deepEqual(plain(byType(line, 'FacilityField').map((f) => [f.props.label, f.props.kind, f.props.value])), [
    ['Loan Cycle', 'select', ''], ['DOSRI', 'select', ''], ['Politically Exposed Person (PEP)', 'select', 'No'],
  ]);
  assert.deepEqual(plain(header('DOSRI').props.options), ['Yes', 'No']);
  header('DOSRI').props.onChange('No');
  header('Politically Exposed Person (PEP)').props.onChange('Yes');
  facility('Loan Purpose').props.onChange('Working Capital');
  assert.deepEqual(plain(changes), [{ legalDocuments: ['promissory-note'], otherLegalDocuments: ['Deed of Undertaking'] }, { loanCycle: 'renewal' }, { facilityEdits: { Facility: 'SME Loan' } }, { dosri: 'no' }, { pep: 'yes' }, { facilityEdits: { 'Loan Purpose': 'Working Capital' } }]);
  const pairs = Object.fromEntries(byType(tree, 'FieldTableRow').flatMap((row) => row.props.pairs.filter(([, v]) => typeof v === 'string')));
  // Header: label–value pairs, two per row (no column table).
  assert.equal(byType(tree, 'FieldColumnTable').some((t) => t.props.columns[0] === 'Application No.'), false);
  // On the form the details leave out what has its own field (Facility, Loan Cycle, DOSRI, PEP).
  const headRows = byType(tree, 'FieldTableRow').slice(0, 4).map((row) => row.props.pairs.map(([label]) => label));
  assert.deepEqual(plain(headRows), [
    ['Application No.', 'Date'], ['Account Name / Business Name', 'Contact No.'],
    ['Sub-Loan Facility', 'Nature of Work / Industry'], ['Address / Business Address'],
  ]);
  // The committee record is on the report only.
  assert.equal(byType(tree, 'FieldColumnTable').some((t) => t.props.columns[0] === 'Committee'), false);
});

test('a decided report reads every entered value back, with no fields', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const draft = { ...BLANK_DRAFT, facilityEdits: { 'Loan Purpose': 'Working capital', Facility: 'Housing Loan' }, legalDocuments: ['promissory-note', 'real-estate-mortgage'], otherLegalDocuments: ['Deed of Undertaking'], loanCycle: 'renewal', dosri: 'no', racCompliance: 'deviation', approvalAuthority: ['crecom'], decision: 'approved', submittedAt: 's' };
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft, applicantId: 'maria', assignedOfficer: null, editable: false, onChange: () => {},
  });
  assert.equal(byType(tree, 'TextInput').length + byType(tree, 'SelectInput').length + byType(tree, 'AdminChoiceRow').length, 0);
  const pairs = Object.fromEntries(byType(tree, 'FieldTableRow').flatMap((row) => row.props.pairs.filter(([, v]) => typeof v === 'string')));
  assert.equal(pairs['Loan Cycle'], 'Renewal');
  assert.equal(pairs.Facility, 'Housing Loan');
  // Section I reads back in the sheet's columns, with the officer's edits.
  const summary = byType(tree, 'FieldColumnTable').find((t) => t.props.columns[1] === 'NEXUS Assessment');
  assert.deepEqual(plain(summary.props.rows), [['Loan Purpose', 'Working capital'], ['Loan Term', '24 months'], ['Mode of Payments', 'Post Dated Check'], ['Agent Commission', '—']]);
  assert.equal(pairs['Legal Documents'], 'Promissory Note, Real Estate Mortgage, Deed of Undertaking');
  assert.equal(pairs['Credit Conditions'], 'REM on Lot 12');
  // No Legal Documents checklist (the read-only Decision checkboxes live in the VII table's rows).
  assert.equal(byType(tree, 'AdminChecklist').length, 0);
  assert.equal(pairs.DOSRI, 'No');
  // The report keeps every detail, the address on its own last line.
  assert.deepEqual(plain(byType(tree, 'FieldTableRow').slice(0, 6).map((row) => row.props.pairs.map(([label]) => label))), [
    ['Application No.', 'Date'], ['Facility', 'Sub-Loan Facility'], ['Account Name / Business Name', 'Contact No.'],
    ['Nature of Work / Industry', 'Loan Cycle'], ['DOSRI', 'Politically Exposed Person (PEP)'], ['Address / Business Address'],
  ]);
  assert.equal(pairs['Politically Exposed Person (PEP)'], 'No');
  assert.equal(byType(tree, 'FieldColumnTable').find((t) => t.props.columns[2] === 'Mitigants / Assessment').props.rows[1][1], 'Deviation');
  const vii = byType(tree, 'FieldColumnTable').find((t) => t.props.columns[2] === 'Financial Evaluation / Credit Review');
  assert.deepEqual(plain(vii.props.rows[0]), ['Required Approval Authority', 'CRECOM Approval', 'CRECOM endorsement · Recommendation: Approve · DSCR 1.45x']);
  // Decision: the sheet's four checkboxes, the decision ticked (read-only — decided in Report Approvals).
  // One line across Result + the third column, remarks on their own row below.
  const decision = vii.props.rows[1];
  assert.deepEqual([decision.length, decision[0], decision[1].type, plain(decision[1].props.selected), decision[1].props.disabled, decision[1].props.row], [2, 'Decision', 'AdminChecklist', ['approved'], true, true]);
  // No Remarks row under it (the remarks live in the committee record).
  assert.equal(vii.props.rows.length, 2);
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

test('the Sections nav labels have no roman numerals; anchors only on the process page', () => {
  const source = readFileSync(new URL('../src/sections/admin/credit-approval/credit-approval-report-content.tsx', import.meta.url), 'utf8');
  const labels = [...source.matchAll(/\{ id: anchorId\('[a-z]+'\), label: '([^']+)' \}/g)].map((m) => m[1]);
  assert.deepEqual(labels, [
    'Account Details', 'Credit Facility Summary', 'Collateral Offered', 'Consolidated Credit Assessment', 'Key Credit Indicators', 'Credit Risk & Policy Review',
    'Other Terms & Conditions', 'Account Officer Recommendation', 'Final Credit Approval Facility',
  ]);
  const { exports } = load('credit-approval-report-content.tsx');
  const props = { source: SOURCE, report: REPORT, draft: BLANK_DRAFT, applicantId: 'maria', assignedOfficer: null, editable: true, onChange: () => {} };
  const ids = (tree) => byType(tree, 'Stack').map((node) => node.props.id).filter(Boolean);
  assert.deepEqual(plain(ids(exports.CreditApprovalReportContent({ ...props, anchors: true }))).slice(0, 2), ['credit-approval-header', 'credit-approval-i']);
  assert.deepEqual(ids(exports.CreditApprovalReportContent(props)).length, 0);
});

const columnTable = (tree, first) => byType(tree, 'FieldColumnTable').find((table) => table.props.columns[0] === first);

test('III. Key Credit Indicators has Indicator, Result and Policy / Assessment columns', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft: BLANK_DRAFT, applicantId: 'maria', assignedOfficer: null, editable: false, onChange: () => {},
  });
  const table = columnTable(tree, 'Indicator');
  assert.deepEqual(plain(table.props.columns), ['Indicator', 'Result', 'Policy / Assessment']);
  assert.deepEqual(plain(table.props.rows.map((row) => [row[0], row[1]])), [['DSCR', '—']]);
  assert.equal(textOf(table.props.rows[0][2]), 'Cash flow');
});

test('IV: recommendation + strengths, then Risk and Mitigants and the policy review table', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const changes = [];
  const draft = { ...BLANK_DRAFT, racCompliance: 'compliant', riskClassification: 'standard' };
  const open = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft, applicantId: 'maria', assignedOfficer: null, editable: true, onChange: (data) => changes.push(data),
  });
  const ivTables = byType(open, 'FieldColumnTable').filter((t) => t.props.columns[2] === 'Mitigants / Assessment');
  assert.equal(ivTables.length, 1);
  const table = ivTables[0];
  assert.deepEqual(plain(table.props.columns), ['Particulars', 'Result', 'Mitigants / Assessment']);
  const rows = table.props.rows;
  assert.deepEqual(plain(rows.map((row) => row[0])), [
    'Risks & Mitigants', 'Risk Acceptance Criteria (RAC)', 'Product and Credit Policy',
    'Regulatory / AML-KYC', 'Policy Deviation Reference', 'Risk Classification', 'Basis for Classification / Deviations',
  ]);
  // Two-cell rows stretch the value over Result + Mitigants.
  assert.deepEqual(plain(rows.map((row) => row.length)), [3, 3, 3, 3, 3, 2, 2]);
  assert.deepEqual(plain([rows[0][1], rows[0][2], rows[6][1]]), ['Capacity, Collateral', '—', 'Residual risk Low']);
  // Above it, the Credit Recommendation and Credit Strengths together.
  // The recommendation reads as one sentence (amount, rate, term).
  const recommendation = byType(open, 'FieldTableRow').filter((row) => ['Credit Recommendation', 'Credit Strengths'].includes(row.props.pairs[0][0]));
  assert.deepEqual(plain(recommendation.map((row) => row.props.pairs)), [
    [['Credit Recommendation', 'SENTENCE']],
    [['Credit Strengths', 'Clean credit bureau findings']],
  ]);
  const [, rac, product, regulatory, deviation, classification] = rows;
  assert.deepEqual([rac[1].type, rac[1].props.value], ['AdminChoiceTabs', 'compliant']);
  rac[1].props.onChange('deviation');
  assert.deepEqual([classification[1].type, classification[1].props.value], ['AdminChoiceTabs', 'standard']);
  classification[1].props.onChange('elevated');
  assert.deepEqual(plain(changes), [{ racCompliance: 'deviation' }, { riskClassification: 'elevated' }]);
  assert.deepEqual(plain([rac[2], product[2], regulatory[2], deviation[1], deviation[2]]), [
    'Policy / RAC exception: None', 'Approve — no risk overlays', 'PEP: No (Call Report AML / KYC)', 'None', 'No deviation cited',
  ]);
  assert.equal(byType(open, 'AdminChoiceRow').filter((row) => ['Risk Classification', 'Risk Acceptance Criteria (RAC)'].includes(row.props.label)).length, 0);
  const done = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft: { ...draft, submittedAt: 's' }, applicantId: 'maria', assignedOfficer: null, editable: false, onChange: () => {},
  });
  const doneRows = byType(done, 'FieldColumnTable').find((t) => t.props.columns[2] === 'Mitigants / Assessment').props.rows;
  assert.deepEqual(plain(doneRows.slice(1)), [
    ['Risk Acceptance Criteria (RAC)', 'Compliant', 'Policy / RAC exception: None'],
    ['Product and Credit Policy', '—', 'Approve — no risk overlays'],
    ['Regulatory / AML-KYC', '—', 'PEP: No (Call Report AML / KYC)'],
    ['Policy Deviation Reference', 'None', 'No deviation cited'],
    ['Risk Classification', 'Standard Risk'],
    ['Basis for Classification / Deviations', 'Residual risk Low'],
  ]);
});



test('the sign-off and the approval-matrix note show on the report only, not on the form', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const props = { source: SOURCE, report: REPORT, draft: BLANK_DRAFT, applicantId: 'maria', assignedOfficer: null, onChange: () => {} };
  const form = exports.CreditApprovalReportContent({ ...props, editable: true });
  assert.equal(byType(form, 'AdminSignOff').length, 0);
  assert.ok(!textOf(form).includes('Selected manually'));
  const report = exports.CreditApprovalReportContent({ ...props, editable: false });
  assert.deepEqual(plain(byType(report, 'AdminSignOff')[0].props.entries.map((entry) => entry.label)), ['Recommended by', 'Reviewed by', 'Endorsed by']);
});

test('with sample data on, the page and the report document show the sample-filled report', () => {
  const draft = { ...BLANK_DRAFT, sampleData: true };
  const { tree } = renderView({ draft });
  assert.equal(byType(tree, 'CreditApprovalReportContent')[0].props.source.accountName, 'Sample Name');
  assert.equal(renderView().tree && byType(renderView().tree, 'CreditApprovalReportContent')[0].props.source.accountName, 'Maria Santos');
  assert.equal(renderView({ draft }).actions[0].label, 'Remove Sample Data');
  const { exports } = load('credit-approval-document.tsx', { draft });
  assert.equal(exports.CreditApprovalDocument().props.source.accountName, 'Sample Name');
});

test('VII: plain fields on the form (no table), the sheet table on the report', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const changes = [];
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft: { ...BLANK_DRAFT, approvalAuthority: ['smt'] }, applicantId: 'maria', assignedOfficer: null, editable: true, onChange: (data) => changes.push(data),
  });
  // No table with fields in it on the form (2026-12-03).
  assert.equal(byType(tree, 'FieldColumnTable').filter((t) => t.props.columns[2] === 'Financial Evaluation / Credit Review').length, 0);
  // Several committees can be required — a dropdown multi-select (2026-12-03); its basis under it.
  const authority = byType(tree, 'MultiSelectField').find((field) => field.props.label === 'Required Approval Authority');
  assert.deepEqual(plain(authority.props.value), ['smt']);
  authority.props.onChange(['crecom', 'execom']);
  assert.deepEqual(plain(changes), [{ approvalAuthority: ['crecom', 'execom'] }]);
  // The basis on top, a read-only row like Credit Conditions (2026-12-03).
  const basisRow = byType(tree, 'FieldTableRow').find((row) => row.props.pairs[0][0] === 'Basis (Financial Evaluation / Credit Review)');
  assert.equal(basisRow.props.pairs[0][1], 'CRECOM endorsement · Recommendation: Approve · DSCR 1.45x');
  // On the form the officer ticks one Recommended Decision (final one in Report Approvals).
  const labeled = byType(tree, 'AdminLabeledField').find((field) => field.props.label === 'Recommended Decision');
  const checklist = labeled.props.children;
  assert.deepEqual([checklist.type, checklist.props.disabled, plain(checklist.props.selected)], ['AdminChecklist', false, []]);
  assert.deepEqual(plain(checklist.props.options.map((o) => o.label)), ['Approved', 'Returned / Deferred', 'Declined']);
  checklist.props.onChange(['approved']);
  assert.deepEqual(plain(changes.at(-1)), { recommendedDecision: 'approved' });
  const picked = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft: { ...BLANK_DRAFT, approvalAuthority: ['smt'], recommendedDecision: 'approved' }, applicantId: 'maria', assignedOfficer: null, editable: true, onChange: (data) => changes.push(data),
  });
  const pickedList = byType(picked, 'AdminLabeledField').find((field) => field.props.label === 'Recommended Decision').props.children;
  // Ticking another replaces it (one pick); unticking clears it.
  pickedList.props.onChange(['approved', 'declined']);
  pickedList.props.onChange([]);
  assert.deepEqual(plain(changes.slice(-2)), [{ recommendedDecision: 'declined' }, { recommendedDecision: '' }]);
  // The report shows the final decision once made, else the recommended one.
  const returned = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft: { ...BLANK_DRAFT, recommendedDecision: 'approved', decision: 'returned', decisionRemarks: 'Need ITR', submittedAt: 's' }, applicantId: 'maria', assignedOfficer: null, editable: false, onChange: () => {},
  });
  const decisionRow = byType(returned, 'FieldColumnTable').find((t) => t.props.columns[2] === 'Financial Evaluation / Credit Review').props.rows[1];
  assert.deepEqual(plain(decisionRow[1].props.selected), ['returned']);
  assert.equal(byType(returned, 'FieldColumnTable').find((t) => t.props.columns[2] === 'Financial Evaluation / Credit Review').props.rows.length, 2);
  assert.equal(byType(returned, 'FieldTableRow').filter((row) => row.props.pairs[0][0] === 'Decision').length, 0);
});

test('II. Consolidated Credit Assessment: no step statuses and no View column; the step reports open from View reports', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft: BLANK_DRAFT, applicantId: 'maria', assignedOfficer: null, editable: true, onChange: () => {},
  });
  assert.equal(byType(tree, 'StatusBadge').length, 0);
  const table = byType(tree, 'FieldColumnTable').find((t) => t.props.columns[0] === 'Source / Indicator');
  assert.deepEqual(plain(table.props.columns), ['Source / Indicator', 'Summary']);
  assert.deepEqual(plain(table.props.rows.map((row) => row[1])), ['For approval', 'Head approved']);
  assert.equal(byType(tree, 'Button').length, 0);
  const links = plain(exports.creditApprovalReportLinks('maria', 'bundle-1'));
  assert.deepEqual(links.map((link) => link.href), [
    '/creditCheckingResult/maria', '/callReportResult/maria', '/creditInvestigationResult/maria',
    '/appraisalReportResult/bundle-1', '/financialEvaluationResult/maria', '/creditScoringResult/maria',
  ]);
  assert.equal(plain(exports.creditApprovalReportLinks('maria', null))[3].href, '/appraisal/maria');
});

test('the report ends with the Committee / Authority Decision Record (SMT, CRECOM, EXECOM)', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const draft = { ...BLANK_DRAFT, approvalAuthority: ['crecom'], decision: 'returned', decisionRemarks: 'Submit ITR', decidedBy: 'Jaime Reyes', decidedAt: '2026-11-05T01:00:00Z', submittedAt: 's' };
  const tree = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft, applicantId: 'maria', assignedOfficer: null, editable: false, onChange: () => {},
  });
  const record = byType(tree, 'FieldColumnTable').find((t) => t.props.columns[0] === 'Committee');
  assert.deepEqual(plain(record.props.columns), ['Committee', 'Name', 'Date Approval', 'Status', 'Remarks']);
  const rows = plain(record.props.rows);
  assert.deepEqual(rows.map((row) => row[0]), ['Senior Management Team (SMT)', 'Credit Committee (CRECOM)', 'Executive Committee (EXECOM)']);
  assert.deepEqual(rows[0].slice(1), ['—', '—', '—', '—']);
  assert.deepEqual([rows[1][1], rows[1][3], rows[1][4]], ['Jaime Reyes', 'Returned / Deferred', 'Submit ITR']);
  assert.notEqual(rows[1][2], '—');
  assert.equal(byType(tree, 'AdminNumberedSectionHeader').at(-1).props.title, 'Committee / Authority Decision Record');
  // For Review: the chosen committee row reads For Review.
  const pending = exports.CreditApprovalReportContent({
    source: SOURCE, report: REPORT, draft: { ...BLANK_DRAFT, approvalAuthority: ['smt'], submittedAt: 's' }, applicantId: 'maria', assignedOfficer: null, editable: false, onChange: () => {},
  });
  assert.deepEqual(plain(byType(pending, 'FieldColumnTable').find((t) => t.props.columns[0] === 'Committee').props.rows[0]).slice(1), ['—', '—', 'For Review', '—']);
});

test('Collateral Offered sits after the Credit Facility Summary and gets the application\'s collaterals', () => {
  const { exports } = load('credit-approval-report-content.tsx');
  const collaterals = [{ id: 'tct:1', type: 'Real Estate', refNo: 'TCT-1', appraisedValue: 1000000, sharedReport: false, location: 'Makati' }];
  const tree = exports.CreditApprovalReportContent({
    source: { ...SOURCE, collaterals }, report: REPORT, draft: BLANK_DRAFT, applicantId: 'maria', assignedOfficer: null, editable: true, anchors: true, onChange: () => {},
  });
  const section = byType(tree, 'CollateralOfferedSection')[0];
  assert.deepEqual([section.props.id, section.props.editable, plain(section.props.collaterals)], ['credit-approval-collateral', true, collaterals]);
});
