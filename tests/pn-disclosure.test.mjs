import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const dir = 'src/sections/admin/pn-disclosure';
const state = read(`${dir}/pn-disclosure-state.ts`);
const source = read(`${dir}/pn-disclosure-source.ts`);
const view = read(`${dir}/pn-disclosure-detail-view.tsx`);
const reports = read(`${dir}/pn-disclosure-reports.tsx`);
const list = read(`${dir}/pn-disclosure-list-view.tsx`);
const context = read('src/auth/admin-context.tsx');
const paths = read('src/routes/paths.ts');
const nav = read('src/layouts/admin/config-nav-admin.tsx');
const route = read('src/app/admin/report-approvals/[kind]/page.tsx');
const approvals = read('src/sections/admin/report-approvals-view.tsx');

test('PN & Disclosure sits under Loan Processing, after the Amortization Schedule', () => {
  assert.match(paths, /pnDisclosure: '\/admin\/pn-disclosure'/);
  assert.match(nav, /'Amortization Schedule'[\s\S]*?\{ title: 'PN & Disclosure', step: null, path: paths\.admin\.pnDisclosure \}/);
  assert.match(nav, /base === paths\.admin\.pnDisclosure/);
  // The list always shows the live row.
  assert.match(list, /paths\.admin\.pnDisclosureDetail\(encodeURIComponent\(signUpData\.email\)\)/);
});

test('One page, two separate reports — each its own preview and print', () => {
  assert.match(view, /setPreview\('promissory-note'\)/);
  assert.match(view, /setPreview\('disclosure'\)/);
  // Alike cards, no details on the page; the PN's Edit opens a modal (2026-12-16).
  assert.equal((view.match(/<AdminPreviewCard/g) || []).length, 2);
  assert.match(view, /secondary=\{submitted \? undefined : \{ label: 'Edit'/);
  assert.match(view, /<PnEditDialog/);
  assert.ok(!view.includes('<FieldTable') && !view.includes('Clause 16 of the PN reads'));
  assert.match(reports, /export function PromissoryNoteContent/);
  assert.match(reports, /export function DisclosureStatementContent/);
  assert.match(reports, /function printDocument/);
  // One Submit for both.
  assert.equal((view.match(/<AdminDecisionCard/g) || []).length, 1);
  assert.match(view, /title="Submit PN & Disclosure"/);
});

test('The figures are the Amortization Schedule’s; the officer sets Loan Purpose and signatories', () => {
  assert.match(source, /useAmortizationSource\(\)/);
  assert.match(source, /draft\.signatories \?\? amortization\.inputs\.comakers/);
  const dialog = read(`${dir}/pn-edit-dialog.tsx`);
  assert.match(dialog, /label="Loan Purpose \*"/);
  assert.match(dialog, /label="Add Signatory"/);
  // No figure is a field.
  assert.ok(!/label="Principal/.test(view));
  assert.ok(!/label="Interest Rate/.test(view));
});

test('Disclosure Statement: Net Proceeds equals the schedule’s (A less B-deducted and C)', () => {
  assert.match(state, /totalDeductions = round2\(financeDeducted \+ totalNonFinance\)/);
  assert.match(state, /netProceeds: round2\(figures\.principal - totalDeductions\)/);
  assert.match(state, /others = round2\(figures\.otherCharges \+ figures\.loanBalance\)/);
  assert.match(state, /financeDeducted = round2\(interestDeducted \+ figures\.processingFee\)/);
});

test('PN clauses numbered 1–16 in order; clause 16 carries the Loan Purpose', () => {
  const clauses = state.slice(state.indexOf('export function pnClauses'), state.indexOf('// The Disclosure Statement'));
  assert.equal((clauses.match(/\{ text: /g) || []).length, 16);
  assert.match(clauses, /The loan shall be for the purpose of \$\{purpose/);
});

test('Nothing before the page is waited on — Submit needs only the Loan Purpose; Check → Approve in Report Approvals', () => {
  assert.match(state, /return purpose\.trim\(\) \? '' : 'Fill in Loan Purpose'/);
  assert.ok(!view.includes('<AdminNotice') && !state.includes('Wait for the Amortization'));
  assert.match(route, /params\.kind === 'pn-disclosure'\) return <LoanProcessingApprovalDetailView doc="pnDisclosure"/);
  assert.match(approvals, /kind: 'pn-disclosure' as const/);
  assert.match(context, /pnDisclosure: hydratePnDisclosure\(/);
  assert.match(context, /submitPnDisclosure: \(by\) =>/);
});
