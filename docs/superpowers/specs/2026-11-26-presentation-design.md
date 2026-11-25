# Presentation (Application → Presentation) — design

Status: approved 2026-11-26 (1 yes, 2 yes, 3 attendees can be added, 4 no outcome rule yet). Reference: the staging
"Management Approval Reports" page (content only — its look is not copied;
everything uses docs/225 and `src/components/admin-ui`).

## Intent

After Credit Approval, the loan is **presented to the management committee**
that the Credit Approval named as its Required Approval Authority (SMT,
CRECOM or EXECOM). One person **manages the presentation** (prepares it,
presents the reports, records minutes and directives); the **committee
members vote** on it. The committee's vote is the final management approval.

## Decisions (my calls — correct any)

1. **A separate step after Credit Approval, not a replacement.** The Credit
   Approval review in Report Approvals stays as it is (credit review). An
   application reaches Presentation once its Credit Approval is **Approved**
   or **Approved with Conditions**. Reason: it keeps the existing flow intact
   and matches "tab sa baba ng Credit Approval".
2. **The committee that votes = Credit Approval's Required Approval Authority.**
   All three committees are shown (like the reference) so the record is
   complete, but only the required one votes; the others read "Not required".
3. **Attendees start as roles, not invented people** (from the reference):
   SMT — AMD Head, General Manager; CRECOM — Credit Head; EXECOM — General
   Manager, Legal Head. **The manager can add attendees** to any committee
   (a name / position) and remove added ones. The real roster comes from the
   business (flag).
4. **No outcome rule yet (user, 2026-11-26: "wag muna").** The required
   committee's Present attendees each vote Approve / Decline with remarks;
   the system only records the votes and shows **Approved n/m**. It never
   turns the votes into an overall Approved / Declined. Status is
   Preparing → For Approval (after Mark as presented). Absent attendees
   don't vote.
5. **Decline / return** reopens nothing upstream yet (no loan release exists
   to gate). Recorded only.

## Screens

### 1. Presentation list — `paths.admin.applicationsByStep('presentation')`
The shared `ApplicationListView`; the live application always on top (memory
rule). Nav: Application → **Presentation**, after Credit Approval.

### 2. Presentation page (manager) — `/admin/applications/[id]/presentation`
Process-page layout like Credit Approval (ApplicationReviewHeader,
ApplicationDetailsCard with the step reports via `AdminOverflowActions`,
Sections nav, cards):

- **Status summary** — committee required, Approved n/m, status badge
  (Preparing / For Approval), presented on.
- **Reports to present** — one row per report (Initial Credit Checking, Call
  Report, Credit Investigation, Appraisal, Financial Evaluation, Bank
  Statement Analysis, Credit Score, Credit Approval, CIC / CMAP / NFIS-BAP /
  Loandex checks) with its status and View (new tab). File-list row style.
- **Presentation file** — `AdminFileDropzone` upload (the deck), View /
  Download / Delete (neutral), empty state "No presentation file yet".
- **Attendees** — per committee (`FieldColumnTable`): Attendee · Availability
  (Present / Absent pick, set by the manager) · Vote (badge) · Last update ·
  Remarks. Footer line "Approved n/m". Non-required committees greyed
  "Not required". **Add Attendee** per committee (name / position); added
  attendees can be removed (neutral, confirm).
- **Minutes** and **Directives** — `RichTextField` each, auto-saved, toast.
- **Mark as presented** (`AdminDecisionCard`) — stamps `presentedAt`, opens
  voting. Needs: the file, minutes, and at least one Present attendee in the
  required committee.

### 3. Approver — Request → Report Approvals
New row **"Presentation"** (Details: committee · Approved n/m; status) →
`paths.admin.reportApprovalsDetail('presentation')`:
`AdminApprovalHeaderCard` (Loan Amount, Committee, Approved n/m, Presented On)
→ the presentation read-only (reports list, file, minutes, directives,
attendees) → **Your Vote** (`AdminDecisionCard`): pick yourself from the
required committee's Present attendees (prototype has no per-user login),
Approve / Decline + remarks (remarks required to decline) → Save Vote, toast.
"Request not found" until presented.

## State — `review.presentation` (AdminContext, localStorage)
```
{ file: { fileName, fileData, uploadedAt, uploadedBy } | null,
  minutes: string, directives: string,           // HTML
  attendees: Record<'smt'|'crecom'|'execom', {
    role: string, availability: '' | 'present' | 'absent',
    vote: '' | 'approved' | 'declined', remarks: string, updatedAt: string | null }[]>,
  presentedAt: string | null, sampleData: boolean }
```
Derived: `presentationStatus()` → not-ready | preparing | for-approval
(no approved / declined — no outcome rule yet). Attendees carry `added: true`
when the manager added them (removable). Context: `setPresentation`, `markPresented`,
`votePresentation(committee, index, vote, remarks)`, fill / clear sample.
`ReviewStep` gains `'presentation'` (step timestamps, list, STEP_PAGE, labels).

## Sample data
Fills everything (memory rule): sample deck PDF, minutes and directives
text, the required committee's attendees Present, presented yesterday, and
votes so the approver screen shows a mix (e.g. 1/2 approved). Values agree
with the Credit Approval (amount, committee).

## Not in scope / flagged for the business
- The real committee rosters and quorum / voting rule (Credit Policy) — the
  outcome rule is deliberately not built yet.
- Per-user login for votes (prototype picks the attendee).
- What a Declined presentation triggers downstream.

## Files (planned)
- `src/sections/admin/presentation/` — types, state, options, view, sections,
  approval detail view, sample.
- `src/app/admin/applications/[id]/presentation/page.tsx`; Report Approvals
  `[kind]` route gains `presentation`.
- `admin-context.tsx`, `config-nav-admin.tsx`, `paths.ts`,
  `application-list-view.tsx`, `report-approvals-view.tsx`,
  `application-profile-view.tsx` (STEP_PAGE / labels).
- Docs: new `docs/215-presentation.md`; 165, 175, 225 (if a new global),
  240-tasks. Tests per file like the Credit Approval ones.
