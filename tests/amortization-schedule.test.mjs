import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const dir = 'src/sections/admin/amortization-schedule';
const state = read(`${dir}/amortization-state.ts`);
const view = read(`${dir}/amortization-detail-view.tsx`);
const list = read(`${dir}/amortization-list-view.tsx`);
const report = read(`${dir}/amortization-report.tsx`);
const source = read(`${dir}/amortization-source.ts`);
const context = read('src/auth/admin-context.tsx');
const paths = read('src/routes/paths.ts');
const nav = read('src/layouts/admin/config-nav-admin.tsx');

test('Amortization Schedule sits under Loan Processing, after Loan Availment', () => {
  assert.match(paths, /amortizationSchedule: '\/admin\/amortization-schedule'/);
  assert.match(nav, /'Loan Availment'[\s\S]*?\{ title: 'Amortization Schedule', step: null, path: paths\.admin\.amortizationSchedule \}/);
  assert.match(nav, /base === paths\.admin\.amortizationSchedule/);
});

test('Amortization Schedule: Release Date (not Value Date) a field; Sub-facility and Loan Cycle are values', () => {
  assert.ok(view.includes('label="Release Date *"'));
  assert.ok(!/Value Date/.test(view));
  assert.ok(!view.includes('label="Sub-facility *"'));
  assert.ok(!view.includes('label="Loan Cycle *"'));
  assert.match(view, /\{ label: 'Sub-facility', value: inputs\.subFacility \|\| '—' \},\s*\{ label: 'Loan Cycle', value: inputs\.loanCycle \|\| '—' \}/);
  assert.match(source, /submittedSnapshot\?\.source\.subLoanFacility/);
  for (const label of ['Service Charge Rate', 'Opportunity Loss Rate', 'Principal Penalty Rate', 'Amortization Penalty Rate', 'Pastdue Interest Rate', 'Pastdue Penalty Rate']) {
    assert.ok(state.includes(`label: '${label}'`), label);
  }
});

test('Amortization Schedule: account details and computed figures are values, never fields', () => {
  // The account details are the header's values, not repeated in the form (2026-12-14).
  assert.ok(!view.includes('title="Account Details"'));
  assert.match(view, /\{ label: 'Approved Loan Amount', value: account\.approvedAmount \}/);
  for (const label of ['Maturity Value', 'Documentary Stamp', 'Total Outright Charges', 'Net Proceeds']) {
    assert.ok(read(`${dir}/amortization-figures.tsx`).includes(label), label);
  }
  assert.match(source, /slip: review\.loanAvailment/);
  assert.match(state, /computedFees\(principal\)\.dst/);
});

test('Amortization Schedule: insurance MRI / CLI / Mortgage with a description; co-makers', () => {
  assert.match(state, /AMORTIZATION_INSURANCE_OPTIONS = \['MRI', 'CLI', 'Mortgage'\]/);
  assert.ok(view.includes('label="Insurance Description"'));
  assert.ok(report.includes("'Insurance Description'"));
  assert.ok(view.includes('label="Add Co-maker"'));
  // No co-maker fields on show (2026-12-15): one line of values each; fields open only to add or edit.
  assert.ok(!view.includes('AdminEntryCard'));
  assert.match(view, /setComakerEdit\(createAmortizationComaker\(\)\)/);
  // The one Co-maker form (2026-12-28).
  assert.match(view, /import \{ ComakerForm \} from '\.\.\/comakers\/comaker-form';/);
  assert.match(read('src/sections/admin/comakers/comaker-form.tsx'), /saveLabel = 'Save Co-maker'/);
  assert.match(source, /review\.callReport\.comakerChanges/);
  assert.match(report, /AdminNumberedSectionHeader index="V" title="Co-makers"/);
});

test('Amortization Schedule: generates on its own, edit a cell (the rows below follow), reset', () => {
  // No Generate / Regenerate button (2026-12-14) — generated and regenerated on its own.
  assert.ok(!view.includes('Generate Amortization Schedule'));
  assert.ok(!/>\s*\{?draft\.schedule \? 'Regenerate'/.test(view));
  assert.match(view, /syncAmortizationSchedule\(canGenerate \? freshSchedule\(inputs\) : null\)/);
  assert.match(context, /syncAmortizationSchedule: \(schedule\) =>/);
  assert.ok(view.includes('Reset to Generated'));
  assert.match(view, /editScheduleCell\(draft\.schedule, index, cell, raw, inputs\)/);
  assert.match(state, /export function editScheduleCell/);
  assert.match(state, /re-spread/);
  assert.match(state, /The rows below follow|the rows below follow/i);
});

test('Amortization Schedule: preview report, Submit, live row, sample data', () => {
  assert.ok(view.includes('View the full amortization schedule generated from everything above.'));
  assert.match(view, /title="Submit Amortization Schedule"/);
  assert.match(report, /AdminNumberedSectionHeader index="VI" title="Amortization Schedule"/);
  assert.match(list, /amortizationScheduleDetail\(/);
  assert.match(context, /fillAmortizationSample/);
  assert.match(context, /amortization: hydrateAmortization\(/);
});

test('Amortization Schedule: Interest Discounted is a field, computed until typed', () => {
  assert.ok(view.includes('label="Interest Discounted"'));
  assert.match(view, /draft\.interestDiscounted \|\| String\(computedInterestDiscounted\(inputs\)\)/);
  assert.ok(!read(`${dir}/amortization-figures.tsx`).includes("'Interest Discounted'"));
  assert.match(state, /typedDiscount \? round2\(num\(typedDiscount\)\) : computedInterestDiscounted\(inputs\)/);
  assert.ok(report.includes("['Interest Discounted', pesoAmount(figures.interestDiscounted)]"));
});

test('Amortization Schedule: Loan Balance from the Unpaid Loans modal (any loan type), editable amounts', () => {
  const modal = read(`${dir}/amortization-unpaid-loans.tsx`);
  // In Outright Charges, a value with the Unpaid Loans button — not gated on the Loan Cycle.
  // Loan Balance is a computed value (2026-12-15) with Select Loans beside it.
  assert.ok(view.includes('loanBalanceAction={'));
  assert.ok(view.includes('onClick={() => setUnpaidOpen(true)}'));
  assert.match(view, /aria-label="Select Loans"\s+onClick=\{\(\) => setUnpaidOpen\(true\)\}/);
  assert.ok(!/loanCycle[^\n]*setUnpaidOpen|setUnpaidOpen[^\n]*loanCycle/.test(view));
  assert.ok(read(`${dir}/amortization-figures.tsx`).includes("'Loan Balance',"));
  // The modal: tick loans, change any amount but OS Balance, Cancel / Save Changes.
  assert.ok(modal.includes('Unpaid Loans'));
  assert.match(state, /UNPAID_LOAN_AMOUNTS = \[/);
  for (const key of ['interestBalance', 'additionalInterest', 'serviceCharge', 'penalty', 'other']) assert.ok(state.includes(`key: '${key}'`), key);
  assert.ok(modal.includes('Save Changes') && modal.includes('Cancel'));
  // Loan Balance = the selected loans' totals; Net Proceeds shown even below zero and blocks Submit.
  assert.match(state, /const loanBalance = loanBalanceOf\(inputs\.unpaidLoans\)/);
  // Filled even without sample data: the borrower's records (demo until the loan system is connected).
  assert.match(state, /unpaidLoans: draft\.unpaidLoans\?\.length \? draft\.unpaidLoans : DEMO_UNPAID_LOANS/);
  assert.match(state, /netProceeds < 0\) return NEGATIVE_PROCEEDS/);
  assert.ok(report.includes('Unpaid Loans Paid Off'));
});
