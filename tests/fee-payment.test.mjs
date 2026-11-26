import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

test('payment status: For Payment → For Verification (submitted) → Paid (verified)', () => {
  const context = read('auth/admin-context.tsx');
  assert.match(context, /submittedAt\?: string \| null;/);
  assert.match(context, /if \(payment\.paidAt\) return 'paid';\s*return payment\.submittedAt \? 'for-verification' : 'for-payment';/);
  assert.match(context, /'for-verification': \{ label: 'For Verification', tone: 'info' \}/);
});

test('Fee Approvals: once approved, Submit Payment opens the modal; the row follows the payment', () => {
  const list = read('sections/admin/fee-approvals-view.tsx');
  const dialog = read('sections/admin/submit-payment-dialog.tsx');
  // For Approval → Approve / Decline → Pending Payment → For Verification → Paid.
  assert.match(list, /return PAYMENT_STATUS_COPY\[status\];/);
  assert.match(read('auth/admin-context.tsx'), /'for-payment': \{ label: 'Pending Payment', tone: 'warning' \}/);
  assert.match(list, /approved && paymentStatus\(payment\) === 'for-payment' \?/);
  assert.match(list, /<SubmitPaymentDialog open=\{!!paying\}/);
  assert.match(list, /submittedAt: new Date\(\)\.toISOString\(\)/);
  // The modal: required Method, Date, Reference No.; optional Deposited To, Remarks, the proof.
  for (const text of ['Submit payment', "required('Payment method')", "required('Payment date')", "optional('Deposited to')", "required('Reference no.')", "optional('Remarks')", 'Submit for verification'])
    assert.ok(dialog.includes(text), text);
  assert.match(dialog, /const canSubmit = !!paymentMethod && !!paymentDate && !!referenceNo\.trim\(\);/);
  // The detail pages show it too once approved.
  for (const page of ['ci-fee-approval-bundle-view.tsx', 'appraisal-fee-approval-bundle-view.tsx']) assert.match(read(`sections/admin/${page}`), /<FeePaymentAction/);
});

test('Payment Verification: only submitted payments; read-only details; Verify Payment', () => {
  const list = read('sections/admin/payment-view.tsx');
  const detail = read('sections/admin/payment-detail-view.tsx');
  assert.match(list, /\.filter\(\(row\) => paymentStatus\(row\.payment\) !== 'for-payment'\)/);
  assert.match(detail, /const editable = false;/);
  assert.match(detail, /Verify Payment/);
  assert.doesNotMatch(detail, /Mark as Paid/);
});

test('Fee Approvals table: the Admin table pattern with a filter bar (search, Status, Type)', () => {
  const list = read('sections/admin/fee-approvals-view.tsx');
  assert.match(list, /sx=\{adminTableToolbarSx\}/);
  assert.match(list, /placeholder="Search borrower, fee, officer…"/);
  assert.match(list, /<MenuItem value="all">Status: All<\/MenuItem>/);
  assert.match(list, /<MenuItem value="all">Type: All fees<\/MenuItem>/);
  assert.match(list, /<AdminTablePrimaryCell[\s\S]*onTitleClick[\s\S]*onSubtitleClick/);
  assert.match(list, /title="No fee requests match"/);
});

test('Application List: the live row shows "For Verification" while a fee payment waits; Status filter has it', () => {
  const list = read('sections/admin/application-list-view.tsx');
  assert.match(list, /paymentStatus\(review\.creditInvestigation\.ciFeePayment\) === 'for-verification'/);
  assert.match(list, /\{row\.isLive && feeForVerification && \(\s*<Box sx=\{\{ mt: 0\.5 \}\}>\s*<StatusBadge tone="info" label="For Verification" \/>/);
  assert.match(list, /<MenuItem value="for-verification">For Verification<\/MenuItem>/);
});

test('Fee Approvals: Verify Payment on the page too (row and detail), a read-only review → Paid', () => {
  const list = read('sections/admin/fee-approvals-view.tsx');
  const dialog = read('sections/admin/submit-payment-dialog.tsx');
  assert.match(list, /approved && paymentStatus\(payment\) === 'for-verification' \?/);
  assert.match(list, /<VerifyPaymentDialog open=\{!!verifying\}/);
  assert.match(list, /if \(verifying\.kind === 'ci-fee'\) markCiFeeAsPaid\(\);/);
  assert.match(dialog, /export function VerifyPaymentDialog/);
  assert.match(dialog, /if \(status === 'for-verification'\)[\s\S]*Verify Payment/);
  for (const page of ['ci-fee-approval-bundle-view.tsx', 'appraisal-fee-approval-bundle-view.tsx']) assert.match(read(`sections/admin/${page}`), /onVerify=/);
});
