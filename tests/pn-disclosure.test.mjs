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
  // Preview only (2026-12-29): the shared report preview, no Print.
  assert.doesNotMatch(reports, /function printDocument/);
  assert.match(reports, /<ReportPreviewDialog/);
  // One Submit for both.
  assert.equal((view.match(/<AdminDecisionCard/g) || []).length, 1);
  assert.match(view, /title="Submit PN & Disclosure"/);
});

test('The figures are the Amortization Schedule’s; the officer sets Loan Purpose and the Call Report’s co-makers', () => {
  assert.match(source, /useAmortizationSource\(\)/);
  // One co-maker list (2026-12-28): the Call Report's, with its complete details; saved back there.
  assert.match(source, /const comakers = callReport\.comakerChanges;/);
  const dialog = read(`${dir}/pn-edit-dialog.tsx`);
  assert.match(dialog, /label="Loan Purpose \*"/);
  // Two lists (2026-12-28): Signatories (the PN's own) and Co-makers (the Call Report's), both with
  // the one Co-maker form.
  assert.match(dialog, /title="Signatories"[\s\S]*noun="Signatory"/);
  assert.match(dialog, /title="Co-makers"[\s\S]*noun="Co-maker"/);
  assert.match(dialog, /label=\{`Add \$\{noun\}`\}/);
  assert.match(dialog, /import \{ ComakerForm \} from '\.\.\/comakers\/comaker-form';/);
  assert.match(source, /const signatories = draft\.signatories \?\? \[\];/);
  const form = read('src/sections/admin/comakers/comaker-form.tsx');
  for (const field of ['First Name *', 'Last Name *', 'Birthdate', 'Civil Status', 'Monthly Income', 'Occupation: Employer / Business Name', 'Years in Employment / Business', 'Primary ID – Type & ID No.', 'Secondary ID – Type & ID No.', 'Remarks / Others']) {
    assert.ok(form.includes(field), field);
  }
  assert.match(view, /setCallReportComakerList\(values\.comakers\)/);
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
