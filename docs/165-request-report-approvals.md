# Report Approvals (Request → Report Approvals)

> **Maintenance rule:** update this file whenever `report-approvals-view.tsx`
> (the merged list), `call-report-approval-bundle-view.tsx`, or
> `appraisal-approver-bundle-view.tsx` (the two unchanged detail pages)
> change. Companion to `docs/080-account-solicitation-call-report.md`
> (Call Report itself — owns the `callReportApprovalStatus` data model),
> `docs/110-appraisal.md` (the Officer's `HeadApprovalCard` writes the
> exact same `headApprovalStatus` fields the Appraisal detail page does),
> `docs/170-request-appraiser.md` (owns `AppraisalReportView`, the
> read-only report component the Appraisal detail page renders),
> `docs/superpowers/specs/2026-10-27-credit-scoring-design.md` (Credit
> Scoring, whose submitted scorecards now land here too),
> `docs/155-request-fee-approvals.md` (the sibling merge this one follows
> the exact same pattern as), and `docs/225-admin-design-system.md` (the
> `StatusBadge`/`ConfirmDialog` patterns both detail pages follow, per
> §10/§6).
>
> Supersedes `docs/160-request-call-report-approval.md` and
> `docs/200-request-appraisal-report-approval.md`'s own list-page
> sections — both former list pages (`call-report-approval-view.tsx`,
> `appraisal-approver-view.tsx`) were deleted and merged into this one.
> Those two docs still cover their own detail page in full; see them for
> the Call Report / Appraisal detail-page behavior this doc only
> summarizes.

## What this is

**One merged list page**, `/admin/report-approvals`
(`report-approvals-view.tsx`) — replaces what used to be two separate
list pages under two separate nav entries ("Call Report - Report
Approval" and "Appraisal - Report Approval"). One nav entry, **"Report
Approvals"** (`approvalItems`, `config-nav-admin.tsx`), one table, up to
two rows (one per report type). Same merge pattern as
`docs/155-request-fee-approvals.md`, applied to the report-approval side
instead of the fee-approval side.

Clicking the Call Report row navigates to
`paths.admin.reportApprovalsDetail('call-report')`
(`call-report-approval-bundle-view.tsx`); clicking the Appraisal row
navigates to `paths.admin.reportApprovalsDetail('appraisal')`
(`appraisal-approver-bundle-view.tsx`). Both detail pages are
**unchanged** except for their "Back to Report Approvals" links, which
now point at `paths.admin.reportApprovals` instead of their own former
list route.

## Processing Slip & Amortization Schedule rows (added 2026-12-14)

Loan Processing's two documents, one row each (always listed): Type pill "Processing Slip" /
"Amortization Schedule"; Details = computation · amount / computation · n payments; Requested By =
the document's Prepared By. Status: Not Submitted → For Checking → For Approval → Approved, or
Returned. Opens `reportApprovalsDetail('processing-slip' | 'amortization-schedule')`
(`LoanProcessingApprovalDetailView`): Your Check (Mark as Checked / Return), then Your Decision
(Approve / Return). See `docs/260-loan-availment.md` § Check and Approve.

## Presentation row (added 2026-11-26)

Type pill "Presentation" (info). Details `{committee} · Approved n/m` (the
Credit Approval's Required Approval Authority; n approved of m Present
attendees). Submitted On = the Credit Approval's decision date. Status "For
Approval" once the Credit Approval is approved (no "presented" step), else
"Not ready". Opens
`reportApprovalsDetail('presentation')` (`PresentationApprovalDetailView`):
the presentation read-only and **Your Vote** (pick yourself among the
present attendees, Approve / Decline, remarks to decline). No outcome rule —
see `docs/215-presentation.md`.

## Credit Approval row (added 2026-11-05)

A fourth row type: the Credit Approval report the officer submits for
review from Application → Credit Approval. Status: Not Submitted · For
Review · Approved · Approved with Conditions · Returned / Deferred ·
Declined. Detail: `paths.admin.reportApprovalsDetail('credit-approval')` —
header card, the submitted report in a card, Your Decision (four decisions
+ remarks). Returned / Declined reopen it for revision. Full details in
`docs/175-credit-approval.md`.

## Credit Scoring row (added 2026-10-28)

The separate "Credit Scoring Approvals" list page and nav entry
(`/admin/credit-scoring-approvals`, `credit-scoring-approvals-view.tsx`) were
removed and merged into this page as a third row type.

- **Always listed** for the live application (see "Every approval type is
  always listed" below). Status (`APPROVAL_STATUS_COPY`, since 2026-11-04):
  **Not Submitted** until "Set for Approval" on the scorecard, then **For
  Approval**, then **Approved** / **Declined**.
- **Columns:** Type pill "Credit Scoring"; Details
  `Score {total} · {final classification}` (or "—" before submission);
  Submitted On = the snapshot's `submittedAt` (or "—").
- **Detail:** `paths.admin.reportApprovalsDetail('credit-scoring')`
  (`/admin/report-approvals/credit-scoring`) renders
  `CreditScoringApprovalDetailView`. Since 2026-11-04 it has the same
  layout as the other approval pages:
  - `AdminApprovalHeaderCard` (status from `APPROVAL_STATUS_COPY`; Total
    Score, Final Classification, Recommendation, Requested By, Submitted On);
  - the submitted snapshot (`CreditScoringReport`) inside a titled
    **Credit Scoring Report** card;
  - **Your Decision** (`AdminDecisionCard`): **Approve** (simulated
    approver "Jaime Reyes") or **Decline** with a required reason.
  - "Request not found" shows only while nothing has been submitted.
- **Decision state** (`creditScoring` draft): `approvalStatus` is
  `not-submitted | pending-approval | approved | declined`, plus
  `decidedAt` / `decidedBy` / `declineReason`. Context:
  `approveCreditScoring(approverName)` / `declineCreditScoring(reason)`
  (pure `approveCreditScoringDraft` / `declineCreditScoringDraft`). The
  scorecard is locked while For Approval or Approved
  (`isCreditScoringLocked`); a **declined** scorecard reopens on the Credit
  Scoring page with the reason shown, and resubmitting clears the decision.
  Nothing downstream is gated on this approval yet.
- `paths.admin.creditScoringApprovals` / `creditScoringApprovalDetail` were
  removed from `paths.ts`.

## Every approval type is always listed (changed 2026-10-28)

Whenever a live application exists (`hasApplication`), the table always shows
**one row per approval type**: Call Report, Appraisal Report, and Credit
Scoring. Only the status pill varies. This follows the same "the live row is
always visible" convention as `application-list-view.tsx` and Fee Approvals.

| Row | Status progression |
|---|---|
| Call Report | `CALL_REPORT_ROW_STATUS_COPY`: Not Submitted → For Approval → Approved |
| Appraisal Report | `APPRAISAL_ROW_STATUS_COPY`: **Not Submitted** until every pledged property's report is submitted (`reportSubmitted`), then `headApprovalStatus`: For Approval → Approved / Declined |
| Credit Scoring | `APPROVAL_STATUS_COPY`: Not Submitted → For Approval → Approved / Declined |
| Financial Report × 3 (Financial Statement, Financial Highlights, Cash Flow Statement) | `APPROVAL_STATUS_COPY`: Not Submitted → For Approval → Approved / Declined. One row per part, Type pill **"Financial Report"**, Details = the part. Opens `reportApprovalsDetail('financial-report', part)`. See `docs/205-request-financial-report-approval.md`. |

**Superseded:** earlier versions only rendered the Appraisal row once every
report was submitted *and* `headApprovalStatus === 'pending'`. The row now
always appears, with "Not Submitted" covering that earlier stage. The detail
pages already handle a not-yet-submitted state: the Appraisal detail page has
its own empty state when there are no bundles, and the Credit Scoring detail
page shows "Request Not Found" until a snapshot exists.

## Columns

| Column | Call Report row | Appraisal row |
| --- | --- | --- |
| Applicant | name + "App No. …" | name + "App No. …" |
| Type | "Call Report" pill | "Appraisal Report" pill |
| Details | "—" (nothing to disambiguate — a flat per-application object) | `"{appraisal no.} · {N properties} · {appraiser(s)}"` |
| Requested By | `application.assignedOfficer` (or "—" if unassigned) | same |
| Submitted On | `callReportSubmittedAt`, formatted | "—" (no per-batch submitted timestamp surfaced on the old list either) |
| Status | `CALL_REPORT_ROW_STATUS_COPY[callReportApprovalStatus]` | `APPRAISAL_ROW_STATUS_COPY` (see above) |

**"Requested By" is the application's assigned officer**, same source
`payment-detail-view.tsx` and `fee-approvals-view.tsx` already use
(`application.assignedOfficer`) — neither Call Report nor Appraisal
tracks a separate per-submission submitter field.

`CALL_REPORT_ROW_STATUS_COPY` (`not-submitted`/`pending-approval`/
`approved`) is unchanged from the former Call Report list. "Type" is a
plain-text pill, not a `StatusBadge` tone — it names a category, not a
status.

## Sample data (auto-seed)

**Changed 2026-10-28:** every approval request now opens **filled in and
waiting on a decision**, so Approve / Decline are always there to try. The
earlier rules seeded fields only and left submitting, fee approval and
payment to real clicks.

`useReportApprovalSamples()` (`report-approval-samples.ts`) runs on this
list **and on the Call Report, Appraisal and Financial Report approval
detail pages**. The Credit Scoring approval page does not run it
(2026-11-04).

**How it runs:**
- It applies one step per render.
- The pure `nextReportApprovalSampleStep(input, scope)`
  (`report-approval-sample-steps.ts`, unit-tested) picks the step.
- It stops once its scope is actionable.

**Scope (per process):**
- The Report Approvals list fills in every request (`'all'`).
- Each approval detail page passes its own scope and fills in **only its
  own process**: `'call-report'`, `'appraisal'`, or `'financial-report'`.

**The steps, in order:**
1. Load the sample application if there is none.
2. Fill the Call Report if it is empty, then submit it for approval
   (`pending-approval`, with no approver).
3. Appraisal:
   1. Create one bundle per collateral kind from the docs-complete groups.
   2. Submit each fee **for approval**.
   3. Fill and submit a bundle's sample report **only once its fee is
      approved and the payment is marked received** (or no fee is
      needed).
4. Fill the Financial Evaluation sample, then submit each filled report
   for approval.

**Always manual:**
- **Approving or declining an appraisal fee:** Fee Approvals, or the
  Appraiser page's "Simulate…" page actions.
- **Marking the payment received:** Payment.
- **Credit Scoring (2026-11-04):** the sample never fills or submits the
  scorecard. The officer uses the Credit Scoring page's floating-settings
  **Fill with Sample Data**, then **Set for Approval**. That action is
  always there: it reads **Remove Sample Data** once the scorecard is
  filled or submitted, and resets the scorecard (a submitted or decided
  one included). Until then the Credit Scoring row is Not Submitted and
  its detail page shows "Request not found".

The sample never does these, so each process can be walked through by
hand.

**Never overridden** (real decisions):
- a declined call report
- a declined appraisal fee
- approved or declined financial reports

**Approved By:** the Call Report result now shows Approved By / Approval
Date **only after** the report is actually approved. The earlier
placeholder approver shown while still pending was removed.

## The detail pages

Unchanged in every way except their back-link. See
`docs/160-request-call-report-approval.md` ("The detail page" section)
for `call-report-approval-bundle-view.tsx`'s own inline
`CallReportResultContent` render, Approve/Decline flow, and Decline's
route to Reconsideration; see
`docs/200-request-appraisal-report-approval.md` ("The detail page"
section) for `appraisal-approver-bundle-view.tsx`'s own per-bundle
`AppraisalReportView` render and "Your Decision" card.

## Route shape

`paths.admin.reportApprovals` (`/admin/report-approvals`) is the list;
`paths.admin.reportApprovalsDetail(kind)`
(`/admin/report-approvals/[kind]`, `kind: 'call-report' | 'appraisal' | 'credit-scoring'`)
is the detail route — a real discriminator, not an opaque ID (same
convention `feeApprovalsDetail(kind)` already uses), rendered by a thin
`[kind]/page.tsx` that switches between
`CallReportApprovalBundleView`/`AppraisalApproverBundleView`/
`CreditScoringApprovalDetailView` with no other logic. Replaces the four former path helpers
`callReportApproval`, `callReportApprovalBundle`, `appraisalApprover`,
`appraisalApproverBundle` (all removed from `paths.ts`).

## Fabricated Claims — Real vs. Simulated

- **No real second-officer/Head login** — `AdminUser` has no role field;
  the merged page shows no role-specific eyebrow label.
- **Always one actionable Call Report request** — the list page's
  auto-seed effect re-arms a `'pending-approval'` submission whenever the
  status drifts off it (excluding `'approved'`).
- **The Appraisal row shows "Not Submitted" until genuinely reviewable**:
  this is a real completeness check, not a simulated status.
- **No request ID** — the `[kind]` route segment is a real discriminator
  but not a per-request ID; at most one row of each kind exists per
  session.
- All state lives in `review.callReport` / `review.appraisal` in
  `localStorage`.

## Non-Goals / Open Items

- **No queue of multiple pending requests per type** — one live
  application means at most one row of each kind.
- **No separate approver persona/login** — the same officer can act on
  either report type from this one page.
- **Decline does not re-seed a fresh pending Call Report in place** — it
  routes the application to Reconsideration; a new request only appears
  once a new application reaches Call Report and submits.
