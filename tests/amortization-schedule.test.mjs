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

test('Amortization Schedule: Release Date (not Value Date), Sub-facility and Loan Cycle are fields', () => {
  assert.ok(view.includes('label="Release Date *"'));
  assert.ok(!/Value Date/.test(view));
  assert.ok(view.includes('label="Sub-facility *"'));
  assert.ok(view.includes('label="Loan Cycle *"'));
  assert.match(state, /SUB_FACILITY_OPTIONS = \['Regular', 'Sangla Titulo', 'Clubflex'\]/);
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

test('Amortization Schedule: generate, edit a cell (the rows below follow), reset', () => {
  assert.ok(view.includes('Generate Amortization Schedule'));
  assert.ok(view.includes('Reset to Generated'));
  assert.match(view, /editScheduleCell\(draft\.schedule, index, cell, raw, inputs\)/);
  assert.match(state, /export function editScheduleCell/);
  assert.match(state, /re-spread/);
  assert.match(state, /The rows below follow|the rows below follow/i);
});

test('Amortization Schedule: preview report, Submit, live row, sample data', () => {
  assert.ok(view.includes('View the full amortization schedule generated from everything above.'));
  assert.match(view, /title="Submit Amortization Schedule"/);
  assert.match(report, /AdminNumberedSectionHeader index="V" title="Amortization Schedule"/);
  assert.match(list, /amortizationScheduleDetail\(/);
  assert.match(context, /fillAmortizationSample/);
  assert.match(context, /amortization: hydrateAmortization\(/);
});
