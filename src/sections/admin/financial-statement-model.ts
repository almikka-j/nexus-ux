// src/sections/admin/financial-statement-model.ts
//
// The Financial Statement's fixed Balance Sheet: the exact predefined rows
// of the reference form (2026-10-28), grouped into five categories. Each
// period stores one value per row (`balanceSheet: Record<key, string>`)
// instead of the earlier free-form line-item lists.
//
// Pure — no React, no context. See docs/120-financial-evaluation.md.

export type BalanceSheetCategory =
  | 'currentAssets'
  | 'nonCurrentAssets'
  | 'currentLiabilities'
  | 'nonCurrentLiabilities'
  | 'equity';

export const BALANCE_SHEET_CATEGORIES: BalanceSheetCategory[] = [
  'currentAssets',
  'nonCurrentAssets',
  'currentLiabilities',
  'nonCurrentLiabilities',
  'equity',
];

export const BALANCE_SHEET_CATEGORY_LABEL: Record<BalanceSheetCategory, string> = {
  currentAssets: 'Current Assets',
  nonCurrentAssets: 'Non-Current Assets',
  currentLiabilities: 'Current Liabilities',
  nonCurrentLiabilities: 'Non-Current Liabilities',
  equity: 'Equity',
};

export const BALANCE_SHEET_ROWS = [
  { category: 'currentAssets', key: 'cash', label: 'Cash' },
  { category: 'currentAssets', key: 'accountsReceivableTrade', label: 'Account Receivable - Trade' },
  { category: 'currentAssets', key: 'noteReceivable', label: 'Note Receivable' },
  { category: 'currentAssets', key: 'otherReceivables', label: 'Other Receivables' },
  { category: 'currentAssets', key: 'dueFromRelatedPartiesCurrent', label: 'Due From Related Parties' },
  { category: 'currentAssets', key: 'advancesToStockholders', label: 'Advances to Stockholders, Officer & Employees' },
  { category: 'currentAssets', key: 'inventory', label: 'Inventory' },
  { category: 'currentAssets', key: 'creditableWithholdingTax', label: 'Creditable Withholding Tax' },
  { category: 'currentAssets', key: 'prepaymentsAndOtherCurrentAssets', label: 'Prepayments and other current assets' },
  { category: 'nonCurrentAssets', key: 'propertyPlantEquipment', label: 'Property, plant and equipment (net of depr.)' },
  { category: 'nonCurrentAssets', key: 'land', label: 'Land' },
  { category: 'nonCurrentAssets', key: 'realProperties', label: 'Real Properties' },
  { category: 'nonCurrentAssets', key: 'personalAndOtherProperties', label: 'Personal and other Properties' },
  { category: 'nonCurrentAssets', key: 'deferredTaxAssets', label: 'Deferred Tax Assets' },
  { category: 'nonCurrentAssets', key: 'dueFromRelatedPartiesNoncurrent', label: 'Due from Related Parties' },
  { category: 'nonCurrentAssets', key: 'investment', label: 'Investment' },
  { category: 'nonCurrentAssets', key: 'otherAsset', label: 'Other Asset' },
  { category: 'currentLiabilities', key: 'accountsPayableTrade', label: 'Accounts Payable - Trade' },
  { category: 'currentLiabilities', key: 'shortTermLoansPayable', label: 'Short-Term Loans Payable' },
  { category: 'currentLiabilities', key: 'accruedExpenses', label: 'Accrued expenses' },
  { category: 'currentLiabilities', key: 'incomeTaxPayable', label: 'Income Tax Payable' },
  { category: 'currentLiabilities', key: 'vatPayable', label: 'Vat Payable' },
  { category: 'currentLiabilities', key: 'withholdingTaxPayable', label: 'Withholding Tax Payable' },
  { category: 'currentLiabilities', key: 'retirementPlan', label: 'Retirement Plan' },
  { category: 'currentLiabilities', key: 'dueToRelatedParties', label: 'Due to related parties' },
  { category: 'currentLiabilities', key: 'financeLeaseCurrent', label: 'Liability under Finance Lease-Current' },
  { category: 'currentLiabilities', key: 'tuitionFeeInProgress', label: 'Tuition fee in progress' },
  { category: 'currentLiabilities', key: 'otherCurrentLiabilities', label: 'Other Current Liabilities' },
  { category: 'nonCurrentLiabilities', key: 'deferredTaxLiability', label: 'Deferred Tax Liability' },
  { category: 'nonCurrentLiabilities', key: 'longTermLoanPayable', label: 'Long-Term Loan Payable-net of current portion' },
  { category: 'nonCurrentLiabilities', key: 'contractPayableNoncurrent', label: 'Contract payable - noncurrent' },
  { category: 'nonCurrentLiabilities', key: 'financeLeaseNoncurrent', label: 'Liability under finance Lease-net of current portion' },
  { category: 'nonCurrentLiabilities', key: 'advancesFromStockholders', label: 'Advances from Stockholders' },
  { category: 'nonCurrentLiabilities', key: 'advancesFromCustomers', label: 'Advances from Customers' },
  { category: 'equity', key: 'paidUpCapital', label: 'Paid-up Capital' },
  { category: 'equity', key: 'depositForFutureSubscription', label: 'Deposit for Future Stock Subscription' },
  { category: 'equity', key: 'retainedEarnings', label: 'Retained Earnings' },
  { category: 'equity', key: 'revaluationSurplus', label: 'Revaluation surplus, net' },
  { category: 'equity', key: 'capital', label: 'Capital' },
  { category: 'equity', key: 'netIncome', label: 'Net Income' },
  // Owner withdrawals reduce equity.
  { category: 'equity', key: 'withdrawal', label: 'Withdrawal', subtract: true },
] as const satisfies readonly {
  category: BalanceSheetCategory;
  key: string;
  label: string;
  subtract?: true;
}[];

export type BalanceSheetRowKey = (typeof BALANCE_SHEET_ROWS)[number]['key'];
export type BalanceSheetValues = Record<BalanceSheetRowKey, string>;

export function createBlankBalanceSheet(): BalanceSheetValues {
  return Object.fromEntries(BALANCE_SHEET_ROWS.map((row) => [row.key, ''])) as BalanceSheetValues;
}

const parse = (raw: unknown) => {
  const value = typeof raw === 'string' ? parseFloat(raw.replace(/,/g, '')) : typeof raw === 'number' ? raw : NaN;
  return Number.isFinite(value) ? value : 0;
};

/**
 * A stored period → fixed-row values. Already-migrated periods pass through;
 * earlier free-form line items map into the row whose label matches
 * (case-insensitive, values summed) and anything unmatched is dropped.
 */
export function migrateLegacyBalanceSheet(period: unknown): BalanceSheetValues {
  const result = createBlankBalanceSheet();
  if (!period || typeof period !== 'object') return result;
  const stored = period as Record<string, unknown>;

  if (stored.balanceSheet && typeof stored.balanceSheet === 'object') {
    BALANCE_SHEET_ROWS.forEach(({ key }) => {
      const value = (stored.balanceSheet as Record<string, unknown>)[key];
      if (typeof value === 'string') result[key] = value;
    });
    return result;
  }

  const sums = new Map<BalanceSheetRowKey, number>();
  BALANCE_SHEET_CATEGORIES.forEach((category) => {
    const lines = stored[category];
    if (!Array.isArray(lines)) return;
    lines.forEach((line) => {
      const label = String((line as { label?: unknown })?.label ?? '').trim().toLowerCase();
      const row = BALANCE_SHEET_ROWS.find((entry) => entry.category === category && entry.label.toLowerCase() === label);
      if (row) sums.set(row.key, (sums.get(row.key) ?? 0) + parse((line as { value?: unknown }).value));
    });
  });
  sums.forEach((value, key) => {
    result[key] = String(value);
  });
  return result;
}

/** A category's total; Withdrawal counts negative. */
export function sumBalanceSheetCategory(values: BalanceSheetValues, category: BalanceSheetCategory): number {
  return BALANCE_SHEET_ROWS.filter((row) => row.category === category).reduce(
    (total, row) => total + ('subtract' in row && row.subtract ? -1 : 1) * parse(values[row.key]),
    0
  );
}
