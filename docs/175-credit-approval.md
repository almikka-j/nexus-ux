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
  full width to the page margins — `Container maxWidth={false}` with
  `px: { xs: 2, md: 5 }`, the Application List pattern — `ApplicationReviewHeader` with `reviewStep="creditApproval"`).

## Page layout

Same shape as the other process pages (Financial Evaluation, Credit
Scoring). Below the Application Details card the page splits like Credit
Scoring: a sticky **Sections** nav on the left (`AdminSectionNav`, G25,
240px — Account Details, Credit Facility Summary, Collateral Offered, Consolidated Credit
Assessment, Key Credit Indicators, Credit Risk & Policy Review, Other Terms
& Conditions, Account Officer Recommendation, Final Credit Approval Facility,
Preview & Submit: each name is its section's header title (2026-11-19); no
roman numerals in the nav) and the
report card + Preview & Submit on the right. The report's header and
section blocks carry the jump ids (`credit-approval-header`,
`credit-approval-i` … `-vii`, `credit-approval-submit`) only on this page
(`anchors` prop), not in the preview / result / Report Approvals copies.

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
   Justification, Risk Classification, Required Approval Authority and the
   Decision (the officer's recommendation, 2026-11-19). No "Complete before
   submitting" notice (removed 2026-11-19) — the button just stays disabled.
   Submitting freezes the report and locks the page ("awaiting the decision
   in Report Approvals"). The decision is **not** made on this page.

Fill-in fields: DOSRI and Loan Cycle (under the header table); RAC,
Product & Credit Policy, Regulatory / AML-KYC status and Risk
Classification (IV); Legal Documents (added by name — a type-ahead field, 2026-12-04),
Other Pre-Release Conditions (V); Account Officer Justification (VI);
Required Approval Authority (VII).

**Auto-populated parts are values, never fields.** Fields are only what
the officer chooses or writes: DOSRI and Required Approval Authority and
(`AdminChoiceRow`, G22 — label left, Call Report-style tab buttons right;
Risk Classification uses the same tabs inside the IV table), Loan Cycle (dropdown: New / Renewal / Restructured),
the Legal Documents dropdown, and
Other Pre-Release Conditions and the AO Justification as the normal
label-above fields (`TextInput outlined` → `AdminLabeledField`, multiline);
**Legal Documents (2026-12-04) are added, not picked:** `LegalDocumentsAddField`
(`legal-documents-add-field.tsx`) — the design system's type-ahead text field (MUI `Autocomplete
freeSolo` + `adminFieldSx`, like the Application Profile's Add Document name): typing suggests the
standard documents (`LEGAL_DOCUMENT_OPTIONS`, minus those already added) and any new name works too;
**Add** (or Enter) puts it in the list as a light navy chip (info tone) with an X to remove it. A name
matching a standard document (case ignored) is stored in `legalDocuments` (its key, in the list's
order) — those are the **Legal step's** documents (`docs/220-legal.md`), each starting Requested; any
other name goes in **`otherLegalDocuments`** (string[]), shown on the report and in the Approval
Letter's Terms and Conditions but not generated on the Legal page (no template). (2026-11-19 to
2026-12-04 it was a multiple-selection dropdown, `MultiSelectField`.)

- **III. Key Credit Indicators** is a column table (`FieldColumnTable`,
  G26): Indicator | Result | Policy / Assessment — all auto-populated, never
  fields. From the submitted scorecard first; otherwise (2026-11-19) Appraised
  Collateral Value = the appraisal reports' total (`source.appraisalTotal`) and
  Total Secured Exposure / LTV = the proposed (else requested) loan amount and
  its LTV against that value. DSCR (Financial Evaluation) and Payment History
  (Call Report) are live; Overall Credit Risk needs the submitted scorecard.
- **IV. Credit Risk & Policy Review**: first the Credit Recommendation
  together with the strengths (a `FieldTable`: **Credit Recommendation as
  one sentence** — `creditRecommendationSentence()`, e.g. "Recommend a loan
  of ₱450,000.00 at 18% p.a., payable over 24 months." from the (edited)
  amount, rate and term — then Credit Strengths), then one column table in the
  sheet's shape — **Particulars | Result | Mitigants / Assessment**: Risks &
  Mitigants, RAC, Product and Credit Policy, Regulatory / AML-KYC, Policy
  Deviation Reference, Risk Classification, Basis for Classification /
  Deviations. Two-cell rows span Result + Mitigants. RAC / Product /
  Regulatory and Risk Classification pick with `AdminChoiceTabs` in the
  Result cell; everything else is auto.
- **Section headers** show the title only — no roman numerals (the
  numerals stay only as the internal anchor keys).
- **Auto values** (`buildCreditApprovalReport`, frozen with the
  submission): Credit Strengths = clean bureau, completed CI, DSCR ≥ 1.00x,
  appraised collateral, score + grade; Policy Deviation Reference = the
  scorecard's Policy / RAC Exception (else "None"); Basis = risk drivers,
  residual risk, recommendation, exception; Mitigants / Assessment — RAC:
  "Policy / RAC exception: …" (+ hard stop), Product policy: the
  scorecard's recommendation (+ risk overlays), Regulatory: "PEP: … (Call
  Report AML / KYC)", Deviation: "Cited deviation: …" / "No deviation
  cited". Each shows "—" until its source step has data (most need the
  submitted Credit Scoring).
- **Sample preview:** Fill with Sample Data sets `draft.sampleData`, and
  `withSampleValues()` (`sample-credit-approval.ts`) then fills **every
  blank** header / report value — facility summary, the six assessment
  rows (shown Complete), indicators, recommendation, risks / mitigants,
  strengths, deviation, basis, mitigants / assessment, credit conditions —
  with sample copy so the whole UI can be seen. Real values from the steps
  always win; Remove Sample Data turns it off. **The sample copy agrees with
  what the page shows** (2026-11-19): the name, loan amount, DSCR, appraised
  value and LTV (amount ÷ appraised value) in Credit Assessment, Strengths,
  Mitigants, Basis and Authority basis are the shown values, not fixed text;
  a Personal loan gets salary-based risks / mitigants and "Employed"; the
  sample Facility follows the loan type (business → SME Loan, personal →
  Housing Loan) and the Sub-Loan Facility / Facility Type follow the Facility
  per the NEXUS sheet's lists (`SAMPLE_BY_FACILITY`). `facilityNumber` reads
  the first number ("18% p.a." → 18 — the Interest Rate field was blank). A report submitted while
  sample data is on freezes those sample values (demo only).

**Credit Conditions** (V) is auto-populated, not a field: the NEXUS sheet
sources it from "Financial Evaluation – Conditions", which does not exist
yet, so the submitted scorecard's Key Conditions / Mitigants (else the Call
Report's key condition) stand in. **Legal Documents** suggests a
standard set (Promissory Note, Disclosure Statement, Real Estate Mortgage,
Chattel Mortgage, Deed of Assignment, Continuing Suretyship Agreement,
Spousal Consent, Board Resolution / Secretary's Certificate) until Credit
Policy issues the per-product list; the report shows the added ones (standard, then any other names).
Old free-text Loan Cycle / Legal Documents values clear on load.

(History, 2026-11-05: the first build put inputs in loose cards; the
second used a Manage modal and a "NEXUS Integrated Credit Approval Report"
title block — both replaced by the in-place fields above.)

| Report part | Content |
|---|---|
| Header | One `FieldTable` of label–value pairs. On the form it leaves out the details that have their own field (Facility, Loan Cycle, DOSRI, PEP — shown once, as the field) and the **Loan Cycle**, **DOSRI** and **PEP** dropdowns (DOSRI / PEP: Yes / No) sit on one line under it (PEP starts from the Call Report's AML / KYC answer, `draft.pep` once changed); the report keeps every detail in the table. The label column is 240px (sm up) so "Account Name / Business Name" stays on one line. The address always takes the last line on its own; on the form Sub-Loan Facility sits beside Nature of Work ( **Facility** is picked as the first Credit Facility Summary field — a dropdown of the sheet's loan products: SME Loan, Housing Loan, Group Salary Loan (GSL), Finance Lease, empty until picked (the application has no loan product), stored as `facilityEdits.Facility` — and shows here. **Facility = Loan Product; Loan Facility = Loan Type.**): Application No. · Date, Facility (was "Loan Product") · Sub-Loan Facility, Account Name · Contact No., Address · Nature of Work, Loan Cycle · DOSRI, PEP. Facility Type was removed (2026-11-05). |
| I. Credit Facility Summary | **On the form every particular is a field, auto-filled** — the normal form field used across the Call Report / CI forms (the staging app's normal field: label above via `AdminLabeledField` (G28), 13px, 40px tall — `FacilityField`, typed like the Call Report's Proposed Loan Package: Loan Purpose / Loan Facility / Interest Type / Mode of Payments are selects with a "Select …" placeholder (Call Report option lists; Mode of Payments: Post Dated Check, Auto-Debit Arrangement, Over-the-Counter, Salary Deduction — pending Credit Policy), Final Recommended Amount has a ₱ prefix, Interest Rate and Agent Commission a % suffix, Loan Term a "months" suffix; numbers prefill from the auto value and are stored raw, then formatted for the report) in a grid — 3 per line from md up (2026-11-19, was 4 on lg), 2 on sm, 1 on xs — Loan Purpose, Loan Facility (was "Loan Type": the application's loan type, a Business / Personal dropdown), Final Recommended Amount, Interest Rate, Interest Type (the Call Report's computation type, e.g. Diminishing Balance), Loan Term, Mode of Payments (`Post Dated Check`), Agent Commission (no source — entered). The officer's edits are kept by label in `draft.facilityEdits`; `withFacilityEdits()` applies them everywhere the report shows (a cleared field reads "—"), and IV's Credit Recommendation and Report Approvals' loan amount / term follow the edited amount, rate and term. On the report it reads back as a **Particulars \| NEXUS Assessment** table. |
| Collateral Offered + Collateral Description (2026-11-19, from the staging app — not in the NEXUS PDF) | Between I and II (`credit-approval-collateral.tsx`, nav "Collateral Offered"). **Select Collateral** (header action) opens a checkbox menu of the application's collaterals — `source.collaterals`: the Application Profile's Offered Collateral plus the Requirement Checklist's TCTs not already listed (one per Ref. No.), each with its appraised value from the appraisal report covering that TCT (real estate `appraisedValue`, chattel `appraisedValue`, machineries `totalAppraisedValueRoundOff`; "Appraisal report total" under it when the report covers several; "Not yet appraised" otherwise) and location (profile, else the report's Location of Property). Picks are `draft.collateralIds` (list order kept), shown as a table TCT / Ref. No. · Type \| Appraised Value \| Location with a neutral remove; none → compact empty state. **Collateral Description** is the shared `RichTextField` (`draft.collateralDescription`, HTML); the report reads both back (description rendered as HTML, "—" when empty). Sample data picks the real estate collaterals (else all; none → a sample TCT valued like the indicators) and a house-and-lot description; with sample data on, nothing reads "Not yet appraised" (2026-11-19): unappraised real estate share the shown Appraised Collateral Value equally (so the total and LTV agree), chattel ₱350,000 / machineries ₱500,000, and a blank location takes the borrower's address. |
| II. Consolidated Credit Assessment | A **Source / Indicator \| Summary** table, one row per step (Initial Checking → Credit Scoring): the step + what it covers, and its summary. No step status badges — an application only reaches Credit Approval once every step is done. **The step reports open from the top (2026-11-19):** the Report column's View buttons were removed; the Application Details card shows **one button per report** beside View full application on **one line**, the ones that don't fit in a "⋯" menu (2026-11-19, was a View reports menu; `ApplicationDetailsCard` `reports` prop → `AdminOverflowActions`, G43; `creditApprovalReportLinks()`), each opening in a new tab — Initial credit checking result, Call report, Credit investigation report, Appraisal report (the first appraisal report; the Appraisal page until one exists), Financial evaluation report, Credit scoring report (submitted, else live scorecard). |
| III. Key Credit Indicators | DSCR, Appraised Collateral Value, Total Secured Exposure / LTV, Payment History, Overall Credit Risk — each with its policy note |
| IV. Credit Risk & Policy Review | Recommendation (amount, rate, term), Credit Strengths, Risks / Mitigants, RAC, Product & Credit Policy, Regulatory / AML-KYC, Policy Deviation Reference, Risk Classification + basis |
| V. Other Terms & Conditions | Credit Conditions, Legal Documents, Other Pre-Release Conditions, Product Standards (pending from Credit Policy) |
| VI. Account Officer Recommendation | Justification |
| VII. Final Credit Approval Facility | **On the form: plain fields, no table (2026-12-03)** — first the basis as a read-only row like Credit Conditions ("Basis (Financial Evaluation / Credit Review)"), then Required Approval Authority (the multi-select), then Recommended Decision (the checklist, label above), stacked like V and VI. **On the report:** a three-column table **without a header row** (Particulars · Result · Financial Evaluation / Credit Review, `hideHeader`): Required Approval Authority (**several can be required** — a dropdown multi-select, `MultiSelectField`, on the form (2026-12-03; was one pick with tabs); `approvalAuthority: ApprovalAuthority[]`, an older single value loads as a list of one; shown as "CRECOM Approval, EXECOM Approval" — `authorityLabels`) beside its auto basis (scorecard approval lane · recommendation · DSCR), and Decision as the sheet's four checkboxes (Approved · Approved with Conditions · Returned / Deferred · Declined). **On the form the officer ticks one (2026-11-19, "rereview pa naman yan")** — `draft.recommendedDecision`, one pick (ticking another replaces it), required to submit; Report Approvals' Your Decision starts from it ("Recommended by the account officer: …") and the approver makes the final `decision`. On the report the final decision is ticked once made, else the recommended one (read-only `AdminChecklist disabled`) on one line across Result + the third column (`AdminChecklist row`) — no Remarks row (the remarks show in the Committee / Authority Decision Record, and as the Returned / Declined notice on the page); on the report only (preview, report page, Report Approvals, the locked page) — not on the form — the sign-off: Recommended by (assigned officer) · Reviewed by (AMD Head) · Endorsed by (Credit Head = the decider) |

**Committee / Authority Decision Record** (report only — preview, report
page, Report Approvals, the locked page): a Committee \| Name \| Date
Approval \| Status \| Remarks table with Senior Management Team (SMT),
Credit Committee (CRECOM) and Executive Committee (EXECOM). Every committee
picked as the Required Approval Authority carries the Report Approvals
decision (approver, date, status — For Review until decided — and
remarks); the others show "—". Separate per-committee sign-offs are not
built (one decision per report today).

**Not built from the sheet (needs Credit Policy):** the "sensitivity
analysis" on Appraised Collateral Value (needs the haircut / stress
rules) and a separate internal vs external Payment History (only the Call
Report's descriptor exists).

## Where the values come from

`collectCreditApprovalSource()` (`credit-approval-source.ts`) gathers plain
values; the pure `buildCreditApprovalReport()` (`credit-approval-report.ts`)
formats them and shows `—` for anything missing.

- **Application:** name, contact, address, loan type, requested amount, term, purpose / employment fallback.
- **Call Report (KYC):** PEP (`amlIsPep`), sub-loan facility (`loanFacilityChangedTo`), facility type (`proposedFacilityProduct`, shown by its option label), purpose, repayment source, proposed amount / rate / term, payment history (`amlPaymentHistory`), risk drivers, key condition.
- **Financial Evaluation:** DSCR (`computeDscr(...).asOf.pct100`) and how many of the 3 financial reports are approved.
- **Credit Scoring:** only the submitted scorecard — risk-based pricing (preferred interest rate), appraised collateral value, aggregate exposure + LTV, residual risk, key conditions / mitigants, score summary.
- **Section II rows** (status + summary of what the step covers; the summary fills from the step's data even before it is approved):
  - Initial Checking — decision (or "Pending decision"), bureau result with the negative-finding reason, justification.
  - Call Report — approval, identity (applicant name), purpose, repayment source, PEP, payment history.
  - Credit Investigation — decision, recommendation, income source (employer / line of business + position), salary, CMAP / NFIS adverse findings.
  - Appraisal — head approval, number of reports, appraiser(s), appraised value (scorecard, else the reports' total), LTV.
  - Financial Evaluation — DSCR, financial reports approved.
  - Credit Scoring — score, grade, recommendation, risk drivers.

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
- Floating settings: **Fill with Sample Data** (officer inputs only, never
  submits or decides; ignored while locked) / **Remove Sample Data** (resets
  the whole report; asks first once submitted).
- Nothing downstream (loan release) is gated on this decision yet.

## What follows

Once the Credit Approval is **Approved** or **Approved with Conditions**, the
application moves to **Presentation** (2026-11-26, `docs/215-presentation.md`):
it is presented to the committee picked as the Required Approval Authority,
whose present attendees vote in Report Approvals.

## Pending from the business (not built)

- The official approval matrix that would make Required Approval Authority system-determined.
- "Standards requirements for each Loan Product" and the per-product legal-document checklist.
- A Conditions field in Financial Evaluation (the NEXUS source for Credit Conditions).
- Mapping of the PDF's Loan Product / Sub-Loan Facility / Facility Type lists to the system's facility types (the page shows the system's existing values).
- DOSRI and Loan Cycle have no upstream source and are entered here.
