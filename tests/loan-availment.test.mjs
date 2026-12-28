import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const state = read('src/sections/admin/loan-availment/loan-availment-state.ts');
const view = read('src/sections/admin/loan-availment/loan-availment-detail-view.tsx');
const list = read('src/sections/admin/loan-availment/loan-availment-list-view.tsx');
const report = read('src/sections/admin/loan-availment/loan-availment-report.tsx');
const source = read('src/sections/admin/loan-availment/loan-availment-source.ts');
const context = read('src/auth/admin-context.tsx');
const paths = read('src/routes/paths.ts');
const nav = read('src/layouts/admin/config-nav-admin.tsx');

test('Loan Availment: the Processing Slip has the business form fields', () => {
  for (const label of [
    'Face Value of PO / Invoices',
    'Loanable Amount *',
    'Expected Date of Release',
    'Type of Computation *',
    'Interest Rate *',
    'Processing Fee *',
    'Term *',
    'Term Unit',
    'Insurance Type *',
    'Remarks *',
  ]) {
    assert.ok(view.includes(`label="${label}"`), label);
  }
  // The approved loan is values (header chips), never fields (2026-12-14).
  for (const chip of ['Approved Loan Amount', 'Credit Type', 'Loan Facility', 'Approved Rate · Term']) assert.ok(view.includes(`label: '${chip}'`), chip);
  // Submit (2026-12-14 — not See Preview) in the decision card.
  assert.doesNotMatch(view, /See Preview/);
  assert.match(view, /label: 'Submit'/);
});

test('Loan Availment: fields match the other pages (Call Report computation types, ₱ input)', () => {
  assert.match(state, /PROPOSAL_COMPUTATION_TYPE_OPTIONS\.map/);
  assert.match(view, /<AdminCurrencyField/);
  assert.match(view, /<RichTextField/);
  // The form's group label (G19), not the report's pill header.
  assert.match(view, /<AdminFormGroupLabel title="Computation" \/>/);
  assert.doesNotMatch(view, /AdminNumberedSectionHeader/);
});

test('Loan Availment: Submit waits for the required fields, then the slip is locked', () => {
  assert.match(state, /export function loanAvailmentMissing/);
  for (const field of ['Loanable Amount', 'Type of Computation', 'Interest Rate', 'Term', 'Processing Fee', 'Insurance Type', 'Remarks']) {
    assert.ok(state.includes(`'${field}'`), field);
  }
  assert.match(view, /disabled: !!missing/);
});

test('Loan Availment: stored in the admin state, sample data only in the floating settings', () => {
  assert.match(context, /loanAvailment: LoanAvailmentDraft/);
  assert.match(context, /loanAvailment: hydrateLoanAvailment\(/);
  assert.match(context, /setLoanAvailment: \(fields, by\)/);
  assert.match(view, /useRegisterPageActions/);
  assert.match(view, /'Fill with Sample Data'/);
  assert.doesNotMatch(view, /<Button[^>]*>\s*Fill with Sample Data/);
});

test('Loan Availment: the list row opens the slip and the nav stays active on it', () => {
  assert.match(paths, /loanAvailmentDetail: \(id: string\) => `\/admin\/loan-availment\/\$\{id\}`/);
  assert.match(list, /paths\.admin\.loanAvailmentDetail\(/);
  assert.match(nav, /base === paths\.admin\.loanAvailment/);
});

test('Loan Availment: the report preview card + the Submit decision card, like the Call Report', () => {
  assert.match(context, /submitLoanAvailment: \(by\)/);
  assert.match(context, /if \(current\.submittedAt\) return prev;/);
  assert.match(view, /<AdminPreviewCard\s+text="View the full processing slip generated from everything above\."\s+buttonLabel="Preview Processing Slip"/);
  assert.match(view, /<AdminDecisionCard\s+title="Submit Processing Slip"/);
  assert.match(view, /<ProcessingSlipReportModal/);
  assert.doesNotMatch(paths, /loanAvailmentReport/);
  assert.match(report, /<ReportPreviewDialog open=\{open\} onClose=\{onClose\} title="Processing Slip"/);
  assert.doesNotMatch(report, /PDF export coming soon/);
  assert.match(report, /<AdminNumberedSectionHeader index="I" title="Account" \/>/);
  assert.match(report, /<AdminNumberedSectionHeader index="II" title="Computation" \/>/);
  assert.match(report, /<AdminReportSignOff/);
  // Submitted → For Checking (Check → Approve, 2026-12-14).
  assert.match(state, /LOAN_PROCESSING_APPROVAL_COPY\['for-checking'\]/);
});

test('Loan Availment: nothing waits once here — no waiting notice, no Not ready', () => {
  assert.doesNotMatch(view, /Waiting for the client/);
  assert.doesNotMatch(list, /label: 'Not ready'/);
  // One status for the list and the page — no "Draft".
  assert.match(state, /label: 'Ready for Availment'/);
  assert.doesNotMatch(view, /label: 'Draft'/);
  assert.match(view, /status=\{loanAvailmentStatus\(draft\)\}/);
  assert.match(list, /loanAvailmentStatus\(slip\)/);
  // With sample data on, the header has no blanks.
  assert.match(source, /sample \? 'SME Loan'/);
});
