# Presentation Step Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the Presentation step after Credit Approval — a manager page (reports, deck, attendees, minutes, directives, Mark as presented) and an approver vote screen in Report Approvals.

**Architecture:** New `review.presentation` slice in AdminContext with pure state helpers (like `credit-approval-state.ts`); new `'presentation'` ReviewStep wired into nav, list, paths and step maps; two views built only from `src/components/admin-ui` (G-numbered) components.

**Tech Stack:** Next.js 14, React 18, TypeScript, MUI 5; node:test + vm/ts transpile tests (repo pattern, see `tests/credit-approval-state.test.mjs`).

**Spec:** `docs/superpowers/specs/2026-11-26-presentation-design.md`

## Global Constraints

- Styling only from docs/225 + `src/components/admin-ui`; the reference screenshot is content only.
- Icons: Solar `-bold-duotone` only (guard test `tests/admin-design-consistency.test.mjs`).
- Delete / remove is never red (neutral icon, default navy `ConfirmDialog` tone).
- Dates via `formatAdminDate` (MM/DD/YYYY · h:mm AM).
- Committees: `smt` "Senior Management Team (SMT)", `crecom` "Credit Committee (CRECOM)", `execom` "Executive Committee (EXECOM)" — the voting one is `review.creditApproval.approvalAuthority`.
- Default attendees (roles): smt — "AMD Head", "General Manager"; crecom — "Credit Head"; execom — "General Manager", "Legal Head".
- **No outcome rule:** never derive an overall Approved / Declined from votes; show "Approved n/m" only.
- Available only when `creditApprovalStatus(review.creditApproval)` is `approved` or `approved-with-conditions`.
- Fill with Sample Data leaves nothing blank; list pages always show the live row.
- Every logic change updates its docs section + `docs/240-tasks.md`.

## Review Focus

1. Credit Approval not approved yet → the page shows a notice ("Available once the Credit Approval is approved") and no inputs; the Report Approvals row reads "Not presented".
2. Credit Approval returned after a presentation started → the presentation keeps its data but the page is read-only with the notice; votes are not lost.
3. Required committee changes (approval authority edited before resubmission) → votes stay on their committee; "Approved n/m" counts only the current required committee.
4. An attendee switched to Absent after voting → their vote is kept but not counted in n/m (m = Present attendees of the required committee).
5. Removing an added attendee who voted → asks first; the vote goes with them.

---

### Task 1: Presentation state, types and sample

**Files:**
- Create: `src/sections/admin/presentation/presentation-types.ts`, `presentation-state.ts`, `presentation-options.ts`, `sample-presentation.ts`
- Test: `tests/presentation-state.test.mjs`

**Interfaces:**
- Produces:
  - `type Committee = 'smt' | 'crecom' | 'execom'`
  - `type PresentationAttendee = { id: string; role: string; availability: '' | 'present' | 'absent'; vote: '' | 'approved' | 'declined'; remarks: string; updatedAt: string | null; added?: boolean }`
  - `type PresentationFile = { fileName: string; fileData: string; uploadedAt: string; uploadedBy: string | null }`
  - `type PresentationDraft = { file: PresentationFile | null; minutes: string; directives: string; attendees: Record<Committee, PresentationAttendee[]>; presentedAt: string | null; sampleData: boolean }`
  - `type PresentationStatus = 'not-ready' | 'preparing' | 'for-approval'`
  - `COMMITTEES: { value: Committee; label: string }[]`, `PRESENTATION_STATUS_COPY: Record<PresentationStatus, { label: string; tone: SemanticTone }>` ("Not ready" neutral, "Preparing" warning, "For Approval" info)
  - `createInitialPresentation(): PresentationDraft`, `hydratePresentation(value): PresentationDraft`
  - `presentationStatus(draft, creditApprovalStatus: CreditApprovalStatus): PresentationStatus`
  - `approvedCount(draft, committee: Committee | ''): { approved: number; present: number }`
  - `missingToPresent(draft, committee: Committee | ''): string[]` → among `'Presentation file'`, `'Minutes'`, `'A present attendee in the required committee'`
  - `buildSamplePresentation(prev, committee: Committee | '', officer: string | null): PresentationDraft`

- [ ] **Step 1: Write the failing tests** (`tests/presentation-state.test.mjs`, vm loader like `credit-approval-state.test.mjs`)
  - `createInitialPresentation()` → attendees smt `['AMD Head','General Manager']`, crecom `['Credit Head']`, execom `['General Manager','Legal Head']`, all `availability ''`, `vote ''`; `file null`, `presentedAt null`.
  - `presentationStatus(d, 'for-review')` → `'not-ready'`; `(d, 'approved')` → `'preparing'`; with `presentedAt` set and `'approved-with-conditions'` → `'for-approval'`.
  - `approvedCount`: crecom with one Present approved + one Absent approved → `{ approved: 1, present: 1 }`; committee `''` → `{ approved: 0, present: 0 }`.
  - `missingToPresent(initial,'crecom')` → all three; after file + minutes `'<p>x</p>'` + Credit Head Present → `[]`; minutes `'<p></p>'` counts as empty.
  - `hydratePresentation({ attendees: { smt: 'x' } })` → falls back to the default smt roster; unknown keys dropped.
  - `buildSamplePresentation(initial,'crecom','Ramon Cruz')` → file set, minutes and directives non-empty, every crecom attendee Present, `presentedAt` set, `sampleData true`, at least one vote recorded and at least one blank (mixed).
- [ ] **Step 2: Run** `node --test tests/presentation-state.test.mjs` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** the four files with the signatures above (ids via `crypto.randomUUID()`; empty-HTML check strips tags).
- [ ] **Step 4: Run** the test — Expected: PASS.
- [ ] **Step 5: Commit** `feat(presentation): state, types and sample data`.

### Task 2: Wire the step (context, paths, nav, list, step maps, route)

**Files:**
- Modify: `src/auth/admin-context.tsx` (ReviewStep `| 'presentation'`; `review.presentation`; create/hydrate; actions), `src/routes/paths.ts` (`presentation(id)`, `reportApprovalsDetail` kind `'presentation'`), `src/layouts/admin/config-nav-admin.tsx` (item after Credit Approval; slug `'presentation'`), `src/sections/admin/application-list-view.tsx` (STEP_ORDER, STEP_LABELS, STEP_TO_PATH), `application-profile-view.tsx` (STEP_PAGE, STEP_LABELS), every other exhaustive `Record<ReviewStep, …>` tsc reports (`applicant-profile-view.tsx`, `application-details-card.tsx`, `admin-tokens.ts` STEP_TONE → `'info'`).
- Create: `src/app/admin/applications/[id]/presentation/page.tsx` (title "Presentation | HHC LMS Admin").
- Test: `tests/presentation-navigation.test.mjs`

**Interfaces:**
- Consumes: Task 1.
- Produces (AdminContext): `setPresentation(data: Partial<PresentationDraft>)`, `setPresentationAttendee(committee, id, data: Partial<PresentationAttendee>)` (stamps `updatedAt`), `addPresentationAttendee(committee, role)`, `removePresentationAttendee(committee, id)` (only `added`), `markPresented()` (sets `presentedAt` if `missingToPresent` is empty), `votePresentation(committee, id, vote, remarks)` (only when `for-approval`, attendee Present; decline needs remarks), `fillPresentationSample(officer)`, `clearPresentationSample()`.

- [ ] **Step 1: Failing test** — source assertions: nav has `title: 'Presentation'` after Credit Approval with `applicationsByStep('presentation')`; `paths.admin.presentation('x')` → `/admin/applications/x/presentation`; list STEP_ORDER ends `'creditApproval', 'presentation'`; page file renders `PresentationView`.
- [ ] **Step 2: Run** — Expected: FAIL.
- [ ] **Step 3: Implement**; `npx tsc --noEmit -p .` lists every exhaustive map — fill each.
- [ ] **Step 4: Run** the test + `npx tsc --noEmit -p .` — Expected: PASS, no errors.
- [ ] **Step 5: Commit** `feat(presentation): new step wired into nav, list, paths and context`.

### Task 3: Manager page

**Files:**
- Create: `src/sections/admin/presentation/presentation-view.tsx`, `presentation-sections.tsx` (ReportsToPresent, PresentationFileCard, AttendeesCard, MinutesCard — shared read-only/editable via `editable` prop)
- Test: `tests/presentation-view.test.mjs`

**Interfaces:**
- Consumes: Task 1 helpers, Task 2 context actions; `creditApprovalReportLinks()` (credit-approval-report-content) for step report links plus Credit Approval result (`paths.admin.creditApprovalResult`) and bureau checks (CIC / CMAP / NFIS-BAP / Loandex → `paths.admin.creditCheckingResult`).
- Produces: `PresentationView`; `PresentationContent({ draft, committee, editable, onAttendee, onAdd, onRemove, onChange })` reused by Task 4.

- [ ] **Step 1: Failing tests:** not approved → `AdminNotice` "Available once the Credit Approval is approved" and no `AdminDecisionCard`; approved → sections in order Status, Reports to present, Presentation file, Attendees, Minutes & Directives; attendees table per committee with columns `['Attendee','Availability','Vote','Last update','Remarks']`, non-required committee shows "Not required"; Mark as presented disabled while `missingToPresent` non-empty (no notice listing them — user removed that pattern on Credit Approval); `ApplicationReviewHeader reviewStep="presentation"`; page action "Fill with Sample Data" calls `fillPresentationSample`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** with `AdminSectionNav`, `adminCardSx`, `AdminNumberedSectionHeader`, `FieldColumnTable labelColumn={false} dashed`, `AdminChoiceTabs` (Present / Absent), `AdminFileDropzone` + `AdminFileTypeBadge` row (View / Download / Delete), `RichTextField` (no label, section header names it), `AdminDecisionCard`, `useAdminToast`, Add Attendee inline (`AdminInlineEdit`, one text field "Name / Position").
- [ ] **Step 4: Run** tests + tsc + `npx eslint --fix` on the folder — PASS.
- [ ] **Step 5: Browser check** (Playwright script in scratchpad): sample on → nothing blank; screenshot the page. **Commit** `feat(presentation): manager page`.

### Task 4: Approver screen in Report Approvals

**Files:**
- Create: `src/sections/admin/presentation/presentation-approval-detail-view.tsx`
- Modify: `src/app/admin/report-approvals/[kind]/page.tsx` (`presentation`), `src/sections/admin/report-approvals-view.tsx` (row "Presentation": Details `{committee label} · Approved n/m`, Submitted On = `presentedAt`, status badge from `PRESENTATION_STATUS_COPY`, plus "Not presented" when not for-approval)
- Test: extend `tests/presentation-view.test.mjs`

**Interfaces:**
- Consumes: Task 3 `PresentationContent` (editable false); Task 2 `votePresentation`.

- [ ] **Step 1: Failing tests:** "Request not found" until `for-approval`; header chips Loan Amount, Committee, Approved n/m, Presented On; Your Vote: attendee pick lists only the required committee's Present attendees; Decline without remarks → Save disabled; Save calls `votePresentation(committee, id, vote, remarks)`; the report row navigates to `reportApprovalsDetail('presentation')`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS + tsc + lint.
- [ ] **Step 5: Browser check** (vote once, n/m updates on both screens). **Commit** `feat(presentation): approver vote in Report Approvals`.

### Task 5: Docs and final verification

**Files:**
- Create: `docs/215-presentation.md` (maintenance header like 175).
- Modify: `docs/165-request-report-approvals.md` (Presentation row), `docs/175-credit-approval.md` (what follows an approval), `docs/240-tasks.md`.

- [ ] **Step 1:** Write the docs.
- [ ] **Step 2:** Full suite `node --test tests/*.mjs` — Expected: only the 2 known failures (`financial-statement-details`, `financial-statement-modal`); `npx tsc --noEmit -p .`; `next build` in a scratch worktree (new state slice + route).
- [ ] **Step 3: Commit** `docs(presentation): step doc + report approvals / credit approval / tasks`.
