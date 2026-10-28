# Admin Design Consistency Migration

> **Period:** 2026-10-27 → 2026-10-28 · **Branch:** `preprod` · **Range:** `cb03720..2f22967`
> (26 commits; the latest ones are not yet pushed)
>
> **What this is:** the full record of the admin-wide migration to the compact **Credit Scoring**
> design language:
> - the shared tokens and components that were introduced or extended;
> - every page migrated so far, with before and after values;
> - the tests that guard the work;
> - decisions, review findings, and the remaining backlog.
>
> **Companion docs:**
> - `docs/225-admin-design-system.md`: the token and component reference (the source of truth for values)
> - `docs/220-ui-ux-audit.md`
> - each page's own doc (`070`, `080`, `090`, `100`)
>
> **Plans and specs:**
> - `docs/superpowers/specs/2026-10-27-credit-scoring-design.md`
> - `docs/superpowers/plans/2026-10-27-credit-scoring.md`
> - `docs/superpowers/plans/2026-10-28-requirement-checklist-design-consistency.md`

---

## 1. Why

Each admin page had its own page padding, card padding, title sizes, subtitle sizes, and spacing.
Most used `py: { xs: 4, md: 6 }`, 16px/700 titles, 13.5px subtitles, 20px card gaps, and 32px card
padding. Credit Scoring was built on 2026-10-27 with a denser and cleaner rhythm. That rhythm was
adopted as the **visual source of truth** and turned into shared tokens. Pages are then moved onto
those tokens one at a time. No workflow behavior changes as part of a migration.

---

## 2. Progress at a glance

| # | Page | Status | Commits | Section nav |
|---|---|---|---|---|
| 0 | Shared foundation (tokens + components) | ✅ Done | `025361c`, `569fc79`, plus component changes in ICC commits | — |
| 1 | Credit Scoring | ✅ Visual source (values still literal, see §9) | `cb03720` → `2b3bb80` | ✅ 6 entries |
| 2 | Initial Credit Checking | ✅ Migrated | `d19ef10` → `6d0a329` | — |
| 3 | Call Report | ✅ Migrated | `c02d73c` → `c2e07e6` | ✅ 9 entries |
| 4 | Requirement Checklist | ✅ Migrated | `c21867e` → `4434978` | ✅ 6 entries |
| 5 | Credit Investigation | ✅ Migrated | `2f22967` | Uses CI Report's own nav |
| 6 | Financial Evaluation | ✅ Migrated (page and card headers; modals pending) | `5a0f6ce` | — |
| 7 | Shared components, appraisal cards, every remaining page shell, Credit Scoring token swap | ✅ Shell + headings migrated | `b811135` | — |

---

## 3. Shared foundation

### 3.1 Tokens (`src/components/admin-ui/admin-tokens.ts`, commit `025361c`)

| Token | Value | Purpose |
|---|---|---|
| `adminPageSx` | `py: { xs: 3, md: 5 }` (24 / 40px) | Page `Container` vertical padding |
| `ADMIN_CARD_STACK_SPACING` | `2` (16px) | Gap between top-level cards |
| `ADMIN_CARD_HEADING_GAP` | `0` (set in `569fc79`) | Credit Scoring places title and subtitle directly adjacent |
| `adminCardSx` (**changed**) | `p: { xs: 3, md: 4 }` → `p: { xs: 2, md: 2.5 }` | Standard white card |
| `adminTypographySx` (new) | `pageTitle` 30/800 · `pageSubtitle` 14 · `cardTitle` 16/700 · `cardSubtitle` 13.5 · **`denseSubtitle` 12** · `body` 13.5 · `fieldLabel` 12.5/600 · `subSectionLabel` 12/700 uppercase · `tableHeader` 11/700 uppercase · `meta` 11.5 | Shared typography roles |

> ⚠️ **Global side effect:** the new `adminCardSx` padding applies to **every** page that uses
> `adminCardSx`, including pages not yet migrated. Their cards became more compact while their page
> shell, titles, and spacing stayed on the old values.

Migrated pages use this heading pattern:

```tsx
<Typography sx={{ ...adminTypographySx.cardTitle, fontWeight: 800 }}>Card title</Typography>
<Typography sx={adminTypographySx.denseSubtitle}>Supporting line, no added margin.</Typography>
```

### 3.2 Component extensions (all backwards-compatible; existing callers unchanged)

| Component | New props / behavior | Commit(s) |
|---|---|---|
| `CollapsibleSection` | `titleFontWeight` (default 700), `subtitleSx`, `bodySx` (merged over the default `pt: 2.5`) | `ca62c87`, `24d8284` |
| `AiReviewCard` | `sx` (shell override, merged last) and `density: 'default' \| 'compact'`. Compact passes `titleFontWeight={800}`, a 12px subtitle with no gap, and `bodySx={{ pt: 1.5 }}`; its body stack goes from 2 to 1.5. | `d19ef10`, `ca62c87`, `4e9785d` |
| `AiRecommendationSummary` | `compact` prop: body 13.5 → 12.5px, box padding 2.25 → 1.5, tighter gaps | `ca62c87`, `24d8284` |
| `FieldTableRow` (`report-field.tsx`) | Optional `labelWidth` (responsive label column; default stays 200) | `8b68ed8` |
| `RequirementChecklistSectionNav` | Discriminated `status` model (`count` \| `label`), plus a `remountKey` on `useActiveSection` | `29da36e`, `4434978` |

### 3.3 Long-page section navigation pattern

Used on Credit Scoring, Call Report, and Requirement Checklist (Credit Investigation's CI Report has its own):

```
Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start"
├── Box — width { xs: 1, md: 220 }, position { md: sticky }, top { md: 92 }, order { xs: -1 }
│   └── <SectionNav />
└── Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}
    └── <Box id="…" sx={{ scrollMarginTop: 96 }}>card</Box> × N
```

- `top: 92` is the 68px top bar plus a 24px margin.
- `scrollMarginTop: 96` keeps a jumped-to heading visible below the fixed admin header.
- `ApplicationDetailsCard` stays **full width above** this split.

---

## 4. Credit Scoring (visual source of truth)

| Commit | Change |
|---|---|
| `cb03720` | Report preview aligned to the pill-header `FieldTable` report layout (`credit-scoring-report.tsx`, preview dialog) |
| `7fbc8ec` | Added `CreditScoringSectionNav`: Application Profile, Hard-Stop Screening, Objective Score, Risk / Policy Overlay, Final Classification, Preview & Submit. Uses the 220px sticky layout and a 16px card stack. `hideApplicationCard` on the header. |
| `000f6cf` | Sample fill now completes every section |
| `5d866ea` | Removed the duplicate summary card |
| `8b68ed8` | Compact report preview: dropped the "1." to "5." section-number prefixes; wider responsive label column (`labelWidth`) for long red-flag rows |
| `2b3bb80` | Draft actions laid out like a decision card: title, subtitle, then Set for Approval (green) · Reload from Source · Save All |

Shell: `Container lg`, `py: { xs: 3, md: 5 }` (these are the values that became `adminPageSx`).

---

## 5. Initial Credit Checking (Step 1)

Commits `d19ef10`, `ca62c87`, `24d8284`, `4e9785d`, `bb6c0c1`, `b504772`, `6d0a329`.

| Area | Before | After |
|---|---|---|
| Page shell | `py: { xs: 4, md: 6 }`, stack 20px | `adminPageSx`, `ADMIN_CARD_STACK_SPACING` |
| Applicant card in header | Shown | Removed (`hideApplicationCard`); `ApplicationDetailsCard` is the first card |
| Officer Notes card | 16px/700 "Officer notes", subtitle in a separate block | 16px/800 "Officer Notes" with a 12px subtitle beside the icon; responsive header |
| AI Review | Default shell and density | `sx={adminCardSx}`, `density="compact"`, "AI Review, Summary & Recommendation" |
| Decision ("Approved?") | 16/700, 13.5 subtitle, `mb: 2.5` | `cardTitle` 800, `denseSubtitle`, `mb: 2` |
| Bureau Reports card | Title 16/700 | 16/800, no gap |
| Bureau rows (CIBI, LOANDEX, CIC, CMAP, NFIS/BAP, PGFC) | `p: 2`, 13.5px titles, 11.5px meta | `px: 1.5, py: 1.25`, 13px/700 titles, 11px meta |
| Bureau expanded panel | `p: 2.5`, grid spacing 2 | `p: 1.5`, grid spacing 1.5 |
| CIBI form fields | 14px, 46px | 13px, 40px |
| Bureau findings box | `p: 2.25`, 13.5px body | `p: 1.5`, 12.5px body |
| AI findings (rich summary) | 13.5px | 12.5px / 1.5 line-height (`compact`) |

Tests: `tests/initial-credit-checking-density.test.mjs` (6 tests).

---

## 6. Call Report (Step 2)

Commits `c02d73c`, `569fc79`, `c2e07e6`.

| Area | Before | After |
|---|---|---|
| Page shell | `py: { xs: 4, md: 6 }`, stack 20px | `adminPageSx`, `ADMIN_CARD_STACK_SPACING` |
| Card headings (all 8 cards + decision) | Inline 16/700 + 13.5 subtitle, `mb: 0.5` | New shared `CallReportCardHeading`: `cardTitle` 800, `denseSubtitle`, 16px below |
| Field style (`call-report-types.tsx`) | 14px | `fieldSx`: 13px, `height: 40` on non-multiline |
| Row labels | 13.5px/700 inline | `callReportRowLabelSx` 13px/700 |
| Radio choices (`RadioRow`) | Larger labels | 13px field and option labels |
| AI validation card | Hand-built header | `CallReportCardHeading` |
| Section navigation | None | `CallReportSectionNav`, 9 entries: Interaction Record, Application Validation, AML / KYC, Customer Understanding, Proposed Loan Package, Risk & Disposition, AI Validation, Endorsement, Proceed Application |

Tests: `tests/call-report-density.test.mjs` (5 tests).

---

## 7. Requirement Checklist (Step 3)

Commits `c21867e` → `4434978`. Full detail is in `docs/090-account-solicitation-requirement-checklist.md`.

| Area | Before | After |
|---|---|---|
| Page shell | Full-width `Box` (`px: { xs: 2, md: 5 }`, `py: { xs: 4, md: 6 }`) | `Container lg` + `adminPageSx` |
| Application Details | Inside the content column | Full width, above the nav/content split |
| Section nav | 240px, 3 document entries, `received`/`total` only | 220px, **6 entries** (Overview, Credit Investigation, Appraisal, Financial Evaluation, AI Review, Decision) with a typed `count` or `label` status |
| Card stack | 20px | 16px |
| Overview / Decision headings | 16/700, 12.5–13.5 subtitles with margins | 16/800, 12px, no gap; 16px before the actions |
| Document sections | `CollapsibleSection` default | `titleFontWeight={800}`, `bodySx={{ pt: 2 }}` |
| AI Review | Default | Compact |
| `RequirementDocRow` | `p: 2`, 13.5px label | `px: 1.5, py: 1.25`, 13px |
| Row / group gaps | 10px / 24px | 8px / 16px |
| Appraisal property card | `p: 2.5`, fixed header row | `p: 2`; header wraps on narrow screens |
| Add Collateral controls | 42px, 14px | 40px, 13px |
| Sales Reject fields | 14px | 13px; 40px single-line |
| Request Documents drawer | Title 15/700, 11.5px applicant line, 14px composer, 44px send | 16/800, 12px, 13px, 40px |
| Success state | `py: { xs: 4, md: 6 }` | `adminPageSx` |

**Navigator status model:**

| Entry | Status shown |
|---|---|
| Overview | Required-documents % (`success` when complete, `info` otherwise) |
| Credit Investigation / Appraisal / Financial Evaluation | `received / total` count. Appraisal shows **N/A** (`0/0`) when Not Applicable. |
| AI Review | Ready (green) / Almost ready (amber) / Not ready (red) |
| Decision | **Ready** (green) when all required docs are on file, otherwise **Blocked** (amber) |

- Only count entries feed the header's overall %.
- Clicking a document section expands it if collapsed, then scrolls to it.

**Bug fix (`4434978`):**
- **Symptom:** after a hard refresh, the active-section highlight never updated while scrolling.
- **Cause:** this predates the migration. The page renders `null` until the application loads from localStorage, so the observer attached to zero anchors and never re-ran.
- **Fix:** `useActiveSection` now takes a `remountKey`, and the view passes `!!signUpData`.

Tests: `tests/requirement-checklist-density.test.mjs` (28 tests).

---

## 8. Credit Investigation (Step 4)

Commit `2f22967`. Full detail is in `docs/100-credit-investigation.md`.

| Area | Before | After |
|---|---|---|
| Page shell | `py: { xs: 4, md: 6 }`, stack 20px | `adminPageSx`, `ADMIN_CARD_STACK_SPACING` |
| Document Checklist | Default `CollapsibleSection`; 24px / 10px gaps | 800 title, `pt: 2`; 16px / 8px gaps |
| Add document form | 14px title, 12.5px subtitle | 13px/700, `denseSubtitle`, 13px input |
| `ReadOnlyRequirementDocRow` | `p: 2`, 13.5px | `px: 1.5, py: 1.25`, 13px |
| AI Review | Default | Compact |
| CI Fee card | 15/700 title, 12.5px status lines; modal 17/800, 14px fields | `cardTitle` 800, `denseSubtitle`; modal 16/800, 13px fields |
| CI Report card | 16/700 header, 13.5 subtitle; `fieldSx` 14px | 16/800, `denseSubtitle`; `fieldSx` 13px (fields already `size="small"`, i.e. 40px) |
| CI Report preview dialog | 18/700 | 16/800 |
| Locked notice / "Select a report type" | 13.5px | 13px |
| Proceed decision card | 16/700, 13.5 subtitle | Compact heading, 16px before the actions |
| Disapprove / Decline CI Fee dialogs | 14px | 13px |

- **No page-level nav was added.** The CI Report card already owns a 220px sticky `CiSectionNav`.
- **The 14px Commercial sub-headings were kept.** They sit between the 13px labels and the 16px card title.

Tests: `tests/credit-investigation-density.test.mjs` (10 tests).

---

## 9. Behavior guarantees

None of the following changed. The density tests assert most of them:

| Page | Unchanged behavior |
|---|---|
| Credit Scoring | Scoring calculations, hard stops, overlays, draft persistence, approval queue |
| Initial Credit Checking | Bureau uploads, simulated findings, AI risk engine, approve / sales-reject routing |
| Call Report | Required fields for submit, approval status flow, sales reject reasons, sample fill |
| Requirement Checklist | Upload / view / mark missing, reviewed and remarks, sample fill and auto-fill, Endorse gate, Appraisal Not Applicable (records kept), duplicate-collateral rejection, collapse-on-complete, jump-to-outstanding, Sales Reject routing, success state, Request Documents drawer |
| Credit Investigation | Collapse rules tied to `ciFeeStatus`, CI Report lock, Preview gate on report type, sample fill and auto-fill, Proceed → Appraisal, Disapprove → Reconsideration, simulated CI Fee approve / decline |

---

## 10. Tests & verification

| Test file | Tests | Covers |
|---|---|---|
| `tests/admin-ui-tokens.test.mjs` | 2 | Token values |
| `tests/design-system-card-spacing.test.mjs` | 2 | Design System page uses the tokens |
| `tests/credit-scoring-view.test.mjs` | 7 | Layout, nav, draft actions |
| `tests/credit-scoring-report.test.mjs` | 5 | Report preview layout |
| `tests/credit-scoring-state.test.mjs` | 8 | Draft state, sample fill |
| `tests/initial-credit-checking-density.test.mjs` | 6 | Shell, hierarchy, bureau rows, compact AI |
| `tests/call-report-density.test.mjs` | 5 | Heading, fields, choices, shell, side layout |
| `tests/requirement-checklist-density.test.mjs` | 28 | Workflow guardrails, shell, nav, density, dialogs, hydration |
| `tests/credit-investigation-density.test.mjs` | 10 | Shell, checklist, AI, CI Fee / Report, dialogs |

**How the density tests work:**
- Each source file is transpiled with TypeScript and run in `node:vm`.
- Only router, context, and browser boundaries are mocked; pure modules (document metadata, risk logic) are real.
- They assert exact token values and workflow outcomes on the rendered tree.

**Results at `2f22967`:**

| Check | Result |
|---|---|
| `node --test tests/*.test.mjs` | **90/92**. The 2 failures (`financial-statement-details`, `financial-statement-modal`) existed before this work: both import `.ts` files directly into Node (`ERR_UNKNOWN_FILE_EXTENSION`). |
| `npm run lint` | Clean |
| `npx tsc --noEmit` | Clean |
| `npm run build` (clean worktree of `8b36f40`) | Success |
| Dev server: Requirement Checklist, Credit Investigation | HTTP 200 |

**Not yet done:** a manual browser pass on the migrated pages (desktop sticky navs, ~360px mobile layout, every workflow action).

---

## 11. Decisions made during implementation

The first two rows describe how the earlier commits (`025361c` → `c2e07e6`) are built; their reasons are inferred from the code. The rest were recorded during implementation.

| Decision | Reason | Cost if wrong |
|---|---|---|
| Card titles override `cardTitle` to weight 800 instead of changing the token | The token keeps 700 so pages not yet migrated don't change weight mid-migration | Flip the token to 800 once every page is migrated |
| `AiReviewCard` and `CollapsibleSection` got opt-in props instead of new defaults | Unmigrated consumers (Financial Evaluation, Appraiser bundle, financial cards) keep their look | None |
| Requirement Checklist nav keys equal its anchor IDs | One key set for refs, nav, and the observer | None (internal) |
| Requirement Checklist nav tones: AI Review good→green, watch→amber, high→red; Decision Blocked→amber | The plan named the labels but not the tones | A colour swap |
| Requirement Checklist AI summary computed above the early `return null` | So the nav can show the risk label; it is a pure function, so hook order is unaffected | None |
| Local `compactFieldSx` in Requirement Checklist (same values as Call Report's `fieldSx`) | Avoids coupling to the Call Report module | One import swap |
| No page-level nav on Credit Investigation | The CI Report already has its own sticky nav in the same column | Follow-up if a unified nav is wanted |
| No forced 40px height on Credit Investigation fields | They are already `size="small"`; forcing a height makes medium-field labels sit too low | None |
| Build verified in a separate worktree | Stopping the running dev servers was not permitted | None |

---

## 12. Open items

**Decision needed:**
- The Requirement Checklist nav shows two percentages. The header counts **all** documents, including optional ones. The Overview row counts **required** documents only.
- When everything required is on file but an optional document is missing, the nav can read "96%" above "Overview 100%".
- Options: keep one of them, or relabel both.

**Deferred minor items:**

| # | Item | Notes |
|---|---|---|
| 1 | Requirement Checklist Sales Reject "Reason" label sits about 7px low at rest under the 40px height | Fix: `InputLabelProps={{ shrink: true }}` or `size="small"` |
| 2 | `CollapsibleSection` headers may not wrap at ~360px | Predates the migration; shared component; needs a browser check |
| 3 | "Credit Investigation" / "Financial Evaluation" labels are cut off in the 220px nav | |
| 4 | AI Review "Not ready" (red) vs Decision "Blocked" (amber) | |
| 5 | Appraisal Not Applicable notice and empty state still at 13.5px | |
| 6 | Out-of-date comment in `ci-report-card.tsx` ("3 cards always mounted") | |

---

## 13. Batch migration (`b811135`) and what remains

### 13.1 What the batch did

The batch was applied with a small mechanical codemod. It only changes exact legacy patterns, and the
diff was reviewed before commit.

- **Shared components:**
  - `ApplicationDetailsCard`: dropped the collapsible header's `p: { xs: 2.5, md: 3 }` override; applicant name and "Application details" use `cardTitle` 800; email/mobile and supporting lines use `denseSubtitle`.
  - `ApplicationReviewHeader`: applicant card padding 20/24 → 16/20px; name `cardTitle` 800; contact line `denseSubtitle`.
- **Appraisal cards:** card titles → `cardTitle` 800; the subtitle that follows each title → `denseSubtitle` (`mb` capped at 2). Covers `pass-fail-card`, `assigned-appraiser-card`, `head-approval-card`, `appraisal-report-view`, `appraiser-assignment-card` (including its three 18px "Appraisal Report" dialog titles), and `appraisal-tct-table`.
- **Page shells:** every remaining page `Container` uses `adminPageSx` instead of `py: { xs: 4, md: 6 }`. That is 21 view files:
  - Dashboard
  - Applicant Profile
  - Application List (stays full width; only `py` changed)
  - Appraisal Appraiser list and bundle
  - Appraisal Approver bundle
  - Appraisal Fee bundle
  - Appraisal Request
  - Appraisal
  - Call Report Approval bundle
  - Call Report Result
  - CI Fee bundle
  - Credit Checking Result
  - Fee Approvals
  - Full Application
  - Negative List
  - Payment detail and list
  - Reconsideration
  - Report Approvals
  - Appraisal Report Result
- **Card titles on those pages:** → `cardTitle` 800, with the subtitle that follows each one → `denseSubtitle`.
- **Card stacks:** the main card stack moved to `ADMIN_CARD_STACK_SPACING` where the page has one (Appraisal, Reconsideration, Applicant Profile).
- **Credit Scoring:** the literal `py: { xs: 3, md: 5 }` (and the approval detail page's `py: 6` not-found state) → `adminPageSx`. The Draft actions heading → `cardTitle` 800 / `denseSubtitle`.
- **Guard:** `tests/admin-design-consistency.test.mjs`, a source-level test (4 tests). It fails if any migrated file reintroduces the legacy page shell or the inline 16px/700 title. All guarded patterns were confirmed present in the pre-batch code (9/9 sampled files).
- **Verification:**
  - Tests 101/103 (the 2 failures predate this work, see §10)
  - `lint` and `tsc` clean
  - Clean-worktree `npm run build` succeeded
  - 15 admin routes returned HTTP 200 on the dev server

### 13.2 Kept deliberately

- **List and queue pages keep their larger gaps** (`Stack spacing={3–5}` between page title, filters, and tables). These are page sections, not card stacks.
- **Bundle and detail pages keep their per-card margins** (e.g. `mt: 3` blocks inside a card). Only the shell and headings changed.

### 13.3 Remaining

| Item | Notes |
|---|---|
| Row and control density on the batch pages | Rows still `p: 2` / 13.5px labels and 14px inputs on bundle, detail, and list pages. Shell and headings are done. |
| Financial Evaluation / Cash Flow data-entry and report modals | ~1,000+ lines; still default density |
| `CollapsibleSection` headers on Appraiser bundle and `appraiser-assignment-card` | Still weight 700 (no `titleFontWeight` override) |
| Flip `adminTypographySx.cardTitle` to weight 800 | Then remove the per-file `fontWeight: 800` overrides. Do this only after the Design System page is checked. |
| Manual browser pass | Desktop and ~360px mobile on the batch pages |

### 13.4 Global table and Applicant Profile (2026-10-28)

Implemented from `docs/superpowers/plans/2026-10-28-profile-application-history-and-global-tables.md`:

- **Global table primitives:** `src/components/admin-ui/admin-table.tsx`, extracted from Account Solicitation.
- **Tables migrated** onto the primitives: Account Solicitation, Fee Approvals, Payment, Report Approvals, Appraiser, Collateral, Bureau, and the Design System demo.
- **Applicant Profile:** "Loan history" became **Application history**, with expandable loan releases. Its identity card follows the new "Identity card header" pattern.
- **Design-system gaps G1–G8** from the plan are now documented in `docs/225-admin-design-system.md`.

### 13.5 Approvals, previews and financial report approvals (2026-10-28)

Implemented from `docs/superpowers/plans/2026-10-28-approvals-previews-and-financial-report-approvals.md`:

- **New shared components:** `AdminPreviewCard`, `AdminDecisionCard` (with `more` actions and a `resolved` icon), `AdminFactChip(Row)`, `AdminNotice`, `APPROVAL_STATUS_COPY` (G9–G13, in `docs/225`).
- **Preview & Submit:**
  - Call Report, Requirement Checklist, Credit Investigation, Appraiser and Credit Scoring navs end with **Preview & Submit**.
  - Initial Credit Checking and Call Report have a separate preview card.
  - Credit Scoring's preview uses the shared card. Its pills are fixed (title case, no stretching, approval lane as text).
- **Copy:** "CI Fee" now reads **"Credit Investigation Fee"** everywhere users see it.
- **Financial report approvals:**
  - Financial Statement, Financial Highlights and Cash Flow Statement are each approved in Report Approvals, with type pill "Financial Report" and Details naming the part (`docs/205`).
  - Endorsement from Financial Evaluation now requires at least one report filled in and every filled-in report approved (`docs/120`).
- **Approval detail pages:**
  - Call Report approval has header details and a "Your Decision" card.
  - Appraisal approval shows each bundle's full report in its own card, and only allows a decision once every report is in.

## 14. Recipe: migrating a page

1. **Test first.**
   - Copy the closest density test (`credit-investigation-density.test.mjs` for a workflow page).
   - Add workflow guardrails (gates, routing, disabled states) and token assertions.
   - Watch them fail before changing code.
2. **Shell.** `<Container maxWidth="lg" sx={adminPageSx}>`, then `ApplicationReviewHeader hideApplicationCard`, then `<Stack spacing={ADMIN_CARD_STACK_SPACING}>` with `ApplicationDetailsCard` first.
3. **Cards.**
   - Shell: `sx={adminCardSx}`.
   - Title: `{ ...adminTypographySx.cardTitle, fontWeight: 800 }`.
   - Subtitle: `adminTypographySx.denseSubtitle`, with no margin between title and subtitle.
   - 16px (`mt: 2`) before the card's actions.
4. **Collapsible cards.** `titleFontWeight={800}` and `bodySx={{ pt: 2 }}`.
5. **AI Review.** `sx={adminCardSx}`, `density="compact"`, title "AI Review, Summary & Recommendation".
6. **Rows.** `px: 1.5, py: 1.25`, 13px/700 labels, 8px between rows, 16px between groups.
7. **Inputs.**
   - 13px text.
   - 40px single-line, preferably through `size="small"`.
   - If you force `height: 40` on a medium field, also shrink its label.
8. **Long pages.**
   - Nav: 220px, sticky at `top: 92`, above the content on xs.
   - Anchors: `scrollMarginTop: 96`.
   - Pass a remount key to the active-section hook if the page renders `null` before hydration.
9. **Verify.**
   - Run the density test, `npm run lint`, and `npx tsc --noEmit`.
   - Update the page's doc (affected section only) and `docs/240-tasks.md`.
