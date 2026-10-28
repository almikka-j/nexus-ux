# Financial Statement Form Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Financial Evaluation's **Financial Statement** Manage modal to match the reference screen the user supplied on 2026-10-28, using the admin design system. The modal gains:
- the 2024 / 2025 / 2026 / Interim / Projected periods
- an Income Statement grid
- a fixed-row Balance Sheet with totals and a tally
- read-only Financial Ratios with growth
- a Computed Report
- Remarks and a Prepared By / Noted By sign-off
- a header **Submit for Approval** button wired into the financial report approval flow

**Architecture:**
- **Period list:** the shared `FINANCIAL_PERIODS` list changes. Financial Highlights follows automatically because it uses the same list.
- **Balance Sheet model:** each period's dynamic line-item arrays are replaced by one fixed-key record (`balanceSheet: Record<BalanceSheetRowKey, string>`), with a hydrate migration.
- **Calculations:** the pure calculations in `financial-summary-calcs.ts` move to the fixed rows. That unlocks the quick ratio and the receivable / inventory / payable days the old model could not compute.
- **Layout:** the modal is recomposed from new shared **data-grid** primitives (period columns, input rows, computed rows, section bands) and the existing tokens.

**Tech Stack:** Next.js 14, React 18, TypeScript, MUI v5, `src/components/admin-ui`, Node `--test` with the TypeScript-transpile + `node:vm` harness used by `tests/*-density.test.mjs` and the pure-module tests (`tests/financial-report-approvals.test.mjs`).

**Spec:**
- The reference screenshot the user supplied on 2026-10-28, plus these answers:
  - **Periods** follow the screenshot: 2024 · 2025 · 2026 · Interim · Projected.
  - **Balance Sheet** uses **fixed rows only** (no Add line).
  - The form stays **inside the Manage modal**.
  - **Plan first.**
- Related docs: `docs/120-financial-evaluation.md` ("Financial Statement (sub-tool 1)", "Pure computation"), `docs/205-request-financial-report-approval.md`, `docs/225-admin-design-system.md`.

## Reference screen — sections, in order

1. **Header bar:**
   - "← Financial Evaluation" back affordance (here: the modal's close)
   - title **Financial Statement**
   - Applicant and Amount Applied chips
   - **Submit for Approval** (primary)
2. **Statement Details:** Product Line and AMD.
3. **Income Statement:**
   - Inputs: Gross Sales / Net Sales, Less: Cost of Goods Sold, Less: Operating Expenses, Other Income / (Expense), Less: Interest Expense, Less: Provision for Taxes, Add back: Depreciation.
   - Tinted computed rows: Gross Profit, Operating Income Before Other Income (Expenses), Operating Income, Net Income Before Tax, Net Income After Tax, EBITDA.
   - Columns: 2024 · 2025 · 2026 · Interim · Projected, each sub-labelled "12 Mos.".
   - Helper: "White rows are inputs; tinted rows are the figures they produce, in statement order. Values auto-save on blur."
4. **Balance Sheet:** fixed rows (listed under Task 2) grouped Current Assets / Non-Current Assets / Current Liabilities / Non-Current Liabilities / Equity.
   - Each group has a total row.
   - Then Total Assets, Total Liabilities & Equity, and a **Tally** row ("Matched" / delta).
   - Helper: "Rows are predefined parameters — enter a value and tab away to save; clearing a saved value removes it."
5. **Financial Ratios** (read-only), by period, with a **Growth %** column after each period except the first:
   - Liquidity: Net Working Capital, Net Worth, Current Ratio, Quick Ratio (Acid Test Ratio)
   - Activity: Days' Receivable, Days' Inventory, Days' Payable
   - Profitability: ROE, ROA, Gross Profit Margin, Operating Margin, Return on Sales
   - Leverage: Total Assets/Equity, Total Debt/Equity, Debt to Asset Ratio
   - Solvency: Interest Coverage, Debt Service Coverage
6. **Computed Report:**
   - Income statement lines × period with **Amount / % Sales / Growth**
   - Balance sheet totals × period with the tally
   - The ratios block
   - Footer: "Server-computed report — reflects the last saved income statement and balance sheet values."
7. **Remarks:** rich text.
8. **Sign-off:** PREPARED BY (officer · submitted date/time) and NOTED BY (approver, or "Pending review").

## Not in the global design yet (flagged; created by this plan)

| # | Gap | Plan |
|---|---|---|
| G15 | **Data-entry grid**: a spreadsheet-style table with sticky period columns, input rows, tinted computed rows, section bands, a total row, and a status (tally) row | Task 3: `AdminDataGrid` primitives in `src/components/admin-ui/admin-data-grid.tsx` |
| G16 | **Sign-off block** (Prepared By / Noted By) | Task 6: `AdminSignOff` in `admin-cards.tsx`. Call Report's local `SignatureField` stays as-is; it can migrate later. |
| G17 | **Sticky modal header with action** (title + fact chips + primary action pinned while the body scrolls) | Task 4: documented pattern (`DialogTitle` `position: sticky`), used by this modal |

## Global Constraints

**Periods:**
- `FINANCIAL_PERIODS = ['2024', '2025', '2026', 'interim', 'projected'] as const`
- Labels: `'2024'`, `'2025'`, `'2026'`, `'Interim'`, `'Projected'`
- Grid sub-label: `'12 Mos.'`

**Hydrate migration (periods):**
- A stored `'2024'` / `'2025'` / `'interim'` / `'projected'` period keeps its data.
- Stored `'2023'` data is **dropped**.
- `'2026'` starts blank.
- Financial Highlights uses the same rule.

**Fixed Balance Sheet rows.** Use these exact keys and labels, in this order:

| Category | Rows (`key` = label) |
|---|---|
| **Current Assets** | `cash` = Cash; `accountsReceivableTrade` = Account Receivable - Trade; `noteReceivable` = Note Receivable; `otherReceivables` = Other Receivables; `dueFromRelatedPartiesCurrent` = Due From Related Parties; `advancesToStockholders` = Advances to Stockholders, Officer & Employees; `inventory` = Inventory; `creditableWithholdingTax` = Creditable Withholding Tax; `prepaymentsAndOtherCurrentAssets` = Prepayments and other current assets |
| **Non-Current Assets** | `propertyPlantEquipment` = Property, plant and equipment (net of depr.); `land` = Land; `realProperties` = Real Properties; `personalAndOtherProperties` = Personal and other Properties; `deferredTaxAssets` = Deferred Tax Assets; `dueFromRelatedPartiesNoncurrent` = Due from Related Parties; `investment` = Investment; `otherAsset` = Other Asset |
| **Current Liabilities** | `accountsPayableTrade` = Accounts Payable - Trade; `shortTermLoansPayable` = Short-Term Loans Payable; `accruedExpenses` = Accrued expenses; `incomeTaxPayable` = Income Tax Payable; `vatPayable` = Vat Payable; `withholdingTaxPayable` = Withholding Tax Payable; `retirementPlan` = Retirement Plan; `dueToRelatedParties` = Due to related parties; `financeLeaseCurrent` = Liability under Finance Lease-Current; `tuitionFeeInProgress` = Tuition fee in progress; `otherCurrentLiabilities` = Other Current Liabilities |
| **Non-Current Liabilities** | `deferredTaxLiability` = Deferred Tax Liability; `longTermLoanPayable` = Long-Term Loan Payable-net of current portion; `contractPayableNoncurrent` = Contract payable - noncurrent; `financeLeaseNoncurrent` = Liability under finance Lease-net of current portion; `advancesFromStockholders` = Advances from Stockholders; `advancesFromCustomers` = Advances from Customers |
| **Equity** | `paidUpCapital` = Paid-up Capital; `depositForFutureSubscription` = Deposit for Future Stock Subscription; `retainedEarnings` = Retained Earnings; `revaluationSurplus` = Revaluation surplus, net; `capital` = Capital; `netIncome` = Net Income; `withdrawal` = Withdrawal (**subtracted** from equity) |

**Hydrate migration (Balance Sheet):**
- A legacy line item whose label case-insensitively equals a fixed row's label maps into that row (values are summed if repeated).
- Other legacy lines are **dropped**. This is a prototype, and the sample data is rebuilt on the new rows.

**Ratio formulas.** Use standard definitions and a 360-day basis. *(Confirm against PGFC credit policy; see Open questions.)*

| Ratio | Formula |
|---|---|
| Quick Ratio | (Total Current Assets − Inventory) ÷ Total Current Liabilities |
| Days' Receivable | AR-Trade ÷ Net Sales × 360 |
| Days' Inventory | Inventory ÷ COGS × 360 |
| Days' Payable | AP-Trade ÷ COGS × 360 |
| Growth % | (current − prior) ÷ \|prior\| (existing `computeGrowth`) |

Every other ratio keeps its existing `computeRatios` definition.

**Design and copy:**
- 13px inputs, 40px rows, cards with `adminCardSx`, `cardTitle` / `denseSubtitle` headings, `StatusBadge` for the tally.
- No new dependencies.
- Copy from the reference screen, verbatim, for headings and helper text.

**Approval semantics:**
- **Submit for Approval:**
  - validates Product Line (the existing `submitFinancialStatementDetails` validation)
  - stamps `financialStatementDetails.submittedAt`
  - calls `submitFinancialReportForApproval('financial-statement')`
- **Editing while For Approval or Approved:** any value change resets the part via `resetFinancialReportApproval('financial-statement')`.
- **Save Record** is removed: values auto-save on blur.

**Rules of change:**
- Every task: failing test first, then implementation, then `npm run lint` and `npx tsc --noEmit` clean, then the affected docs section, then one commit.

## Review Focus

- **Old sessions:** a stored statement with `'2023'` and dynamic line arrays must hydrate without crashing into the new periods and rows. Unmatched lines are dropped; the page still renders.
- **Withdrawal sign:** Withdrawal reduces Total Equity, so a tally that matched in the reference data must still match.
- **Zero denominators:** every ratio with a zero denominator shows `—` (or `0 days`), never `NaN` / `Infinity`. Growth from a zero prior shows `—`.
- **Narrow width:** the 5-period grid scrolls horizontally inside its card. The label column stays sticky and readable; the modal body never scrolls sideways.
- **Approval reset:** editing any cell of an Approved statement flips it to Not Submitted (and the Financial Evaluation row shows Submit for Approval again). Editing an unsubmitted one does not create a submission.

---

### Task 1: Periods 2024 · 2025 · 2026 · Interim · Projected

**Files:**
- Modify: `src/auth/admin-context.tsx` (≈ `FINANCIAL_PERIODS` :1823, `FINANCIAL_PERIOD_LABELS`, the FS/Highlights hydrate and sample builders)
- Modify: `src/sections/admin/financial-statement-sample.ts` or wherever `createSampleFinancialStatement` / `createSampleFinancialHighlights` live (sample keyed by the new periods)
- Test: `tests/financial-statement-model.test.mjs` (new; pure-module harness)

**Interfaces — Produces:**
- `FINANCIAL_PERIODS` and `FINANCIAL_PERIOD_LABELS` per Global Constraints.
- `hydrateFinancialPeriods<T>(stored: unknown, blank: () => T): Record<FinancialPeriod, T>`, exported from a new pure module, `src/sections/admin/financial-statement-model.ts`.

Steps:
- [ ] **Step 1: Write failing tests:**
  - `periods follow the reference screen`
  - `hydrate keeps 2024/2025/interim/projected, drops 2023, blanks 2026`
  - `non-object stored state hydrates to all-blank`
- [ ] **Step 2: Run.** Expected: FAIL (module missing).
- [ ] **Step 3: Implement.** Switch the constants and route both Financial Statement and Financial Highlights hydration through `hydrateFinancialPeriods`. Rebuild the sample builders on the new periods.
- [ ] **Step 4: Run** the full suite, lint and tsc. The Financial Highlights modal and report still render (route 200).
- [ ] **Step 5: Update** doc 120 ("The 5-period model") and commit: `feat: move financial periods to 2024–2026, interim, projected`.

---

### Task 2: Fixed Balance Sheet rows and calculations

**Files:**
- Modify: `src/sections/admin/financial-statement-model.ts` (row catalogue + migration)
- Modify: `src/auth/admin-context.tsx`:
  - `FinancialStatementPeriod`: replace `currentAssets` … `equity` arrays with `balanceSheet: Record<BalanceSheetRowKey, string>`; keep `balanceSheetSaved` for hydrate compatibility
  - remove `addBalanceSheetLine` / `updateBalanceSheetLine` / `removeBalanceSheetLine`
  - add `setBalanceSheetValue(period, key, value)`
- Modify: `src/sections/admin/financial-summary-calcs.ts`: `computeBalanceSheet` and `computeRatios` over the fixed rows, plus the new ratios
- Modify: `src/sections/admin/financial-report-approvals.ts`: `isFinancialReportPartFilled('financial-statement')` reads `balanceSheet` values
- Modify: `src/sections/admin/financial-statement-report.tsx`: the report reads the fixed rows
- Test: `tests/financial-statement-model.test.mjs` and `tests/financial-report-approvals.test.mjs` (fixtures move to `balanceSheet`)

**Interfaces — Produces:**

```ts
export type BalanceSheetCategory = 'currentAssets' | 'nonCurrentAssets' | 'currentLiabilities' | 'nonCurrentLiabilities' | 'equity';
export type BalanceSheetRowKey = /* union of the keys in Global Constraints */;
export const BALANCE_SHEET_ROWS: { category: BalanceSheetCategory; key: BalanceSheetRowKey; label: string; subtract?: true }[];
export const BALANCE_SHEET_CATEGORY_LABEL: Record<BalanceSheetCategory, string>;
export function createBlankBalanceSheet(): Record<BalanceSheetRowKey, string>;         // all ''
export function migrateLegacyBalanceSheet(period: unknown): Record<BalanceSheetRowKey, string>; // label match per Global Constraints
// financial-summary-calcs.ts
export type BalanceSheetTotals = { totalCurrentAssets; totalNonCurrentAssets; totalAssets; totalCurrentLiabilities; totalNonCurrentLiabilities; totalLiabilities; totalEquity; totalLiabEquity; tallyMatched; tallyDelta };
// FinancialRatios gains real quickRatio / daysReceivable / daysInventory / daysPayable (formulas in Global Constraints)
```

Steps:
- [ ] **Step 1: Write failing tests:**
  - `the balance sheet catalogue matches the reference rows`: categories, order and labels, with exact counts 9 / 8 / 11 / 6 / 7
  - `legacy lines map by label and unmatched lines are dropped`
  - `withdrawal is subtracted from total equity`
  - `tally matches when assets equal liabilities plus equity`
  - `quick ratio and activity days use the fixed rows`: a known fixture with exact expected numbers
  - `zero denominators give null ratios and zero days, never NaN`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the model, the context changes (state type, hydrate via `migrateLegacyBalanceSheet`, setter), the calcs, the filled predicate, and the report reads. Rebuild the sample statement on the fixed rows, with values that tally.
- [ ] **Step 4: Run** the full suite, lint and tsc.
- [ ] **Step 5: Update** doc 120 (Financial Statement + "Pure computation") and commit: `feat: fixed-row balance sheet with full ratio set`.

---

### Task 3: Shared data-entry grid primitives (G15)

**Files:**
- Create: `src/components/admin-ui/admin-data-grid.tsx`, exported from `index.ts`
- Modify: `docs/225-admin-design-system.md` §6 (G15)
- Test: `tests/admin-data-grid.test.mjs` (render harness like `tests/admin-table.test.mjs`)

**Interfaces — Produces:**

```ts
export function AdminDataGrid(props: { columns: { key: string; label: string; sublabel?: string }[]; labelWidth?: number; children: ReactNode }): JSX.Element;
// adminCardSx-free inner table (the caller's card wraps it); TableContainer overflowX auto;
// sticky first column (bgcolor white, zIndex 1); header row = adminTableHeadRowSx values,
// column label 11/700 uppercase + sublabel 10.5px #98A1B3.
export function AdminDataGridSectionRow(props: { label: string; colSpan: number }): JSX.Element;   // band: bgcolor '#EEF1FE', 12/800 #1C2A6E
export function AdminDataGridInputRow(props: {
  label: string;
  values: Record<string, string>;
  onCommit: (columnKey: string, value: string) => void;   // fires on blur (and Enter) only when the value changed
  disabled?: boolean;
}): JSX.Element;  // 13px label #3B4256; NumericFormat inputs, right-aligned, 13px, height 32, '₱' adornment, thousand separators
export function AdminDataGridComputedRow(props: { label: string; values: Record<string, ReactNode>; emphasis?: 'subtotal' | 'total' }): JSX.Element;
// tinted bgcolor '#F7F8FE', 13/700 #14172A label, tabular-nums values; 'total' = '#EEF1FE' + 800
export function AdminDataGridStatusRow(props: { label: string; values: Record<string, { tone: SemanticTone; label: string }> }): JSX.Element; // StatusBadge per cell (Tally)
```

Steps:
- [ ] **Step 1: Write failing tests:**
  - The header renders the column labels and sublabels.
  - An input row commits only on blur with a changed value.
  - A computed row is tinted and bold.
  - A status row renders a `StatusBadge` per column.
  - The label column is sticky.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests, lint and tsc.
- [ ] **Step 5: Document** G15 and commit: `feat: add admin data-entry grid primitives`.

---

### Task 4: Modal shell, Statement Details, Income Statement, Balance Sheet

**Files:**
- Modify: `src/sections/admin/financial-statement-modal.tsx` (replace the `PeriodForm` / `BalanceCategoryBlock` / collapsible-period layout)
- Modify: `docs/225-admin-design-system.md` (G17 sticky modal header)
- Test: `tests/financial-statement-modal-layout.test.mjs` (new). The pre-existing `tests/financial-statement-modal.test.mjs` imports `.ts` directly and already fails (`ERR_UNKNOWN_FILE_EXTENSION`); leave it untouched and note it in the commit.

**Interfaces — Consumes:** Task 2 (`BALANCE_SHEET_ROWS`, `setBalanceSheetValue`, calcs); Task 3 grid primitives; `FINANCIAL_PERIODS`.

**Target:**
- **Dialog:** `fullWidth maxWidth="xl" scroll="paper"`, `PaperProps={{ sx: { borderRadius: '16px', bgcolor: '#F8F9FC' } }}`.
- **Sticky header** (`DialogTitle`, `position: sticky, top: 0, zIndex: 2, bgcolor: common.white, borderBottom #EEF0F5`):
  - title "Financial Statement" (`cardTitle`)
  - `AdminFactChip`s: Applicant · Amount Applied
  - close `IconButton`
  - **Submit for Approval** (contained `#1C2A6E`; wired in Task 6)
- **Body** (`Stack spacing={ADMIN_CARD_STACK_SPACING}`, `p: { xs: 2, md: 2.5 }`): one `adminCardSx` card per section.
  - **Statement Details:** Product Line (required, existing field + validation) and AMD, two columns, 13px / 40px fields.
  - **Income Statement:** `AdminDataGrid` with the input rows and computed rows in the reference order (see "Reference screen §3"). The helper copy is verbatim.
  - **Balance Sheet:**
    - an `AdminDataGridSectionRow` per category, then an input row per fixed row, then a category total (`subtotal`)
    - then Total Assets, Total Liabilities & Equity (`total`), and the Tally `AdminDataGridStatusRow` ("Matched" success / "Off by ₱x" error)
    - the helper copy is verbatim
- **Saving:** every input commits on blur via the existing setters.
- **Approval reset:** if `financialReportApprovals['financial-statement'].status` is `pending-approval` or `approved`, a commit also calls `resetFinancialReportApproval('financial-statement')`.

Steps:
- [ ] **Step 1: Write failing tests** (render harness with mocked context):
  - The dialog is `maxWidth="xl"` with a sticky title holding the Applicant / Amount Applied chips and a Submit for Approval button.
  - The Income Statement grid lists the input and computed rows in reference order across the five periods.
  - The Balance Sheet lists every fixed row under its band, with totals and a Tally row.
  - Committing a cell calls the setter; when the part is Approved it also calls `resetFinancialReportApproval`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Remove the per-period `CollapsibleSection`s, `BalanceCategoryBlock`, and the Save Record button.
- [ ] **Step 4: Run** the full suite, lint and tsc. The Financial Evaluation route returns 200.
- [ ] **Step 5: Document** G17 and commit: `feat: rebuild financial statement form on the data grid`.

---

### Task 5: Financial Ratios section

**Files:**
- Modify: `src/sections/admin/financial-statement-modal.tsx` (new `FinancialRatiosSection`, local)
- Test: `tests/financial-statement-modal-layout.test.mjs`

**Target:**
- **Card:** "Financial Ratios" with the helper "Server-computed from the last saved income statement and balance sheet. Read-only."
- **Grid columns:** 2024, then 2025 + `Growth %`, 2026 + `Growth %`, Interim + `Growth %`, Projected + `Growth %`.
- **Groups:** five `AdminDataGridSectionRow` bands (Liquidity / Activity / Profitability / Leverage / Solvency Ratios), with the rows from "Reference screen §5".
- **Formatting:**
  - ratios `fRatio`, percents `fPct`, days `fDays`
  - growth in `#8891A6`
  - `—` for null

Steps:
- [ ] **Step 1: Write failing tests:**
  - All 17 ratio rows render under the five bands, in order.
  - The growth columns follow every period except 2024.
  - A null ratio renders `—`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** using `computeRatios` / `computeGrowth`.
- [ ] **Step 4: Run** the tests, lint and tsc.
- [ ] **Step 5: Commit:** `feat: add financial ratios section to the statement form`.

---

### Task 6: Computed Report, Remarks, sign-off, Submit for Approval (G16)

**Files:**
- Modify: `src/sections/admin/financial-statement-modal.tsx`
- Modify: `src/sections/admin/financial-statement-report.tsx`: export `FinancialStatementComputedReport` (the comparative Amount / % Sales / Growth body, reading fixed rows); `FinancialStatementReportContent` reuses it, so the Report Approvals detail shows the same report
- Modify: `src/components/admin-ui/admin-cards.tsx`: add `AdminSignOff`
- Modify: `docs/225` (G16), `docs/120`, `docs/205`
- Test: `tests/financial-statement-modal-layout.test.mjs`, `tests/admin-cards.test.mjs`

**Interfaces — Produces:**

```ts
export function AdminSignOff(props: { entries: { label: string; name: string; meta?: string; pending?: boolean }[] }): JSX.Element;
// one bordered cell per entry (label 11/700 uppercase #9AA2B4; name 13/700 or 'Pending review' #98A1B3 when pending; meta 12px)
export function FinancialStatementComputedReport(): JSX.Element;
```

**Target:**
- **Computed Report card:** the "Computed Report" title and helper, then `FinancialStatementComputedReport`, then the footer note (verbatim).
- **Remarks card:** the existing `RichTextField`, bound to `financialStatementDetails.remarks`, with placeholder "Overall notes on the financial statements…".
- **Sign-off:** `AdminSignOff` with two entries.
  - **PREPARED BY:** the officer name · `submittedAt` formatted, or pending when not submitted.
  - **NOTED BY:** `financialReportApprovals['financial-statement']`:
    - Approved: `decidedBy` · `decidedAt`
    - Declined: "Declined — {reason}"
    - otherwise: pending ("Pending review")
- **Submit for Approval (header):**
  - **Validation:** run the existing `submitFinancialStatementDetails` validation. On failure, focus and scroll to Product Line (existing behaviour).
  - **On success:** stamp `submittedAt`, then call `submitFinancialReportForApproval('financial-statement')`.
  - **Button state:** disabled with the label "For Approval" while pending; "Approved" (disabled, success tone) once approved.
  - **Unfilled statement:** disabled when the statement isn't filled in (`isFinancialReportPartFilled`), with the tooltip "Enter at least one figure first".

Steps:
- [ ] **Step 1: Write failing tests:**
  - The Computed Report card renders `FinancialStatementComputedReport`.
  - Remarks binds to `financialStatementDetails.remarks`.
  - The sign-off shows Prepared By / Noted By from the details and approval state (pending / approved / declined).
  - Submit for Approval validates, then calls both setters.
  - Submit for Approval is disabled when unfilled or already pending.
  - `AdminSignOff` renders label / name / pending.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the full suite, lint, tsc and a clean-worktree `npm run build`. Financial Evaluation and `report-approvals/financial-report?part=financial-statement` return 200.
- [ ] **Step 5: Update docs** (225 G16; 120 Financial Statement section rewritten to this layout; 205: the detail page shows the same Computed Report) plus `docs/240-tasks.md`, and commit: `feat: computed report, sign-off and submit for approval on the statement form`.

---

## Self-Review Result

**Coverage:**

| Reference screen part | Task(s) |
|---|---|
| Header / Submit | 4, 6 |
| Statement Details | 4 |
| Income Statement | 4 |
| Balance Sheet (fixed rows, totals, tally) | 2, 4 |
| Financial Ratios (with growth) | 2, 5 |
| Computed Report | 6 |
| Remarks | 6 |
| Prepared / Noted By | 6 |
| Periods | 1 |
| Cohesive global design (G15–G17) | 3, 4, 6 |

**Type consistency:**
- `BalanceSheetRowKey`, `BALANCE_SHEET_ROWS` and `setBalanceSheetValue` (Task 2) are consumed in Tasks 4–6.
- The grid primitives (Task 3) are used in Tasks 4–5.
- `FinancialStatementComputedReport` (Task 6) is shared by the modal and Report Approvals.

**Review Focus:**
- Hydrate: Tasks 1–2 tests.
- Withdrawal sign: Task 2 test.
- Zero denominators: Task 2 and Task 5 tests.
- Narrow width: Task 3 sticky / overflow test, plus a manual check.
- Approval reset: Task 4 test.

## Open questions (defaults in bold; implementation proceeds on the default unless told otherwise)

1. **Period years in the Ratios / Computed Report headers.** The screenshot shows "Interim 2027" / "Projected 2027" there but plain "Interim" / "Projected" in the input grids. **Default: plain "Interim" / "Projected" everywhere**, since the app has no year for those periods. Is 2027 fixed?
2. **2023 data** in existing sessions is dropped by the migration. **Default: drop** (prototype). Keep it as hidden data instead?
3. **Ratio formulas** (quick ratio and the 360-day activity days) are standard definitions, **not confirmed HHC/PGFC credit policy**. Confirm the basis (360 vs 365) and formulas with Credit before relying on them.
4. **Noted By** comes from the Financial Report approval (Report Approvals). **Default: yes, the approver of the Financial Statement part.**
5. **Financial Highlights and Cash Flow** are not redesigned here. Should they get the same grid treatment next?

**Estimated usage:** about the size of the approvals plan: ~10–14% in this session, ~8–11% in a fresh one.
