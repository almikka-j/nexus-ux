# Loan Availment (Loan Processing → Loan Availment)

> **Maintenance rule:** update this file whenever anything under `src/sections/admin/loan-availment/`
> `src/sections/admin/amortization-schedule/` or `src/sections/admin/pn-disclosure/`, the `review.loanAvailment` / `review.amortization` / `review.pnDisclosure` state / actions in `admin-context.tsx`, or the Loan Processing nav changes.
> Companion to `docs/218-reviews-and-approval.md` (the step before: the client Accepts the Approval
> Letter), `docs/220-legal.md` (runs in parallel), and `docs/225-admin-design-system.md`.

## What it is

The first page of **Loan Processing** (2026-12-11), the nav dropdown after Request. Once the client
**Accepts** the Approval Letter in Reviews and Approval, Legal and Loan Availment run in parallel; on
Loan Availment nothing is waited on. Loan
Availment is where the officer prepares and submits the **Processing Slip**: the amounts and the
computation for the release. The content follows the business's Processing Slip screenshot; the look is the design
system's (not the screenshot's).

## Pages

- **List** — `/admin/loan-availment` (`loan-availment-list-view.tsx`). Always shows the live
  application's row (columns 2026-12-16): Applicant (name, App No.), Loan Facility (Credit Type under it),
  Approved Amount (the Credit Line), Loanable Amount, Release Date (expected), Status — **Ready for Availment**, **In Progress** (the slip is started), **Submitted**.
  **Nothing waits here** (2026-12-14): no "Not ready", no waiting notice — once an application is in
  Loan Availment everything before it is done. The row opens the slip.
- **Processing Slip** — `/admin/loan-availment/[id]` (`loan-availment-detail-view.tsx`, `id` = the
  encoded email). The Loan Availment nav item stays active on it.

## The Processing Slip

1. **Header card** (`AdminApprovalHeaderCard`, 2026-12-14): the account name, App No. · email, status
   (the list's: **Ready for Availment** / **In Progress** / **Submitted**, `loanAvailmentStatus` — no
   "Draft", 2026-12-14), and the approved loan as chips — values, never fields:
   - **Approved Loan Amount** — the Approval Letter's amount (the Credit Approval's recommended amount,
     else the amount applied for).
   - **Credit Type** — the Credit Approval's Facility (product), else the snapshot's facility type.
   - **Loan Facility** — the Credit Approval's Loan Facility (Business / Personal), else the
     application's loan type.
   - **Approved Rate · Term** — the Credit Approval's interest rate and term.
   With sample data on, a value the earlier steps don't have yet takes a sample one (SME Loan, Business
   Loan, the slip's amount, rate and term) so the header has no blanks (`useSlipSource`,
   `loan-availment-source.ts`). Date of Request is stamped the first time anything on the slip is typed
   (shown in the report and the sign-off).
2. **Processing Slip** card (one form, auto-saved, three fields per row):
   - **Face Value of PO / Invoices**, **Loanable Amount \***, **Expected Date of Release** (native date).
     The amounts use `AdminCurrencyField` (₱, thousands separators).
   - **Computation** (a form group label, `AdminFormGroupLabel` G19 — the pill header is for reports only): **Type of Computation \*** (the Call Report's computation
     types — Discounted / Balloon / Diminishing Balance / Add-on), **Interest Rate \*** (%), **Processing
     Fee \*** (%); **Term \*** (a number), **Term Unit** (Days / Months / Years, default Months),
     **Insurance Type \***. Fields are the Credit Approval's (`FacilityField`), so they look like the
     other pages.
   - **Remarks \*** — rich text (`RichTextField`).
   - No Prepared By box on the form (removed 2026-12-14) — who prepared it (the assigned officer, else
     the signed-in admin) shows in the report's sign-off.
3. **Preview & Submit** (2026-12-14) — like the Call Report and the Credit Approval:
   - the report preview card (`AdminPreviewCard`): "View the full processing slip generated from
     everything above." + **Preview Processing Slip** — opens the report modal;
   - the decision card (`AdminDecisionCard`) **Submit Processing Slip**: **Submit**, disabled until the
     required (\*) fields are in (the subtitle lists what is missing, `loanAvailmentMissing`). Submit
     stamps `submittedAt` / `submittedBy` and shows the toast "Processing Slip submitted"; the card then
     reads "Submitted <date time> by <name>." The header status and the Loan Availment list read
     **Submitted**.
   - Once submitted the form is hidden (the slip is locked — no edits, no Fill with Sample Data); the
     preview card stays.
4. **The report modal** (`loan-availment-report.tsx`) — like the Call Report's
   (`call-report-result-modal.tsx`): "Processing Slip" + "Submitted <date time>" (or "Preview — not
   submitted yet") on top with the PDF (coming soon) and close buttons, then numbered pill headers over
   FieldTables — **I. Account** (Account Name, Credit Line, Credit Type, Loan Facility, Date of Request,
   Expected Date of Release, Face Value, Loanable Amount), **II. Computation** (Type of Computation,
   Interest Rate, Term, Processing Fee, Insurance Type), **III. Remarks** — and the **Sign-off**
   (Prepared By, Submitted By).

**Insurance Type options** are a stand-in until Credit Policy / Insuretayo confirm the list: MRI, CLI,
Fire, MRI and Fire, Heir Bond, None (from the Financial Evaluation Overview's insurance line).

## State

`review.loanAvailment` (`LoanAvailmentDraft`, `loan-availment-state.ts`): `faceValue`,
`loanableAmount`, `expectedReleaseDate`, `computationType` (the label), `interestRate`, `term`,
`termUnit`, `processingFee`, `insuranceType`, `remarks` (HTML), `requestedAt`, `preparedBy`,
`submittedAt`, `submittedBy`, `sampleData`. Hydrated with `hydrateLoanAvailment`. Actions: `setLoanAvailment(fields, by)` (the first
edit stamps `requestedAt` / `preparedBy`; ignored once submitted), `submitLoanAvailment(by)` (only when
nothing required is missing), `fillLoanAvailmentSample(source, officer)`,
`clearLoanAvailmentSample()`.

**Sample data** — only in the floating settings: **Fill with Sample Data** fills every field
(amounts = the approved amount, rate / term from the Credit Approval, Diminishing Balance, 3%
processing fee, MRI and Fire, release in 8 days, remarks) — only while the slip is open; **Remove
Sample Data** clears the slip, submitted or not (it resets the demo).

## Amortization Schedule (2026-12-14)

Loan Processing's second page, after Loan Availment: `/admin/amortization-schedule` (list, live row —
columns 2026-12-16: Applicant (PN No. under it), Principal, Monthly Amortization, Payments (count ·
interval, computation type under), Release → Maturity, Status) → `/admin/amortization-schedule/[id]`.
Code: `src/sections/admin/amortization-schedule/` — `amortization-state.ts` (types, formulas, schedule
edits), `amortization-source.ts` (defaults + account values), `amortization-figures.tsx`,
`amortization-detail-view.tsx`, `amortization-report.tsx`, `amortization-list-view.tsx`.

**Form** (one card, three fields per row, saved as you type). Grey items on the business's screenshot
are computed — values, never fields:
- **Account Details** are not in the form (no repeats, 2026-12-14): the header card shows them —
  Borrower's Name, then PN No. (`PGFC-<year>-<app no.>` — series to confirm with Finance) · Email ·
  Contact Number; the chips are the approved loan, as on the Processing Slip's header (Approved Loan
  Amount, Credit Type, Loan Facility, Approved Rate · Term). The report lists everything, Address included.
- **Others**: **Release Date** (replaces the screenshot's Value Date; defaults to the slip's Expected
  Date of Release). **Sub-facility** and **Loan Cycle** are values, not fields (2026-12-14): the Credit
  Approval's Sub-Loan Facility (its snapshot, else the Call Report's facility) and Loan Cycle, shown
  beside Start of Payment on the last row of Loan Details.
- **Loan Details**: Principal Amount, Computation Type, Interest Rate (% per month, like the slip),
  Term + Term Unit, No. of Amortization (defaults from term ÷ interval), Payment Interval (Weekly /
  Semi-Monthly / Monthly / Quarterly / Semi-Annual / Annual), Payment Method (the Credit Approval's
  Mode of Payments list), Start of Payment (defaults to one interval after release).
- **Rates** (typed): Service Charge, Opportunity Loss, Principal Penalty, Amortization Penalty,
  Pastdue Interest, Pastdue Penalty.
- **Outright Charges**: Processing Fee Rate, **Interest Discounted** (a field since 2026-12-15 — shows
  the computed amount, Discounted: Principal × monthly rate × term, else ₱0, until one is typed; emptied,
  it goes back to the computed one), Insurance Type (**MRI / CLI / Mortgage** — the schedule's
  own list, 2026-12-14; defaults to the slip's when it names MRI or CLI), Insurance Premium, **Insurance
  Description** (rest of the row), Other Charges, Other Charges Remarks (rest of the row).
- **Unpaid Loans modal** (2026-12-15, the legacy system's modal behind Loan Balance;
  `amortization-unpaid-loans.tsx`, standard `lg` modal): the borrower's unpaid PGFC loans — Select
  (checkbox, plus select-all) · PN No. (loan amount under it) · OS Balance (as recorded, not editable) ·
  Int. Balance · Add'l Interest · Service Charge · Penalty · Other (all **editable** cells; a changed
  cell is tinted) · Total (new). Footer: "n selected · Loan Balance ₱…", Cancel, **Save Changes**
  (changes stay in the modal until Save). Saved on the schedule as `unpaidLoans` (each loan keeps its
  `original` and `amounts`). **Loan Balance = the selected loans' totals** → Total Outright Charges and
  Net Proceeds. The report lists the loans under IV (*Unpaid
  Loans Paid Off*; a changed amount reads "new (was old)"). The list comes from the borrower's loan
  records — **the link to the loan system is to confirm with Finance / Credit Ops**. Until then the
  modal always has two demo records (no note about it in the modal — removed 2026-12-15) (`DEMO_UNPAID_LOANS`, none selected — Loan Balance ₱0 until the
  officer ticks one; used while nothing is saved); Fill with Sample Data saves the same two with one
  selected. Whether changing a penalty / interest needs a formal
  waiver approval is a policy question for Credit Ops / Finance (today it is visible to the checker
  and approver in the report).
- **Co-makers** (2026-12-14): prefilled from the Call Report's co-makers. **No fields on show**
  (2026-12-15): each co-maker is one line of values (name; relationship · contact · address) with Edit
  and Remove; the fields (Complete Name, Relationship to Borrower, Contact Number, Complete Address) open
  only for *Add Co-maker* or *Edit* (AdminInlineEdit — Cancel / Save Co-maker, Save needs a name); *Add Co-maker* sits at the right of the Co-makers title row (2026-12-15). The first change saves the list on the schedule (`comakers`; `null` = the Call
  Report's). Report section V. Co-makers.
- **Computed** (values, three per row): Maturity Value, Monthly Amortization, Processing Fee, Documentary Stamp, **Loan Balance**
  (2026-12-15: the selected unpaid loans, with a **Select Loans** icon button beside it (scale icon,
  tooltip "Select Loans", no text beside it; soft navy fill, no border, at the right end of the cell) — opens the Unpaid Loans modal, any loan type; the report shows the value only), Total Outright
  Charges (incl. Interest Discounted, Loan Balance, Insurance Premium and Other Charges — not repeated here), Net Proceeds =
  Principal − Total Outright Charges — shown as it is even below zero (amber, with a warning icon;
  never hidden as ₱0), and Submit waits until it is not (2026-12-15). The DST "sample rate, to confirm with Finance" note is an info
  icon (tooltip) on the Documentary Stamp label.

Space saving (2026-12-14): Release Date is the first field of Loan Details, under the card title (no separate group labels); the six Rates are one row on desktop (short
labels, "in %"); tighter group spacing; the schedule table is dense (one line per payment).

Fields left empty take the **Processing Slip's** value (Principal, Computation, Rate, Term, Processing
Fee, Insurance), so the slip being locked after Submit never blocks the schedule.

**Documentary Stamp** uses the Annotation Fee's sample rate (`computedFees().dst`: ₱40 on the first
₱5,000, ₱20 per ₱5,000 after) — **to confirm with Finance**.

**Schedule.** Generated **on its own** (2026-12-14, no button) once the loan details are complete —
one row per payment (Date with weekday, Balance,
Principal, Interest, Total; a Release row on top and a Total row below), per the computation type —
the Call Report loan-package formulas per payment period: Diminishing Balance (level payment, interest
on the running balance), Add-on (equal principal, add-on interest split evenly), Discounted (equal
principal, no interest — deducted upfront), Balloon (interest only, principal on the last row).
Every cell is editable (`editScheduleCell`):
- **Principal / Total** — the balance left is re-spread over the rows below, still ending at zero.
- **Interest** — that row's interest and total only.
- **Date** — the rows below follow, one interval apart.
Edited rows are tinted (no icons in the table — dates read as text, "Thu, Jan 21, 2027", and a click opens the picker); **Reset to Generated** restores the generated rows.
**Regenerated on its own** (2026-12-14, replaces the Regenerate button): any change to a schedule input
(Principal, Computation, Rate, Term, No. of Amortization, Payment Interval, Start of Payment) rebuilds
the rows — the cell edits are replaced; emptying a needed input clears the schedule
(`syncAmortizationSchedule`, which doesn't mark the page In Progress). Charges (Processing Fee, DST,
insurance…) don't touch the rows; the Computed figures follow live.

**Preview & Submit.** The report preview card (I. Account Details, II. Loan Details, III. Rates,
IV. Outright Charges, V. Co-makers, VI. Amortization Schedule, sign-off) and the Submit decision card —
Submit needs Release Date, Payment Method, a schedule that ends at zero.
Status: Ready for Schedule → In Progress → For Checking (no separate "Generated" — the schedule
generates on its own).

**State.** `review.amortization` (`AmortizationDraft`, `hydrateAmortization`); actions
`setAmortization`, `submitAmortization`, `fillAmortizationSample` (fills every field and generates the
schedule; Sangla Titulo, Monthly, Post Dated Check, sample rates and charges), `clearAmortizationSample`.

## PN & Disclosure (2026-12-16)

Loan Processing's third page, after the Amortization Schedule: `/admin/pn-disclosure` (list, live row:
Applicant (PN No. under it), Principal, Net Proceeds, Loan Purpose, Maturity Date, Status) → `/admin/pn-disclosure/[id]`. Code:
`src/sections/admin/pn-disclosure/` — `pn-disclosure-state.ts` (draft, PN clauses, Disclosure figures),
`pn-disclosure-source.ts`, `pn-disclosure-reports.tsx` (both reports, the preview modal, print),
`pn-disclosure-detail-view.tsx`, `pn-edit-dialog.tsx`, `pn-disclosure-list-view.tsx`. The business's screenshots (legacy
"Manage Details", PN, Disclosure Statement) give the content; the look is the design system's.

**One page, two separate reports.** The Promissory Note and the Disclosure Statement on Loan / Credit
Transaction (R.A. 3765, Truth in Lending Act) each have their own preview card → their own report modal
with its own **Print** (the report alone, in a new window). One Submit sends both to one Check → Approve.

**The page:** header card — the same as the Processing Slip's and the Amortization Schedule's
(2026-12-16): PN No. · email · contact; chips Approved Loan Amount, Credit Type, Loan Facility, Approved
Rate · Term (values, never fields) → two alike cards (`AdminPreviewCard`,
2026-12-16 — no details on the page; each with a card title and subtitle since 2026-12-23): **Promissory Note** with **Edit** (gone once submitted) and
**Preview**, and **Disclosure Statement** with **Preview** only (computed — nothing to edit) → **Submit
PN & Disclosure**. **Edit Promissory Note** is a modal (`pn-edit-dialog.tsx`, standard header / footer,
Cancel + Save Changes, toast "Promissory Note saved"): **Loan Purpose** (the Call Report's list —
defaults to the Call Report's, else the application's; alone it spans the row, "Other" adds Specify;
it fills PN clause 16) and **Signatories** (the borrower, then the schedule's co-makers until changed
here — one line each with Edit / Remove, Add Signatory on the title row, fields only while adding /
editing). **Nothing before it is waited on** (2026-12-16): once an application is at this page every
earlier step counts as done — no "Amortization Schedule not approved" notice, no gate.

**Promissory Note** (report layout since 2026-12-17 — numbered pill headers over FieldTables and the
sign-off, like the Processing Slip and Amortization Schedule): **I Note Details** — PN No., Payee (the
lender), Borrower, Loan Purpose, Principal, Interest Rate (the schedule's % per month × 12, per annum),
Amount in Words, Value Date (Release Date), Maturity Date (the last payment), Payment (lump-sum when one
payment, else installments); **II Promise to Pay** — the FOR VALUE RECEIVED paragraph; **III Terms and
Conditions** — clauses 1–16 as a numbered list in a bordered box, like the Promise to Pay (not a table; the business's sample numbers two "16"s and no 11 —
numbered in order here; clause 5's penalty = the schedule's Amortization Penalty rate, 5% when none);
**IV Signatories** — laid out like the Sign-off (`AdminSignOff`): the borrower and each co-maker; then the sign-off
(Prepared, Submitted, Checked, Approved By). **Wording to be reviewed by Legal.**

**Disclosure Statement** — the same report layout as the Promissory Note since 2026-12-23: I Statement
Details (Borrower, PN No., Address, R.A. 3765, Lender, Loan Granted), II Finance Charges, III Non-Finance
Charges, IV Net Proceeds and Rates, V Schedule of Payment, VI Collateral, VII Additional Charges, VIII
Certified Correct and IX Borrower's Acknowledgment (both laid out like the Sign-off), then the Sign-off;
the form's lettering (A–D) stays in the row labels. Figures (`disclosureFigures`, all from the schedule): (A) Loan Granted = Principal;
2 Finance Charges — interest on the schedule *not deducted*, Interest Discounted *deducted*, Processing
Fee deducted → (B); 3 Non-Finance Charges, all deducted — Insurance Premium, Documentary Stamps, Others
(Other Charges + the unpaid loans paid off) → (C); 4 Total Deductions (D) = B deducted + C; 5 Net
Proceeds = A − D (**the schedule's Net Proceeds**); 6 finance charges ÷ loan granted; 7 EIR shown as
the nominal rate p.a. (**the EIR method is to confirm with Finance**); 8 Schedule of Payment; 9
Collateral (Real Estate / Chattels / Others / Unsecured from the application's collateral types); 10
Additional Charges (penalty, 10% p.a. pre-termination, 10% / min ₱30,000 collection — the PN's);
Certified Correct (laid out like the Sign-off since 2026-12-23 — `AdminSignOff`: title, name, the lender; `DISCLOSURE_CERTIFIERS` — the two officers on the business's sample, **to confirm
with Finance**); the borrower's acknowledgment. Notarial Fees has no line of its own — part of Other
Charges. The legacy sample's errors (the whole principal under Others, Net Proceeds ₱0) are not copied.

**Submit** needs only a Loan Purpose. Status: Ready → In Progress →
For Checking → For Approval → Approved (Returned reopens it). Report Approvals lists it as **PN &
Disclosure** (`/admin/report-approvals/pn-disclosure`): both reports, each in its own card, one decision.

**State.** `review.pnDisclosure` (`PnDisclosureDraft`: loanPurpose, loanPurposeOther, signatories |
null, prepared / submitted, approval); actions `setPnDisclosure`, `submitPnDisclosure`,
`fillPnDisclosureSample` (the Loan Purpose; when the officer hasn't started a schedule, also a sample
Amortization Schedule, so no figure is blank), `clearPnDisclosureSample`.
`LoanProcessingDoc` gained `pnDisclosure`.

## Check and Approve (2026-12-14)

The Loan Processing documents — the **Processing Slip**, the **Amortization Schedule** and (2026-12-16) the **PN & Disclosure** — go
through Check → Approve in **Request → Report Approvals** after the officer Submits
(`src/sections/admin/loan-processing/`):

- **Statuses** (`LOAN_PROCESSING_APPROVAL_COPY`): Not Submitted → **For Checking** (Submit) →
  **For Approval** (Mark as Checked) → **Approved**; **Returned** when the checker or the approver sends
  it back. No Decline — the loan was approved at Credit Approval; this checks the computation.
- **Report Approvals**: one row each (Type "Processing Slip" / "Amortization Schedule", always listed),
  opening `/admin/report-approvals/processing-slip` or `/amortization-schedule`
  (`LoanProcessingApprovalDetailView`): header card, the report in a card, then **Your Check** (Mark as
  Checked / Return) while For Checking, **Your Decision** (Approve / Return) while For Approval. Return
  asks for a reason (dialog, navy — never red).
- **Return** reopens the officer's form (`submittedAt` cleared) with a notice above it: who returned
  it, at which step, and why. Submitting again clears it and starts at For Checking.
- **Officer's page**: the Submit card's line follows the progress ("waiting for checking / approval in
  Report Approvals", then "Approved … by …"). The report's sign-off: Prepared, Submitted, Checked and
  Approved By.
- **State**: `approval: LoanProcessingApproval` on `review.loanAvailment` and `review.amortization`
  (an older submitted document hydrates as For Checking); actions `checkLoanProcessing`,
  `approveLoanProcessing`, `returnLoanProcessing` (doc, by, reason).
- **Who**: whoever is signed in, in the demo. Who holds the checker / approver roles is **to confirm
  with Credit Ops / Finance**; in production the checker must not be the preparer and the approver not
  the checker (not enforced here — one login).

The Submit cards use the design system's single-action layout (`AdminDecisionCard`: a lone primary
sits at the right of the title).

## Not built yet

What happens after Submit (approval of the slip, release) — waiting for the business's flow. PDF
export of the slip.
