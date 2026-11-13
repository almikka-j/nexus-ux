import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });
const transpile = (path) =>
  ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
function load(path, modules) {
  const exports = {};
  runInNewContext(transpile(path), {
    exports,
    require(name) {
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      assert.ok(name in modules, `Unexpected import: ${name}`);
      return modules[name];
    },
  });
  return exports;
}
const approvalsModule = load('../src/sections/admin/financial-report-approvals.ts', {});

function render(part, { filled, status, declineReason = null }) {
  const submitted = [];
  const approvals = approvalsModule.createInitialFinancialReportApprovals();
  approvals[part] = { ...approvals[part], status, declineReason, submittedAt: '2026-10-28T00:00:00.000Z' };
  const review = {
    financialStatement: { 2024: { grossSales: filled ? '100' : '', equity: [] } },
    financialHighlights: { 2024: { rating: filled ? 'A' : '' } },
    cashFlowStatement: { savedAt: filled ? 'now' : null },
    financialReportApprovals: approvals,
  };
  const { FinancialReportApprovalStatus, FinancialReportSubmitButton } = load(
    '../src/sections/admin/financial-report-approval-line.tsx',
    {
      'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
      'src/auth/admin-context': {
        useAdmin: () => ({ review, submitFinancialReportForApproval: (p) => submitted.push(p) }),
      },
      'src/components/iconify': { Iconify: 'Iconify' },
      'src/components/admin-ui': { formatAdminDate: (value) => String(value ?? ''),
        StatusBadge: 'StatusBadge',
        APPROVAL_STATUS_COPY: {
          'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
          'pending-approval': { label: 'For Approval', tone: 'warning' },
          approved: { label: 'Approved', tone: 'success' },
          declined: { label: 'Declined', tone: 'error' },
        },
        TONE_COLORS: { error: { text: '#B32C22' } },
      },
      './financial-report-approvals': approvalsModule,
    }
  );
  return {
    status: FinancialReportApprovalStatus({ part }),
    button: FinancialReportSubmitButton({ part }),
    submitted,
  };
}

const textOf = (node) =>
  Array.isArray(node) ? node.map(textOf).join('') : node && typeof node === 'object' ? textOf(node.props?.children) + (node.props?.label ?? '') : node == null || typeof node === 'boolean' ? '' : String(node);

test('a filled, unsubmitted report offers Submit for Approval', () => {
  const { status, button, submitted } = render('cash-flow', { filled: true, status: 'not-submitted' });
  assert.ok(textOf(status).includes('Not Submitted'));
  assert.equal(textOf(button), 'Submit for Approval');
  button.props.onClick();
  assert.deepEqual(submitted, ['cash-flow']);
});

test('pending and approved reports show their status and no button', () => {
  for (const state of ['pending-approval', 'approved']) {
    const { status, button } = render('financial-statement', { filled: true, status: state });
    assert.equal(button, null, state);
    assert.ok(textOf(status).includes(state === 'approved' ? 'Approved' : 'For Approval'), state);
  }
});

test('a declined report shows the reason and can be resubmitted', () => {
  const { status, button } = render('financial-highlights', { filled: true, status: 'declined', declineReason: 'Missing 2025 figures' });
  assert.ok(textOf(status).includes('Missing 2025 figures'));
  assert.equal(textOf(button), 'Submit for Approval');
});

test('an unfilled report says it needs approval and has no button', () => {
  const { status, button } = render('cash-flow', { filled: false, status: 'not-submitted' });
  assert.ok(textOf(status).includes('Needs approval once filled in.'));
  assert.equal(button, null);
});

test('saving in Manage resets that report approval', () => {
  const read = (path) => readFileSync(new URL(`../src/sections/admin/${path}`, import.meta.url), 'utf8');
  assert.match(read('financial-statement-modal.tsx'), /const PART = 'financial-statement'[\s\S]*resetFinancialReportApproval\(PART\)/);
  assert.match(read('financial-highlights-modal.tsx'), /resetFinancialReportApproval\('financial-highlights'\)/);
  assert.match(read('cash-flow-statement-card.tsx'), /resetFinancialReportApproval\('cash-flow'\)/);
});
