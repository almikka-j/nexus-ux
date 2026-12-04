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

test('Fee Approvals: once approved, Submit Payment (inside the fee page) opens the modal; the row follows the payment', () => {
  const list = read('sections/admin/fee-approvals-view.tsx');
  const dialog = read('sections/admin/submit-payment-dialog.tsx');
  // For Approval → Approve / Decline → Pending Payment → For Verification → Paid.
  assert.match(list, /return PAYMENT_STATUS_COPY\[status\];/);
  // Pending Payment is grey — apart from For Approval's amber.
  assert.match(read('auth/admin-context.tsx'), /'for-payment': \{ label: 'Pending Payment', tone: 'neutral' \}/);
  // The row's button at the end (2026-11-26): Review (For Approval) or Submit Payment (Pending Payment), each a modal.
  assert.match(list, /\{pendingPayment\(row\) \? 'Submit Proof of Payment' : 'Review'\}/);
  assert.match(list, /<ReviewFeeDialog/);
  assert.match(list, /<SubmitPaymentDialog open=\{!!paying\}/);
  assert.match(list, /else if \(reviewing\.bundleId\) approveAppraisalBundleFee\(reviewing\.bundleId\);/);
  assert.match(read('sections/admin/review-fee-dialog.tsx'), /disabled=\{!reason\.trim\(\)\}/);
  // The modal: required Method, Date, Reference No.; optional Deposited To, Remarks, the proof.
  for (const text of ['Submit Proof of Payment', "required('Payment method')", "required('Payment date')", "optional('Deposited to')", "required('Reference no.')", "optional('Remarks')", 'Submit for verification'])
    assert.ok(dialog.includes(text), text);
  assert.match(dialog, /const canSubmit = !!paymentMethod && !!paymentDate && !!referenceNo\.trim\(\);/);
  // No fee page from the list (2026-11-26): the row opens the modal; no Sample label.
  assert.match(list, /onClick=\{\(\) => openRow\(row\)\}/);
  assert.doesNotMatch(list, /feeApprovalsDetail|feeApprovalsSample|>\s*Sample\s*</);
  // Fits the card — no horizontal scroll.
  assert.match(list, /<AdminTableCard>/);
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

test('Fee Approvals holds For Approval and Pending Payment only; Payment Verification verifies (with samples)', () => {
  const list = read('sections/admin/fee-approvals-view.tsx');
  const payments = read('sections/admin/payment-view.tsx');
  const samples = read('sections/admin/sample-fees.ts');
  const dialog = read('sections/admin/submit-payment-dialog.tsx');
  assert.match(list, /const actionable = \(row: FeeRow\) => \(row\.approved \? paymentStatus\(row\.payment\) === 'for-payment' : row\.status\.label === 'For Approval'\);/);
  assert.doesNotMatch(list, /VerifyPaymentDialog|markCiFeeAsPaid/);
  for (const page of ['ci-fee-approval-bundle-view.tsx', 'appraisal-fee-approval-bundle-view.tsx']) assert.doesNotMatch(read(`sections/admin/${page}`), /onVerify=/);
  assert.match(dialog, /if \(status === 'for-verification' && !onVerify\)/);
  // Samples: For Approval + Pending Payment in Fee Approvals; For Verification + Paid in Payment Verification.
  assert.equal((samples.match(/list: 'fee-approvals',/g) ?? []).length, 2);
  assert.equal((samples.match(/list: 'payment-verification',/g) ?? []).length, 2);
  assert.match(list, /SAMPLE_FEES\.filter\(\(fee\) => fee\.list === 'fee-approvals'\)/);
  // Payment Verification: Verify Payment on the row, filter bar, borrower cell.
  assert.match(payments, /<VerifyPaymentDialog/);
  assert.match(payments, /status === 'for-verification' \? \(/);
  assert.match(payments, /sx=\{adminTableToolbarSx\}/);
  assert.match(payments, /<AdminTablePrimaryCell/);
});

test('Applicant Profile: Back returns to where it was opened from (not always Account Solicitation)', () => {
  const view = read('sections/admin/applicant-profile-view.tsx');
  assert.match(view, /onClick=\{\(\) => \(window\.history\.length > 1 \? router\.back\(\) : router\.push\(paths\.admin\.accountSolicitation\)\)\}/);
  assert.doesNotMatch(view, /href=\{paths\.admin\.accountSolicitation\}/);
});

test('Fee Approvals: one row for the live application — its first fee waiting on an action', () => {
  const list = read('sections/admin/fee-approvals-view.tsx');
  // The Annotation Fee is its own row beside the first live fee (2026-12-03).
  assert.match(list, /const firstLive = rows\.find\(\(row\) => !row\.sampleKey && row\.kind !== 'annotation-fee' && actionable\(row\)\);/);
  assert.match(list, /\.filter\(\(row\) => actionable\(row\) && \(row\.sampleKey \|\| row === firstLive \|\| row\.kind === 'annotation-fee'\)\)/);
});

test('Payment Verification: the row opens the payment modal (Verify, or read-only once Paid); no Sample label; no scroll', () => {
  const payments = read('sections/admin/payment-view.tsx');
  const dialog = read('sections/admin/submit-payment-dialog.tsx');
  assert.match(payments, /onClick=\{\(\) => setVerifying\(row\)\}/);
  assert.match(payments, /onVerify=\{verifying && paymentStatus\(verifying\.payment\) === 'for-verification' \? verify : undefined\}/);
  assert.doesNotMatch(payments, /SAMPLE_BADGE_SX|minWidth=\{980\}/);
  assert.match(dialog, /onVerify\?: \(\) => void;/);
});
