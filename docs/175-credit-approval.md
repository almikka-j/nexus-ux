# Credit Approval (Application → Credit Approval)

> **Maintenance rule:** update this file whenever anything under
> `src/sections/admin/credit-approval/` or the `creditApproval` review step
> changes. Companion to `docs/080-account-solicitation-call-report.md` (the
> Call Report — our KYC report — supplies the KYC fields),
> `docs/superpowers/specs/2026-10-27-credit-scoring-design.md` (the submitted
> scorecard supplies score, risk, LTV and pricing), and
> `docs/225-admin-design-system.md` (G21 and the shared cards used here).
> Plan: `docs/superpowers/plans/2026-11-05-credit-approval.md`.

## What this is

The **NEXUS Integrated Credit Approval Report** (source: the user-supplied
"NEXUS CREDIT APPROVAL REPORTS Vr 1" PDF), the last step in the Application
section.

- **Nav:** Application → **Credit Approval**, after Credit Scoring.
- **List:** the shared `ApplicationListView` at
  `paths.admin.applicationsByStep('creditApproval')`. The live application is
  always the top row; like the other later steps there are no sample rows.
- **Page:** `paths.admin.creditApproval(id)` →
  `/admin/applications/[id]/credit-approval` (`CreditApprovalView`,
  `Container lg`, `ApplicationReviewHeader` with `reviewStep="creditApproval"`).

## Page layout

Same shape as the other process pages (Financial Evaluation, Credit
Scoring):

1. `ApplicationReviewHeader` (step label = the decision once made).
2. `ApplicationDetailsCard` (collapsible, officer notes "Credit Approval").
3. **Credit Approval Report** card (`adminCardSx`) — the report itself in
   the PDF's order (`CreditApprovalReportContent`), no separate document
   title. Sections use `AdminNumberedSectionHeader` (G21) and
   `FieldTable` / `FieldTableRow`. While the report is open, the officer's
   parts are **fill-in fields right inside each section** (form-field
   pattern, `credit-approval-fields.tsx`; auto-saved). Once decided they
   read back as table values.
4. **Preview Credit Approval** (`AdminPreviewCard`) → `CreditApprovalPreviewDialog`
   (Call Report preview shell, `md`): the read-only report, with an
   open-in-new-tab button to the report page.
5. **Submit for Review** (`AdminDecisionCard`): needs Account Officer
   Justification, Risk Classification and Required Approval Authority.
   Submitting freezes the report and locks the page ("awaiting the decision
   in Report Approvals"). The decision is **not** made on this page.

Fill-in fields (I–V only): DOSRI and Loan Cycle (under the header table);
Credit Strengths, RAC, Product & Credit Policy, Regulatory / AML-KYC,
Policy Deviation Reference, Risk Classification + basis (IV); Credit
Conditions, Legal Documents, Other Pre-Release Conditions (V). Sections
**VI and VII are not on the form** — they only appear in the read-only
report (preview, report page, Report Approvals):

- **VI. Account Officer Recommendation** appears once the officer has
  justified proceeding: Negative Findings + Account Officer Justification.
- **VII. Final Credit Approval Facility**: Required Approval Authority,
  Decision + Remarks, sign-off.

**Submit for Review** holds Required Approval Authority (SMT / CRECOM /
EXECOM). When the report has **negative findings** (a declined step, DSCR
below 1.00x, delayed payment history, Elevated / High overall risk, or a
PEP — `report.negativeFindings`) they are listed in the card, and Submit
opens a dialog that requires the officer's justification; it is saved with
the submission (`submitCreditApprovalDraft(..., justification)`). A clean
report submits straight away with no justification.

(History, 2026-11-05: the first build put inputs in loose cards; the
second used a Manage modal and a "NEXUS Integrated Credit Approval Report"
title block — both replaced by the in-place fields above.)

| Report part | Content |
|---|---|
| Header | Application No., Date, Loan Product, Sub-Loan Facility, Facility Type, Loan Cycle, Account Name, Contact No., Address, Nature of Work, DOSRI, PEP |
| I. Credit Facility Summary | Loan Purpose, Loan Type, Final Recommended Amount, Interest Rate, Loan Term, Mode of Payments (`Post Dated Check`, fixed) |
| II. Consolidated Credit Assessment | One row per step (Initial Checking → Credit Scoring): status badge (Complete / In Progress / Not Started), summary, **Open** link, what the step covers |
| III. Key Credit Indicators | DSCR, Appraised Collateral Value, Total Secured Exposure / LTV, Payment History, Overall Credit Risk — each with its policy note |
| IV. Credit Risk & Policy Review | Recommendation (amount, rate, term), Credit Strengths, Risks / Mitigants, RAC, Product & Credit Policy, Regulatory / AML-KYC, Policy Deviation Reference, Risk Classification + basis |
| V. Other Terms & Conditions | Credit Conditions, Legal Documents, Other Pre-Release Conditions, Product Standards (pending from Credit Policy) |
| VI. Account Officer Recommendation | Justification |
| VII. Final Credit Approval Facility | Required Approval Authority, Decision + remarks, sign-off: Recommended by (assigned officer) · Reviewed by (AMD Head) · Endorsed by (Credit Head = the decider) |

## Where the values come from

`collectCreditApprovalSource()` (`credit-approval-source.ts`) gathers plain
values; the pure `buildCreditApprovalReport()` (`credit-approval-report.ts`)
formats them and shows `—` for anything missing.

- **Application:** name, contact, address, loan type, requested amount, term, purpose / employment fallback.
- **Call Report (KYC):** PEP (`amlIsPep`), sub-loan facility (`loanFacilityChangedTo`), facility type (`proposedFacilityProduct`, shown by its option label), purpose, repayment source, proposed amount / rate / term, payment history (`amlPaymentHistory`), risk drivers, key condition.
- **Financial Evaluation:** DSCR (`computeDscr(...).asOf.pct100`) and how many of the 3 financial reports are approved.
- **Credit Scoring:** only the submitted scorecard — risk-based pricing (preferred interest rate), appraised collateral value, aggregate exposure + LTV, residual risk, key conditions / mitigants, score summary.
- **Status rows:** Initial Checking decision + bureau result; Call Report approval; CI decision + recommendation; Appraisal head approval; financial report approvals; Credit Scoring approval.

## Report page and preview

- **Report page:** `paths.admin.creditApprovalResult(id)` →
  `/admin/applications/[id]/credit-approval/result`
  (`CreditApprovalResultView`): `ResultPageHeader` "Credit Approval Report"
  (meta: status + submitted date, or "Live preview — not yet submitted")
  over the report in a card — the same shape as the Call Report result.
  Opened in a new tab from the preview dialog.
- Both use `CreditApprovalDocument`: the frozen submission while locked
  (For Review / approved), the live report otherwise; always read-only.

## Review and decision (Report Approvals)

Changed 2026-11-05 ("for review muna yung decisions"): the decision moved
from this page to **Request → Report Approvals**.

- **List row:** type pill "Credit Approval"; Details `{loan amount} · {term}`
  from the submitted report; Submitted On; status from
  `CREDIT_APPROVAL_STATUS_COPY` — Not Submitted · For Review · Approved ·
  Approved with Conditions · Returned / Deferred · Declined.
- **Detail:** `paths.admin.reportApprovalsDetail('credit-approval')`
  (`CreditApprovalApprovalDetailView`, `Container md`): back link,
  `AdminApprovalHeaderCard` (Loan Amount, Risk Classification, Approval
  Authority, Requested By, Submitted On), the submitted report (read-only)
  in a "Credit Approval Report" card, then **Your Decision** — the four
  decisions as a segmented control + remarks → **Save Decision**
  (simulated approver "Jaime Reyes"). "Request not found" until submitted.
- **Returned / Declined** reopen the report on the Credit Approval page
  with the remarks shown; **Resubmit for Review** clears the old decision.
  **Approved / Approved with Conditions** stay locked.
- Not part of Report Approvals' auto sample data (the lesson from Credit
  Scoring's auto-submit bug).

## State

`review.creditApproval: CreditApprovalDraft` holds the officer inputs,
`submittedAt` + `submittedSnapshot` (source + report frozen at submit) and
the decision (`decision`, `decisionRemarks`, `decidedAt`, `decidedBy`).
Status (`creditApprovalStatus`): `not-submitted` → `for-review` → one of the
four decisions. Context: `setCreditApproval`, `submitCreditApproval(snapshot)`,
`decideCreditApproval(decision, remarks, by)`, `fillCreditApprovalSample`,
`clearCreditApprovalSample`.

- Locked (`isCreditApprovalLocked`) while For Review or approved; the page
  then shows the frozen snapshot, so later upstream edits don't change what
  was reviewed.
- Only a For Review report can be decided; Approved may be saved without
  remarks, every other decision needs remarks.
- Section II statuses: Complete / Declined (red) / In Progress / Not Started.
  A declined Credit Scoring scorecard never feeds the report.
- Floating settings: **Fill Sample — Positive Application** (green) /
  **Fill Sample — Negative Application** (red) set `sampleProfile`: the
  officer inputs are filled and `resolveCreditApprovalSource` swaps the
  upstream figures for a complete sample (`buildSampleCreditApprovalSource`
  — the applicant's own name, App No. and contact are kept). Positive: every
  step Complete, DSCR 1.85x, Low risk, no negative findings. Negative:
  declined Initial Checking and CI, DSCR 0.86x, major payment delays, High
  risk. Samples never submit or decide (ignored while locked) and leave the
  justification for Submit. **Remove Sample Data** resets the whole report
  (asks first once submitted).
- Nothing downstream (loan release) is gated on this decision yet.

## Pending from the business (not built)

- The official approval matrix that would make Required Approval Authority system-determined.
- "Standards requirements for each Loan Product".
- Mapping of the PDF's Loan Product / Sub-Loan Facility / Facility Type lists to the system's facility types (the page shows the system's existing values).
- DOSRI and Loan Cycle have no upstream source and are entered here.
