# Presentation (Application → Presentation)

> **Maintenance rule:** update this file whenever anything under
> `src/sections/admin/presentation/` or `review.presentation` changes.
> Companion to `docs/175-credit-approval.md` (the step before — its Required
> Approval Authority names the committee), `docs/165-request-report-approvals.md`
> (the approver's row and detail page) and `docs/225-admin-design-system.md`.
> Design: `docs/superpowers/specs/2026-11-26-presentation-design.md`; plan:
> `docs/superpowers/plans/2026-11-26-presentation.md`.

## What this is

After the Credit Approval is approved, the loan is presented to the
management committee(s) named as its **Required Approval Authority** (SMT,
CRECOM and / or EXECOM — several can be required, 2026-12-03; every required committee is
highlighted and listed first in the Voting table, the approver header lists them all). One person **manages the presentation**; the committee's
**present attendees vote**. Reference: the staging "Management Approval
Reports" page — content only, the look is the design system's.

- **Nav:** Application → **Presentation**, after Credit Approval
  (`paths.admin.applicationsByStep('presentation')`, the shared
  `ApplicationListView`; the live application always on top).
- **Page:** `paths.admin.presentation(id)` →
  `/admin/applications/[id]/presentation` (`PresentationView`). Its "Application
  List" back link returns to the Presentation list.
- **Approver:** Request → Report Approvals → **Presentation** row →
  `paths.admin.reportApprovalsDetail('presentation')`
  (`PresentationApprovalDetailView`).

## When it opens

**Always open — For Approval** (2026-11-26): the Presentation page, its
Report Approvals row and the approver screen no longer wait for the Credit
Approval (earlier: Not ready until it was approved), and there is no
separate "presented" step. `presentationStatus()` returns `for-approval`.

**No outcome rule (2026-11-26, "wag muna"):** votes are recorded and counted
("Approved n/m" — n approved out of m **Present** attendees, across
committees); nothing turns them into an overall Approved / Declined, and the
step is never stamped completed.

**Application Profile at 100%** (2026-11-26): by the Presentation the
profile is complete — opening the page completes it (its own sample in this
prototype) when anything is missing, and the "For this stage, add to the
Application Profile" notice is not shown here (no `profileStage`).

## Manager page

Process-page layout (like Credit Approval): `ApplicationReviewHeader`
(`reviewStep="presentation"`, status on the header), the Application
Details card with the step reports (`AdminOverflowActions`, G43), a Sections
nav (Report List · Voting · Minutes & Directives) beside **separate cards**,
like the other process pages (Credit Scoring): each card opens with
`AdminCardHeading` (G44 — title and subtitle on the left, the action on the
right) — no section pill bars and
no outer "Presentation" card (2026-11-26). The Status section, the
Presentation File and Mark as Presented were removed. Order:

- **Application Details card actions** (2026-11-26, latest): just **View full application** and **View all officer notes** — the manage buttons (Adjust Collateral, Manage / View Credit Approval, Manage Pre-Screening) were removed.
- **Changes (2026-12-02, latest):** **Additional Files removed** (card, Sections nav item, `attachments` state and sample). **Decision** (`presentation-decision.tsx`) is the standard decision card (docs/225 G10, like Financial Evaluation / Call Report — "Proceed application?", buttons, no segmented control; `resolved` once Proceeded or Declined) with four buttons: **Proceed to Reviews and Approval** (only once every attendee has voted — `decidePresentation`; opens the new Reviews and Approval page, `docs/218-reviews-and-approval.md`), **Proceed to CRECOM** / **Proceed to EXECOM** (a modal to **select who attends — a dropdown multi-select** (`MultiSelectField`, as the Credit Approval's Legal Documents: chips in the field, a checkbox per option) from `COMMITTEE_MEMBERS` (prototype names); anyone already on that committee's vote is left out; **Add to the Vote** → `escalatePresentation`), **Decline** (outlined; a "Reason for declining" dialog, reason required — `declinePresentation`). While waiting on CRECOM / EXECOM an info notice names who still has to vote. New **Legal Notes** card after Minutes & Directives (`RichTextField`, auto-saved, `draft.legalNotes`; read-only for approvers and on Reviews and Approval). Sample data fills Legal Notes; Fill with Sample Votes also decides Proceed to Reviews and Approval.
- **Changes (2026-11-26):** **no Availability** — every attendee votes (`presentVoters` = all attendees; "Approved n of m attendees"); the Report List has **View Report** per row (no Present / Present all, no Revise Financial Evaluation Report — `presentation-revise-report.tsx` removed); a **Decision** card at the bottom (`presentation-decision.tsx`, Sections nav "Decision"): **Proceed** (to Legal — `decidePresentation`, only once every attendee has voted: `allVoted`), **Proceed to CRECOM**, **Proceed to EXECOM** — those open a modal to add that committee's attendees (Name, Position, Add Attendee; **Add to the Vote**): they join the Voting list as "No vote yet" (`escalatePresentation` — adds them, records `decision`, `decidedAt` / `decidedBy` and an `escalations` entry) and the card reads "waiting for … to vote". Proceed then waits for their votes too.
- **Report List** (card; **Present all** on the right) — the 11
  system-generated reports as **one list, no numbers or categories**, in the
  admin table pattern, **compact** (a "Report" column and Present on the right; 2026-11-26): Initial Credit Checking, Call Report, Credit Investigation
  Report, Appraisal Report, Financial Evaluation Report, Bank Statement
  Analysis, Credit Score, CIC Check, CMAP Check, NFIS/BAP Check, Loandex Check
  (the four checks open the Initial Credit Checking result). Each row has
  **Present**.
- **Presenter** (`presentation-presenter-dialog.tsx`) — Present opens a
  full-screen modal showing that report's own page in an embedded frame (the
  admin layout drops its nav / header / settings inside a frame —
  `window.self !== window.top`; the report pages' own Back and export are
  hidden there too), with the **report list on the left** (`AdminSectionNav`
  picker mode, titled "Reports", the current one highlighted — click any to
  skip ahead or go back; 2026-11-26, replaced a dropdown), "Report n of 11"
  and the report name on top, **Previous / Next** (← / → keys too; Finish on the last), a progress
  line, open-in-new-tab and close. Present all starts at report 1.
- **Revise Financial Evaluation Report** (2026-11-26, presenter only — beside Present all in the Report List header; `presentation-revise-report.tsx`): one button, no dropdown — opens the Financial Evaluation page in a new tab (the presentation stays open), where the Financial Statement, Financial Highlights, Bank Loans and Bank Statement are revised; the report pages then show the revision.
- ~~**Additional Files**~~ (removed 2026-12-02) (card after the Report List, 2026-11-26) — **Attach Additional Files** in the header (presenter only) opens an inline form (`AdminInlineEdit`, like the Application Profile's Add Document): **Document Name** (type-ahead `Autocomplete freeSolo` — Presentation Deck, Collateral Photos, Site Visit Photos, Business Photos, Supporting Documents, Other; any name works) and the file (`AdminFileDropzone single`, image or PDF) → **Upload Document** (needs both). Stored in `draft.attachments` (document name, file name, data URL, when, by the officer). Compact admin table: Document (`AdminFileTypeBadge` + the document name, the file name under it) · Attached (date-time, officer under it) · **View** (`openAdminDocument`) and, for the presenter, a neutral Remove (confirm dialog). Approvers see the list read-only with View. Empty: "No additional files attached". Sample data attaches Presentation Deck and Collateral Photos (the sample PDF). Sections nav: Report List, Additional Files, Voting, Minutes & Directives.
- **Voting** (card; **Add Attendee** on the right) — the progress / result
  ("n of m present attendees approved", a bar, Approved / Declined / Not
  yet) and **one attendee list, categorized by committee**, in the **admin
  table pattern**, **compact** (docs/225 "Admin table": `AdminTableCard compact`,
  `adminTableHeadRowSx` / `adminTableBodyRowSx`; the **name** with the
  **position** under it, no avatar — 2026-11-26), the required committee
  first: Attendee · Committee (SMT / CRECOM / EXECOM badge, navy for the
  required one) · Availability (Present / Absent tabs) · Vote (**each
  attendee's own vote** — Approved / Declined, "No vote yet" when present,
  "—" otherwise) · Last Update · Remarks (up to two lines, the full remark on
  hover). **Every present attendee votes**
  (2026-11-26), whatever their committee; the Required Approval Authority
  is only highlighted. Default roster with prototype names until the
  business gives the real one: SMT — Ana Dizon (AMD Head), Roberto Lim
  (General Manager); CRECOM — Jaime Reyes (Credit Head); EXECOM — Roberto Lim
  (General Manager), Carmela Santos (Legal Head). **Add Attendee** opens
  just **Name** (2026-12-02; was Name · Position · Committee) — a type-ahead (`Autocomplete
  freeSolo`) suggesting `PEOPLE_DIRECTORY` (the roster and the CRECOM / EXECOM members, name with
  the position under it, anyone already on the vote left out); a suggested person brings their
  position, any other name is added without one; they join the required committee; only added attendees can be
  removed (confirm; their vote goes with them).
- **Minutes & Directives** (card, at the bottom) — the presenter's form: two `RichTextField`s with placeholders ("Summary of the application, key findings from the reports, risks and recommendation" / "What the committee directed — action items, who is responsible, due dates"), auto-saved.
- Toasts for add / remove.

- **Reused by Reviews and Approval (2026-12-10):** the Presentation's attendees (every committee) are copied as the voters of Reviews and Approval's **Memorandum Approval**, and `PresentationVotes` now takes any `{ attendees }` (the memo's vote uses the same table) — `docs/218-reviews-and-approval.md`.

## Approver (Report Approvals)

**2026-12-03 (latest):** the header card's facts (five, like the other approval headers): **Loan
Amount** (the submitted Credit Approval's recommendation, else the amount applied for — never "—"
for want of a snapshot), **Committee** (short names: "CRECOM, EXECOM"), **Votes** ("n of m
approved"), **Presented By** (the assigned officer), **Credit Approval** (decided, else submitted
date). The page is wider (`maxWidth="lg"`, was `md`) so the Voting table fits;
**Minutes & Directives** and **Legal Notes** show read-only only once the presenter has written
something (no empty cards while voting); **Your Vote** is the standard decision card (docs/225 G10,
like Your Decision on the other approval pages) — **Approve** (green), **Decline** (outlined,
destructive) and **Defer** — Decline / Defer open a "Reason for declining / deferring" dialog
(Confirm needs the reason); the saved vote shows as a notice above the buttons (toned by the vote,
with the remarks) and can be changed. The segmented control and the Remarks box are gone.

`AdminApprovalHeaderCard` (Loan Amount from the submitted Credit Approval,
Committee, Approved n of m, Credit Approval Date) → the presentation read-only
(`PresentationContent editable={false}`; the Report List has **View** per report instead of Present, and no Present all — View opens the same full-screen viewer at that report, 2026-11-26) → **Your Vote** (2026-11-26): no attendee field — the approver votes as themself, the fixed simulated approver of the other approval pages (`PRESENTATION_APPROVER` = Jaime Reyes, found on the list by `approverVoter`); the subtitle reads "Voting as Jaime Reyes — Credit Head · CRECOM". Choices **Approved / Declined / Deferred** (`AdminSegmentedControl`); Remarks required for Declined and Deferred (`voteNeedsRemarks`) → Save Vote (toast). Voting also marks them Present. The saved vote stays shown, so it can be changed; when the approver is not on the list the card says so and has no vote. The fields look like the other Decision cards (no floating labels, 13px). "Request not found" only without an application. Votes show as Approved (green), Declined (red), Deferred (amber) in the Voting table, with a "deferred" count beside approved / declined. Fill with Sample Votes: all approve except one who defers and the last who declines. The Voting card reads "Who attended and how each one voted. Cast your vote below." here.

## State

`review.presentation: PresentationDraft` (`presentation-types.ts`):
`minutes`, `directives` (HTML), `attendees: Record<'smt' | 'crecom' |
'execom', PresentationAttendee[]>` (`name`, `role` = position, `availability`, `vote`,
`remarks`, `updatedAt`, `added?`), `decision` ('' | proceed | proceed-crecom | proceed-execom |
declined), `remarks` (Decline's), `decidedAt` / `decidedBy`, `escalations` (committee, names,
attendee ids, when, by), `legalNotes` (HTML), `sampleData`, `sampleVersion` (and a `file` field no
longer shown; `attachments` removed 2026-12-02). Helpers in `presentation-state.ts`
(`createInitialPresentation`, `hydratePresentation`, `presentationStatus`,
`approvedCount`). Context: `setPresentation`, `setPresentationAttendee`,
`addPresentationAttendee`, `removePresentationAttendee` (added only),
`votePresentation` (open, any Present attendee, decline needs remarks), `decidePresentation`,
`escalatePresentation`, `declinePresentation` (2026-12-02), `fillPresentationSample`, `clearPresentationSample`.

**Sample data** (floating settings — always available on the Presentation
page and the approver screen, 2026-11-26; it is a demo): minutes and directives, every attendee's availability (the
required committee Present), **no votes** — the committee votes in Report
Approvals. Remove Sample Data resets only a sample presentation — a real one
is never wiped. **Fill with Sample Votes** (second floating action, 2026-11-26; also always available, on both screens): the sample plus every attendee Present and voted — all Approved except the last, who Declines with a remark — stamped a few minutes apart (`buildSampleVotes`). Samples carry `sampleVersion: 2`; an older stored sample
(with sample votes) loads back without them.

## Pending from the business (not built)

- The real committee rosters, quorum and the voting / outcome rule.
- Per-user login for votes.
- What an outcome triggers downstream (loan release etc.).
