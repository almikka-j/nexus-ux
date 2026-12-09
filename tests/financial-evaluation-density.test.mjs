import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });
const jsxRuntime = { jsx, jsxs: jsx, Fragment: 'Fragment' };

function transpile(relativePath) {
  const source = readFileSync(new URL(relativePath, import.meta.url), 'utf8');
  return ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
}

function loadModule(relativePath, modules) {
  const exports = {};
  runInNewContext(transpile(relativePath), {
    exports,
    require(name) {
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      assert.ok(name in modules, `Unexpected import: ${name}`);
      return modules[name];
    },
  });
  return exports;
}

const creditInvestigationDocs = loadModule('../src/sections/admin/credit-investigation-docs.ts', {});
const financialEvaluationDocs = loadModule('../src/sections/admin/financial-evaluation-docs.ts', {});
const financialReportApprovals = loadModule('../src/sections/admin/financial-report-approvals.ts', {});

const layoutTokens = {
  adminCardSx: { marker: 'compact-card' },
  adminPageSx: { marker: 'compact-page' },
  ADMIN_CARD_STACK_SPACING: 2,
  ADMIN_CARD_HEADING_GAP: 0,
  adminTypographySx: {
    cardTitle: { marker: 'card-title', fontSize: 16, fontWeight: 800 },
    denseSubtitle: { marker: 'dense-subtitle', fontSize: 12 },
  },
  outlinedNavyButtonSx: {},
  iconButtonBorderedSx: {},
  TONE_COLORS: { info: { solid: '#1C2A6E' }, success: {}, warning: {}, error: {}, neutral: {} },
  AI_REVIEW_RISK_STYLES: { good: { label: 'Ready' }, watch: { label: 'Almost ready' }, high: { label: 'Not ready' } },
};

const reactStub = {
  useRef: (current) => ({ current }),
  useMemo: (factory) => factory(),
  useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
  useEffect: () => {},
};

function makeDoc(key, status) {
  const missing = status === 'missing';
  return {
    key,
    status,
    aiNote: missing ? '' : 'Looks consistent.',
    fileName: missing ? null : 'sample.pdf',
    fileUrl: missing ? null : '/sample.pdf',
    uploadedAt: null,
    uploadedBy: null,
    remarks: '',
    reviewed: false,
  };
}

const review = {
  requirementChecklist: {
    documents: financialEvaluationDocs.FINANCIAL_EVALUATION_DOC_META.map((meta) => makeDoc(meta.key, 'verified')),
  },
  bankStatements: [
    { id: 'bs-1', depositoryBank: 'BDO', accountName: 'Maria Santos', accountNumber: '1234', deposits: [], dailyBalances: [] },
  ],
  cashFlowStatement: { savedAt: null, decision: 'pending' },
  financialStatement: { 2024: { grossSales: '', equity: [] } },
  financialHighlights: { 2024: { rating: '' } },
  financialReportApprovals: financialReportApprovals.createInitialFinancialReportApprovals(),
};

const adminContext = {
  useAdmin: () => ({
    review,
    hydrated: true,
    setCashFlowStatement: () => {},
    submitFinancialReportForApproval: () => {},
    resetFinancialReportApproval: () => {},
    fillFinancialEvaluationSample: () => {},
    clearFinancialEvaluationSample: () => {},
    addBankStatement: () => {},
    removeBankStatement: () => {},
  }),
};

const registrationContext = {
  useRegistration: () => ({
    signUpData: { email: 'maria@example.com', firstName: 'Maria', lastName: 'Santos' },
    application: { personalInfo: {}, financialInfo: {} },
  }),
};

const collapsible = { CollapsibleSection: 'CollapsibleSection', CollapsibleSectionBadge: 'CollapsibleSectionBadge' };

function renderView() {
  const { FinancialEvaluationView } = loadModule('../src/sections/admin/financial-evaluation-view.tsx', {
    react: reactStub,
    'react/jsx-runtime': jsxRuntime,
    'next/navigation': { useRouter: () => ({ push: () => {} }) },
    'src/routes/paths': { paths: { admin: { creditScoring: () => '/cs', reconsideration: () => '/rc' } } },
    'src/auth/admin-context': adminContext,
    'src/auth/registration-context': registrationContext,
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/custom-dialog': { ConfirmDialog: 'ConfirmDialog', confirmDialogActionToneSx: { destructive: {} } },
    'src/components/collapsible-section': collapsible,
    'src/components/admin-ui': {
      AiReviewCard: 'AiReviewCard',
      AdminDecisionCard: 'AdminDecisionCard',
      AdminNotice: 'AdminNotice',
      ...layoutTokens,
    },
    'src/layouts/admin/page-actions-context': { useRegisterPageActions: () => {} },
    './financial-report-approvals': financialReportApprovals,
    './application-review-header': { ApplicationReviewHeader: 'ApplicationReviewHeader' },
    './bank-statement-card': { BankStatementCard: 'BankStatementCard' },
    './financial-summary-card': { FinancialSummaryCard: 'FinancialSummaryCard' },
    './application-details-card': { ApplicationDetailsCard: 'ApplicationDetailsCard' },
    './cash-flow-statement-card': { CashFlowStatementCard: 'CashFlowStatementCard' },
    './credit-investigation/credit-investigation-doc-row': { ReadOnlyRequirementDocRow: 'ReadOnlyRequirementDocRow' },
    './credit-investigation-risk': {
      buildCreditInvestigationSummary: () => ({ level: 'good', summary: 'Summary.', recommendation: 'Proceed.' }),
    },
    './financial-evaluation-docs': financialEvaluationDocs,
  });
  return FinancialEvaluationView();
}

function renderFinancialSummaryCard() {
  const { FinancialSummaryCard } = loadModule('../src/sections/admin/financial-summary-card.tsx', {
    react: reactStub,
    'react/jsx-runtime': jsxRuntime,
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/admin-ui': layoutTokens,
    'src/components/collapsible-section': collapsible,
    './bank-loan-report': { BankLoanReport: 'BankLoanReport' },
    './bank-loans-modal': { BankLoansModal: 'BankLoansModal' },
    './financial-statement-modal': { FinancialStatementModal: 'FinancialStatementModal' },
    './financial-statement-report': { FinancialStatementReport: 'FinancialStatementReport' },
    './financial-highlights-modal': { FinancialHighlightsModal: 'FinancialHighlightsModal' },
    './financial-highlights-report': { FinancialHighlightsReport: 'FinancialHighlightsReport' },
    './financial-overview/financial-overview-modal': { FinancialOverviewModal: 'FinancialOverviewModal' },
    './financial-overview/financial-overview-report': { FinancialOverviewReport: 'FinancialOverviewReport' },
    './financial-report-approval-line': {
      FinancialReportApprovalStatus: 'FinancialReportApprovalStatus',
      FinancialReportSubmitButton: 'FinancialReportSubmitButton',
    },
  });
  return FinancialSummaryCard();
}

function renderCashFlowCard() {
  const { CashFlowStatementCard } = loadModule('../src/sections/admin/cash-flow-statement-card.tsx', {
    react: reactStub,
    'react/jsx-runtime': jsxRuntime,
    'react-number-format': { NumericFormat: 'NumericFormat' },
    'src/auth/admin-context': adminContext,
    'src/auth/registration-context': registrationContext,
    'src/utils/format-number': { fCurrency: (value) => String(value) },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/admin-ui': { StatusBadge: 'StatusBadge', ...layoutTokens },
    'src/components/collapsible-section': collapsible,
    './cash-flow-statement': new Proxy({}, { get: () => () => 0 }),
    './financial-report-approval-line': {
      FinancialReportApprovalStatus: 'FinancialReportApprovalStatus',
      FinancialReportSubmitButton: 'FinancialReportSubmitButton',
    },
  });
  return CashFlowStatementCard();
}

function renderBankStatementCard() {
  const { BankStatementCard } = loadModule('../src/sections/admin/bank-statement-card.tsx', {
    react: reactStub,
    'react/jsx-runtime': jsxRuntime,
    'src/auth/admin-context': adminContext,
    'src/utils/format-number': { fCurrency: (value) => String(value) },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/custom-dialog': { ConfirmDialog: 'ConfirmDialog', confirmDialogActionToneSx: { destructive: {} } },
    'src/components/admin-ui': layoutTokens,
    'src/components/collapsible-section': collapsible,
    './bank-statement-modal': { BankStatementModal: 'BankStatementModal' },
    './bank-statement': { formatMonthRange: () => 'Jan–Mar 2026', computeTotalDeposits: () => 0 },
  });
  return BankStatementCard();
}

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return findAll(node.type(node.props), predicate);
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
}

function textContent(node) {
  if (Array.isArray(node)) return node.map(textContent).join('');
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node !== 'object') return String(node);
  return textContent(node.props?.children);
}

const findButton = (tree, label) =>
  findAll(tree, (node) => node.type === 'Button' && textContent(node.props.children) === label)[0];
const findText = (tree, text) =>
  findAll(tree, (node) => node.type === 'Typography' && textContent(node) === text)[0];

function assertCompactSection(section, title) {
  assert.equal(section.props.title, title);
  assert.equal(section.props.titleFontWeight, 800, title);
  assert.equal(section.props.bodySx.pt, 2, title);
  if (section.props.subtitle) {
    assert.equal(section.props.subtitleSx.fontSize, 12, title);
    assert.equal(section.props.subtitleSx.mt, 0, title);
  }
}

// ----------------------------------------------------------------------

test('Financial Evaluation uses the compact admin page shell', () => {
  const tree = renderView();
  assert.equal(tree.type, 'Container');
  assert.equal(tree.props.maxWidth, 'lg');
  assert.equal(tree.props.sx.marker, 'compact-page');
  const stack = findAll(
    tree,
    (node) => node.type === 'Stack' && Array.isArray(node.props.children) && node.props.children[0]?.type === 'ApplicationDetailsCard'
  )[0];
  assert.equal(stack.props.spacing, 2);
  assert.equal(stack.props.children[0].props.officerNotesProcess, 'Financial Evaluation');
  for (const card of ['FinancialSummaryCard', 'CashFlowStatementCard', 'BankStatementCard']) {
    assert.equal(findAll(tree, (node) => node.type === card).length, 1, card);
  }
});

test('Document Checklist uses the compact section heading and 8px rows', () => {
  const tree = renderView();
  const section = findAll(tree, (node) => node.type === 'CollapsibleSection')[0];
  assertCompactSection(section, 'Document Checklist');
  assert.equal(section.props.children.props.spacing, 1);
  const rows = findAll(section, (node) => node.type === 'ReadOnlyRequirementDocRow');
  assert.equal(rows.length, financialEvaluationDocs.FINANCIAL_EVALUATION_DOC_META.length);
});

test('AI Review renders in compact density with the shared card shell', () => {
  const aiReview = findAll(renderView(), (node) => node.type === 'AiReviewCard')[0];
  assert.equal(aiReview.props.sx.marker, 'compact-card');
  assert.equal(aiReview.props.density, 'compact');
  assert.equal(aiReview.props.title, 'AI Review, Summary & Recommendation');
  assert.equal(aiReview.props.summary, 'Summary.');
});

test('decision card blocks endorsement until a financial report is filled and approved', () => {
  const tree = renderView();
  const decision = findAll(tree, (node) => node.type === 'AdminDecisionCard')[0];
  assert.equal(decision.props.title, 'Proceed application?');
  assert.equal(decision.props.primary.label, 'Endorse to Credit Scoring');
  assert.equal(decision.props.primary.disabled, true);
  assert.equal(decision.props.secondary.label, 'Disapprove');
  assert.equal(decision.props.notice.type, 'AdminNotice');
  assert.equal(decision.props.notice.props.tone, 'warning');
  assert.match(textContent(decision.props.notice.props.children), /Fill in at least one of Financial Summary or Cash Flow Statement, then submit it for approval\./);

  const dialog = findAll(tree, (node) => node.type === 'ConfirmDialog')[0];
  assert.equal(dialog.props.content.props.sx['& .MuiOutlinedInput-root'].fontSize, 13);
});

test('Financial Summary card uses the compact section and row rhythm', () => {
  const tree = renderFinancialSummaryCard();
  const section = findAll(tree, (node) => node.type === 'CollapsibleSection')[0];
  assertCompactSection(section, 'Financial Summary');
  assert.equal(section.props.children.props.spacing, 1);
  for (const label of ['Financial Statement', 'Bank Loans', 'Financial Highlights', 'Financial Evaluation Overview']) {
    const name = findText(section, label);
    assert.equal(name.props.sx.fontSize, 13, label);
  }
  const rows = findAll(section, (node) => node.type === 'Box' && node.props.sx?.border === '1px solid #EBEDF3');
  assert.equal(rows.length, 4);
  for (const row of rows) {
    assert.equal(row.props.sx.px, 1.5);
    assert.equal(row.props.sx.py, 1.25);
  }
});

test('Cash Flow Statement card uses the compact section and row rhythm', () => {
  // Read the section off the card shell directly: findAll would otherwise
  // expand the card's own local modal components, which need real state.
  const tree = renderCashFlowCard();
  const section = [tree.props.children].flat().find((node) => node?.type === 'CollapsibleSection');
  assertCompactSection(section, 'Cash Flow Statement');
  const row = findAll(section, (node) => node.type === 'Box' && node.props.sx?.border === '1px solid #EBEDF3')[0];
  assert.equal(row.props.sx.px, 1.5);
  assert.equal(row.props.sx.py, 1.25);
  const label = findAll(row, (node) => node.type === 'Typography' && textContent(node) === 'Cash Flow Statement')[0];
  assert.equal(label.props.sx.fontSize, 13);
  assert.ok(findButton(section, 'Manage'));
  assert.ok(findButton(section, 'View report'));
});

test('Bank Statement card uses the compact section and row rhythm', () => {
  const tree = renderBankStatementCard();
  const section = findAll(tree, (node) => node.type === 'CollapsibleSection')[0];
  assertCompactSection(section, 'Bank Statement');
  assert.ok(findButton(section.props.headerAction, 'Add bank statement'));
  const list = findAll(section, (node) => node.type === 'Stack' && node.props.spacing === 1 && [node.props.children].flat().some((child) => child?.props?.statement))[0];
  assert.ok(list, 'statement list uses 8px spacing');
  const name = findText(section, 'BDO');
  assert.equal(name.props.sx.fontSize, 13);
  const row = findAll(section, (node) => node.type === 'Box' && typeof node.props.onClick === 'function' && node.props.sx?.cursor === 'pointer')[0];
  assert.equal(row.props.sx.px, 1.5);
  assert.equal(row.props.sx.py, 1.25);
});

test('financial report rows carry their approval status and submit button; Bank Loans does not', () => {
  const summary = [renderFinancialSummaryCard().props.children].flat().find((node) => node?.type === 'CollapsibleSection');
  const statuses = findAll(summary, (node) => node.type === 'FinancialReportApprovalStatus').map((node) => node.props.part);
  const submits = findAll(summary, (node) => node.type === 'FinancialReportSubmitButton').map((node) => node.props.part);
  assert.deepEqual(statuses, ['financial-statement', 'financial-highlights', 'overview']);
  assert.deepEqual(submits, ['financial-statement', 'financial-highlights', 'overview']);
  const cashFlow = [renderCashFlowCard().props.children].flat().find((node) => node?.type === 'CollapsibleSection');
  assert.equal(findAll(cashFlow, (node) => node.type === 'FinancialReportApprovalStatus')[0].props.part, 'cash-flow');
  assert.equal(findAll(cashFlow, (node) => node.type === 'FinancialReportSubmitButton')[0].props.part, 'cash-flow');
});
