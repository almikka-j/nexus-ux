# Financial Report Approval (Request → Report Approvals)

> **Maintenance rule:** update this file whenever
> `financial-report-approval-view.tsx`, `financial-report-approvals.ts`,
> `financial-report-approval-line.tsx`, or the financial report rows in
> `report-approvals-view.tsx` change. Companion to
> `docs/120-financial-evaluation.md` (where reports are filled in and
> submitted, and where the endorsement gate lives) and
> `docs/165-request-report-approvals.md` (the list).

## What this is

Financial Evaluation's four financial reports are each approved
separately: **Financial Statement**, **Financial Highlights**, **Financial
Evaluation Overview** (added 2026-12-10), and **Cash Flow Statement**. Added
2026-10-28.

- **On Financial Evaluation:** the officer fills a report in and clicks
  **Submit for Approval** on its row. The report becomes *For Approval*.
- **In Request → Report Approvals:** every part always has its own row.
  The Type pill is **"Financial Report"** and Details names the part.
- **Endorsement:** Financial Evaluation's **Endorse to Credit Scoring**
  unlocks only when at least one report is filled in and every filled-in
  report is **Approved**.

## State

`review.financialReportApprovals: Record<FinancialReportPart,
FinancialReportApproval>` in `AdminContext`, where the parts are
`'financial-statement' | 'financial-highlights' | 'overview' | 'cash-flow'`. Each entry
holds `status`, `submittedAt`, `decidedAt`, `decidedBy`, and
`declineReason`.

| Action | Effect |
|---|---|
| `submitFinancialReportForApproval(part)` | → *For Approval*, stamps `submittedAt`, clears any earlier decision |
| `approveFinancialReport(part, approverName)` | *For Approval* → *Approved* |
| `declineFinancialReport(part, reason)` | *For Approval* → *Declined*, with the reason |
| `resetFinancialReportApproval(part)` | → *Not Submitted*. Called by each report's **Save Record**, so edited figures need re-approval. |

- **Old sessions** hydrate to all *Not Submitted*
  (`hydrateFinancialReportApprovals`).
- **Sample data:** Fill and Remove Sample Data reset every approval.
- **Report Approvals sample (2026-12-10):** the list and the detail page
  fill in and submit every financial report. A session whose Financial
  Evaluation Overview is still blank (from before it existed) gets the
  overview sample first (`fill-financial-overview`). So its row opens
  *For Approval*, with the report inline and Approve / Decline.
- **"Filled in":**
  - Financial Statement and Financial Highlights: any non-empty value in
    any period (fixed Balance Sheet row values included).
  - Cash Flow Statement: `savedAt !== null`.
  - Financial Evaluation Overview: any typed text or ticked box (auto values
    alone don't count).

## The detail page

`/admin/report-approvals/financial-report?part=…`, rendered by
`FinancialReportApprovalView`. An unknown `part` falls back to Financial
Statement.

The page is `Container maxWidth="xl"` (widened from `md` on 2026-11-04) so
the multi-period reports show without squeezing; every other approval
detail page stays `md`. Since 2026-12-10 every part is full width on the page margins
(`maxWidth={false}`, `px: { xs: 2, md: 5 }`), aligned with the Report
Approvals list it opens from.

1. **Back to Report Approvals.**
2. **Header card:**
   - applicant name (`cardTitle`) and "App No. · email" (`denseSubtitle`)
   - a status `StatusBadge`
   - an `AdminFactChipRow`: Report · Requested By (assigned officer) ·
     Submitted On · Status
3. **Report card:** the part's report rendered inline:
   - `FinancialStatementReportContent`
   - `FinancialHighlightsReportContent`
   - `CashFlowStatementReportContent`

   These are the same bodies the Financial Evaluation **View** dialogs
   show, now rendered via an `inline` prop.
4. **Your Decision:** an `AdminDecisionCard`.
   - **Pending:** **Approve** (records the simulated approver "Jaime
     Reyes") and **Decline** (a `ConfirmDialog` that requires a typed
     reason).
   - **Otherwise:** a resolved message (approved by / declined reason /
     not submitted yet).

## Fabricated Claims — Real vs. Simulated

- **No real approver login:** approvals are recorded as "Jaime Reyes", the
  same simulated approver as Call Report approval.
- **Storage:** all state lives in `localStorage` (`review`).
- **Governance:** the endorsement gate changes the credit approval
  workflow. Confirm it reflects approved HHC/PGFC credit policy before
  presenting it as policy.
