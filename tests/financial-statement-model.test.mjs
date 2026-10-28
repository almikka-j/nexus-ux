import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function load(path, modules = {}) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
    exports,
    require(name) {
      assert.ok(name in modules, `Unexpected import: ${name}`);
      return modules[name];
    },
  });
  return exports;
}

const plain = (value) => JSON.parse(JSON.stringify(value));
const model = load('../src/sections/admin/financial-statement-model.ts');
const calcs = load('../src/sections/admin/financial-summary-calcs.ts', {
  './financial-statement-model': model,
  'src/auth/admin-context': { FINANCIAL_PERIODS: ['2024', '2025', '2026', 'interim', 'projected'] },
});

test('periods follow the reference screen', () => {
  const context = readFileSync(new URL('../src/auth/admin-context.tsx', import.meta.url), 'utf8');
  assert.match(context, /FINANCIAL_PERIODS = \['2024', '2025', '2026', 'interim', 'projected'\] as const/);
  assert.doesNotMatch(context, /'2023'/);
});

test('the balance sheet catalogue matches the reference rows', () => {
  const counts = {};
  for (const row of model.BALANCE_SHEET_ROWS) counts[row.category] = (counts[row.category] ?? 0) + 1;
  assert.deepEqual(plain(counts), { currentAssets: 9, nonCurrentAssets: 8, currentLiabilities: 11, nonCurrentLiabilities: 6, equity: 7 });
  assert.equal(model.BALANCE_SHEET_ROWS[0].label, 'Cash');
  assert.equal(model.BALANCE_SHEET_ROWS.find((row) => row.key === 'withdrawal').subtract, true);
  assert.deepEqual(plain(model.BALANCE_SHEET_CATEGORY_LABEL), {
    currentAssets: 'Current Assets',
    nonCurrentAssets: 'Non-Current Assets',
    currentLiabilities: 'Current Liabilities',
    nonCurrentLiabilities: 'Non-Current Liabilities',
    equity: 'Equity',
  });
  const blank = plain(model.createBlankBalanceSheet());
  assert.equal(Object.keys(blank).length, 41);
  assert.ok(Object.values(blank).every((value) => value === ''));
});

test('legacy lines map by label and unmatched lines are dropped', () => {
  const migrated = plain(
    model.migrateLegacyBalanceSheet({
      currentAssets: [
        { label: 'Cash', value: '100' },
        { label: 'cash', value: '50' },
        { label: 'Mystery Asset', value: '999' },
      ],
      equity: [{ label: 'Retained Earnings', value: '70' }],
    })
  );
  assert.equal(migrated.cash, '150');
  assert.equal(migrated.retainedEarnings, '70');
  assert.equal(Object.values(migrated).filter((value) => value !== '').length, 2);
  // An already-migrated period passes through.
  assert.equal(plain(model.migrateLegacyBalanceSheet({ balanceSheet: { cash: '5' } })).cash, '5');
  assert.equal(plain(model.migrateLegacyBalanceSheet(null)).cash, '');
});

function period(balance, income = {}) {
  return {
    grossSales: '', salesReturns: '', costOfGoodsSold: '', operatingExpenses: '', otherIncomeExpense: '',
    interestExpense: '', provisionForTaxes: '', depreciation: '', balanceSheetSaved: false,
    ...income,
    balanceSheet: { ...model.createBlankBalanceSheet(), ...balance },
  };
}

test('withdrawal is subtracted and the tally matches', () => {
  const totals = plain(
    calcs.computeBalanceSheet(
      period({ cash: '600', land: '400', accountsPayableTrade: '300', longTermLoanPayable: '200', capital: '600', withdrawal: '100' })
    )
  );
  assert.equal(totals.totalCurrentAssets, 600);
  assert.equal(totals.totalNonCurrentAssets, 400);
  assert.equal(totals.totalAssets, 1000);
  assert.equal(totals.totalCurrentLiabilities, 300);
  assert.equal(totals.totalNonCurrentLiabilities, 200);
  assert.equal(totals.totalEquity, 500);
  assert.equal(totals.totalLiabEquity, 1000);
  assert.equal(totals.tallyMatched, true);
});

test('quick ratio and activity days use the fixed rows (360-day basis)', () => {
  const ratios = plain(
    calcs.computeRatios(
      period(
        { cash: '200', inventory: '100', accountsReceivableTrade: '300', accountsPayableTrade: '150', shortTermLoansPayable: '50' },
        { grossSales: '3600', costOfGoodsSold: '1800' }
      )
    )
  );
  assert.equal(ratios.quickRatio, (600 - 100) / 200);
  assert.equal(ratios.daysReceivable, (300 / 3600) * 360);
  assert.equal(ratios.daysInventory, (100 / 1800) * 360);
  assert.equal(ratios.daysPayable, (150 / 1800) * 360);
});

test('zero denominators give null ratios and zero days, never NaN', () => {
  const ratios = plain(calcs.computeRatios(period({})));
  for (const [key, value] of Object.entries(ratios)) {
    assert.ok(value === null || Number.isFinite(value), `${key} = ${value}`);
  }
  assert.equal(ratios.currentRatio, null);
  assert.equal(ratios.quickRatio, null);
  assert.equal(ratios.daysReceivable, 0);
});
