import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const jsx = (type, props) => ({ type, props: props ?? {} });
const approvalsModule = (() => {
  const exports = {};
  runInNewContext(ts.transpileModule(read('src/sections/admin/financial-report-approvals.ts'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, { exports, require: () => ({}) });
  return exports;
})();

test('Report Approvals lists one Financial Report row per part', () => {
  const list = read('src/sections/admin/report-approvals-view.tsx');
  assert.match(list, /FINANCIAL_REPORT_PARTS\.map/);
  assert.match(list, /<AdminTypePill label="Financial Report" tone="info" \/>/);
  assert.match(list, /reportApprovalsDetail\('financial-report', part\.key\)/);
  const paths = read('src/routes/paths.ts');
  assert.match(paths, /'call-report' \| 'appraisal' \| 'credit-scoring' \| 'credit-approval' \| 'financial-report'/);
  const kindPage = read('src/app/admin/report-approvals/[kind]/page.tsx');
  assert.match(kindPage, /params\.kind === 'financial-report'/);
  assert.match(kindPage, /<FinancialReportApprovalView \/>/);
});

function renderDetail({ part, status }) {
  const calls = [];
  const approvals = approvalsModule.createInitialFinancialReportApprovals();
  approvals[part] = { ...approvals[part], status, submittedAt: '2026-10-28T00:00:00.000Z' };
  const state = [];
  const modules = {
    react: { useState: (initial) => { state.push(initial); return [initial, () => {}]; } },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'next/navigation': { useSearchParams: () => ({ get: () => part }) },
    'src/routes/paths': { paths: { admin: { reportApprovals: '/ra' } } },
    'src/routes/components': { RouterLink: 'RouterLink' },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review: { financialReportApprovals: approvals },
        approveFinancialReport: (...args) => calls.push(['approve', ...args]),
        declineFinancialReport: (...args) => calls.push(['decline', ...args]),
      }),
    },
    'src/auth/registration-context': {
      useRegistration: () => ({
        signUpData: { email: 'maria@example.com', firstName: 'Maria', lastName: 'Santos' },
        application: { assignedOfficer: 'Ana Cruz' },
      }),
    },
    'src/utils/get-loan-number': { getLoanNumber: () => 'PGFC-000001' },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/custom-dialog': { ConfirmDialog: 'ConfirmDialog', confirmDialogActionToneSx: { destructive: {} } },
    'src/components/admin-ui': { formatAdminDate: (value) => String(value ?? ''),
      StatusBadge: 'StatusBadge',
      AdminApprovalHeaderCard: 'AdminApprovalHeaderCard',
      AdminFactChip: 'AdminFactChip',
      AdminFactChipRow: 'AdminFactChipRow',
      AdminDecisionCard: 'AdminDecisionCard',
      AdminTableEmptyState: 'AdminTableEmptyState',
      APPROVAL_STATUS_COPY: {
        'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
        'pending-approval': { label: 'For Approval', tone: 'warning' },
        approved: { label: 'Approved', tone: 'success' },
        declined: { label: 'Declined', tone: 'error' },
      },
      adminCardSx: {},
      adminPageSx: {},
      ADMIN_CARD_STACK_SPACING: 2,
      adminTypographySx: { cardTitle: {}, denseSubtitle: {} },
    },
    './financial-report-approvals': approvalsModule,
    './report-approval-samples': { useReportApprovalSamples: () => {} },
    './financial-statement-report': { FinancialStatementReportContent: 'FinancialStatementReportContent' },
    './financial-highlights-report': { FinancialHighlightsReportContent: 'FinancialHighlightsReportContent' },
    './cash-flow-statement-card': { CashFlowStatementReportContent: 'CashFlowStatementReportContent' },
    './financial-overview/financial-overview-report': { FinancialOverviewReportContent: 'FinancialOverviewReportContent' },
  };
  const exports = {};
  runInNewContext(
    ts.transpileModule(read('src/sections/admin/financial-report-approval-view.tsx'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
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
  return { tree: exports.FinancialReportApprovalView(), calls };
}

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
}

test('the detail page renders the matching report inline for each part', () => {
  const expected = {
    'financial-statement': 'FinancialStatementReportContent',
    'financial-highlights': 'FinancialHighlightsReportContent',
    overview: 'FinancialOverviewReportContent',
    'cash-flow': 'CashFlowStatementReportContent',
  };
  for (const [part, component] of Object.entries(expected)) {
    const { tree } = renderDetail({ part, status: 'pending-approval' });
    assert.equal(findAll(tree, (node) => node.type === component).length, 1, part);
    const header = findAll(tree, (node) => node.type === 'AdminApprovalHeaderCard')[0];
    const chips = JSON.parse(JSON.stringify(header.props.chips.map((chip) => chip.label)));
    assert.deepEqual(chips, ['Report', 'Requested By', 'Submitted On', 'Status'], part);
  }
});

test('a pending report can be approved or declined from Your Decision', () => {
  const { tree, calls } = renderDetail({ part: 'cash-flow', status: 'pending-approval' });
  const decision = findAll(tree, (node) => node.type === 'AdminDecisionCard')[0];
  assert.equal(decision.props.title, 'Your Decision');
  decision.props.primary.onClick();
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['approve', 'cash-flow', 'Jaime Reyes']]);
  assert.equal(decision.props.secondary.label, 'Decline');
  assert.equal(decision.props.resolved, undefined);
});

test('a decided or unsubmitted report shows a resolved message instead of actions', () => {
  for (const status of ['approved', 'declined', 'not-submitted']) {
    const { tree } = renderDetail({ part: 'financial-statement', status });
    const decision = findAll(tree, (node) => node.type === 'AdminDecisionCard')[0];
    assert.ok(decision.props.resolved, status);
    assert.equal(decision.props.primary, undefined, status);
  }
});
