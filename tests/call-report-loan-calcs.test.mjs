import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function load() {
  const source = readFileSync(new URL('../src/sections/admin/call-report/call-report-loan-calcs.ts', import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports });
  return exports;
}

const round = (value) => Math.round(value * 100) / 100;

test('diminishing balance matches staging: ₱200,000 at 1.5% monthly for 12 months → 18,336.00 / 220,031.98', () => {
  const { computeLoanPackage } = load();
  const result = computeLoanPackage({ amount: '200000', rate: '1.5', basis: 'monthly', months: '12', type: 'diminishing-balance' });
  assert.equal(result.amortization.toFixed(2), '18336.00');
  assert.equal(result.maturity.toFixed(2), '220031.98');
});

test('add-on, discounted and balloon; annual rates are divided by 12', () => {
  const { computeLoanPackage } = load();
  const base = { amount: '120000', rate: '1', basis: 'monthly', months: '12' };
  // Add-on: interest on the full principal for the whole term, spread evenly.
  const addOn = computeLoanPackage({ ...base, type: 'add-on' });
  assert.deepEqual([round(addOn.amortization), round(addOn.maturity)], [11200, 134400]);
  // Discounted: interest taken upfront; the borrower repays the principal.
  const discounted = computeLoanPackage({ ...base, type: 'discounted' });
  assert.deepEqual([round(discounted.amortization), round(discounted.maturity)], [10000, 120000]);
  // Balloon: interest-only payments, principal at maturity.
  const balloon = computeLoanPackage({ ...base, type: 'balloon' });
  assert.deepEqual([round(balloon.amortization), round(balloon.maturity)], [1200, 134400]);
  const annual = computeLoanPackage({ ...base, rate: '12', basis: 'annual', type: 'add-on' });
  assert.deepEqual([round(annual.amortization), round(annual.maturity)], [11200, 134400]);
});

test('incomplete inputs give no figures', () => {
  const { computeLoanPackage } = load();
  assert.equal(computeLoanPackage({ amount: '', rate: '1.5', basis: 'monthly', months: '12', type: 'add-on' }), null);
  assert.equal(computeLoanPackage({ amount: '1000', rate: '1.5', basis: '', months: '12', type: 'add-on' }), null);
  assert.equal(computeLoanPackage({ amount: '1000', rate: '1.5', basis: 'monthly', months: '12', type: '' }), null);
  assert.equal(computeLoanPackage({ amount: '1,000', rate: '0', basis: 'monthly', months: '10', type: 'diminishing-balance' }).amortization, 100);
});

test('Proposed Loan Package follows the staging layout: labels above, the fields in order, computed amortization and maturity', () => {
  const card = readFileSync(new URL('../src/sections/admin/call-report/proposed-loan-package-card.tsx', import.meta.url), 'utf8');
  const labels = [...card.matchAll(/<AdminLabeledField label="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(labels, [
    'Proposed Facility / Product', 'Set Required Doc', 'Original Requested Amount', 'Proposed Loan Amount', 'Interest Rate',
    'Proposed Loan Term', 'Interest Rate Basis', 'Computation Type', 'Estimated Monthly Amortization', 'Maturity Value',
  ]);
  assert.match(card, /computeLoanPackage\(/);
  assert.match(card, /readOnly: true/);
  assert.doesNotMatch(card, /label="Other"/);
  const types = readFileSync(new URL('../src/sections/admin/call-report/call-report-types.tsx', import.meta.url), 'utf8');
  assert.match(types, /'MPL - Locally Employed'[\s\S]*'MPL - Self-Employed'[\s\S]*'MPL - Foreign Worker \(OFW\)'[\s\S]*'MPL - Foreign Worker \(Seafarer\)'[\s\S]*'SME - Sole\/Single Proprietor'[\s\S]*'SME - Partnership'[\s\S]*'SME - Corporation'[\s\S]*'SME - Cooperative'[\s\S]*'Sangla Titulo'[\s\S]*'Club Share'/);
  assert.match(types, /label: 'Discounted'[\s\S]*label: 'Balloon'[\s\S]*label: 'Diminishing Balance'[\s\S]*label: 'Add-on'/);
});
