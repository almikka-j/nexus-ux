# Profile Application History & Global Admin Table Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Account Solicitation table the single global admin table design, apply it to every admin data table, and rebuild the Applicant Profile around a design-system identity card and a per-application **Application History** that lists each application's loan releases.

**Architecture:**
- **Table:** the table recipe in `docs/225-admin-design-system.md` §6 is copied by hand into 8 files today. It becomes shared primitives in `src/components/admin-ui/admin-table.tsx`, and every admin table migrates onto them, Account Solicitation first as the visual reference.
- **Application History:** a new pure module, `application-history.ts`, produces one entry per application, each with zero or more loan releases. The profile renders it with the shared table plus a new expandable-row primitive.
- **Identity card:** the profile's identity card adopts the `ApplicationDetailsCard` header pattern and shared tokens.

**Tech Stack:** Next.js 14 App Router, React 18, TypeScript, MUI v5, `src/components/admin-ui` tokens, Node built-in test runner (`node --test`) with the TypeScript-transpile + `node:vm` harness used by `tests/*-density.test.mjs`.

**Spec:** the user's request of 2026-10-28 (no separate spec doc). It is quoted here because the plan argues from it:
> 1. In the profile, show **Application History** instead, because one application can have many loan releases.
> 2. In the profile, make the personal details card at the top follow the card design.
> 3. Make the tables a global design, like the Account Solicitation design, and then implement it.
> 4. Every change must follow the global design. If something isn't in the global design yet, say so.

Related docs: `docs/225-admin-design-system.md`, `docs/226-admin-design-consistency-migration.md`, `docs/065-admin-applicant-profile.md`.

## Not in the global design yet (flagged per requirement 4)

These are needed by this plan but have no entry in `docs/225-admin-design-system.md`. **Decision for the user:** this plan adds each one to the global design (Task 1 or Task 5) rather than inventing it locally on one page. Say if any should be dropped.

| # | Gap | Today | Plan |
|---|---|---|---|
| G1 | **Shared table component** | §6 is "recipe only — pending component extraction"; 8 hand-copied implementations | Task 1: `AdminTable*` primitives |
| G2 | **Table toolbar** (search + filter chips bar) | Only on Account Solicitation (`#F7F8FB` bar, `p: 1`, radius 14) | Task 1: `adminTableToolbarSx` |
| G3 | **Empty state** | Two competing variants: a card with a 48px icon (lists) vs a dashed box (doc 180) | Task 1: one `AdminTableEmptyState` (the card variant used by Account Solicitation) |
| G4 | **Avatar** (initial + per-email palette) | `getAvatarPalette` duplicated in `application-list-view.tsx` and `applicant-profile-view.tsx` | Task 1: `AdminAvatar` + `getAdminAvatarPalette` |
| G5 | **Type / category pill** | Ad-hoc `Chip` colours per page (Fee Approvals, Report Approvals) and a grey box (Account Solicitation) | Task 1: `AdminTypePill` (tone from `TONE_COLORS`) |
| G6 | **Expandable / nested table rows** | None anywhere | Task 5: `AdminTableExpandableRow` |
| G7 | **Identity-card header** (avatar + name + contact) | Listed as a known exception in §13 | Task 6: documented pattern, removed from §13 |
| G8 | **Loan release data** | No model in `RegistrationContext` / `AdminContext` | Task 4: deterministic simulated data, recorded under Fabricated Claims |

Not needed now: pagination. No admin table pages its rows.

## Global Constraints

**Table values.** Copy these verbatim from `docs/225-admin-design-system.md` §6 and `application-list-view.tsx`:

| Part | Values |
|---|---|
| Header `th` | `bgcolor: '#FBFBFD'`, `borderBottom: '1px solid #E1E4ED'`, `fontSize: 11`, `fontWeight: 700`, `color: '#8891A6'`, `textTransform: 'uppercase'`, `letterSpacing: '0.05em'`, `py: 1.5`, `px: 2` |
| Body `td` | `borderColor: '#EEF0F5'`, `py: 1.375`, `px: 2`; last row `borderBottom: 0`; no zebra |
| Clickable row | `cursor: 'pointer'`, hover `bgcolor: '#FAFBFF'`, `transition: 'background-color 0.12s ease'` |
| Wrapper | `TableContainer` with `{ ...adminCardSx, p: 0, overflowX: 'auto' }` |
| Primary cell | 30px avatar (12.5px/700), name 13.5px/600 `#14172A`, sub-line 11.5px `#98A1B3` tabular-nums |
| Amounts | 13px/700 `#14172A`, `fontVariantNumeric: 'tabular-nums'`, right-aligned |
| Body text | 13px `#5A6273` |
| Toolbar | `p: 1`, `borderRadius: '14px'`, `bgcolor: '#F7F8FB'`, `border: '1px solid #EEF0F5'` |

**Other rules:**
- Use `adminPageSx`, `adminCardSx`, `ADMIN_CARD_STACK_SPACING`, `adminTypographySx` and `TONE_COLORS`. Do not add a second token system.
- Status uses the existing `StatusBadge`.
- No new dependencies.
- Do not change any table's columns, row data, click destinations, filters, or sorting. This is a visual and structural migration only (except the profile, Tasks 4–6).
- Fabricated data must be deterministic: `hashSeed`, never `Math.random()`.
- Every task: failing test first, then implementation, then `npm run lint` and `npx tsc --noEmit` clean, then one focused commit.
- Update the affected doc section only (`docs/225`, `docs/065`, `docs/226`, plus that day's `docs/240-tasks.md`).

## Review Focus

- **Long values in fixed-layout tables:** names, purposes and officer lists must ellipsis-clip with the full value in `title`, never widen the table past its container.
- **Narrow screens (~360px):** every migrated table scrolls horizontally inside its card (`overflowX: 'auto'`); the page itself never scrolls sideways.
- **Non-clickable rows:** e.g. Account Solicitation's non-actionable sample rows get no hover and no pointer.
- **Application with zero releases:** the current, in-progress application must say "No loan releases yet", not show an empty sub-table.
- **Sample vs live profile:** a sample borrower (not the live application) must render Application History and the identity card without touching live state.

---

### Task 1: Global admin table primitives

**Files:**
- Create: `src/components/admin-ui/admin-table.tsx`
- Modify: `src/components/admin-ui/index.ts` (add `export * from './admin-table';`)
- Modify: `docs/225-admin-design-system.md` §6 (replace "Admin table (recipe, not a component)" with the component reference; add G2–G5)
- Test: `tests/admin-table.test.mjs`

**Interfaces — Produces** (all exported from `src/components/admin-ui`):

```ts
export const adminTableHeadRowSx: SxProps<Theme>;                 // header th values (Global Constraints)
export function adminTableBodyRowSx(options?: { clickable?: boolean }): SxProps<Theme>;
export const adminTableToolbarSx: SxProps<Theme>;                 // toolbar values
export function AdminTableCard(props: { children: ReactNode; minWidth?: number; sx?: SxProps<Theme> }): JSX.Element;
// TableContainer (wrapper values) > Table sx={{ minWidth, tableLayout: 'fixed', borderCollapse: 'separate' }}
export function getAdminAvatarPalette(seed: string): { bg: string; text: string };   // moved verbatim from application-list-view.tsx
export function AdminAvatar(props: { seed: string; name: string; size?: 30 | 52 | 60 }): JSX.Element; // initial = name[0].toUpperCase()
export function AdminTablePrimaryCell(props: { seed: string; title: string; subtitle?: ReactNode; badge?: ReactNode; onTitleClick?: (e: React.MouseEvent) => void }): JSX.Element;
export function AdminTypePill(props: { label: string; tone?: SemanticTone }): JSX.Element; // bg/text from TONE_COLORS[tone], default 'neutral'; 11.5px/600, px 1, py 0.3, radius 6px
export function AdminTableEmptyState(props: { icon: string; title: string; description: ReactNode; action?: ReactNode }): JSX.Element; // adminCardSx, p { xs: 4, md: 6 }, centered, 48px #C7CCDA icon, title cardTitle
```

- [ ] **Step 1: Write the failing tests** in `tests/admin-table.test.mjs`, using the `transpileModule` + `runInNewContext` harness from `tests/credit-investigation-density.test.mjs`:
  - `head row uses the global header values`: assert every value in the "Header `th`" row of Global Constraints on `adminTableHeadRowSx['& th']`.
  - `clickable body row gets hover and pointer; static row gets neither`: `adminTableBodyRowSx({ clickable: true })` has `cursor: 'pointer'` and `'&:hover'.bgcolor === '#FAFBFF'`; `adminTableBodyRowSx()` has neither; both have `'& td'.py === 1.375` and `'&:last-of-type td'.borderBottom === 0`.
  - `AdminTableCard wraps a fixed-layout table`: rendered root is `TableContainer` with `sx.p === 0` and `sx.overflowX === 'auto'`; child `Table` has `tableLayout: 'fixed'` and the passed `minWidth`.
  - `avatar palette is deterministic`: `getAdminAvatarPalette('a@x.com')` deep-equals itself on a second call, and its values come from the moved palette list.
  - `AdminTypePill uses TONE_COLORS`: `tone: 'info'` gives `bgcolor === TONE_COLORS.info.bg` and `color === TONE_COLORS.info.text`.
  - `AdminTableEmptyState renders icon, title and description`.
- [ ] **Step 2: Run** `node --test tests/admin-table.test.mjs`. Expected: FAIL with "Cannot find module" / missing file.
- [ ] **Step 3: Implement `admin-table.tsx`** with the signatures above and the Global Constraints values; move `AVATAR_PALETTES` and `getAvatarPalette` from `application-list-view.tsx` (keep the hash algorithm byte-for-byte so colours don't change).
- [ ] **Step 4: Run** `node --test tests/admin-table.test.mjs`. Expected: PASS. Then `npm run lint` and `npx tsc --noEmit`: clean.
- [ ] **Step 5: Update `docs/225` §6** (component reference, G2–G5) and commit: `feat: add global admin table primitives`.

---

### Task 2: Account Solicitation adopts the primitives (reference table)

**Files:**
- Modify: `src/sections/admin/application-list-view.tsx` (toolbar ≈ :407–418, table ≈ :561–850, empty state ≈ :852–870, avatar palette ≈ :115–125)
- Test: `tests/admin-design-consistency.test.mjs` (append)

**Interfaces — Consumes:** Task 1's `AdminTableCard`, `adminTableHeadRowSx`, `adminTableBodyRowSx`, `adminTableToolbarSx`, `AdminTablePrimaryCell`, `AdminTypePill`, `AdminTableEmptyState`, `getAdminAvatarPalette`.

- [ ] **Step 1: Write the failing source-level test** `account solicitation uses the global table primitives`:
  - The source matches `/<AdminTableCard/`, `/adminTableHeadRowSx/`, `/adminTableBodyRowSx\(\{ clickable: isActionable \}\)/`, `/<AdminTablePrimaryCell/`, and `/<AdminTableEmptyState/`.
  - It does **not** match `/bgcolor: '#FBFBFD'/` or `/function getAvatarPalette/`.
- [ ] **Step 2: Run** `node --test tests/admin-design-consistency.test.mjs`. Expected: the new test FAILS.
- [ ] **Step 3: Replace** the inline header, row, wrapper, avatar, Type box and empty state with the primitives.
  - The Type column uses `AdminTypePill` with `tone: 'neutral'`, keeping the grey look.
  - The "Sample" tag is passed as `AdminTablePrimaryCell`'s `badge`.
  - `handleNameClick` is passed as `onTitleClick`.
  - Keep `minWidth={1180}`, the column widths, the optional columns, and the officer popover unchanged.
- [ ] **Step 4: Run** the full suite (`node --test tests/*.test.mjs`): no new failures. Then lint and tsc clean. Load `/admin/account-solicitation` (HTTP 200) and visually compare against `HEAD~` (expected: identical).
- [ ] **Step 5: Commit:** `refactor: build account solicitation on global table primitives`.

---

### Task 3: Migrate every other admin table

**Files (modify):**
- `fee-approvals-view.tsx`, `payment-view.tsx`, `report-approvals-view.tsx`, `appraisal-appraiser-view.tsx`: queue tables
- `appraisal/appraisal-tct-table.tsx`, `bureau-results-tables.tsx`: tables embedded in cards
- `design-system-view.tsx`: the table demo
- `applicant-profile-view.tsx`: delete local `getAvatarPalette` / `AVATAR_PALETTES` and use `getAdminAvatarPalette`; the table itself is replaced in Task 5

All paths are under `src/sections/admin/`.

**Test:** `tests/admin-design-consistency.test.mjs` (append).

**Interfaces — Consumes:** Task 1 primitives.

- [ ] **Step 1: Write the failing guard** `no admin file hand-rolls the table header`:
  - Walk `src/sections/admin/**/*.tsx` with `fileURLToPath`, the same walker as the existing density guard. The folder path contains a space.
  - Assert that no file matches `/'& th': \{\s*bgcolor: '#FBFBFD'/` or `/function getAvatarPalette/`.
- [ ] **Step 2: Run it.** Expected: FAIL listing the 8 files above.
- [ ] **Step 3: Migrate each file** onto the primitives:
  - Type chips → `AdminTypePill`. Map the current colours to tones:
    - CI Fee / Call Report (`#EEF1FE` / `#3448B0`) → `info`
    - Appraisal (`#FDF2E9` / `#B15E1F`) → `warning`
    - Credit Scoring (`#E7F8F0` / `#0C8A4F`) → `success`
  - Empty states → `AdminTableEmptyState`, keeping each page's existing copy and CTA.
  - `bureau-results-tables.tsx` keeps its `size="small"`, `<colgroup>` weights and hover tooltips. Only the header and row sx come from the primitives.
- [ ] **Step 4: Run** the full suite: the guard PASSES and there are no new failures. Lint and tsc clean. These routes must return HTTP 200 on the dev server:
  - `fee-approvals`, `payment`, `report-approvals`, `appraisal-appraiser`
  - `applications/current/appraisal`, `applications/current/credit-checking`
  - `design-system`
- [ ] **Step 5: Commit:** `refactor: migrate admin tables to global table primitives`.

---

### Task 4: Application History data model (simulated releases)

**Files:**
- Create: `src/sections/admin/application-history.ts`
- Test: `tests/application-history.test.mjs`

**Interfaces — Produces:**

```ts
export type LoanReleaseStatus = 'Active' | 'Paid Off';
export type LoanRelease = {
  releaseNumber: string;   // `${applicationNumber}-R${n}`, n starting at 1
  releasedOn: string;      // ISO date
  amount: number;          // pesos
  termMonths: number;      // 6 | 12 | 24 | 36
  status: LoanReleaseStatus;
};
export type ApplicationStatus = 'In Review' | 'Approved' | 'Cancelled' | 'Declined';
export type ApplicationHistoryEntry = {
  applicationNumber: string;   // getLoanNumber(email) for current; `PGFC-######` for past
  loanType: 'personal' | 'business';
  purpose: string;
  approvedAmount: number | null; // null while in review
  appliedOn: string | null;      // ISO
  status: ApplicationStatus;
  statusLabel: string;           // current: STEP_LABELS[currentStep]; past: status
  statusTone: SemanticTone;      // In Review → info, Approved → success, Cancelled → neutral, Declined → error
  isCurrent: boolean;
  releases: LoanRelease[];
};
export function buildApplicationHistory(input: {
  email: string;
  current: { loanType: 'personal' | 'business'; purpose: string; amount: number; appliedOn: string | null; stepLabel: string };
  now?: Date;                    // injectable for tests; defaults to new Date()
}): ApplicationHistoryEntry[];   // current first, then past newest-first
```

**Rules (spec-implied):**
- The current application is `In Review` with **0 releases**.
- Past applications are seeded with `hashSeed` (moved from `applicant-profile-view.tsx`). There are 0–2 of them, with the same count rule as today's `buildPastLoans`, so existing borrowers keep their history size.
- Each `Approved` past application has 1–3 releases.
- The releases' amounts sum to **≤ `approvedAmount`**.
- Releases are dated after `appliedOn` and sorted oldest-first.
- `Cancelled` and `Declined` applications have 0 releases.

Steps:
- [ ] **Step 1: Write the failing tests:**
  - `current application is first, in review, with no releases`.
  - `history is deterministic per email`: two calls deep-equal with the same `now`.
  - `approved past applications have 1–3 releases that sum within the approved amount`, checked over 50 seeded emails.
  - `cancelled or declined applications have no releases`.
  - `release numbers are application number plus -R index`: e.g. `PGFC-123456-R1`.
- [ ] **Step 2: Run** `node --test tests/application-history.test.mjs`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `buildApplicationHistory` per the rules above. Choose `approvedAmount`, statuses and dates from the seeded hash, the way `buildPastLoans` does.
- [ ] **Step 4: Run** the tests. Expected: PASS. Lint and tsc clean.
- [ ] **Step 5: Commit:** `feat: add simulated application history with loan releases`.

---

### Task 5: Profile "Application History" card with expandable releases

**Files:**
- Modify: `src/components/admin-ui/admin-table.tsx`: add `AdminTableExpandableRow`
- Modify: `src/sections/admin/applicant-profile-view.tsx`: replace `LoanHistoryTable`, `buildPastLoans`, the `PastLoan` / `LoanHistoryRow` types and the "Loan history" card
- Modify: `docs/225-admin-design-system.md` §6 (G6), `docs/065-admin-applicant-profile.md` ("Loan History" → "Application History", "Fabricated past loans" → releases)
- Test: `tests/admin-table.test.mjs` and `tests/admin-design-consistency.test.mjs` (append)

**Interfaces:**
- **Consumes:** Task 1 primitives; Task 4's `buildApplicationHistory` and `ApplicationHistoryEntry`.
- **Produces:**
  ```ts
  export function AdminTableExpandableRow(props: {
    cells: ReactNode;          // the row's <TableCell>s
    colSpan: number;           // full width of the detail row
    expanded: boolean;
    onToggle: () => void;
    detail: ReactNode;         // rendered in a full-width <TableCell colSpan> inside MUI Collapse
    disabled?: boolean;        // no chevron, no toggle (e.g. no releases)
  }): JSX.Element;
  ```
  - Expandable rows behave as clickable rows (pointer, hover).
  - The chevron is in its own leading cell, 20px `eva:chevron-down-fill`, rotating `-90deg` when collapsed, as in `CollapsibleSection`.
  - The detail cell has `bgcolor: '#FAFBFD'`, `px: 2`, `py: 1.5`.

**Profile card:**
- **Title** "Application history" (`cardTitle`). **Subtitle** (`denseSubtitle`): "Every application this borrower has filed, with the loan releases under each."
- **Columns:** chevron | Application No. | Type & Purpose | Approved Amount (right) | Releases (right; count) | Status (`StatusBadge`) | Date Applied (right).
- **Expanded detail:** a nested `AdminTableCard` (no `minWidth`) with columns Release No. | Released On | Amount (right) | Term | Status (`StatusBadge`: Active → `info`, Paid Off → `success`).
- **Zero releases:** the row is `disabled`. The Releases cell shows "—", and in-review rows show the hint text "No loan releases yet" in the Releases column.
- **Expanded state:** local `useState<Record<string, boolean>>`, everything collapsed by default.

Steps:
- [ ] **Step 1: Write the failing tests:**
  - `AdminTableExpandableRow toggles and hides the chevron when disabled` (render harness: chevron present and `onToggle` fires on row click; when `disabled`, no chevron and the click is a no-op).
  - `profile shows Application History, not Loan History` (source-level): the source matches `/Application history/`, `/buildApplicationHistory\(/` and `/<AdminTableExpandableRow/`, and does not match `/Loan history|LoanHistoryTable|buildPastLoans/`.
- [ ] **Step 2: Run both tests.** Expected: FAIL.
- [ ] **Step 3: Implement** `AdminTableExpandableRow`, then the profile card per the spec above. Feed `current` from the profile's existing `loanType`, `financialInfo.loanPurpose`, `financialInfo.desiredLoanAmount`, `application.submittedAt` and `STEP_LABELS[currentStep]`, so live and sample borrowers both work.
- [ ] **Step 4: Run** the full suite, lint and tsc. `GET /admin/applications/profile/<sample email>` returns 200.
- [ ] **Step 5: Update docs** (225 G6, 065) and commit: `feat: show application history with loan releases on profile`.

---

### Task 6: Profile identity card follows the card design

**Files:**
- Modify: `src/sections/admin/applicant-profile-view.tsx` (identity card header ≈ :420–500)
- Modify: `docs/225-admin-design-system.md` (§13: remove the profile-header exception; add G7 "Identity card header" next to `ApplicationDetailsCard`), `docs/065-admin-applicant-profile.md` ("User details card")
- Test: `tests/admin-design-consistency.test.mjs` (append)

**Interfaces — Consumes:** Task 1's `AdminAvatar` (`size={52}`) and `adminTypographySx`.

**Target pattern** (the same header shape as `ApplicationDetailsCard`'s collapsible header, so both identity cards match):

| Element | Value |
|---|---|
| Card | `adminCardSx` (no padding override) |
| Header row | `direction={{ xs: 'column', md: 'row' }}`, `spacing={2}` |
| Avatar | `AdminAvatar size={52}` (was a 60px circle with a 22px initial) |
| Name | `adminTypographySx.cardTitle` (was 19/800) |
| Contact line | `adminTypographySx.denseSubtitle`, email · `+63 mobile` on one line (was two 13px icon rows) |
| "Sample" chip | `StatusBadge tone="neutral" label="Sample"` (replaces local `SAMPLE_CHIP`) |
| Right side | A "Currently at {step}" `StatusBadge` (`tone` from `STEP_TONE`) and the collapse chevron, 32px, unchanged behaviour |
| Body | Unchanged: `Divider`, then `PersonalIdDetailsSection`, then `UploadedDocumentsSection`, `spacing={2}` |

Steps:
- [ ] **Step 1: Write the failing test** `profile identity card uses the card design`:
  - The source matches `/<AdminAvatar[^>]*size=\{52\}/`, `/adminTypographySx\.cardTitle/` and `/StatusBadge tone="neutral" label="Sample"/`.
  - It does not match `/fontSize: 19, fontWeight: 800/` or `/const SAMPLE_CHIP/`.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement** the header per the table above. Keep `detailsExpanded`, the toggle's `aria-label`, and the "only when `personalInfo` exists" guard.
- [ ] **Step 4: Run** the full suite, lint and tsc. The profile route returns 200 for the live borrower and a sample borrower.
- [ ] **Step 5: Update docs** (225 §13 and G7, 065), add a `docs/226` §13 note and a `docs/240-tasks.md` entry, and commit: `style: align profile identity card with card design`.

---

## Self-Review Result

- **Spec coverage:**
  - Requirement 1 (Application History, many releases per application): Tasks 4 and 5
  - Requirement 2 (personal details card follows the design): Task 6
  - Requirement 3 (global table from Account Solicitation, then implemented everywhere): Tasks 1–3
  - Requirement 4 (adopt the global design; flag what's missing): the "Not in the global design yet" table (G1–G8), each closed by a named task
- **Type consistency:**
  - `buildApplicationHistory` and `ApplicationHistoryEntry` match between Tasks 4 and 5.
  - `AdminAvatar`'s `size` allows `52`, which Task 6 uses.
  - `adminTableBodyRowSx({ clickable })` is the same in Tasks 1–3.
- **Review Focus coverage:**
  - Long values: Task 3 keeps the ellipsis and `title` attributes, and Bureau tables keep their tooltips.
  - Narrow screens: `AdminTableCard` sets `overflowX: 'auto'`, asserted in Task 1.
  - Non-clickable rows: asserted in Task 1 (`adminTableBodyRowSx()` has no hover).
  - Zero releases: the `disabled` expandable row and the "No loan releases yet" hint (Tasks 4 and 5).
  - Sample vs live: Task 5 and Task 6 Step 4 check both.
- **Proportion:** interfaces, values and test assertions only; no component bodies are transcribed.

## Open questions for the user (defaults in bold; implementation proceeds on the default unless told otherwise)

1. **Release fields:** **Release No., Released On, Amount, Term, Status** (Active / Paid Off). Add maturity date or balance?
2. **Current application:** **no releases until it is approved.** Should a simulated approved state show releases for the live borrower?
3. **Application History rows:** **expand only, no navigation.** Should the live application's row also link to its current review step?
