import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const approval = read('src/sections/admin/loan-processing/loan-processing-approval.ts');
const detail = read('src/sections/admin/loan-processing/loan-processing-approval-detail-view.tsx');
const progress = read('src/sections/admin/loan-processing/loan-processing-progress.tsx');
const list = read('src/sections/admin/report-approvals-view.tsx');
const route = read('src/app/admin/report-approvals/[kind]/page.tsx');
const context = read('src/auth/admin-context.tsx');
const cards = read('src/components/admin-ui/admin-cards.tsx');

test('Loan Processing Check → Approve: For Checking → For Approval → Approved, or Returned', () => {
  // For Noting (2026-12-29) only for the documents with the Noted step (the Request Release).
  assert.match(approval, /'not-submitted' \| 'for-checking' \| 'for-noting' \| 'for-approval' \| 'approved' \| 'returned'/);
  assert.match(approval, /atReview\(current\)\.status === 'for-checking' \? \{ \.\.\.current, status: withNoting \? 'for-noting' : 'for-approval'/);
  assert.match(approval, /current\.status === 'for-noting' \? \{ \.\.\.current, status: 'for-approval'/);
  assert.match(approval, /export const NOTED_DOCS: LoanProcessingDoc\[\] = \['releaseRequest'\]/);
  assert.match(approval, /current\.status === 'for-approval' \? \{ \.\.\.current, status: 'approved'/);
  // Return reopens the form: no longer submitted.
  assert.match(context, /approval, submittedAt: null, submittedBy: null/);
  assert.match(context, /approval: submittedApproval\(\)/);
});

test('Report Approvals lists the Processing Slip and the Amortization Schedule and opens their pages', () => {
  assert.match(list, /kind: 'processing-slip' as const/);
  assert.match(list, /kind: 'amortization-schedule' as const/);
  assert.match(route, /params\.kind === 'processing-slip'\) return <LoanProcessingApprovalDetailView doc="loanAvailment"/);
  assert.match(route, /params\.kind === 'amortization-schedule'\) return <LoanProcessingApprovalDetailView doc="amortization"/);
});

test('The approval page: Your Check (Mark as Checked / Return), then Your Decision (Approve / Return, reason required)', () => {
  assert.ok(detail.includes("'Your Check'"));
  assert.ok(detail.includes("label: 'Mark as Checked'"));
  assert.ok(detail.includes("label: 'Approve'"));
  assert.ok(detail.includes("label: 'Return'"));
  assert.match(detail, /disabled=\{!reason\.trim\(\)\}/);
  // Never red.
  assert.ok(!detail.includes('confirmDialogActionToneSx.destructive'));
});

test('The report sign-off: Submitted, Checked and Approved By; the officer sees the Return reason', () => {
  assert.match(progress, /label: 'Checked By'/);
  assert.match(progress, /label: 'Approved By'/);
  assert.match(progress, /export function ReturnedNotice/);
});

test('AdminDecisionCard: a lone primary sits at the right of the title', () => {
  assert.match(cards, /const inline = !!primary && !secondary && !more\?\.length && !notice && !headerAction && !resolved;/);
});

test('Report Approvals decides without waiting for the officer\'s Submit — Not Submitted reads as For Checking', () => {
  const model = read('src/sections/admin/loan-processing/loan-processing-approval.ts');
  assert.match(model, /export const atReview = \(current: LoanProcessingApproval\): LoanProcessingApproval =>\s*current\.status === 'not-submitted' \? \{ \.\.\.current, status: 'for-checking' \} : current;/);
  assert.match(model, /const current = atReview\(raw\);/);
  const view = read('src/sections/admin/loan-processing/loan-processing-approval-detail-view.tsx');
  assert.match(view, /const approval = atReview\(draft\.approval\);/);
  assert.doesNotMatch(view, /hasn't been submitted yet/);
  const list = read('src/sections/admin/report-approvals-view.tsx');
  assert.equal((list.match(/LOAN_PROCESSING_APPROVAL_COPY\[atReview\(/g) || []).length, 4);
  const context = read('src/auth/admin-context.tsx');
  assert.match(context, /submittedAt: approval\.checkedAt, submittedBy: current\.preparedBy \?\? by/);
});
