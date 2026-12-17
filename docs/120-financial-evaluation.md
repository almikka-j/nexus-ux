# Admin — Financial Evaluation

> **Maintenance rule:** update this file whenever `financial-evaluation-view.tsx`,
> `financial-evaluation-docs.ts`, `cash-flow-statement.ts`,
> `cash-flow-statement-card.tsx`, `bank-statement.ts`, `bank-statement-card.tsx`,
> `bank-statement-modal.tsx`, `financial-summary-card.tsx`,
> `financial-summary-calcs.ts`, `financial-statement-modal.tsx`,
> `financial-statement-report.tsx`, `bank-loans-modal.tsx`,
> `bank-loan-report.tsx`, `financial-highlights-modal.tsx`, or
> `financial-highlights-report.tsx` change, or anything under
> `src/sections/admin/financial-overview/` (the Financial Evaluation Overview, sub-tool 4). (`additional-financial-files-card.tsx`
> still exists on disk but is no longer rendered on this page as of
> 2026-10-21 — see History.) Companion to `docs/230-project-overview.md`,
> `docs/090-account-solicitation-requirement-checklist.md` (the screen that actually collects
> these documents), `docs/100-credit-investigation.md` (the sibling
> process-stage detail page this one follows the same pattern as), and
> `docs/225-admin-design-system.md` (the admin design system — the four
> cards on this page follow its `CollapsibleSection` header contract:
> `subtitle` under the title, primary action in `headerAction`, and the
> header-only mode for the Cash Flow Statement card).

## What this is

"Financial Evaluation" in the admin application-review pipeline
(`src/sections/admin/financial-evaluation-view.tsx`, rendered at
`/admin/applications/[id]/financial-evaluation`). This is the detail
workspace for the `financialEvaluation` step under the sidebar's
"Application" section.

Pipeline position: Initial Credit Checking → Call Report → Requirement
Checklist → Credit Investigation → Appraisal → **Financial Evaluation**. The
live application's Financial Evaluation queue row is actionable, same as
every other step in this pipeline — an admin can inspect the live
application at any step at will.

There is no real backend and no real AI — every document's status and note
are deterministic, canned content sourced from Requirement Checklist, not a
call to any external service, OCR, or LLM.

## Page layout

Unlike Credit Investigation's page, this one has **no** fee request/approval
flow and no report — Financial Evaluation has no fee concept of its own in
this build. The page is:

1. `ApplicationReviewHeader` — `step="Financial Evaluation"`,
   `reviewStep="financialEvaluation"`, `hideApplicationCard` (handles
   back-to-list navigation, step-entry tracking, and the step badge).
2. `ApplicationDetailsCard` — collapsible, `officerNotesProcess="Financial
   Evaluation"`. No CI-specific action props (`showCreditCheckingResultAction`,
   `showCallReportAction`) since those belong to Credit Investigation only.
3. **Document Checklist card** — a read-only mirror of Financial Evaluation's
   10 documents, sourced from `review.requirementChecklist.documents` (the
   one screen that actually collects/edits them — see
   `docs/090-account-solicitation-requirement-checklist.md`) and rendered via
   `ReadOnlyRequirementDocRow` (shared with Credit Investigation's page, at
   `credit-investigation/credit-investigation-doc-row.tsx` — a generic
   presentational component despite the CI-named path). Flat list, no
   subgroup nesting, matching how Requirement Checklist itself renders this
   tab. All 10 documents start already received/reviewed on a fresh session
   (`createInitialRequirementDocuments()` in `admin-context.tsx` — see
   `docs/090-account-solicitation-requirement-checklist.md`'s "RequirementDoc state shape"
   section), so this card shows 10/10 on file by default rather than
   surfacing a missing document.
4. **"AI review, summary & recommendation" card** — the shared `AiReviewCard`
   (`src/components/admin-ui/ai-review-card.tsx`, compact variant), fed by
   `buildCreditInvestigationSummary()` from `credit-investigation-risk.ts`
   unchanged. The 3-level `AI_REVIEW_RISK_STYLES` readiness scale it maps
   through now lives in `src/components/admin-ui/ai-review-tokens.ts`
   (previously exported from `credit-investigation-risk.ts`, and before that
   a private `RISK_STYLES` in `credit-investigation-view.tsx`) — one copy
   shared by all four AI-review screens. Same constraint as Credit
   Investigation's: this page is read-only, so the computed level can only
   ever be `'good'` or `'watch'`, never `'high'` — there is no in-page
   action able to clear an outstanding item, only Requirement Checklist can.
   Card is collapsible, expanded by default (no fee gate to collapse it
   behind, unlike Credit Investigation's), magic-stick header icon, shared
   AI Control Statement footnote, risk shown as a white risk pill.
5. **Financial Summary card** (`financial-summary-card.tsx`) — see its own
   section below.
6. **Cash Flow Statement card** (`cash-flow-statement-card.tsx`) — see its
   own section below.
7. **Bank Statement card** (`bank-statement-card.tsx`) — see its own section
   below.
8. **"Proceed application?" decision card** — same shape as Credit
   Investigation's Proceed/Disapprove, see "Decision" below.

(An **Additional Financial Files card** used to sit here, between Bank
Statement and the decision card — removed from the page 2026-10-21; see
"Additional Financial Files (removed)" below and the History entry.)

**Compact Credit Scoring shell (2026-10-28).** The page uses the shared admin
tokens, like Credit Investigation (see `docs/226-admin-design-consistency-migration.md`):
`Container` with `adminPageSx` and a 16px card stack (`ADMIN_CARD_STACK_SPACING`).
Document Checklist, Financial Summary, Cash Flow Statement, and Bank Statement pass
`titleFontWeight={800}` and `bodySx={{ pt: 2 }}` to `CollapsibleSection`. The three
financial cards also pass `subtitleSx={{ fontSize: 12, mt: 0 }}`. Their rows use
`px: 1.5, py: 1.25` with 13px/700 labels, 8px apart. AI Review renders `AiReviewCard`
with `sx={adminCardSx}` and `density="compact"`, titled "AI Review, Summary &
Recommendation". The decision card uses `adminTypographySx.cardTitle` (800) over
`denseSubtitle`, with 16px before its actions, and the Disapprove field is 13px. The
data-entry and report modals inside these cards are not yet migrated. Behavior is
unchanged; `tests/financial-evaluation-density.test.mjs` guards it.

## Financial Summary

A card (`FinancialSummaryCard` in `financial-summary-card.tsx`) — same
`adminCardSx` + `CollapsibleSection` shell as the other cards
(`docs/225-admin-design-system.md` §6), `subtitle` under the title,
defaults expanded. It hosts four sub-tools — **Financial
Statement**,
**Bank Loans**, **Financial Highlights**, and (since 2026-12-10) the
**Financial Evaluation Overview** — each a bordered row with just its
name, a one-line description, and a **Manage** button (→ the sub-tool's
data-entry modal) and a **View** button (→ the sub-tool's on-screen report
modal). No per-row status pill or Remarks — the card holds **no state** of
its own; card-local `{ activeTool, activeMode }` only tracks which of the 6
modals is open. **Not a decision gate** — the "Endorse to Credit Scoring" /
"Disapprove" buttons stay always-clickable.

**No XLS/PDF export.** The legacy reports had XLS + PDF buttons; those are
not reproduced. All report figures are pure client-side arithmetic
recomputed on render — nothing derived is stored.

### The 5-period model

Every sub-tool works across a fixed period set
(`FINANCIAL_PERIODS` in `admin-context.tsx`): `2024`, `2025`, `2026`,
`interim`, `projected` (labelled "Interim" / "Projected", each "12 Mos."
in reports). Changed 2026-10-28 to follow the reference form: a stored
`2023` period is dropped on hydrate and `2026` starts blank.
`FinancialStatement` and `FinancialHighlights` are
`Record<FinancialPeriod, …>`.

### Financial Statement (sub-tool 1)

**State** — `review.financialStatement: FinancialStatement`
(`Record<FinancialPeriod, FinancialStatementPeriod>`). Each period holds
the income-statement strings (`grossSales`, `salesReturns` — kept for the
Net Sales formula, not shown — `costOfGoodsSold`, `operatingExpenses`,
`otherIncomeExpense` (signed), `interestExpense`, `provisionForTaxes`,
`depreciation`), `balanceSheetSaved` (legacy, unread) and
`balanceSheet: BalanceSheetValues` — one string per fixed row.
Setters: `setFinancialStatementField(period, field, value)` and
`setBalanceSheetValue(period, key, value)`.

`review.financialStatementDetails` keeps `productLine`, `amd`, rich-text
`remarks` and `submittedAt`, edited via `setFinancialStatementDetails()`.

**Balance Sheet model** (`financial-statement-model.ts`, 2026-10-28) —
the reference form's **41 fixed rows** (`BALANCE_SHEET_ROWS`) in five
categories: Current Assets 9, Non-Current Assets 8, Current Liabilities
11, Non-Current Liabilities 6, Equity 7. **Withdrawal** is flagged
`subtract` and counts negative in Total Equity
(`sumBalanceSheetCategory`). There is no free-form line entry any more.
`migrateLegacyBalanceSheet` converts older sessions: their line items
map to the row whose label matches (case-insensitive, summed); unmatched
lines are dropped.

**Form** (`financial-statement-modal.tsx`, rebuilt 2026-10-28 on the
reference screen) — `<Dialog maxWidth="xl" scroll="paper">`:
- **Sticky header** — "Financial Statement" and the **Submit for Approval**
  button (→ "For Approval" / "Approved"; disabled until a figure is
  entered or while pending/approved). Submit requires **Product Line**
  (focuses the field with an error otherwise), stamps `submittedAt` and
  calls `submitFinancialReportForApproval('financial-statement')`.
- **Statement Details** — `AdminFactChip`s **Applicant** and **Amount
  Applied**, then Product Line (required) and AMD.
- **Income Statement** — `AdminDataGrid`, one column per period ("12
  Mos." sub-label), 7 input rows interleaved with 6 computed rows in
  statement order, ending on EBITDA (total).
- **Balance Sheet** — the 41 rows under five category bands, a `Total
  {Category}` row after each, **Total Assets**, **Total Liabilities &
  Equity**, and a **Tally** status row ("Matched" / "Off by ₱x").
- **Financial Ratios** — 17 read-only rows in Liquidity / Activity /
  Profitability / Leverage / Solvency bands; a **Growth %** column
  follows every period after the first (`—` when either side is
  missing or the prior is 0).
- **Computed Report** — `FinancialStatementComputedReport` (the
  comparative report inline, without its fact strip).
- **Remarks** (rich text) and an `AdminSignOff` — **Prepared By** (the
  signed-in officer, `submittedAt`), **Noted By** (the Report Approvals
  approver once approved; "Pending review" before).
- Figures save **on blur**. Editing any figure on a statement that is
  For Approval or Approved calls
  `resetFinancialReportApproval('financial-statement')` — it needs a
  fresh approval.

**Ratio formulas** (`computeRatios`) now use the fixed rows: Quick Ratio
= (Current Assets − Inventory) ÷ Current Liabilities; Days' Receivable =
AR-Trade ÷ Net Sales × 360; Days' Inventory = Inventory ÷ COGS × 360;
Days' Payable = AP-Trade ÷ COGS × 360. **The 360-day basis is a
working default, not confirmed HHC credit policy** — Credit should
confirm it.

**Report** (`financial-statement-report.tsx`) — two distinct layouts,
branched on whether a `period` is passed in:

- **Single-period** (period-row **View**, `maxWidth="sm"`) — styled like
  the Cash Flow Statement Report: a navy **`INCOME STATEMENT`** /
  **`BALANCE SHEET`** banner (with `(period)` on the right) above a
  rounded `1px #EBEDF3` / `13px` bordered table of single-value
  `label : ₱ amount` rows (`SingleLineRow`), zebra-striped, with tinted
  `#EEF1FE` total rows (`SingleTotalRow` — Net Sale, Net Income After
  Tax, and each Balance Sheet category's `Total {Category}`). The
  Balance Sheet section renders each category's non-empty **fixed
  rows** (`BALANCE_SHEET_ROWS`) under a plain category heading. No % of Sales, Growth, or Ratios in this view — it is
  a single point-in-time statement, not a comparison. Closing returns to
  the modal landing.
- **Comparative** (Financial Summary card's **View**, no `period`,
  `maxWidth="lg"`) — restyled (2026-09-11) to the Cash Flow Statement
  Report's visual language, same content as before:
  - Header carries a disabled download icon (`solar:file-download-bold`,
    "PDF export coming soon" tooltip), same placeholder as the other
    reports.
  - A read-only `FactChip` meta strip (bordered `#FAFBFD`) — **Applicant
    Name**, **Amount Applied** (`application.financialInfo.desiredLoanAmount`),
    **Product Line**, **AMD** (the latter two from
    `financialStatementDetails`).
  - The matrix table sits in a rounded `1px #EBEDF3` / `13px`-radius
    frame (previously just `overflowX: auto`).
  - **Income Statement** section — unchanged content: Gross Sales, Net
    Sales, Cost of Goods Sold, Gross Profit, Operating Expenses,
    Operating Income Before Other Income (Expenses)
    (`grossProfit − opex`), Other Income (Expense), Operating Income
    (`+ otherInc`), Interest Expense, Net Income Before Tax
    (`opInc − interest`), Provision for Taxes, Net Income After Tax
    (`NIBT − tax`), Depreciation, EBITDA
    (`opInc + interest + depreciation`) — ₱ value, **% of Sales**
    (÷ grossSales), **Growth** vs. the prior actual period
    (`cur/prior − 1`; blank for 2023 and for Interim/Projected).
  - **Balance Sheet** section now has three `GroupHeaderRow` sub-bands
    (lighter tint than the section band, not uppercase) — **Assets**
    (Total Current Assets, Total Assets), **Liabilities** (Total Current
    Liabilities, Total Liabilities), **Equity** (Total Equity, Total
    Liabilities & Stockholders' Equity) — then the tally row, relabelled
    "Assets and Liabilities & Stockholders' Equity Tally" ("Matched" /
    "Off by ₱X").
  - **Ratios** section — unchanged: Net Working Capital, Net Worth,
    Current Ratio, Quick Ratio, Days' Receivable / Inventory / Payable,
    ROE, ROA, GPM, Operating Margin, Return on Sales, Total
    Assets/Equity, Debt/Equity, Debt/Asset, Interest Coverage, Debt
    Service Coverage. Divide-by-zero → `—`.
  - **Basis** (2026-10-28): activity days use a 360-day year
    (Receivable ÷ Net Sales, Inventory and Payable ÷ COGS); the report no longer shows this as a
    footnote (removed 2026-12-17). **Debt
    Service Coverage ≈ `(NIAT + interest) / interest`** remains an
    approximation (no principal-due field).
  - New **Remarks** box (bordered, `financialStatementDetails.remarks`
    HTML rendered read-only; "No remarks recorded." when blank) and a
    **Prepared by** / **Noted by** footer (two bordered cards — Prepared
    by shows `application.assignedOfficer` + `Credit Officer · {timestamp}`;
    Noted by shows `—` / `Pending review`), matching the Cash Flow
    Statement Report's footer.

Both layouts read `computeBalanceSheet` / `computeIncomeStatement` —
nothing is recomputed differently between the two.

### Bank Loans (sub-tool 2)

**State** — `review.bankLoans: BankLoans` =
`{ bankRows: BankLoanRow[], pgfcRows: BankLoanRow[], proposed: PgfcProposedLoan }`.
`BankLoanRow` = `{ id, institution, facility, approvedAmount,
amountPreviousYear, amountOutstanding, balanceAsOfDate, projectionAmount,
security, dateGranted, expiry, term, interestRate, principalPaid,
paymentHandling, principalAmortizationPerMonth,
interestAmortizationPerMonth, principalPaymentAsOf, interestPaymentAsOf,
projectedPrincipalPaymentDec, projectedInterestDec }` (the last 7 fields
added 2026-09-11; used identically by both bank and PGFC rows). Hydration
deep-merges each stored row over a blank `BankLoanRow` so a session saved
before these fields existed still fills the gap.
`PgfcProposedLoan` = `{ projectionAmount, interestRate,
principalPaymentAsOfDate, interestPaymentAsOfDate,
projectedPrincipalPaymentDec, projectedInterestDec }` (unchanged — a
separate, smaller struct for the one proposed-loan block, not a row).
Setters: `addBankLoanRow(kind, data?)` (`data` pre-fills the new row) /
`updateBankLoanRow(kind, id, data)` / `removeBankLoanRow(kind, id)`
(`kind: 'bank' | 'pgfc'`) and `setPgfcProposedLoan(data)`.

**Form** (`bank-loans-modal.tsx`, rebuilt 2026-10-28 on the reference
screen, revised 2026-11-04) — `<Dialog maxWidth="xl" scroll="paper">`
with a sticky title (G17) and, in the body:
- **Fact chips** — Applicant, Amount Applied, Existing Loan Balance (Σ
  outstanding, bank + PGFC) and DSCR (100%, as of date).
- **Bank Loans** and **PGFC Loan Balance** — two cards (no filter tabs),
  each with its loan count and an Outstanding / Projection / Approved
  chip strip, then one **`AdminEntryCard`** per loan and the **Add Bank
  Loan** / **Add PGFC Loan** button (`AdminAddEntryButton`) below the
  list — the same repeatable-entry pattern as Negative Credit Report
  entries. Each entry card has a "Bank Loan N" / "PGFC Loan N" badge,
  "Institution — Facility" once filled, and **Remove**; its fields are
  always editable in four groups (`AdminFormGroupLabel`, unnumbered
  since 2026-11-04):
  1. **Loan** — Bank / Financial Institution, Facility, Date Granted, Expiry
  2. **Terms** — Term (months), Interest Rate (%), Security, Payment Handling
  3. **Balances** — Approved Amount, Prev. Year Amount, Outstanding,
     Balance As Of, Projection Amount, Principal Paid
  4. **Payments** — principal + interest pairs for Amortization / Mo.,
     Payment As Of Date, Projected (Dec)
  Add appends a blank loan (`addBankLoanRow(kind)`); every field saves
  as you type (`updateBankLoanRow`). Both kinds show every field.
- **PGFC Proposed Loan** — Projection Amount, Interest Rate (%), and
  Projected (Dec) principal / interest (full width); saved as you type. The stored
  `principalPaymentAsOfDate` / `interestPaymentAsOfDate` are no longer
  shown (the reference form has no such fields; nothing reads them).
- **Bank Loan Report** — `BankLoanReportContent`, inline.
- **Footer** — "Auto-saved — changes save as you type." and **Save and
  close** (closes the dialog; there is nothing left to save).

**Report** (`bank-loan-report.tsx`) — `BankLoanReportContent` (inline in
the form) and `BankLoanReport` (the same content in the Financial Summary
card's **View** dialog):
- **Computation of DSCR** — two panels, **As of Date** and
  **Projection**, each listing DSCR 100% (tinted) / 50% / 20% / Based on
  Amortization, then a strip with **Serviceable income** and
  **Depreciation** (the 2025 Financial Statement's `depreciation`).
  `serviceableIncome` = latest actual EBITDA
  (`financialHighlights['2025'].ebitda` when entered, else the 2025
  Financial Statement's `operating income + interest + depreciation`).
  Debt service is an **interest-only proxy** (`Σ amountOutstanding ×
  interestRate/100`); `DSCR X% = serviceableIncome × X/100 ÷
  debtService`. "Based on Amortization" uses an add-on proxy
  (`Σ approvedAmount/term × 12`).
- **Bank Loan** — a chip strip (Bank Loans, PGFC Loans and Grand Total
  balances, PGFC Proposed projection, Grand Total incl. Proposed), then
  the wide 20-column table: one row per `bankRows` entry + a **Total**,
  one per `pgfcRows` + a **Total**, **Grand Total (balance)**, **PGFC
  (proposed)**, and **Grand Total**, in a rounded scroll frame.

### Financial Highlights (sub-tool 3)

**State** — `review.financialHighlights: FinancialHighlights`
(`Record<FinancialPeriod, FinancialHighlightsPeriod>`). Each period record is
the **officer-typed** fields only: `daysInventory`, `daysReceivable`,
`daysPayable`, `ebitda`, `totalLoans`, `annualDebtService`, `rating` (free
text), `adjustedRate` (%). Setter: `setFinancialHighlightsField(period,
field, value)`. `review.financialHighlightsRemarks: string` (Tiptap HTML,
new 2026-09-11) is a single top-level field — not per-period, like
`financialStatementDetails.remarks`. Setter:
`setFinancialHighlightsRemarks(value)`.

**Derived rows** (`deriveHighlightsRow` in `financial-summary-calcs.ts`, not
stored) — Gross Sales, Net Income, Current/Total Assets, Current/Total
Liabilities, Equity, Current Ratio, Debt-Equity Ratio, Acid Ratio, GPM, NPM
come straight from `FinancialStatement[period]`; Revenue Over Total Loans =
`grossSales / totalLoans`; Debt Service Coverage Ratio =
`ebitda / annualDebtService`.

**Form** (`financial-highlights-modal.tsx`, restyled 2026-09-11) — a
narrow `<Dialog maxWidth="md">`, **one wide comparative
table** (rows = every metric, columns = the 5 periods), matching the Cash
Flow / Financial Statement report layout — dropped the old period-tab
selector and the separate "Derived from Financial Statement" preview
sidebar. **Every row in the table is plain display text** — Gross Sales,
Net Income, Current/Total Assets, Current/Total Liabilities, Equity,
Current Ratio, Debt-Equity Ratio, Acid Ratio, Days Inventory / Receivable
/ Payable, GPM, NPM, EBITDA, Revenue Over Total Loans, Debt Service
Coverage Ratio, Rating, Adjusted Rate — nothing in the table is editable.
A single **Remarks** rich-text field sits below the table (bound to
`financialHighlightsRemarks`, not per-period) — the **only** editable
control in this screen. Footer button reads "Save Record" (remarks
persists on keystroke like every other field in this app; the button is
the same "done for now" marker convention).

**Report** (`financial-highlights-report.tsx`, restyled 2026-09-11) — the
full wide metrics table (rows = every metric, columns = the 5 periods),
read-only, in a rounded `1px #EBEDF3` / `13px`-radius bordered frame
(previously bare `overflowX: auto`). **Gross Sales** and **Net Income**
now have a **% Sale** sub-column (÷ that period's Gross Sales), matching
the Financial Statement Report's `% of Sales` treatment. Header carries a
disabled download icon placeholder (`solar:file-download-bold`, "PDF
export coming soon"). Footer is now two bordered **Prepared by** /
**Noted by** cards (Prepared by: `application.assignedOfficer` + `Credit
Officer · {timestamp}`; Noted by: `—` / `Pending review`) — replacing the
single centered "Prepared by · {timestamp}" line, matching the Cash Flow
/ Financial Statement reports' footer.

### Financial Evaluation Overview (sub-tool 4)

Added 2026-12-10, from the NEXUS Financial Evaluation v2 form. The credit
analyst's 5C write-up, laid out like that form: the NEXUS sections in
order, with unnumbered titles. The report has no separate header table — the
Snapshot carries Borrower, Facility, Applied Amount and Purpose. No detail
appears twice: Risk Classification sits only in the dashboard, and the
recommended amount and tenor only in the Decision.

**Files** (`src/sections/admin/financial-overview/`):
- `financial-overview-types.ts`: the stored inputs.
- `financial-overview-state.ts`: labels, create / hydrate / sample, and the
  auto values.
- `financial-overview-nexus.ts`: the system's own assessment (NEXUS).
- `use-financial-overview.ts`: reads everything once for the form and the
  report.
- `financial-overview-document.tsx`: the read-only report, using docs/225's
  report layout (G21 pill headers, G26 / FieldTable, G19 group labels, G29
  AiReviewBox for NEXUS validation, G27 sign-off). It also exports the
  read-only tables the form reuses.
- `financial-overview-modal.tsx` (Manage): built like the Financial
  Statement form on this page.
  - Sticky header, then section cards (Overview Details fact chips, then the sections; no numbers in the titles).
  - Each card: the system's read-only tables, then the analyst's inputs —
    outlined fields three per row.
  - AdminDataGrid for the Bank Summary: Credits and ADB tinted, Debits as
    inputs.
  - AdminFormTable for the Capital and Conditions checklists. Documents
    verified in Requirement Checklist show a Verified badge.
  - RichTextField for each Credit Assessment and the Rationale.
  - Close and Submit for Approval at the **bottom**.
- `financial-overview-report.tsx`: View, and inline on Report Approvals.
- **Sign-off** (section 9 / the report's sign-off) appears only once the
  overview is endorsed, i.e. submitted for approval.

**State.** `review.financialEvaluationOverview` holds only what the analyst
decides. Earlier records hydrate cleanly; old keys are dropped, and old
Bank Summary rows keep only their debits.

**Editable vs display-only (2026-12-10).**

| Editable (the analyst's judgment, or no other source) | Display-only (auto or NEXUS) |
|---|---|
| Approval Routing, Overall Disposition | Header, Weighted Score, Risk Flag, NEXUS Assessment, Principal Basis, Risk Classification |
| Basis Used (capacity) | The whole Snapshot, including Structure (= the tenor) |
| Bank Summary **Debits** (the Bank Statement has none) | Character results; Bank Summary Month / Credits / ADB; Bank Analysis A; Constructed Cashflow; FS Highlights |
| Collateral Relationship; Appraisal Credit Conditions | Collateral details from the Appraisal Reports |
| Capital checklist (except documents already verified in Requirement Checklist) and remarks; Conditions checklist and remarks | Capital items verified in Requirement Checklist (locked as Complied) |
| A Credit Assessment per section | NEXUS System Validation; the sign-off |
| Recommendation, Rationale; Recommended Amount, Tenor / Structure, Interest Rate (start from an Auto value) | Primary / Secondary Repayment Source | The setter is
`setFinancialEvaluationOverview(update)` (functional). Hydrate merges stored
values over the blank record.

**Auto values.** Display-only. The exception is Recommended Amount, Tenor
and Interest Rate: these show their Auto value until the analyst types over
it.

| Where | Comes from |
|---|---|
| 1. Weighted Score | Credit Scoring factor scores: the submitted scorecard first, else computed live from the draft. Conditions = Business + Relationship + RAC. One note under the table says when the scores are preliminary or pending (not repeated per row). |
| 2. Snapshot | Application and Call Report (facility and purpose changes). The recommended amount and structure live only in the Decision section. |
| 3. Bureau checks (CMAP, NFIS/BAP, CIBI CRIF and Exposure, CIC, Loandex, PGFC Past Due) | The uploaded bureau report rows. |
| 3. Residence / Business Verification, Reputation | The Credit Scoring scorecard's selections. |
| 4. Bank Summary | Credits from Bank Statement deposits; ADB from daily balances, by month (P'000, latest 6 months). Debits are typed. |
| 4A. Bank Analysis | Gross income = average credits; total expenses = average debits; external amort = Cash Flow other loans; existing PGFC amort = PGFC exposure; proposed PGFC amort = Cash Flow amortization. Operating income, net income and DSCR are computed. |
| 4B. Constructed Cashflow | The Cash Flow Statement's Combined column, once saved. |
| 4C. FS Highlights | `deriveHighlightsRow` for the five periods. |
| 5. Collateral | The Appraisal Reports per property (real estate, chattel, machineries). |
| 6. ITR, Bank Certificate, Bank Authorization | The Requirement Checklist document status (verified = Complied). |
| 8. Amount, tenor, rate, risk classification, repayment sources | Cash Flow principal / term / rate (else the applied amount); scorecard classification; income source; first collateral. |

**NEXUS (the system's assessment, 2026-12-10).** The **NEXUS Assessment**
columns (section 1 per 5C, section 3 per check) and the **NEXUS System
Validation** (section 8) are written by the system, never typed or stored.
`financial-overview-nexus.ts` uses deterministic rules, with no external
service. Each read has a status (clear / deviation / pending), shown as a
green / amber / grey dot.
- **Bureau checks:** no report → pending. Cases, adverse NFIS history,
  overdue amounts and PGFC past due → deviation. Otherwise clear. CIBI
  Exposure states the outstanding as a share of the recommended amount.
- **Verification and reputation:** a negative, pending or material result is
  a deviation.
- **Character (5C):** lists the deviations, else the pending checks, else
  clean.
- **Capacity:** the DSCR, using the Credit Scoring scorecard's bands.
  ≥ 1.25x is adequate, 1.00–1.24x is thin, < 1.00x is a deficit. Adds the
  Cash Flow debt service ratio.
- **Capital:** lists the requirements not complied with.
- **Collateral:** a deviation when the recommended amount is above the max
  loanable value, or a title has an annotation / lien. Otherwise it gives the
  appraised value and the LTV.
- **Conditions:** lists the controls not yet in place.
- **Validation:** Key Risks = every deviation; Mitigating Factors = every
  clear dimension.
- **Risk Flag (per 5C):**
  - clear → Standard Risk
  - deviation → Elevated Risk – Policy Deviation – Endorsable
  - pending → none yet
  - Red Flag: a Credit Scoring hard stop (Character), or DSCR below 1.00x
    (Capacity)
- **Principal Basis (per 5C):** the data the read rests on. Character: the
  bureau reports uploaded plus CI verification. Capacity: the ticked Basis
  Used, else what is available. Capital: Requirement Checklist with the
  complied count. Collateral: the Appraisal Report titles. Conditions: the
  controls in place.
- **Risk Classification:** the Credit Scoring classification, else the worst
  5C flag.

**Approval.** Approved like the other reports: part `'overview'` in
`financialReportApprovals`, with Submit for Approval on the row and in the
form. It is filled in once anything is typed or ticked. Editing an overview
that is For Approval or Approved resets it. Section 9's sign-off is the
Credit Analyst and Reviewed by (Head), the Report Approvals approver.

**Sample.** Fill with Sample Data fills the analyst's fields only (routing,
disposition, Basis Used, debits, collateral notes, checklists, Credit
Assessments, recommendation, rationale) and
leaves the auto fields blank so the auto values show.

### Cross-tool reads

- Financial Highlights derives ~12 of its rows from `FinancialStatement`;
  cells with no source data show `0` / `—` (never NaN).
- Bank Loan DSCR reads `FinancialHighlights['2025'].ebitda` with a Financial
  Statement fallback.
- No writes across tools; no effect hooks — all render-time computation.

### Pure computation — `financial-summary-calcs.ts`

`parseNum` (tolerant), `safeDiv` (null on ÷0), `computeIncomeStatement`,
`computeBalanceSheet`, `computeRatios`, `computeGrowth`, `computePctOfSales`,
`computeBankLoanTotals`, `computeDscr`, `deriveHighlightsRow`, and the
formatters `fRatio` (`0.00` / `—`), `fPct` (`15.00%` / `—`), `fDays`.

## Bank Statement

A card (`BankStatementCard` in `bank-statement-card.tsx`) where the officer
records each of the applicant's bank statements. Same `adminCardSx` +
`CollapsibleSection` shell as the Cash Flow Statement card, defaults
expanded, with a count badge next to the title once ≥1 statement exists.

**Purpose / rationale.** Replaces a legacy source-system flow (add a bare
bank name on a card → click an edit pencil → navigate to a *separate full
page* to enter Depository Bank / Account Name / Account Number / Month Range
plus Deposit and Daily Balance rows via a "type into a staging row, click +
to commit" pattern → repeat per bank). The two fixed problems: the
separate-page round trip, and the two-step "name first, then edit" add.

**Card layout.** A primary **Add bank statement** button + one row per
statement:
- Left: a `#EEF1FB` rounded avatar showing the bank's first 3 letters
  (generic card icon when the bank name is blank), the bank name, and a
  muted line `Acct ••••{last 4 digits} · {monthFrom}–{monthTo}` (each piece
  omitted when unset; reads "Details not entered yet" when the row has no
  account number/name and no deposit/balance rows).
- Right: summary chips — `{n} deposits · {₱ total}` and `{n} balances` — or
  a single dashed **Empty** chip when nothing's entered; then an edit
  `IconButton` and a delete `IconButton` (`#E23E3E`).
- Clicking the row body also opens the modal.
- Delete opens a `ConfirmDialog` ("Remove this bank statement?").
- Empty state: a dashed-border "No bank statements added yet." box.

**Add / edit modal** (`BankStatementModal` in `bank-statement-modal.tsx`)
— a centered `<Dialog fullWidth maxWidth="md" scroll="paper">` with
`DialogTitle` / `DialogContent` / `DialogActions`, the same convention as
`CreditCheckingResultModal` and the "Full application" modal. **Add bank
statement** and a row's edit icon both open it — no separate route.
Sections:
1. **Upload** (added 2026-10-21) — a single bordered row (`#F9FAFC` /
   `#EEF0F5`, `11px` radius) at the top of the dialog, laid out identically
   to CI Report's own transcript-upload row
   (`ci-report-card.tsx`'s "Upload transcript" — see
   `docs/100-credit-investigation.md`): a leading icon, the filename (or
   "No bank statement uploaded") + an "Uploaded {date}" sub-line once one
   exists, an outlined **Upload bank statement** / **Replace statement**
   button, and a red text-only **Remove** button shown only once a file
   exists. Reused the exact same row component shape rather than
   designing a new upload UI, per feedback that the first attempt (a
   multi-file list with its own per-file delete icons) wasn't cohesive
   with the rest of the design system.
   - **Auto-fill.** Uploading a file (`uploadBankStatementFile`) simulates
     an extraction: if the statement's own fields (Depository Bank,
     Account Name, Account Number, Month Range, Deposits, Daily Balances)
     are still completely blank, they're filled in with the same
     deterministic sample values "Fill with Sample Data" uses
     (`sampleBankStatementFields()`, shared by both so they can never
     drift apart) — not a real OCR/parse, consistent with every other
     "AI" feature in this app. It never overwrites fields the officer
     already typed in by hand. Only the filename + upload timestamp are
     stored (`statementFileName` / `statementUploadedAt`) — no file data
     is kept and there is no "View" action, matching the transcript
     upload's own scope exactly. **Remove** (`removeBankStatementFile`)
     clears only the filename/timestamp — it does not revert the
     auto-filled fields, the same ruling CI Report's own
     `handleRemoveTranscript` makes, since those are now just regular
     editable fields the officer may have built on.
2. **Account details** — **Depository Bank** is a `select` of the major
   Philippine banks (`PHILIPPINE_BANKS` in `bank-statement.ts`; a stored
   value not in the list still renders as its own option so it isn't
   blanked). **Account Name** and **Account Number** share one row
   (`xs=12 sm=6` each). **Month Range** (From / To) sits below as two
   `select` dropdowns (January–December, blank "Select…" first item).
3. **Deposits** — `SubsectionLabel` + outlined **Add deposit** button; each
   deposit is an *inline editable row* (Date `type="date"`, Amount
   ₱-`NumericFormat`, trailing ✕) appended empty and filled in place — the
   app's `CashFlowStatementCard` "Add Other Loan" pattern, no staging row.
   Right-aligned running `Total deposits: {₱}`.
4. **Account Daily Balance** — same pattern: **Add balance** button; each row
   = Period From (`date`), Period To (`date`), Balance (₱), ✕. Running
   `Average daily balance: {₱ | —}` (arithmetic mean of entered balances).

**Footer** (`DialogActions`) — a single **Done** button (`onClose`). Every
field already persists on change via the `useAdmin()` setters (app
convention — same as every other admin form), so there is no separate save.

**Delete-if-blank on close.** If the modal is closed while the statement is
*completely* blank (blank bank/account/months, no deposits, no balances) —
the common case of "Add bank statement" then immediate close — it calls
`removeBankStatement(id)` so no empty ghost row is left. Editing an existing
populated statement never auto-deletes.

**State** — `review.bankStatements: BankStatement[]` (`admin-context.tsx`),
a new top-level `ApplicationReview` slot, seeded `[]` by
`createInitialReview()` and array-merged in `readStoredState()`
(`Array.isArray(...) ? ... : []`, same as the bureau file arrays). Shape:
`BankStatement { id, statementFileName: string | null, statementUploadedAt:
string | null, depositoryBank, accountName, accountNumber, monthFrom,
monthTo, deposits: BankStatementDeposit[], dailyBalances:
BankStatementDailyBalance[] }`; `deposits` rows are `{ id, date, amount }`,
`dailyBalances` rows `{ id, periodFrom, periodTo, balance }`. All
amounts/balances are free-text strings (blank/non-numeric → 0 for
arithmetic). `statementFileName`/`statementUploadedAt` are backfilled to
`null` in `readStoredState()` for a session saved before they existed.

**Setters** (`useAdmin()`) — `addBankStatement(id)` (the **card** generates
the id via `crypto.randomUUID()` and passes it in, then opens the modal on
that id — keeps setters side-effect-only), `updateBankStatement(id, data)`
(header fields only), `removeBankStatement(id)`, the nested
`add/update/removeBankStatementDeposit` /
`add/update/removeBankStatementDailyBalance`, and
`uploadBankStatementFile(id, fileName)` / `removeBankStatementFile(id)` (the
Upload row — see "Add / edit modal" above). The nested mutations all route
through one private `updateOneBankStatement(review, id, updater)` helper
(mirrors `updateBureauFiles` from the bureau-reports work).

### Fill with Sample Data (whole page)

Two dev/QA setters — `fillFinancialEvaluationSample()` /
`clearFinancialEvaluationSample()` — back the Financial Evaluation page's
**Fill with Sample Data** / **Remove Sample Data** floating-settings action
(toggled by `review.bankStatements.length > 0 || cashFlowStatement.savedAt`).
Fill seeds **every** workspace still on the page in one shot: one bank
statement (BDO, 6 deposits, 3 balance rows), the Cash Flow Statement
(income/expense figures + one Other Loan + a proposed-loan block, `savedAt`
stamped), the Financial Statement (all 5 periods — growing 2023→2025
actuals, a half-year Interim, a Projected), Bank Loans (2 bank rows + 1
PGFC row + the PGFC proposed loan), and Financial Highlights (per-period
days ratios, EBITDA, total loans, debt service, rating). Remove resets each
of those to its empty factory default. (It no longer seeds/clears
Additional Financial Files — see "Additional Financial Files (removed)"
below.)

**Computation** (`bank-statement.ts`, pure, nothing stored) —
`computeTotalDeposits(deposits)` = Σ amounts; `computeAvgDailyBalance(balances)`
= mean of balances, `null` when there are none (rendered `—`);
`formatMonthRange(from, to)` → `"{from}–{to}"`, or just the one set side, or
`""`. `parseNumber` tolerates blanks/commas/garbage → 0.

**Not a decision gate.** Bank statements are supporting evidence; the
"Endorse to Credit Scoring" / "Disapprove" buttons stay always-clickable,
consistent with Initial Credit Checking's Bureau Reports.

## Cash Flow Statement

An editable **Combined / Borrower Only** two-column form computing Total
Income, Total Expenses, Income Available for Debt Service, Monthly
Amortization, Net Income, and Debt Service Ratio for the proposed loan —
spec'd from a reference screen from a different system, then adapted to this
app's own visual language (₱-prefixed `NumericFormat` inputs, `TONE_COLORS`).

**Manage form layout** (`maxWidth="md"` dialog). The whole form is **one
`<table>`** (`CfsFormTable`) in a single light-bordered panel. There is no
separate table head — each of the four sections (Source of Income, Less
Expenses, Other Loans, Proposed Amount) opens with a `SectionRow`: a
`#F1F3F8` tinted band (same tone as a total row) carrying the section name
on the left **and** the "COMBINED" / "BORROWER ONLY" column labels on the
right. The sections are **not** separate cards. Editable lines are `InputRow` (`kind: 'currency' |
'percent' | 'integer'`, light `#FAFBFD` zebra) — one label cell + two
input cells; computed lines are `ValueRow` with three tones: `subtotal`
(plain row), `total` (bold, `#F9FAFC` row — Total Income / Total Expenses
/ Income Available / Total of Other Loans / Net Income), and `headline`
(bold, `#EEF1FE` row, value in `#3448B0` — Debt Service Ratio). Monthly
Amortization is a `DisabledCurrencyRow` (two disabled `₱` cells). The
table has just three columns (label + two value columns, `tableLayout:
fixed` so the value columns stay 180px and the label column absorbs the
slack — no empty gutter on the right). In the Other Loans section each
loan row's remove-`×` sits inline at the end of the Lender cell; below the
rows is a status row with the count ("No other loans recorded." / "N
other loans recorded.") on the left and the "Add Other Loan" button on
the right. The table scrolls horizontally on narrow screens (same as the
read-only Report). No full-bleed navy banner, no bare `<Divider />`
separators.

`cash-flow-statement-card.tsx` exports three components:
- `CashFlowStatementCard` — an expandable card (`adminCardSx` +
  `CollapsibleSection` "Cash Flow Statement", `subtitle` under the title,
  "Saved" badge once `savedAt` is set). Its original bordered work row stays
  in the section body with the **Manage** and **View report** buttons.
  Card-local `mode: 'manage' | 'view' | null` drives the two modals.
- `CashFlowStatementModal` — the full data-entry form
  (`<Dialog maxWidth="lg" scroll="paper">`). It opens with a read-only
  **`FactChip` strip** (Borrower's Name / Amount of Loan — same bordered
  `#FAFBFD` strip the Report uses), then the **Computation Type** dropdown
  on the row below it. Its `DialogActions` carry a **Save Record** button
  (stamps `savedAt`) and a **Done** close.
- `CashFlowStatementReport` — a read-only `<Dialog maxWidth="md">` that
  **reuses the Cash Flow form's own layout components** rather than a
  separate table style: a **`FactChip` strip** (the horizontal
  label-over-value cells from `application-details-card.tsx` — `#EEF0F5`
  border, `#FAFBFD` fill, per-cell dividers) for Borrower's Name / Amount
  of Loan / Computation Type, then `SubsectionLabel` +
  `ColumnHeaders` + `SubtotalRow` / `TotalRow` (label + two info-tone
  `StatusBadge` pills) separated by `<Divider />`, exactly as the Manage
  form renders its results. The results table sits in a rounded
  `1px #EBEDF3` / `13px`-radius `overflowX:auto` frame, matching the Manage
  form's `CfsFormTable`. Sections: Source of Income → Total Income; Less Expenses →
  Sub-total, Add: Adjusted Expense (with the entered %s), Total Expenses,
  Income Available for Debt Service; Other Loans → Total of Other Loans,
  PGFC Loan – Principal & Interest (proposed monthly amortization
  annualised), Total Loans; then Net Income, Debt Service Ratio, and
  Percentage of Net Income Over Gross. The footer is two bordered
  `12px`-radius cards side by side — **Prepared by** (the
  `application.assignedOfficer`, then `Credit Officer · {timestamp}`) and
  **Noted by** (`—`, `Pending review`) — matching the Initial Credit
  Checking Result modal's Prepared-by card. Blank inputs render as `—`;
  computed totals show `₱0.00`. Its header carries a **disabled download
  icon** (`solar:file-download-bold`, "PDF export coming soon" tooltip) —
  the same placeholder the Initial Credit Checking Result modal uses;
  there is no real file export in this prototype.

**State** — `review.cashFlowStatement: CashFlowStatement` (`admin-context.tsx`),
a new top-level `ApplicationReview` slot alongside `creditInvestigation`/
`appraisal`, seeded by `createInitialCashFlowStatement()`. Every raw input is
a free-text string field (`fixedIncomeCombined`, `fixedIncomeBorrowerOnly`,
etc. — one pair per Combined/Borrower Only row), persisted via
`setCashFlowStatement(data)` on every keystroke, same pattern as every other
admin form in this app. `otherLoans: CashFlowOtherLoan[]` (`{ id, lender,
monthlyAmortizationCombined, monthlyAmortizationBorrowerOnly }`) is a
separate array, mutated via `addCashFlowOtherLoan()` /
`removeCashFlowOtherLoan(id)` / `updateCashFlowOtherLoan(id, data)`.
`savedAt: string | null` is stamped only by the "Save Record" button — there
is no separate draft/saved split, since every field already persists on
every keystroke; the button exists to give the officer an explicit
"I'm done for now" moment, and its presence renders a "Saved" `StatusBadge`
in the card header once set.

**Computation** (`cash-flow-statement.ts`, pure functions, nothing stored) —
run independently per column:
- `Total Income` = Fixed + Variable + Other Income − Less: Deductions.
- `Sub-total` = Fixed + Utilities + Transport + Other + Miscellaneous Expenses;
  `Adjusted Expense Amount` = Sub-total × (Adjusted Expense Percent ÷ 100);
  `Total Expenses` = Sub-total + Adjusted Expense Amount.
- `Income Available for Debt Service` = Total Income − Total Expenses.
- `Total of Other Loans` = sum of `otherLoans[]`'s monthly amortization for
  that column.
- `Monthly Amortization`, per **Computation Type** (`computationType:
  'add-on' | 'diminishing'`, a dropdown on the card — "Add On" is the
  default):
  - **Diminishing** (declining-balance): `M = P × r(1+r)^n / ((1+r)^n − 1)`,
    `r` = monthly rate = annual Interest Rate ÷ 100 ÷ 12, `n` = Term in
    months (`computeDiminishingAmortization`).
  - **Add-On**: `M = (P + P × (annualRate/100) × (term/12)) / term` — total
    interest added to principal up front, divided evenly, no compounding
    (`computeAddOnAmortization`).
  - Returns `null` (rendered as `—`, never `∞`/`NaN`) when Principal/Interest
    Rate/Term aren't all present as valid positive numbers.
  - Interest Rate is **annual**; Term is in **months** (confirmed against the
    reference design — the reference itself didn't label the unit).
- `Principal & Interest` mirrors `Monthly Amortization` (single loan, no
  separate breakdown at this level).
- `Net Income` = Income Available for Debt Service − Total of Other Loans −
  Monthly Amortization (`0` when amortization is `null`).
- `Debt Service Ratio` = (Monthly Amortization + Total of Other Loans) ÷
  Income Available for Debt Service × 100. `null` (rendered `—`) when there's
  no amortization yet, or Income Available for Debt Service is zero/negative
  — a ratio against non-positive income isn't a meaningful percentage.

**Borrower's Name**/**Amount of Loan** at the top of the card are read-only,
sourced from `signUpData`/`application.financialInfo.desiredLoanAmount` (the
`RegistrationState` from the loan application itself) — not part of
`CashFlowStatement`'s own stored state.

## Additional Financial Files (removed)

**Removed from this page 2026-10-21** — the `AdditionalFinancialFilesCard`
(`additional-financial-files-card.tsx`) is no longer rendered on Financial
Evaluation; see this file's own History entry for why. The card component,
its `review.additionalFinancialFiles: AdditionalFinancialFile[]` state slot
(`{ id, fileName, fileData, remarks, uploadedAt }`), and its setters
(`addAdditionalFinancialFiles(files)`, `updateAdditionalFinancialFile(id, {
remarks })`, `removeAdditionalFinancialFile(id)`) all still exist in
`admin-context.tsx` and `additional-financial-files-card.tsx` — only the
page-level usage was removed, so the underlying feature can be re-added
without rebuilding it from scratch. The whole-page **Fill with Sample
Data** / **Remove Sample Data** actions no longer seed/clear this state
(previously seeded two sample files, `supplier-contract-2026.pdf` with a
remark and `warehouse-lease.pdf` without, both pointing at the bundled
`/assets/documents/sample-local-pdf.pdf`).

For reference, before removal this card was: free-form supporting-document
uploads beyond the fixed Document Checklist (supplier contracts, leases,
bank certifications, etc.), same `adminCardSx` + `CollapsibleSection` shell
as the other cards on this page, a `{count}` badge next to the title once
anything was uploaded, an **Upload files** button
(`<input multiple accept="image/*,.pdf">`) in the `headerAction` slot, one
bordered row per file (filename + upload timestamp, optional `Remarks: …`
line, an outlined **View** opening the data URL in a new tab, and a **⋮
menu** with **Add/Edit remarks** / **Delete file**). Data URLs only — no
parsing, no OCR. Informational — never gated the Endorse decision.

## Decision Gate

**Proceed → Credit Scoring, Disapprove → Reconsideration.**

Same shape as Credit Investigation's Proceed/Disapprove card
(`docs/100-credit-investigation.md`'s "Proceed / Disapprove decision"),
stored on `review.cashFlowStatement.decision`/`decisionReason`
(`CreditCheckDecision`, reused from `admin-context.tsx` — same type
`creditInvestigation.decision` uses) rather than a separate slot, since Cash
Flow Statement is currently the only content on this page a decision would
gate on:
- **Proceed** (labeled **"Endorse to Credit Scoring"** on the button, not
  the generic "Proceed" CI uses — Financial Evaluation only ever has one
  forward destination) sets `decision: 'approved'` and routes to
  `paths.admin.creditScoring(id)` — currently a "coming soon" stub page
  (`src/app/admin/applications/[id]/credit-scoring/page.tsx`), the same
  placeholder destination Appraisal's own Passed branch routes to.
- **Disapprove** opens a `ConfirmDialog` requiring a typed reason, then sets
  `decision: 'rejected'` + `decisionReason` and routes to
  `paths.admin.reconsideration(id)` — same destination every other
  disapprove path in this pipeline uses.

**Financial report approval gate (2026-10-28; supersedes the earlier
"informational only" rule).** Financial Statement, Financial Highlights,
Financial Evaluation Overview (since 2026-12-10) and Cash Flow Statement are
each approved separately in Request → Report
Approvals.

- **Endorse to Credit Scoring** is enabled only when **at least one of the
  three is filled in and every filled-in one is Approved**.
- Unfilled reports never block.
- The rule is `getFinancialEndorsementGate()` in
  `src/sections/admin/financial-report-approvals.ts`.
- The decision card (`AdminDecisionCard`) shows an `AdminNotice` explaining
  any block. It is a warning when none is filled ("A financial report is
  required") and info while some are awaiting approval (it names them).

**Each report row** (the Financial Statement and Financial Highlights rows
in Financial Summary, and the Cash Flow Statement card's row):

- **Status line** (`FinancialReportApprovalStatus`): a `StatusBadge`
  (Not Submitted / For Approval / Approved / Declined) plus a meta line —
  submitted date, "Approved by …", the decline reason, or "Needs approval
  once filled in."
- **Submit for Approval** (`FinancialReportSubmitButton`): shown only for a
  filled-in report that is Not Submitted or Declined.
- **Re-approval:** **Save Record** in each report's Manage modal resets
  that report to Not Submitted, so edited figures need a fresh approval.
  Edits are live, so the reset happens on Save Record.
- **Sample data:** Fill and Remove Sample Data reset every approval.
- **Bank Loans** is supporting input and is not approved.

Document Checklist, the AI review, Bank Statement, and Bank Loans remain
informational. Disapprove still needs only a typed reason.
> ⚠️ This changes the credit approval workflow. Confirm it reflects
> approved HHC/PGFC credit policy before presenting it as policy.

## Fabricated Claims — Real vs. Simulated

Consistent with the rest of this prototype (`docs/230-project-overview.md`'s
"no real backend" note):

- **Document Checklist** — a read-only mirror of `RequirementDoc` state
  collected on Requirement Checklist; this page never writes it.
- **AI review** — `buildCreditInvestigationSummary()` is a template-string
  computation over the checklist's own completeness, not a model inference.
  Because this page is read-only, the level can only ever be `'good'` or
  `'watch'`, never `'high'`.
- **Bank Statement upload** — stores only the filename + upload
  timestamp, no file data at all (same scope as CI Report's own
  transcript upload). "Auto-fill" on upload writes deterministic sample
  values into the statement's own fields when they're still blank; no
  file is ever parsed, OCR'd, or verified against anything.
- **Financial Summary sub-tools** — every report figure (income statement,
  balance sheet, ~15 ratios, growth, % of sales, DSCR, the Highlights table)
  is **pure client-side arithmetic** in `financial-summary-calcs.ts`,
  recomputed on render; nothing derived is stored. There is no XLS/PDF
  export (the legacy reports' export buttons are not reproduced).
- **Documented approximations** (this build has no source field for them;
  the legacy screens also show `0`): Quick Ratio = Current Ratio; Days'
  Receivable / Inventory / Payable = `0`; the DSCR engine uses an
  interest-only debt-service proxy with a percentage-scaled numerator.
  Depreciation and EBITDA **are** real — Depreciation is an entered Income
  Statement field.
- **Cash Flow Statement** — all figures are officer-typed; the results
  (Total Income, Total Expenses, Monthly Amortization, Net Income, Debt
  Service Ratio) are pure functions in `cash-flow-statement.ts`. `savedAt`
  is stamped by "Save Record" but every field already persists on keystroke.
- **"Fill with Sample Data"** — writes deterministic sample values directly
  into state; it does not simulate any workflow or backend call.
- All of the above is **local state persisted to `localStorage` only** — no
  backend, no API.

## Document metadata: `financial-evaluation-docs.ts`

`FINANCIAL_EVALUATION_DOC_META` is its own independent array (not filtered
out of a combined list) — see `docs/090-account-solicitation-requirement-checklist.md`'s "The
fixed document list" section for the full split rationale. This page imports
it directly rather than filtering `REQUIREMENT_DOC_META` by tab.

## Routing and queue wiring

- `paths.admin.financialEvaluation(id)` → `/admin/applications/${id}/financial-evaluation`
  (`src/routes/paths.ts`).
- `application-list-view.tsx`'s `STEP_TO_PATH` maps `financialEvaluation` to
  this path, and the live row's `isActionable` is unconditionally `true` for
  every step in the pipeline (this page's addition removed the last
  step-specific exception).
- `ReviewStep` (`admin-context.tsx`) and `STEP_TONE` (`admin-tokens.ts`)
  already included `financialEvaluation` before this page existed — it was
  scaffolded ahead of its workspace, the same pattern Credit Investigation
  went through.

## Non-Goals / Open Items

- **No fee/report flow** — Financial Evaluation has no fee concept of its
  own in this build. If it later needs one, that's a follow-up build
  mirroring Credit Investigation's CI Fee/CI Report sections.
- **Credit Scoring is a "coming soon" stub** — Endorsing here doesn't yet
  land on a real workspace, same as Appraisal's Passed branch.
- **Bank Statement data doesn't feed the Cash Flow Statement** — the two
  cards are independent for now. Rolling entered deposits/balances into the
  Cash Flow computation is a possible follow-up.
- **Financial Summary reports are on-screen only** — no XLS/PDF export, and
  the Quick Ratio / Days' ratios / DSCR approximations noted under
  "Fabricated Claims" would need real source fields (inventory / receivable
  / payable balances, a principal-due figure, a documented DSCR formula) to
  become exact.

## History

### 2026-11-04

- Bank Loans form revised: filter tabs removed (Bank Loans and PGFC Loan
  Balance are separate cards), loans are always-editable entry cards
  with the Add button below the list (system entry pattern), PGFC Proposed payments span the full width, and an
  auto-save footer with Save and close.

### 2026-10-28

- Bank Loans form rebuilt on the reference screen (see "Bank Loans"):
  filterable loan cards in four numbered groups, a draft Add loan / Edit
  editor, the PGFC Proposed Loan, and the Bank Loan Report inline.
- Financial Statement form rebuilt on the reference screen (see
  "Financial Statement"): periods 2024 · 2025 · 2026 · Interim ·
  Projected, 41 fixed Balance Sheet rows, ratios with Growth %, Computed
  Report, Remarks and Prepared By / Noted By, Submit for Approval in the
  sticky header.

### 2026-10-24

- **Financial Statement Manage's footer button renamed "Submit" →
  "Save Record"** — nothing is ever submitted to a backend (every field
  already persists on keystroke), so "Submit" was misleading; this app's
  own equivalent action elsewhere (Cash Flow Statement's footer button)
  is already labeled "Save Record", so this just matches the existing
  convention instead of inventing a different label for the same
  behavior (stamping `financialStatementDetails.submittedAt`). The local
  click-handler was renamed `handleSubmit` → `handleSaveRecord` to match.

### 2026-10-21 (later)

- **Added "Upload bank statement" to the Bank Statement add/edit modal**,
  which auto-fills the statement's fields on upload. `BankStatement`
  gained `statementFileName: string | null` / `statementUploadedAt:
  string | null` (filename + timestamp only, no file data — same scope
  as CI Report's own transcript upload). New setters
  `uploadBankStatementFile(id, fileName)` / `removeBankStatementFile(id)`
  in `admin-context.tsx`; uploading simulates an extraction by filling
  in Depository Bank / Account Name / Account Number / Month Range /
  Deposits / Daily Balances with the same deterministic sample values
  "Fill with Sample Data" uses (`sampleBankStatementFields()`, now
  shared by both so they can't drift apart) — but only when the
  statement's own fields are still completely blank; it never overwrites
  fields the officer already typed in. **First attempt** built a
  multi-file list with its own per-file delete icons, which didn't match
  the rest of the design system; **corrected** to reuse CI Report's own
  transcript-upload row layout exactly (`ci-report-card.tsx`'s "Upload
  transcript" — icon + filename/status + Upload/Replace + Remove, one
  bordered row) instead of inventing a new upload UI. `BankStatementRow`'s
  own "Empty" check (`bank-statement-card.tsx`) now also treats an
  uploaded-but-otherwise-blank statement as non-empty.

### 2026-10-21

- **Removed the Additional Financial Files card from the page** —
  `financial-evaluation-view.tsx` no longer imports or renders
  `AdditionalFinancialFilesCard`. The `sampleFilled` toggle and the
  `fillFinancialEvaluationSample()` / `clearFinancialEvaluationSample()`
  setters in `admin-context.tsx` no longer reference
  `additionalFinancialFiles` either, so "Fill with Sample Data" doesn't
  seed files nobody can see. The underlying card component, state slot,
  and setters are untouched (just unused from this page) — see
  "Additional Financial Files (removed)".
- **Financial Statement Manage no longer requires clicking "Manage" per
  period.** `financial-statement-modal.tsx`'s old two-level flow (a period
  list, each row opening into its own `income`/`balance`/`combined`
  staged sub-steps) was replaced with a single scrollable dialog showing
  all 5 periods inline as `CollapsibleSection`s (collapsed by default),
  each expanding to that period's full Income Statement + Balance Sheet
  together (`PeriodForm`), reusing the design system's existing
  collapsible-card pattern rather than inventing a new one. Each period's
  own **View** button (→ its single-period report) moved into the
  section's `headerAction`; the dialog's only footer button is now
  **Submit** (stamps `submittedAt`). `balanceSheetSaved` is no longer read
  by this UI — it only ever drove which step the old modal opened to.
- **Income Statement's 7 computed values moved into an infochip strip
  above the inputs**, instead of sitting in a second column beside them.
  `PeriodForm` now renders a `FactChip`-based strip (Net Sale, Gross
  Profit, Operating Income Before Other Income (Expenses), Operating
  Income, Net Income Before Tax, Net Income After Tax, EBITDA) matching
  the Applicant Name / Amount Applied strip already at the top of the
  dialog, then the 7 editable ₱ inputs below it in a plain 2-column
  grid. The now-unused `ComputedField` component was removed from
  `financial-statement-modal.tsx`. **Later the same day**, both strips'
  `FactChip` was rebuilt to match Credit Investigation's own
  `CommercialInfoChips` grid exactly (box-shadow dividers, `FactChipRow`
  segments) rather than the flexbox approximation this entry originally
  described — see the "Form" section above for the current
  implementation.
- **Still the same day**, the Applicant Name / Amount Applied strip was
  reverted back to its original flexbox `FactChip` (renamed `InfoChip1`)
  — only the Income Statement computed-values strip keeps the grid-based
  chip, renamed `InfoChip2`/`InfoChip2Row` to avoid name-colliding with
  `InfoChip1` in the same file. `InfoChip2`'s two rows were changed from
  a 4-col + 3-col split to two 4-col rows (the last cell of row 2 is a
  blank filler), so column widths — and their dividers — line up
  vertically between rows; the mismatched 4-vs-3 column widths had been
  the "ayusin yung lines" issue. The **"Income Statement"** / **"Balance
  Sheet"** section banners (`sectionBannerSx`) were also restyled from a
  solid navy bar to the same light-blue pill
  (`credit-checking-result-modal.tsx`'s `NumberedSectionHeader` style)
  the Initial Credit Checking Result page uses for its own section
  headers.
- **Still the same day**, fixed a second misalignment in `InfoChip2`:
  the long label "Op. Income Before Other Inc. (Exp.)" wraps to 2 lines
  while every other label in its row fits on 1, so that cell's value
  rendered lower than its row-mates'. `InfoChip2`'s label now reserves a
  fixed `minHeight` (2 lines' worth), so every cell's value starts at
  the same vertical position regardless of whether its own label wraps.
- **Still the same day**, replaced the fixed 4-column-with-filler-cell
  layout with the actual adaptive pattern Credit Investigation's
  `CommercialInfoChips` uses: a single `cols={3}` `FactChipRow`, with the
  one long-labeled cell ("Op. Income Before Other Inc. (Exp.)") marked
  `wide` and placed first so it takes its own full row, then the
  remaining 6 short values pack into two clean 3-column rows — the grid
  now adapts to content instead of using a fixed column count with a
  blank filler. Also removed a doubled top padding above the "Income
  Statement" banner: `CollapsibleSection` already wraps its `children` in
  `pt: 2.5`, and `financial-statement-modal.tsx` was wrapping
  `PeriodForm` in a second `pt: 2.5` Box — removed the redundant one.
- **Still the same day**, fixed the `InfoChip2`/`InfoChip2Row` `edge`
  props themselves, which had the right/bottom-divider logic backwards —
  `edge.right: true` means "this cell sits on the strip's own outer right
  edge, skip its divider" (per `InfoChip2`'s own shadow logic), but the
  middle cells (Net Sale, Gross Profit, Net Income Before Tax, Net Income
  After Tax) had been marked `edge.right: true`, which suppressed their
  dividers instead of the true last-column cells (Operating Income,
  EBITDA). The result was a strip with no vertical dividers between
  cells at all — matching neither Credit Investigation's own rendering
  nor the intent. Corrected so only the real outer-edge cells (the last
  column of each row, and the `wide` cell which has nothing to its right)
  suppress their divider; every other cell keeps its right-hand line,
  same as Credit Investigation's `CommercialInfoChips`.
- **Still the same day**, removed the per-cell label `minHeight`
  reservation added earlier — since the long-labeled `wide` cell now
  always sits alone on its own full-width row, nothing shares a row with
  it anymore, so the 2-line reservation was just adding uneven, unused
  vertical padding to every short-labeled cell. `InfoChip2` is now
  byte-for-byte identical to Credit Investigation's own `FactChip`
  again. Also moved the `wide` "Op. Income Before Other Inc. (Exp.)"
  cell from the **first** row to the **last** row — the 6 short values
  (Net Sale, Gross Profit, Operating Income, Net Income Before Tax, Net
  Income After Tax, EBITDA) now pack into the first two 3-column rows,
  with the long-labeled cell's own full-width row at the bottom.
- **Still the same day**, the Balance Sheet line-item remove button's
  "×" icon changed from `TONE_COLORS.error.solid` (a bright red,
  reads as more alarming than a plain "remove a draft row" action
  warrants) to a muted `#8891A6` gray, matching the app's other inline
  icon-only controls.

- Added the **Bank Statement card** — multi-statement entry in a centered
  modal (Depository Bank dropdown of PH banks, account name/number, month
  range, inline-editable Deposit and Daily Balance rows).
- Added the **Financial Summary card** and its three sub-tools end-to-end
  (Financial Statement, Bank Loans, Financial Highlights) — a Manage
  data-entry modal + a View on-screen report each. Later removed the card's
  per-row status pill and Remarks (the card holds no state of its own).
- Reworked the **Cash Flow Statement** card to the same Manage / View-report
  pattern (`CashFlowStatementModal` + `CashFlowStatementReport`).
- Added a real `depreciation` field to the Financial Statement so EBITDA and
  the Bank Loan report's Depreciation row are computed, not approximated.
- Added the **Additional Financial Files card** (free-form supporting-doc
  uploads beyond the checklist) and reordered the page cards to Financial
  Summary → Cash Flow Statement → Bank Statement → Additional Financial
  Files.
- Extended the **Fill with Sample Data** page action to seed every workspace
  on the page at once.

### Later

- Normalized the four Financial Evaluation card headers to the design-system
  `CollapsibleSection` contract: the primary action (Manage / View report,
  Add bank statement, Upload files) moved into `headerAction` at the header
  row's trailing edge, and each card's description moved into the new
  `subtitle` prop — rendered under the title, part of the header, visible
  when collapsed — instead of being a line in the body / a nested titled
  box. The Cash Flow Statement card keeps its original expandable bordered
  work row; only its description moves to the header subtitle.
- **Fill with Sample Data** now also seeds two **Additional Financial Files**
  (and clears them on Remove); the `sampleFilled` toggle checks
  `additionalFinancialFiles.length` too.
