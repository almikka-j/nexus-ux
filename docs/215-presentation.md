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
management committee named as its **Required Approval Authority** (SMT,
CRECOM or EXECOM). One person **manages the presentation**; the committee's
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

`presentationStatus(draft, creditApprovalStatus)`:

| Status | When | Page |
|---|---|---|
| Not ready | The Credit Approval is not Approved / Approved with Conditions (incl. returned after presenting) | Everything read-only, nothing recorded is lost; no notice (removed 2026-11-26); the header reads "Not ready"; no sample data action |
| Preparing | Credit Approval approved, not presented yet | Editable; **Mark as Presented** enabled once nothing is missing |
| For Approval | Marked as presented | Still editable (minutes, availability, attendees); the committee votes in Report Approvals |

**No outcome rule (2026-11-26, "wag muna"):** votes are recorded and counted
("Approved n/m" — n approved out of m **Present** attendees of the required
committee); nothing turns them into an overall Approved / Declined. The
step counts as completed (`stepCompletedAt`) once presented.

## Manager page

Process-page layout (like Credit Approval): `ApplicationReviewHeader`
(`reviewStep="presentation"`), the Application Details card with the step
reports (`AdminOverflowActions`, G43), a Sections nav (Status · Reports ·
Presentation File · Minutes & Directives · Voting · Mark as Presented) beside
one card, in this order (2026-11-26):

- **Status** — Required Committee, Approved "n of m present", Presented On,
  Presented By (the assigned officer); the status badge on the header.
- **Reports** — the 11 system-generated reports, numbered, in two groups:
  **Credit Evaluation** (1 Initial Credit Checking, 2 Call Report, 3 Credit
  Investigation Report, 4 Appraisal Report, 5 Financial Evaluation Report,
  6 Bank Statement Analysis, 7 Credit Score) and **Bureau and Database
  Checks** (8 CIC, 9 CMAP, 10 NFIS/BAP, 11 Loandex — the Initial Credit
  Checking result). Each row has **Present**; the header has **Present all**.
- **Presenter** (`presentation-presenter-dialog.tsx`) — Present opens a
  full-screen modal showing that report's own page in an embedded frame (the
  admin layout drops its nav / header / settings inside a frame —
  `window.self !== window.top`), with the report's number, group and "n of
  11", **Previous / Next** (← / → keys too; Finish on the last), a progress
  line, open-in-new-tab and close. Present all starts at report 1.
- **Presentation File** — the deck: `AdminFileDropzone` (image / PDF) → a
  file row (`AdminFileTypeBadge`, file · date · who) with View, Download and
  Delete (confirm, neutral).
- **Minutes & Directives** — two `RichTextField`s, auto-saved.
- **Voting** — the progress / result of the required committee: "n of m
  present attendees approved" with a bar and Approved / Declined / Not yet
  counts ("Voting opens once it is marked as presented" before that), then
  one `FieldColumnTable` per committee: Attendee · Availability (Present /
  Absent tabs) · Vote · Last update · Remarks. The required committee's
  header shows "Approved n/m"; the others "Not required". Default roster
  (roles, pending the real one from the business): SMT — AMD Head, General
  Manager; CRECOM — Credit Head; EXECOM — General Manager, Legal Head. **Add
  Attendee** (Name / Position) per committee; only added attendees can be
  removed (confirm; their vote goes with them).
- **Mark as Presented** (`AdminDecisionCard`) — needs the **Application
  Profile at 100%** (2026-11-26; `useApplicationProfileStatus`), the
  presentation file, minutes and a Present attendee in the required committee
  (button stays disabled; no "missing" notice). Then reads "Presented on … —
  n of m present attendees approved so far."
- Toasts for upload / delete / add / remove / presented.

## Approver (Report Approvals)

`AdminApprovalHeaderCard` (Loan Amount from the submitted Credit Approval,
Committee, Approved n of m, Presented On) → the presentation read-only
(`PresentationContent editable={false}`) → **Your Vote**: pick yourself from
the required committee's **Present** attendees (no per-user login in the
prototype), Approve / Decline (`AdminSegmentedControl`), Remarks (required to
decline) → Save Vote (toast). Picking an attendee loads their current vote,
and the saved vote stays shown, so it can be changed. "Request not found" until For Approval.

## State

`review.presentation: PresentationDraft` (`presentation-types.ts`):
`file`, `minutes`, `directives` (HTML), `attendees: Record<'smt' | 'crecom' |
'execom', PresentationAttendee[]>` (`role`, `availability`, `vote`,
`remarks`, `updatedAt`, `added?`), `presentedAt`, `sampleData`. Helpers in
`presentation-state.ts` (`createInitialPresentation`, `hydratePresentation`,
`presentationStatus`, `approvedCount`, `missingToPresent`). Context:
`setPresentation`, `setPresentationAttendee`, `addPresentationAttendee`,
`removePresentationAttendee` (added only), `markPresented` (only when
nothing is missing), `votePresentation` (presented, required committee,
Present attendee, decline needs remarks), `fillPresentationSample`,
`clearPresentationSample`.

**Sample data** (floating settings, only once the presentation is open and
with a required committee): the deck (sample PDF, uploaded yesterday by the
officer), minutes and directives, every attendee's availability (the required
committee Present), and — if it is not complete — the **Application
Profile's own sample**, so it reads 100%. It does **not** mark it as
presented (2026-11-26, "wag muna presented yung status"): the status stays
Preparing, nobody has voted, and the manager still clicks Mark as Presented.
Before that, the Vote column reads "—" ("No vote yet" only once presented).
Remove Sample Data resets only a sample presentation — a real one is never
wiped. Samples carry `sampleVersion: 2`; an older stored sample (which was
marked presented with sample votes) loads back as Preparing with no votes.

## Pending from the business (not built)

- The real committee rosters, quorum and the voting / outcome rule.
- Per-user login for votes.
- What an outcome triggers downstream (loan release etc.).
