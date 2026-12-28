# Design System — Admin Portal

> **Maintenance rule:** update this file **and** the live showcase
> (`src/sections/admin/design-system-view.tsx`, at `/admin/design-system`)
> whenever any of these change:
>
> - `src/components/admin-ui/admin-tokens.ts` — tokens
> - `src/components/admin-ui/status-badge.tsx` — `StatusBadge`
> - `src/components/collapsible-section/collapsible-section.tsx` — the card header contract
> - `src/components/custom-dialog/confirm-dialog.tsx` + `types.ts` — `ConfirmDialog`, `confirmDialogActionToneSx`
> - `src/sections/admin/application-review-header.tsx` — the per-application page shell header
> - `src/theme/core/typography.ts` — the font / weight scale
>
> Companion to `docs/220-ui-ux-audit.md` (the audit that produced the
> tokens) and `docs/230-project-overview.md`'s Theming section.

## 1. Purpose and Scope

The shared UI/UX conventions for the **admin portal** — every screen under
`/admin/*` (the application-review pipeline, the request/approval queues,
the dashboard). It says which shared token or component to use, and how to
compose a screen, so admin screens stay consistent.

**Out of scope:**

- **Borrower- and auth-facing screens** (`/`, `/auth/*`, `/borrower/*`).
  Those have their own separate conventions in
  `src/sections/auth/auth-input-styles.ts` (`authFieldSx`,
  `authFieldLabelSx`, `authPrimaryButtonSx`) and are **not** covered here.
  Do not assume a component listed below is used borrower-side.
- The MUI theme itself (`src/theme/*`) — palette, base component overrides.
  The admin tokens sit *on top of* the theme, mostly as literal hex chosen
  by eye rather than pulled from `palette.ts`.
- Visual redesigns of individual screens — those live in each screen's own
  feature-note doc (`docs/0XX`–`docs/2XX`).

## 2. Source of Truth

**This Markdown file is authoritative** for the intended admin UI/UX
conventions. The live showcase page at `/admin/design-system`
(`design-system-view.tsx`, reached from the floating settings popover →
**Reference → View design system**) is the *visual representation* of this
document — it renders every primitive from the real shared
tokens/components, so anything wrong there is wrong everywhere.

If the doc and the page disagree: decide the intended behaviour, then fix
**both** so they match. Do not silently keep a conflict. Do not add a
component, token, state, or rule to either that the application does not
actually support — label anything that exists only for the showcase.

## 3. Design Principles

1. **Consistency over novelty.** Reach for an existing token/component
   before inventing a look. A near-identical hand-typed hex is a bug.
2. **Clear information hierarchy.** One card = one concern. Title (`16/700`)
   → subtitle (`13.5/#8891A6`) or dense-form helper (`12/#8891A6`) → body.
   Amounts are `tabular-nums` and bold; supporting text is muted.
3. **Efficient workflows.** The primary action sits in the card header
   (`headerAction`), not buried in the body. Decisions (Proceed /
   Disapprove) are a single always-visible card at the end of a page.
4. **Progressive disclosure.** Long content collapses (`CollapsibleSection`);
   detail lives one click away (a Manage/View modal, a queue-row → detail
   page) rather than all on one screen.
5. **Error prevention.** Destructive and forward actions are gated by a
   `ConfirmDialog`; a submit stays disabled until its inputs are valid;
   there is no separate "unsaved changes" trap because form fields persist
   on keystroke.
6. **Visible feedback.** Status is a coloured **and labelled**
   `StatusBadge`; a saved form stamps a "Saved" badge; a decision shows a
   terminal state screen. No silent state changes.
7. **Reuse of existing patterns.** The queue → detail split, the
   Proceed/Disapprove card, the read-only "AI review" callout, the
   Manage/View modal pair — each is a pattern already established on
   another screen; copy it rather than design a new one.
8. **Accessibility as a floor.** Real `<button>`/`ButtonBase`/`IconButton`
   semantics, visible focus (MUI default ring), status never conveyed by
   colour alone. Not a formal audit — see §11.
9. **Desktop-first, responsive-safe.** Admin screens are built for a
   desktop reviewer at `maxWidth="lg"`. They must not break or scroll the
   page body on a narrow viewport (stacks reflow, wide tables scroll
   inside their own container), but there is no mobile-specific admin
   design.

## 4. Design Tokens

### 4.1 Semantic colour — `TONE_COLORS`

`src/components/admin-ui/admin-tokens.ts`.
`Record<SemanticTone, { bg, text, border, solid, solidHover }>`, one entry
per `SemanticTone = 'success' | 'warning' | 'error' | 'neutral' | 'info'`.

| Tone | bg | text | border | solid | solidHover |
| --- | --- | --- | --- | --- | --- |
| success | `#E7F8F0` | `#0C8A4F` | `#C7EDDA` | `#12B76A` | `#0C8A4F` |
| warning | `#FEF0D6` | `#B36A05` | `#F4DBA3` | `#F79009` | `#B36A05` |
| error | `#FDE2DF` | `#B32C22` | `#F3C4BE` | `#F04438` | `#B32C22` |
| neutral | `#F5F6FA` | `#8891A6` | `#E1E4ED` | `#8891A6` | `#667085` |
| info | `#EEF1FE` | `#3448B0` | `#D6DCFA` | `#1C2A6E` | `#14205A` |

- **Never hand-type a semantic hex.** Import `TONE_COLORS`, or a component
  that already consumes it (`StatusBadge`, `confirmDialogActionToneSx`).
- `bg`/`text` for tinted pills and callout boxes; `border` for their
  outline; `solid`/`solidHover` for a filled button of that tone.

### 4.2 Pipeline-step colour — `STEP_TONE`

`admin-tokens.ts`. `Record<ReviewStep, SemanticTone>`. The Application List
table's Status column and `ApplicationReviewHeader`'s step pill both read
it, so a step is the same colour everywhere. Keyed by **step**, not
decision (the pill says *which stage*, not the outcome).

| Step | Tone |
| --- | --- |
| `creditChecking` | warning |
| `reconsideration` | error |
| `callReport` | info |
| `requirementChecklist` | success |
| `creditInvestigation` | info |
| `appraisal` | info |
| `financialEvaluation` | info |

### 4.3 Shared structural hex (not tokenised — reuse verbatim)

Non-semantic structural colours that recur across screens. They are **not**
in `admin-tokens.ts`; use these exact values rather than a near-miss.

| Hex | Role |
| --- | --- |
| `#14172A` | Heading text — card titles, primary values |
| `#3B4256` | Body text |
| `#5A6273` | Secondary body / table-cell text |
| `#8891A6` | Muted text — subtitles, table headers, meta lines |
| `#98A1B3` / `#A0A7B5` | Faint meta text (timestamps, footnotes) |
| `#667085` | Muted text (page-intro paragraphs) |
| `#1C2A6E` / `#14205A` | Navy — primary buttons, links, accents / its hover |
| `#C7CEEA` / `#C7CCDA` | Muted navy outline (outlined-button borders) |
| `#E1E4ED` | Divider under a table header row |
| `#EEF0F5` | Hairline borders inside cards and tables |
| `#EBEDF3` | Card border (part of `adminCardSx`) |
| `#FBFBFD` | Table header background |
| `#FAFBFD` / `#F9FAFC` | Tinted panel background — insets, callout boxes |
| `#F1F3F8` / `#F5F6FA` | Neutral chip / code-inline background |
| `#FDF3F2` | Destructive-secondary button hover tint (outlined "Disapprove" style) |

### 4.4 Typography

`src/theme/core/typography.ts` — **Plus Jakarta Sans** everywhere (primary
and secondary both point to it). Weights available: `300 / 400 / 500 /
600 / 700 / 800`.

Admin screens do not use the theme's `h1`–`h6` variants. Reusable roles
come from `adminTypographySx`; screen-specific display roles listed below
may remain local. The roles in use:

| Role | Size | Weight | Colour | Extras |
| --- | --- | --- | --- | --- |
| Page title | `30` | `800` | `#14172A` | `letterSpacing: -0.02em` — the queue/list pages' `<h1>` |
| Page subtitle | `14` | `400` | `#667085` | one line under a page title (queue lists, `mt: 0.5`) |
| Showcase section heading | `20` | `800` | `#14172A` | `letterSpacing: -0.01em` |
| Card title | `16` | `800` | `#14172A` | Every admin card heading (raised from 700 on 2026-10-28; see doc 226) |
| Card / section subtitle | `13.5` | `400` | `#8891A6` | — |
| Dense form subtitle | `12` | `400` | `#8891A6` | Long, space-saving workflow cards such as Credit Scoring |
| Body text | `13.5` | `400` | `#3B4256` | `line-height: 1.6` |
| Field label | `12.5` | `600` | `#3B4256` | required marker `#F04438` |
| Sub-section label | `12` | `700` | `#8891A6` | uppercase / `0.06em` |
| Role eyebrow | `13` | `700` | `#3448B0` | uppercase / `0.06em` — the "APPRAISAL OFFICER" / "APPRAISER" / "CI HEAD" label on a personal role workspace (see §10) |
| Table header | `11` | `700` | `#8891A6` | uppercase / `0.05em` |
| Badge / pill | `11.5` | `700` | per tone | — |
| Meta / timestamp | `11.5` | `400` | `#98A1B3` | — |
| Dashboard greeting | `15` (line 1) + `30` / `800` (line 2) | — | line 1 `#667085`, line 2 `#14172A` | "Welcome back" + "Hi, {name} 👋" — the dashboard only (§13) |
| Dashboard stat value | `26` | `800` | `#14172A` | the big number in a `StatCard` — the dashboard only |

### 4.5 Spacing, sizing, radius, borders, shadows

MUI spacing unit = `8px`. Values in use:

| Token | Value | Where |
| --- | --- | --- |
| Card padding | `p: { xs: 2, md: 2.5 }` (16 / 20) | `adminCardSx` |
| Tighter card padding | `p: { xs: 2.5, md: 3 }` (20 / 24) | `ApplicationDetailsCard` `collapsible` variant |
| Card stack gap | `Stack spacing={ADMIN_CARD_STACK_SPACING}` = `2` (16) | every review page |
| Page vertical padding | `adminPageSx` = `py: { xs: 3, md: 5 }` (24 / 40) | `<Container>` |
| Card radius | `16px` | `adminCardSx` |
| Button radius | `10px` (primary) / `9px` (`outlinedNavyButtonSx`, `iconButtonBorderedSx`) | tokens |
| Pill / badge radius | `999px` | `StatusBadge` |
| Callout / inset radius | `10`–`14px` | per screen |
| Card border | `1px solid #EBEDF3` | `adminCardSx` |
| Card shadow | `0 1px 2px rgba(20,23,42,0.04)` | `adminCardSx` |
| Table-cell padding | `py: 1.375, px: 2` | admin table recipe |
| Table-header padding | `py: 1.5, px: 2` | admin table recipe |

### 4.6 Container widths & breakpoints

MUI default breakpoints, **not overridden**: `xs 0` / `sm 600` / `md 900`
/ `lg 1200` / `xl 1536`.

| Container | maxWidth | Where |
| --- | --- | --- |
| Standard review page + list/queue page | `"lg"` (1200) | the nav-bar-aligned width — every multi-card pipeline review page (Initial Credit Checking, Call Report, Requirement Checklist, Credit Investigation, Appraisal, Financial Evaluation), every queue list page, the dashboard, Negative List, the design-system showcase |
| Focused single-column detail / form page | `"md"` (900) | a screen that is one narrow column — no wide table, no side-by-side cards: **Applicant Profile**, **Reconsideration** (form + terminal screen), **Payment detail** (`/admin/payment/[kind]`), and **every `/current` bundle-detail / approval-detail view** (CI Fee, Call Report, Appraisal Fee, Appraisal Report, Credit Scoring). See §13 for Call Report, which is a pipeline step and now uses `lg`, and for the Financial Report approval, which uses `xl`. |
| Two-column split page | `"xl"` (1536) | Initial Credit Checking's optional split-layout only |
| Full-bleed listing | `maxWidth={false}`, `px: { xs: 2, md: 5 }` | Application List table page |

### 4.7 Icons — duotone (2026-11-19, standing rule)

Every icon is **Solar bold-duotone** (`solar:<name>-bold-duotone`) — the ones in use now and every new one. Converted app-wide 2026-11-19 (Solar `-bold` / `-linear` → `-bold-duotone`; eva / mingcute / mdi / fluent icons with a meaning → their Solar duotone: search `magnifer`, upload `cloud-upload`, add `add-circle`, mail `letter`, location `map-point`, document `document-text`, check `check-circle`). Kept as they are: small navigation glyphs (eva `arrow-ios-*`, `chevron-*`, mdi `arrow-*`, `more-vertical`, `checkmark`), the close X (`mingcute:close-line`), brand marks (WhatsApp, Viber) and the loading spinner — as duotone they turn into heavy filled shapes. A duotone `add-circle` in a text button is 18px (at 14px the plus disappears). Enforced by `tests/admin-design-consistency.test.mjs` ("icons are duotone"): any `solar:` icon not ending in `-bold-duotone` fails.

## 5. Layout and Responsive Rules

- **Page shell:** `<Container maxWidth="lg" sx={adminPageSx}>`
  → `<ApplicationReviewHeader …>` (per-application pages only) →
  `<Stack spacing={ADMIN_CARD_STACK_SPACING}>` of cards. **Width:** `"lg"` for a multi-card
  review page or a list/queue page; `"md"` for a focused single-column
  detail / form page; `"xl"` only for a two-column split; see §4.6 for the
  full page → tier mapping.
- **Card:** `<Box sx={adminCardSx}>` wrapping a `CollapsibleSection` (see
  §6). Never re-type the padding/border/shadow — spread `adminCardSx`.
- **Sections inside a card:** separate with
  `borderTop: '1px solid #EEF0F5'` + `pt: 3`, not extra cards.
- **Tables:** wrap in `<Box>` (`1px #EBEDF3`, `radius 16`, `overflow hidden`)
  around a `<TableContainer sx={{ overflowX: 'auto' }}>`. A wide table
  scrolls **inside its container**; the page body never scrolls
  horizontally. Fit-to-width tables use `tableLayout: fixed` + a
  `<colgroup>` weight (see §6, Table).
- **Modals:** `<Dialog maxWidth="sm"|"md"|"lg" fullWidth>`. Data-entry
  forms use `"lg"` + `scroll="paper"`; small edits use `"sm"`; read-only
  reports use `"md"`.
- **Sidebar / top nav:** the layout offers **two nav modes** — top
  (default) and side — toggled from the floating settings popover
  (`nav-mode-context.tsx`, `nav-settings-button.tsx`). Screen content does
  not change between modes.
- **Responsive:** stacks that are horizontal on desktop reflow to vertical
  with `direction={{ xs: 'column', sm: 'row' }}`; grids drop columns with
  `gridTemplateColumns: { xs: 'repeat(2,1fr)', sm: 'repeat(5,1fr)' }`.
  There is **no mobile-specific admin layout** — it is expected to be used
  on a desktop; narrow-viewport behaviour only has to stay usable, not be
  designed.

## 6. Component Inventory

### `adminPageSx` + `ADMIN_CARD_STACK_SPACING`

- **Source:** `admin-tokens.ts`
- **Purpose:** the compact Credit Scoring page rhythm shared by admin
  workflow, queue, and detail screens.
- **Values:** `adminPageSx = { py: { xs: 3, md: 5 } }` and
  `ADMIN_CARD_STACK_SPACING = 2`.
- **Usage:** `<Container maxWidth="lg" sx={adminPageSx}>` and
  `<Stack spacing={ADMIN_CARD_STACK_SPACING}>`.
- Width remains page-specific (`lg`, `md`, `xl`, or full bleed) according
  to §4.6; these tokens standardize vertical density only.

### `adminTypographySx`

- **Source:** `admin-tokens.ts`
- **Purpose:** reusable typography roles so pages share the same visual
  hierarchy without retyping font size, weight, and colour.
- **Roles:** `pageTitle`, `pageSubtitle`, `cardTitle`, `cardSubtitle`,
  `denseSubtitle`, `body`, `fieldLabel`, `subSectionLabel`, `tableHeader`,
  and `meta`.
- **Usage:** `sx={adminTypographySx.cardTitle}` or spread it before a
  scoped adjustment such as margin: `sx={{ ...adminTypographySx.cardTitle,
  mb: 0.5 }}`.
- **Rule:** `denseSubtitle` is for long space-saving workflow forms;
  `cardSubtitle` remains the default for normal cards and action panels.

### `adminCardSx` (token, not a component)

- **Source:** `admin-tokens.ts`
- **Purpose:** the one white card container for every top-level admin
  section box.
- **Value:** `p: { xs: 2, md: 2.5 }`, `borderRadius: '16px'`,
  `bgcolor: 'common.white'`, `border: '1px solid #EBEDF3'`,
  `boxShadow: '0 1px 2px rgba(20,23,42,0.04)'`.
- **Usage:** `<Box sx={adminCardSx}>`. Spread it; add page-specific keys
  after the spread. Never hand-copy the values.
- **Screens:** every admin review/queue/dashboard screen.
- **Known limitation:** `ApplicationDetailsCard`'s `collapsible` variant
  overrides to a tighter `p: { xs: 2.5, md: 3 }` — see §13.

### `CollapsibleSection` + `CollapsibleSectionBadge`

- **Source:** `src/components/collapsible-section/collapsible-section.tsx`
- **Purpose:** the single card-header contract for the admin app — a
  title, an optional subtitle/badge, an optional trailing action, and an
  optional collapsible body.
- **Props:**
  - `title: string` — the card's name.
  - `icon?: string` — a small Iconify glyph before the title (after the
    chevron), `18px` muted grey. Used by the AI review card
    (`solar:magic-stick-3-bold-duotone`). Omit for a plain text header.
  - `subtitle?: ReactNode` — one-line description, rendered **under the
    title**, aligned with the title text. Part of the header, so it stays
    visible when collapsed.
  - `expanded?: boolean` / `onToggle?: () => void` — required when
    `children` is given; ignored (and safe to omit) for a header-only
    card.
  - `badge?: ReactNode` — a count/status pill next to the title
    (`CollapsibleSectionBadge` renders `N/M on file`; or pass a
    `StatusBadge`).
  - `completeIcon?: ReactNode` — shown next to the badge only when
    expanded and fully complete (e.g. a green check).
  - `headerAction?: ReactNode` — the card's primary action(s), at the
    header row's trailing edge. Clicks inside it never toggle the section.
  - `children?: ReactNode` — the collapsible body. **Omit entirely** for a
    header-only card: the chevron and toggle disappear.
- **Slot rules:**
  - `title` — never repeat it inside the body.
  - `subtitle` — the description goes **here**, not as the first line of
    the body.
  - `headerAction` — Manage / View / Upload / Add buttons go **here**, not
    in the body.
- **States:** expanded / collapsed (chevron rotates `0deg` ↔ `-90deg`,
  body animates via `Collapse`); header-only (no chevron).
- **Screens:** Document Checklist, Requirement Checklist per-tab groups,
  the four Financial Evaluation cards, Bureau Reports rows, Negative Credit
  Report entries, the AI-review card.
- **Feature notes:** `docs/090`, `docs/100`, `docs/120`.
- **Accessibility:** the toggle is a `ButtonBase` — keyboard-focusable,
  Enter/Space activate.
- **Layout:**
  ```
  ┌──────────────────────────────────────────────────────────┐
  │ ▸ Card Name  [3/9 on file]              [ Manage ][ View ]│  ← header row
  │    One-line description of the card.                      │  ← subtitle, under the title
  │ ──────────────────────────────────────────────────────── │  ← body (if any) starts here
  └──────────────────────────────────────────────────────────┘
  ```

### `StatusBadge` + `CollapsibleSectionBadge`

- **Source:** `src/components/admin-ui/status-badge.tsx`
- **Purpose:** the one pill for every status / count chip.
- **Props:** `tone: SemanticTone`, `label: ReactNode`, `icon?: string`
  (Iconify name), `dot?: boolean`.
- **Variants:** by `tone` (5); with a leading **icon**, a leading **ringed
  dot** (`dot` — the "which pipeline stage" style used in the Application
  List Status column; ignored if `icon` is also set), or text-only.
  `CollapsibleSectionBadge({ received, total })` is a thin
  `tone="neutral"` wrapper rendering `"N/M on file"`.
- **Usage:** status must also read as **text** — the `label` carries the
  meaning, `tone` / `dot` only reinforce it (see §11).
- **Screens:** Application List Status column (`dot`), every review header
  step pill, every checklist row status, queue-row status.
- **Known limitation:** fixed padding — not sized down for dense tables;
  some tables still use a hand-rolled smaller pill.

### `AiReviewCard` + `AiRecommendationSummary`

- **Source:** `src/components/admin-ui/ai-review-card.tsx` (+
  `ai-recommendation-summary.tsx`, `ai-review-tokens.ts`)
- **Purpose:** the one **"AI review, summary & recommendation"** card,
  shared by Initial Credit Checking, Requirement Checklist, Credit
  Investigation, and Financial Evaluation. One visual pattern — a
  `CollapsibleSection` with the `solar:magic-stick-3-bold-duotone` icon,
  neutral gray boxes (only the risk pill carries the risk color), and the **AI Control Statement** footnote — driven by
  optional content slots so each screen shows only what it computes.
- **Two variants (same shell):**
  - **Compact** — pass `risk` + `summary` + `recommendation`. Renders an
    "AI Summary" box (`#F9FAFC`, `document-text` icon) and an "AI
    Recommendation" box (the same gray `#F9FAFC` + hairline border — not
    risk-tinted, since 2026-11-06) whose heading is plain **"AI
    Recommendation"** with the risk level shown as a **`risk.bg`-tinted pill**
    (`risk.icon` + `risk.label`) — *not* a `· {label}` suffix. Used by
    Requirement Checklist / Credit Investigation / Financial Evaluation.
  - **Rich** — pass `richResult` (an `InitialCreditCheckingResult`).
    Renders `AiRecommendationSummary`: Overall Assessment box (gray
    `#FAFBFD` + hairline border, gray labels; tinted risk pill +
    prose + typed AI Summary sub-groups) → AI Recommended Action box
    (action pill + reason + Review Basis tags) → Required Verification /
    Next Steps box → its own Control Statement footnote. Used by Initial
    Credit Checking, and directly (not via `AiReviewCard`) by the Initial
    Credit Checking Result modal.
- **Props:** `icon?`, `title?` (default "AI review, summary &
  recommendation"), `subtitle?`, `expanded?` / `onToggle?` (omit both →
  always-open, no chevron), `richResult?`, `risk?` / `summary?` /
  `recommendation?`, `showControlStatement?` (default `true`; ignored for
  the rich variant, which has its own), `footer?` (extra card content
  below the AI blocks — Initial Credit Checking's "View … Result" row +
  its `<Divider>`).
- **Risk scales (two, kept separate):**
  - `AI_REVIEW_RISK_STYLES` — **3-level document-readiness** (`good` /
    `watch` / `high`, labels "Ready" / "Almost ready" / "Not ready"). Used
    by the three compact screens. Was previously duplicated (a private
    `RISK_STYLES` in `requirement-checklist-view.tsx` + an
    `AI_REVIEW_RISK_STYLES` in `credit-investigation-risk.ts`) — both
    removed, one copy now in `ai-review-tokens.ts`.
  - `SCREENING_RISK_STYLES` — **5-level screening risk** (`low` /
    `moderate` / `elevated` / `high` / `unable-to-determine`). Used by the
    rich Initial Credit Checking variant. Was `RISK_LEVEL_STYLES` in
    `ai-recommendation-summary.tsx`; moved and renamed, re-exported under
    the old name for compatibility.
- **Renders `<Box adminCardSx>` itself** — callers do **not** wrap it in
  another card box (no nested shells).
- **Screens:** Initial Credit Checking (rich, collapsible, `footer`),
  Requirement Checklist (compact, collapsible), Credit Investigation
  (compact, collapsible — starts collapsed once CI Fee is approved),
  Financial Evaluation (compact, collapsible).
- **Feature notes:** `docs/070`, `docs/090`, `docs/100`, `docs/120`.
- **Accessibility / responsive:** it's a `CollapsibleSection` (keyboard
  toggle); the rich variant's action row is `direction={{ xs: 'column',
  sm: 'row' }}`.
- **Documented content differences (not styling drift — see §13):** rich
  vs. compact content; 5-level vs. 3-level risk scale; Initial Credit
  Checking's merged `footer` row; Credit Investigation's collapse-on-fee-
  approval default.

### Buttons (styled via tokens, no wrapper component)

| Use | Recipe | Source |
| --- | --- | --- |
| **Primary** | `variant="contained"`, `bgcolor: '#1C2A6E'`, `borderRadius: '10px'`, `px: 2.5`, hover `#14205A` | inline |
| **Secondary / View / Manage** | `variant="outlined"`, `size="small"`, spread `outlinedNavyButtonSx`, `px: 1.5` | `admin-tokens.ts` |
| **Destructive-secondary** | `variant="outlined"`, `color: '#5A6273'`, `borderColor: '#C7CCDA'`, hover → `#B32C22` border+text | inline |
| **More-actions (⋮)** | `IconButton size="small"` + `iconButtonBorderedSx` (hover baked in) | `admin-tokens.ts` |

- **States:** hover (per recipe); `disabled` (MUI default — greyed,
  non-interactive; used to gate a submit until valid); no separate
  loading/spinner state (admin actions are synchronous).
- **Known limitation:** primary is not a token — the
  `bgcolor/borderRadius/px/hover` block is hand-repeated. Candidate for a
  `primaryNavyButtonSx`.

### `ConfirmDialog` + `confirmDialogActionToneSx`

- **Source:** `src/components/custom-dialog/confirm-dialog.tsx` (+
  `types.ts`)
- **Purpose:** the modal for every confirm / approve / reject / delete
  decision.
- **Props:** `open`, `onClose`, `title: ReactNode`, `content?: ReactNode`,
  `action: ReactNode` (your primary `<Button>`), `size?` (`'xs'` default).
  Supplies its own **Cancel** button.
- **Action colour:** spread `confirmDialogActionToneSx.default` (navy — for
  approve / confirm / proceed **and delete / remove**) or
  `confirmDialogActionToneSx.destructive` (red — for disapprove / reject /
  decline only). **Delete is never red** (2026-11-14, user rule): delete
  confirms, trash icons, `AdminEntryCard`'s Remove and the "deleted" toast
  use the neutral grey `#5A6273` (hover `#F5F6FA`) / navy.
- **Known exception:** `ConfirmDialogProps` also declares a `tone?:
  'default' | 'destructive'` prop, and the component destructures it as
  `tone: _tone` — but **it is never used** (there is no `renderAction`
  path). Ignore it; the real convention is the `sx=` spread above. Not
  fixed here — see §13.
- **Screens:** every Proceed/Disapprove decision, every "Remove this…"
  delete, every "Approve/Decline" fee action.
- **Feature notes:** `docs/100`, `docs/110`, `docs/120`, `docs/130`,
  `docs/160`, `docs/190`, `docs/210`.
- **Accessibility:** MUI `Dialog` — focus-trapped, `Esc` closes, focus
  returns to the trigger.

### Document view modal (`LegalPreviewDialog`)

- **Source:** `src/sections/admin/legal/legal-preview-dialog.tsx` — `LegalPreviewDialog({ doc, fields, onClose })`.
- **Purpose:** View a generated document (the Legal Documents and the Loan Approval Letter) as the page itself.
- **Layout:** `<Dialog maxWidth="md" fullWidth>`. Header: title `16/700 #14172A` + a one-line subtitle
  `13 #8891A6` on the left; on the right, small outlined navy **PDF** · **DOCX**
  (`outlinedNavyButtonSx`, download icon 18px, `px 1.5`) then the close X. Body `#F5F6FA` with the
  white page (max 720px, 6px radius, soft shadow, Times New Roman 15 / line-height 1.7); a Signed
  document carries a rotated green "Signed · date" stamp.
- **Rule (2026-12-03):** no footer and no second Close button — the X closes it; a view-only modal's
  actions sit in the header beside the X.
- **Screens:** Legal (every document's View). Reviews and Approval's Approval Letter has its own view modal since 2026-12-04 (`ApprovalLetterViewDialog` — same page look, Download only).
- **Showcase:** Dialogs & modals → "Open document view".

### Report preview dialog (`ReportPreviewDialog`, 2026-12-29)

- **Source:** `src/sections/admin/report-preview-dialog.tsx` — `ReportPreviewDialog({ open, onClose, title,
  submittedAt?, meta?, actions?, maxWidth? = 'lg', applicant? })` and `reportHeaderButtonSx`.
- **Purpose:** every report Preview — the same look as the Application Profile's Reports dialog.
- **Layout:** transparent `Dialog` (`scroll="body"`); the report page's blue header (`ResultPageHeader`,
  no Back) with **"Preview only"** in place of "Generated …" until the report is submitted, then
  "Submitted {date}" (`stamp: { text }` / `{ label, at }`); Close (white outline, `mingcute:close-line`) at
  its right, optional extra buttons before it (e.g. Open the report page, `reportHeaderButtonSx`); the
  report in the white card (`adminCardSx`, 0 0 16 16 radius) under it.
- **Rule:** preview only — no download / print / PDF export in a report preview.
- **Screens:** Call Report, Initial Credit Checking, CI Report, Credit Scoring, Credit Approval,
  Processing Slip, Amortization Schedule, Promissory Note, Disclosure Statement, Request for Loan Release.
  (Legal documents keep `LegalPreviewDialog`, whose PDF / DOCX are the document itself.)
- **Showcase:** Dialogs & modals → "Open report preview".

### Small edit dialog (pattern, not a component)

- `<Dialog maxWidth="sm" fullWidth>`, `DialogTitle` at `16/700`, a
  multiline `TextField` (`borderRadius: '10px'`), `DialogActions` with a
  text **Cancel** + a contained-navy primary whose label echoes the verb
  ("Save Remarks").
- **Screens:** `RequirementDocRow` "Add/Edit remarks",
  `AdditionalFinancialFilesCard` "Add/Edit remarks".
- **Status:** extracted on 2026-11-13 as ~~`AdminEditDialog`~~ *(G37 — removed 2026-11-14: nothing used it; edits happen in place with `AdminInlineEdit`, G38)* — `md` for a section with many fields; first used by the Application Profile's section Edit buttons.
- **`AdminDocumentThumb({ label, src, placeholderIcon?, caption? })`** *(G39, 2026-11-13, `admin-document-thumb.tsx`)*: an uploaded image as a 76px rounded thumbnail (`ADMIN_THUMB_SIZE`) beside its label and "Provided" (green) / "Not provided"; a dashed placeholder with an icon when nothing was uploaded. Click views it full size in a modal — **`AdminImagePreviewDialog({ open, onClose, src, title })`** *(G40, same file)*: the admin dialog shell (16/700 title, close icon, Close) with the image centred on grey, max 70vh; optional `images: { src, label }[]` (2026-11-26) shows several side by side, each under its small uppercase label (two per row from md, `lg` dialog) — an ID's Front and Back in one modal; use it for any image View instead of a new tab. `openAdminDocument(src, label)` still opens a non-image file (PDF) in a new tab. **Type-ahead text field** (2026-11-14): MUI `Autocomplete freeSolo` around a `TextField` with `adminFieldSx` (outlined label, shrunk) — suggests known values as you type and still accepts a new one; first used by the Application Profile's Add Document name (the Credit Approval's Legal Documents used it 2026-12-04 to 2026-12-11; it is the dropdown multi-select again). `downloadAdminFile(src, fileName)` (2026-11-14) saves a data URL / URL under its file name — the Download beside a View (first used by the Application Profile's Documents). Optional `caption` (replaces Provided / Not provided) and `action` (e.g. Upload / Replace buttons under the caption). Extracted from the Application Details card's "Uploaded documents"; also the Application Profile's Presented IDs (ID front / back, selfie with ID).
- **In-place variant:** **`AdminInlineEdit({ saveLabel, onCancel, onSave, saveDisabled?, children })`** (`saveDisabled` 2026-11-14: Save stays disabled until the required inputs are in) *(G38, same file)* — the same fields and actions without the modal: the standard gray box (`#FAFBFD`, `#EEF0F5` hairline, 12px radius — same as `AdminEntryCard` and the AI Review box) under the group heading, 12px padding like the CIBI form (20px on top for the outlined labels), 12px field gaps, small grey **Cancel** + small navy **Save {group}** (10px radius), 16px under the fields — the Credit Investigation "Add document" buttons. Use when only one small group is edited and the reader should keep the surrounding report in view (Application Profile groups — Contact Details, Residential Address …). Its fields carry their name on the border (outlined label), like the Call Report's Interaction Record. **Open item:** the admin has two label styles — outlined label (Call Report, Application Profile) and label-above `AdminLabeledField` (G28 — Credit Scoring, Proposed Loan Package, Credit Approval); pick one as the standard.

### Form fields (pattern, not a component)

- **Label placement:** above the field, `12.5/600/#3B4256`; required marker
  is a red (`#F04438`) ` *` appended to the label.
- **Text input:** MUI `TextField`, `size="small"`, `borderRadius: '10px'`,
  `fontSize: 14`, white background.
- **Currency:** `react-number-format` `NumericFormat` as
  `customInput={TextField}`, `thousandSeparator=","`, `decimalScale={2}`,
  `allowNegative={false}`, a `₱` `startAdornment` in `TONE_COLORS.info.solid`.
  The shared one is `AdminCurrencyField` (`admin-currency-field.tsx`); since 2026-12-11 it takes
  `InputLabelProps` and is marked `outlinedLabel`, so inside `AdminLabeledField` it carries its name
  on the border like a TextField (first used by Loan Availment's Processing Slip).
- **Percent / integer:** same `NumericFormat` base with a `%`
  `endAdornment` / `decimalScale={0}`.
- **Date:** native `<TextField type="date">` — no date-picker component.
- **Select:** MUI `TextField select` / `Select` with `MenuItem`s; also an
  inline select-style trigger button that opens a search popover (the
  Officer column on the Application List).
- **File upload:** a local dropzone (`ReportFileDropzone` in
  `payment-detail-view.tsx`) or a hidden `<input type="file">` behind an
  "Upload files" button; accepts `image/*,.pdf`; stores a **data URL**
  (no real upload — see §14). `src/components/upload/*` exists but is
  borrower-side only.
- **Status:** each of the above is a local `Field` / `CurrencyField` /
  `PercentField` / `IntegerField` / `ReportFileDropzone` helper
  **re-declared per file** (`cash-flow-statement-card.tsx`,
  `bureau-reports-card.tsx`, `bank-statement-modal.tsx`,
  `credit-investigation-view.tsx`, `payment-detail-view.tsx`). Consistent
  by convention, **pending component extraction**.

### `ApplicationReviewHeader`

- **Source:** `src/sections/admin/application-review-header.tsx`
- **Purpose:** the shared header for every per-application review page —
  back-to-list link, applicant/loan summary, step pill (via `STEP_TONE`),
  step-entry timestamp tracking (`markStepEntered`), aging chips.
- **Props:** `step: string`, `reviewStep?: ReviewStep`,
  `hideApplicationCard?`, `applicationSummaryStyle?`, `extraBadge?`.
- **Screens:** Initial Credit Checking, Call Report, Requirement Checklist,
  Credit Investigation, Appraisal, Financial Evaluation, Reconsideration.
- **Feature notes:** each of those screens' docs.
- **Started / Completed stamps** (since 2026-11-12): the aging row reads
  "Started: Nov 12, 2026 · 09:05 AM" (`review.stepTimestamps[step]`, the
  first time the step was opened) and "Completed: …"
  (`review.stepCompletedAt[step]`) — or "In progress: {aging}" until then.
  Completion is derived centrally (`src/auth/step-completion.ts`,
  `STEP_COMPLETED` + `syncStepCompletion`, run by an `AdminProvider`
  effect): Initial Credit Checking / Reconsideration / CI / Financial
  Evaluation — decision made; Call Report — approved; Requirement
  Checklist — endorsed; Appraisal — pass/fail; Credit Scoring — approved;
  Credit Approval — decided (not returned). Reopening a step (e.g.
  Revise) clears its stamp. The Reconsideration page shows the same as
  Started / Completed chips.

### Admin table (`admin-table.tsx`)

- **Source:** `src/components/admin-ui/admin-table.tsx`, exported from
  `src/components/admin-ui`. It was extracted on 2026-10-28 from
  Account Solicitation's queue table (`application-list-view.tsx`), which
  is the visual reference. Every admin data table builds on these pieces
  instead of re-typing the recipe.
- **`AdminTableCard`:** a `TableContainer` (`adminCardSx`, `p: 0`,
  `overflowX: 'auto'`) around a `Table` (`tableLayout: 'fixed'`,
  `borderCollapse: 'separate'`, optional `minWidth`). Wide tables scroll
  inside their card; the page never scrolls sideways.
  **`compact`** (2026-11-26): the report-table spacing — header cells
  `py: 1, px: 1.5`, body cells `py: 0.75, px: 1.5` (instead of `py: 1.5 /
  1.375, px: 2`) — for a list inside a card (Presentation's Report List and
  attendees). Use the default for a page's main list (Account Solicitation).
- **`adminTableHeadRowSx`** (on the header `TableRow`): `bgcolor: '#FBFBFD'`,
  `borderBottom: '1px solid #E1E4ED'`, `fontSize: 11 / 700 / #8891A6`,
  uppercase, `letterSpacing: 0.05em`, `py: 1.5, px: 2`.
- **`adminTableBodyRowSx({ clickable })`:** plain white rows, no zebra.
  `td` border `#EEF0F5`, `py: 1.375, px: 2`, last row `borderBottom: 0`.
  A clickable row adds `cursor: pointer` and hover `#FAFBFF`; a static row
  gets neither.
- **Cell text:** body 13px `#5A6273`. Amounts are 13px/700 `#14172A` with
  `fontVariantNumeric: 'tabular-nums'`, right-aligned. Long values
  ellipsis-clip, with the full value in `title`.
- **`AdminTablePrimaryCell`:** `AdminAvatar` (30px) + name (13.5px/600) +
  optional sub-line (11.5px `#98A1B3`, tabular-nums) + optional `badge`.
  `onTitleClick` makes the name a link (e.g. to the Applicant Profile);
  `onSubtitleClick` (2026-11-26) makes the sub-line one too (e.g. the loan
  number → the Application Profile). **Every list / queue table** (2026-12-16) opens with it for the
  live application via `LiveApplicantCell({ name, email, subtitle })` (`sections/admin/live-applicant-cell.tsx`):
  the name → Applicant Profile, the loan number (App No. / PN No.) → Application Profile, each its own
  click (the row still opens the step). Used by Report Approvals (every row), Memorandum Approvals,
  Appraiser, Loan Availment, Amortization Schedule, PN & Disclosure; the Application List, Fee
  Approvals and Payment already did it inline.
- **`AdminAvatar` / `getAdminAvatarPalette(seed)`:** initial on a
  deterministic per-seed palette (6 tones), sizes 30 / 52 / 60. *(G4:
  previously duplicated in two files.)*
- **`AdminTypePill({ label, tone })`:** a flat 6px-radius category pill
  (e.g. Personal, CI Fee, Appraisal Report), coloured from `TONE_COLORS`,
  default `neutral`. Use it for a *kind*; a *status* stays a
  `StatusBadge`. *(G5: previously ad-hoc `Chip` colours per page.)*
- **`adminTableToolbarSx`:** the search/filter bar above a table (`p: 1`,
  radius 14, `#F7F8FB`, border `#EEF0F5`). *(G2.)*
- **`AdminTableEmptyState({ icon, title, description, action? })`:** the
  one empty state for a table that has no rows. It is an `adminCardSx`
  card with a 48px `#C7CCDA` icon and a `cardTitle`. *(G3: replaces the
  dashed-box variant.)*
  `compact` (2026-11-13): a smaller box for a sub-list inside a section —
  20px padding, 32px icon, 14px title, 13px note (the Application Profile's
  empty lists, with an Add button as `action`).
- **`AdminTableExpandableRow({ cells, colSpan, expanded, onToggle, detail, disabled? })`:**
  a row with a leading chevron cell that reveals a full-width detail row
  (`#FAFBFD`, `px: 2, py: 1.5`, MUI `Collapse`). A `disabled` row has no
  chevron and no toggle. Used by the Applicant Profile's Application
  History for each application's loan releases. *(G6.)*
- **`AdminTableEditRow({ colSpan, saveLabel?, onCancel, onSave, saveDisabled?, children })`** *(G45,
  2026-12-03)*: **the standard for editing a row of a table** — Edit opens that row's fields **right
  under the line, inside the table** (not a form box above it, not a modal), on a **grey band
  (`#F5F6FA`, the neutral grey) that fills the full width, edge to edge** — no white margin, no card, no border or
  radius of its own — and **the row being edited takes the same grey**, with no rule between them,
  so the two read as one (2026-12-03: the user tried an inset card — "random" — and a tint + navy
  bar, and kept this one). The box alone is **`AdminTableEditPanel`** (fields, then small
  grey **Cancel** + small navy **Save Changes** via `saveLabel`, Save disabled until valid; 12px
  sides; a **very subtle dashed line** — `1px dashed #EEF0F5`, the table's own row-rule colour, edge to edge across the table —
  between the row and its form, 16px above the fields); `AdminTableEditRow` puts it in a full-width cell (padding set on
  `td.MuiTableCell-root` so a compact table's padding cannot leave white edges). Fields are in-place
  edit fields (`adminFieldSx`, size small, 12px gaps, three per row). The row being edited takes
  **`adminTableEditingRowSx`** (MUI table) or **`adminGridEditingRowSx`** (a grid table —
  `FieldColumnTable rowDetail` applies it itself). One edit at a
  time: the other rows' actions and the card's Add are disabled meanwhile. **Row actions are small
  neutral icon buttons** — **`adminRowIconButtonSx`** (pencil `solar:pen-bold-duotone` / trash
  `solar:trash-bin-minimalistic-bold-duotone`, 18px, light grey `#A0A7B5` → navy `#1C2A6E` with a `#F1F3F8` circle on hover (2026-12-03: `#8891A6` read too dark),
  never red) — not outlined text buttons. First used by Reviews and Approval's Collateral
  Amendments; also every Application Profile list (2026-12-03 — `FieldColumnTable` takes
  **`rowActions`**, a trailing untitled 80px column, and **`rowDetail`**, a full-width block under a
  row); shown on the showcase under *In-place editing & fields*.
- **Fit-to-width variant:** `BureauTable` (`bureau-results-tables.tsx`)
  keeps `size="small"`, a per-column `<colgroup>` and hover tooltips. Its
  header and row styling still come from these primitives.

### Preview, decision, fact chips, notice, approval copy (`admin-cards.tsx`)

`src/components/admin-ui/admin-cards.tsx`, added 2026-10-28 (G9–G13). Use
these instead of re-typing the pattern.

- **`AdminPreviewCard({ text, buttonLabel, onClick, disabled?, disabledText?, icon?, secondary? })`** *(G9)*:
  the card that opens a page's formatted report. It sits directly above
  the decision card.
  - `secondary` (2026-12-16): `{ label, onClick, icon?, disabled? }` — a second outlined navy button
    before the main one, same size (default icon pen). PN & Disclosure: the Promissory Note's **Edit**
    (opens a modal) + **Preview**; the Disclosure Statement's card has Preview only. Several documents
    on one page = one card each, alike — no details on the card.
  - `title` (2026-12-23): a card title over the text, which becomes its subtitle (the card-heading
    type styles, no leading icon) — PN & Disclosure's Promissory Note and Disclosure Statement cards.
  - Layout: `adminCardSx`; an 18px `#5A6273` icon and a 13px `#5A6273`
    sentence on the left; an outlined navy button on the right. The row
    stacks on `xs`.
  - Copy pattern: "View the full … generated from everything above." with
    the button "Preview …".
- **`AdminDecisionCard({ title, subtitle, primary?, secondary?, resolved?, notice?, headerAction? })`** *(G10)*:
  the decision at the bottom of a process or approval page.
  - Heading: `cardTitle` + `denseSubtitle`, then an optional `notice`,
    then the actions row (`mt: 2`, `spacing 1.5`, wraps).
  - `primary` is contained: `success` (green) or `primary` (navy).
    `secondary` is outlined: `neutral` or `destructive`. `more` adds
    outlined-navy actions — or, when an action has a `tone`, a third
    decision styled like `secondary` (e.g. Call Report Approval's Approve ·
    Revise · Decline).
  - `resolved` replaces the actions with a toned icon and message once a
    decision exists.
  - `headerAction` (2026-12-10): a small outlined action at the card's top
    right, beside the title — an undo that is not a decision (Reviews and
    Approval's **Clear Deferred**). Same place as `AdminCardHeading`'s `action`.
  - **Single action** (2026-12-14): with only `primary` — no `secondary`, `more`, `notice` (fields)
    or `headerAction`, and not resolved — the button sits at the right of the title (vertically
    centred; stacks under it on `xs`), like `AdminPreviewCard`'s button, and the card is one row
    shorter. Automatic, no prop. Today: Credit Approval's Submit for Review, Loan Availment's Submit
    Processing Slip, Amortization Schedule's Submit. Cards with fields or several decisions keep the
    actions row below.
  - Approval detail pages title it "Your Decision".
- **`AdminFactChip` / `AdminFactChipRow`** *(G11)*: the FactChip recipe
  below as components. Approval detail header cards use them.
- **`AdminNotice({ tone, title?, children })`** *(G12)*: a tinted inline
  message (`TONE_COLORS[tone].bg`, toned icon, 12.5px body), e.g. why an
  action is blocked.
- **`AdminApprovalHeaderCard({ icon, title, subtitle, status, chips, actions? })`** *(G14, 2026-10-28)*:
  the one header card for every Report Approvals detail page (Call
  Report, Appraisal, Credit Scoring, Financial Report).
  - **`actions`** *(2026-12-10)*: optional report buttons under the chips (a node — pass an
    `<AdminOverflowActions>`, G43: one line, the rest in ⋯) after a hairline divider, like the process pages' Application
    Details card. Used by Memorandum Approval (Approval Letter, Credit approval / Presentation /
    Appraisal / Financial evaluation report).
  - Layout: a 42px icon tile (`TONE_COLORS.info.bg`, always the original
    `solar:document-text-bold-duotone` report icon) with the applicant
    (`cardTitle`) and "App No. · email" (`denseSubtitle`); a `StatusBadge`
    on the right; then an `AdminFactChipRow` of the request's key details.
  - Every detail page using it is `Container maxWidth="md"` with a
    "Back to Report Approvals" link above.
- **`APPROVAL_STATUS_COPY`** *(G13)*: the four approval-stage labels.

  | Status | Label | Tone |
  |---|---|---|
  | `not-submitted` | Not Submitted | neutral |
  | `pending-approval` | For Approval | warning |
  | `approved` | Approved | success |
  | `declined` | Declined | error |

  `ApprovalStatus` is the matching type.

- **`AdminSignOff({ entries })`** *(G16, 2026-10-28)*: a row of
  bordered sign-off cells (`label`, `name`, optional `meta`); an entry
  with `pending` shows "Pending review". Used for Prepared By / Noted By
  on the Financial Statement form.
- **Sticky modal header** *(G17, pattern, 2026-10-28)*: a long form
  dialog (`scroll="paper"`) keeps its `DialogTitle` sticky (`position:
  sticky`, white, bottom border `#EEF0F5`) holding the title and the
  primary action, so Submit stays in reach.
  First used by the Financial Statement form.

- **`AdminSegmentedControl({ value, options, onChange })`** *(G18,
  2026-10-28)*: the navy `ToggleButtonGroup` (12.5/700, selected
  `#1C2A6E`) as one component. Options may carry a `count` badge, so it
  serves both filter tabs ("All 3 · Bank Loans 2") and kind toggles
  ("Bank Loan / PGFC Loan Balance"). Credit Approval (2026-11-05) uses it
  for every single-choice input (DOSRI, compliance, risk classification,
  approval authority, decision). The CI Report type toggle and Risk Overlay still style their own
  and are the candidates to adopt it.
- **`AdminFormGroupLabel({ index?, title, hint?, action? })`** *(G19, 2026-10-28)*:
  an optional numbered circle (info tint), an uppercase 11.5/800 title and
  a muted "— hint", above one group of form fields or read-only values.
  Bank Loans uses it without numbers (Loan, Terms, Balances, Payments).
  `action` (2026-12-15) sits at the right of the row — the group's
  `AdminAddEntryButton` goes there instead of under the list (first used by
  the Amortization Schedule's Co-makers → Add Co-maker). `AdminAddEntryButton`
  takes `disabled` (e.g. while an entry is being added or edited).

- **`AdminEntryCard({ label, title?, onRemove?, children })`** and
  **`AdminAddEntryButton({ label, onClick })`** *(G20, 2026-11-04)*: the
  repeatable-entry pattern. An entry is a `#FAFBFD` card (`1px #EEF0F5`,
  radius 12) headed by an info `StatusBadge` ("Bank Loan 1"), an optional
  title and a red **Remove** text button; its fields stay editable. The
  outlined-navy "+ Add …" button (`solar:add-circle-bold`) sits **below**
  the list, left-aligned — not in the card header. First used by the Bank
  Loans form; Negative Credit Report entries and the Chattel market survey
  follow the same pattern with their own copies.
- **`AdminNumberedSectionHeader({ index?, title })`** *(G21, 2026-11-05)*:
  the pill section header of read-only reports — a `#EEF1FE` bar (radius
  10) with an uppercase 12.5/800 navy (`#1C2A6E`) label, prefixed
  "`{index}. `" when an index (e.g. a roman numeral) is given. First used
  by Credit Approval. The Call Report, Credit Checking, CI and Appraisal
  report previews still keep identical file-local `NumberedSectionHeader`
  copies — candidates to adopt it.
- **`AdminChoiceRow({ label, value, options, onChange })`** *(G22, 2026-11-05)*:
  a single choice as one form row — 13/700 `#14172A` label on the left,
  the options as a small `ButtonGroup` of tabs on the right (selected =
  contained navy `#1C2A6E`, others outlined `#D2D6E0` / `#5A6273`; stacked
  on xs), `1px #EEF0F5` divider below. Lifted from the Call Report's
  Application Validation `ValidationRow` / `StatusControl`; first used by
  Credit Approval. The Call Report still keeps its file-local copy —
  candidate to adopt it.
- **`AdminChecklist({ options, selected, onChange })`** *(G23, 2026-11-05)*:
  small checkboxes with 13px labels in a two-column grid (one column on
  xs); `onChange` gets the ticked values in option order; `disabled` shows
  the ticks read-only as sheet-style marks — a 16px navy box with a white
  ✓ and a bold label for ticked, a `#C7CEEA` outline box and a grey label
  otherwise (no greyed-out MUI checkboxes; e.g. Credit Approval's Decision); `row` lays the
  boxes on one wrapping line instead of the two-column grid. First used by
  Credit Approval's Legal Documents.
- **`AdminNotice`** gained (2026-11-13) a `neutral` tone (the grey panel look — `#FAFBFD`, `#EEF0F5`
  hairline, grey icon, dark title) and an optional `action` (a button at the right,
  under the text on xs) — first used by the Call Report's Reconsidered
  note.
- *(G34 `AdminTabs` was added and removed on 2026-11-13 — the Application
  Profile moved to the Sections-nav + cards layout instead of tabs.)*
- **`AdminSidePanel({ open, onClose, icon, title, subtitle?, children, footer? })`**
  *(G36, 2026-11-13)*: the Officer Notes drawer's shell as a component — a
  420px right drawer, white header (navy-tinted icon tile, 15/700 title,
  11.5 subtitle, close), scrolling `#F8F9FC` body, optional white footer.
  Use it for read-only reference lists opened from a page (Application
  Profile's Reports and Activity Log, Layout 1).
- **Editable cells — `AdminCellInput` / `AdminCellSelect` / `AdminCellAuto`
  / `AdminEditedChip`** *(G35, 2026-11-13, `admin-cells.tsx`)*: cells for a
  report table that is also the form — borderless until hovered/focused,
  report-value weight. `onCommit(from, to)` reports a finished change (blur
  / pick) for an audit trail; `edit` shows a subtle edited mark (a grey history icon, amber on
  hover — not a chip), whose tooltip lists every change to the field, newest first ("Edited 2 times", then who · when · “from” → “to” for each) when `edit.history` is given — changes pile up, never replace each other; without `history` it shows the one change. `AdminCellValue` is a read-only cell (value or grey "—" + the edited mark). `AdminCellAuto`
  is a value from an earlier step: the value + a grey **link icon**
  (tooltip "From the {source} — click to open it", opens `sourceUrl`) and,
  with `onSave`, a pencil (on hover) to correct it in place. Related
  older pattern: the CIBI form's green "Auto-filled" chip next to a field
  label (`bureau-reports-card.tsx`). `FieldTableRow` labels may be nodes and
  its cells are divs (so inputs fit); `AdminNumberedSectionHeader` has an
  `action` slot. First used by the Application Profile.
- **`useAdminToast()` → `{ showToast(message, tone?), toastElement }`** *(G42, 2026-11-14, `admin-toast.tsx`)*: the floating confirmation after a save / add / delete — a navy pill at the bottom centre (10px radius, soft shadow) with a green check (`tone: 'deleted'` → a soft-red trash), 13/600 white text, gone after 2.5s; a new message replaces the last. Render `toastElement` once per page; copy is short and past tense ("Loans saved", "Document added", "Document deleted"). Used by the Application Profile (every group / list save, Add Document, Delete) and Credit Scoring's Save All (replaced its plain MUI Snackbar).
- **`AdminCardHeading({ title, subtitle?, action? })`** *(G44, 2026-11-26, `admin-card-heading.tsx`)*: the heading a process-page card opens with — `cardTitle` + `denseSubtitle` on the left, the action (button, badge, note) on the right in a non-shrinking slot, `mb: 2`; stacks on xs. Put it first inside an `adminCardSx` box. Extracted from Credit Scoring's `CreditScoringCardHeading` (now a wrapper); used by Credit Scoring and Presentation (Report List · Voting · Minutes & Directives). Lists inside those cards use the **Admin table** pieces (`AdminTableCard`, `adminTableHeadRowSx`, `adminTableBodyRowSx`), not `FieldColumnTable` (which is for report tables).
- **`AdminOverflowActions({ actions })`** *(G43, 2026-11-19, `admin-overflow-actions.tsx`)*: one line of outlined navy action buttons (`{ label, icon, onClick }`, 13px, 10px radius, `#C7CEEA` border, 10px gap); the ones that don't fit move into a 40px "⋯" button (`solar:menu-dots-bold-duotone`) with a menu — measured from an off-screen copy and a `ResizeObserver`, so a wider screen shows more; the first action always stays. Used by the Application Details card when a page passes `reports` (Credit Approval: View full application · the six step reports · View all officer notes).
- **`AdminFileTypeBadge({ fileName, href? })`** *(G41, 2026-11-14, `admin-file-type-badge.tsx`)*: the one icon for an uploaded file — an 18×22 page with a folded corner and its type (PDF / JPG / PNG …, `adminFileType(fileName, href)`: the extension, else a data URL's type) in navy on `#EEF1FE` with a `#D5DCF7` edge. Used by `AdminFileDropzone`'s picked files and the Application Profile's Documents list (replaced the coloured `FileThumbnail` there).
- **`AdminFileDropzone({ files, onChange, label?, single?, imagesOnly?, accept? })`** *(G32,
  2026-11-12)*: compact multi-file upload — picked files listed (each
  removable) above a dashed "Choose files" row; images and PDF. First
  used by Initial Credit Checking's Reconsider dialog. **`accept`** (2026-12-04): another
  react-dropzone accept map (wins over `imagesOnly`) — Legal Document Management's `.docx` template.
- **`AdminDecisionHistory({ items })`** *(G33, 2026-11-12)*: the
  Decision history list — per entry a toned badge (Sales Reject / Reconsidered — Proceed / Rejected on Reconsideration),
  step · officer · time, Remarks, and Proof files as buttons that open the
  file. Used by the Initial Credit Checking Result report's Reason for
  Failure and Reconsideration sections (items take an optional `reason`).
- **`AdminScrollAcceptDialog({ open, title, acceptLabel?, onAccept, onClose, children })`**
  *(G30, 2026-11-06)*: a terms-and-conditions dialog — the text in a gray
  scrolling box (max 320px), "Scroll to the end to accept." under it, and
  the navy accept button disabled until the box is scrolled to the end
  (enabled at once when the text fits). First used by the Call Report's
  Account Officer Endorsement Declaration.
- **`AiReviewBox({ title, risk?, children })` + `AiRiskPill`,
  `AiControlStatement({ text? })`, `aiReviewLabelSx`, `aiReviewTextSx`**
  *(G29, 2026-11-06, `ai-review-box.tsx`)*: the one look for every "AI
  Review, Summary & Recommendation" block — a gray box (`#FAFBFD`, `#EEF0F5`
  hairline, 12px radius), an uppercase gray title (`aiReviewLabelSx`) with
  the risk level as a tinted pill on the right (the only risk-colored
  element), body text 12.5/1.5 `#3B4256`, and the AI Control Statement
  footnote. Used by `AiReviewCard` (compact: AI Summary · AI
  Recommendation; rich: Overall Assessment · AI Recommendation · Required
  Verification or Next Steps), the Call Report's System Validation card and
  its report view (AI Summary · AI Exceptions · AI Recommendation · AO vs.
  System Variance).
- **`AdminLabeledField({ label, children })`** *(G28, 2026-11-05)*: the
  normal form field — the label above (`adminTypographySx.fieldLabel`,
  12.5/600 `#3B4256`, `mb: 0.75`), then the field (an unlabeled
  `TextField` / select / radios). Matches the staging app's forms; first
  used by the Call Report's Proposed Loan Package and Credit Approval.
  Optional `helper` (11.5px grey note under the field, e.g. where the value
  came from) and `badge` (right of the label, e.g. "Changed" / "Override")
  — added 2026-11-09 for Credit Scoring. Style the field itself with the
  shared **`adminFieldSx`** token (10px radius, 13px text, white; a select's text is centered like a text input's — `lineHeight: 1.4375em` on `.MuiSelect-select`, 2026-11-13; the outline's notch text is 12px like the floating label, so the border line no longer runs into a field title's end — it was 9.75px from the 13px input, 2026-11-14).
- **`AdminFormTable({ columns, template, rows, numbered? })`** *(G31,
  2026-11-09)*: an editable form table — uppercase grey column titles,
  then hairline-ruled rows of fields (`rows: { key, cells }[]`, `template`
  = the md+ grid columns; stacks on xs); `numbered` prefixes 1., 2., ….
  Credit Scoring's Hard-Stop Screening and Risk / Policy Overlay use it
  with `AdminChoiceTabs` (which now takes `disabled` — the pick still
  shows, dimmed).
- **`AdminReportSignOff({ entries })` + `formatSignOffDate(iso)`** *(G27,
  2026-11-05)*: every report closes with a sign-off — an
  `AdminNumberedSectionHeader` "Sign-off" over `AdminSignOff`, each entry
  `{ label, name, meta: 'Role · Nov 5, 2026 · 09:05 AM', pending? }`
  (`formatSignOffDate` gives the date part, "—" when not stamped; pending
  entries read "Pending review"). Terms follow the report: Initial Credit
  Checking — Prepared by; Call Report — Endorsed by / Approved by (inside
  its declaration); CI — Investigated by; Appraisal — Appraised by /
  Reviewed by; Financial Statement / Highlights / Cash Flow — Prepared by
  / Noted by; Credit Scoring — Prepared by / Approved by; Credit Approval
  — Recommended / Reviewed / Endorsed by (inside VII).
- **`AdminChoiceTabs({ value, options, onChange })`** *(G22, 2026-11-05)*:
  the tab buttons of `AdminChoiceRow` on their own, for a table cell (e.g.
  Credit Approval's Policy Review table).
- **`FieldColumnTable({ columns, rows, template? })`** *(G26, 2026-11-05,
  `report-field.tsx`)*: a report table with column titles — same frame as
  `FieldTable`, a `#F5F6FA` header row of 12.5/700 grey titles (hidden on
  xs), then hairline-ruled rows; the first column is the row label
  (`#FAFBFD`, 13/600), the rest 13/700 values; `template` sets the sm+ grid
  columns (equal by default); a row with fewer cells than columns
  stretches its last cell over the remaining columns; `hideHeader` drops
  the column-title row. First used by Credit Approval (Key Credit
  Indicators; Risks | Mitigants; Policy Review). `labelColumn={false}` (2026-11-14) drops the
  shaded row-label first column — every cell a 13/700 value, for a list —
  and `dashed` rules the rows with `1px dashed #EEF0F5` (Credit Scoring's
  row line); the Application Profile's tables use both.
- **`AdminFieldRow({ label, children })`** *(G24, 2026-11-05)*: any form
  field on one line — 13/700 `#14172A` label (35% on sm+, top-aligned with
  the input) left, the field right, `1px #EEF0F5` divider below; stacks on
  xs. Pairs with `AdminChoiceRow` so text fields and choices line up.
  First used by Credit Approval.
- **`AdminSectionNav({ items, title?, value?, onSelect? })`** *(G25, 2026-11-05,
  `admin-section-nav.tsx`)*: the sticky "Sections" side nav of long
  process pages — white 14px-radius card, uppercase "SECTIONS" caption,
  one jump link per `{ id, label }` (smooth-scrolls to `#id`), the one in
  view highlighted with a navy left bar on `#F5F7FF` — the last section
  whose top has passed 120px from the viewport top, or the last section at
  the page's bottom (2026-11-19, scroll check; the old IntersectionObserver
  could keep an earlier section lit). Long labels wrap to a second line
  (line-height 1.35) instead of "…", and each label is its section's header
  title. Place it in a `md: 220px` sticky column (`top: 92`). **Picker mode** (2026-11-13): pass `value` + `onSelect` and a click selects the item instead of scrolling (`title` replaces "Sections") — Email Templates uses it to show one template card at a time. Items may carry `flag: true` for a red dot (a section with something missing — Application Profile) or `done: true` for a green check (`solar:check-circle-bold-duotone`, `#12B76A`, 18px — a complete section; 2026-11-19); the dot wins if both. First
  used by Credit Approval; the Call Report, Credit Scoring and Requirement
  Checklist navs are identical file-local copies — candidates to adopt it.

- **`RichTextField({ label?, value, onChange, placeholder? })`** *(`src/components/rich-text-field/rich-text-field.tsx`)*: the app's only rich-text input (Tiptap; Bold, Italic, bulleted and numbered lists; value is HTML). `label` is optional (2026-11-19) — leave it out when a section header already names the field (Credit Approval's Collateral Description). Lists keep their bullets / numbers (2026-11-19; the CSS reset had stripped them). `placeholder` shows while the editor is empty (2026-11-26 — rendered by the field itself; the old CSS rule never showed, the Placeholder extension isn't installed). Read back with `dangerouslySetInnerHTML` in a 13.5px `#3B4256` box that keeps `ul` disc / `ol` decimal. Used by CI Report narratives, Financial Statement / Highlights remarks, Appraisal remarks and Credit Approval.

### Data-entry grid (`admin-data-grid.tsx`, G15)

A spreadsheet-style table for figures entered per period, added
2026-10-28. It is used by the Financial Statement form; any future
per-period form should use it.

- **`AdminDataGrid({ columns, labelWidth?, compact?, children })`:** the grid shell. `compact`
  (2026-12-03, first used by the Annotation Fee's fee grid): tighter rows (3px cell padding, 12.5px),
  26px inputs and a 240px label column — for a short grid inside a modal, like `AdminTableCard compact`.
  - It scrolls horizontally inside its (caller-provided) card, and the
    label column (300px) stays sticky.
  - Header cells use the admin table header values; each column can carry
    a sub-label such as "12 Mos.".
- **`AdminDataGridSectionRow`:** a full-width category band (`#EEF1FE`,
  12/800 navy).
- **`AdminDataGridInputRow`:** a white row of ₱ money inputs (13px,
  32px high, right-aligned, thousand separators). A value commits **on
  blur** only when it changed, so it saves once per edit.
- **`AdminDataGridComputedRow`:** a tinted read-only row of derived
  figures (`#F7F8FE`, 700). `emphasis="total"` gives `#EEF1FE` and 800.
- **`AdminDataGridStatusRow`:** a `StatusBadge` per column, e.g. the
  balance-sheet Tally.

### Identity card header (pattern)

The header of a card that is about a *person*: the Applicant Profile's
User details card and `ApplicationDetailsCard`'s collapsible header. Added
2026-10-28 *(G7)*.

- **Layout:** `direction={{ xs: 'column', md: 'row' }}`, `spacing={2}`.
  Content is the 52px leading visual, then the name block (`flex: 1`), then
  right-side badges, then an optional 32px collapse chevron.
- **Leading visual:** `AdminAvatar size={52}` for a person (profile);
  `ApplicationDetailsCard` keeps its 52px clipboard icon tile.
- **Name:** `adminTypographySx.cardTitle` (16/800).
- **Contact line:** `adminTypographySx.denseSubtitle`, with email and
  `+63 mobile` on one line, separated by `·`.
- **Badges:** `StatusBadge`. Use `tone="neutral" label="Sample"` for
  sample data, and `STEP_TONE[step]` "Currently at {step}" for the current
  pipeline step.
- **Body:** a `Divider`, then report sections (`PersonalIdDetailsSection`,
  `UploadedDocumentsSection`) at `spacing={2}`, inside a `Collapse` when
  the card is collapsible. The header itself never collapses.

### FactChip / FactChipRow (recipe, not a component)

- A horizontal strip of label-over-value cells for a card/modal's
  quick-read summary (e.g. Loan Type / Amount / Term / Purpose / Gross
  Monthly Income / Date Filed).
- **Cell (`FactChip`):** label `fontSize: 11 / 700`, uppercase,
  `letterSpacing: 0.04em`, `#9AA2B4`; value `fontSize: 13.5 / 700`,
  `#14172A`, `mt: 0.25`. `flex: '1 1 128px'`, `px: 1.75, py: 1`. A
  `borderRight: 1px solid #EEF0F5` divides cells on `sm`+ (none on `xs`,
  none on the last cell).
- **Row (`FactChipRow`):** `direction="row"`, `flexWrap="wrap"`,
  `borderRadius: 12px`, `border: 1px solid #EEF0F5`, `bgcolor: '#FAFBFD'`,
  `overflow: hidden`.
- **Reference impls:** `application-details-card.tsx` (Loan Type / Amount
  / Term / Purpose / Gross Monthly Income / Date Filed),
  `appraisal-report-preview.tsx` (Date Report / Date Inspected /
  Requesting Officer / Branch / Account Name / Address — the only file
  that names/exports `FactChipRow`), `appraisal-appraiser-bundle-view.tsx`,
  `appraisal-approver-bundle-view.tsx`, `appraisal-fee-approval-bundle-view.tsx`,
  `cash-flow-statement-card.tsx`, `ci-fee-approval-bundle-view.tsx`,
  `financial-statement-modal.tsx`, `financial-statement-report.tsx`,
  `payment-detail-view.tsx`.
- **Status:** reimplemented locally per screen, kept in sync by
  convention — **pending component extraction.** Visual showcase:
  `design-system-view.tsx`'s "FactChip" section.

### Co-maker form (shared component, 2026-12-28)

- **One form for every co-maker:** `ComakerForm({ value, onChange, onCancel, onSave, saveLabel? })` (an `AdminInlineEdit`) and `ComakerFields({ value, onChange })` (fields only), in `src/sections/admin/comakers/comaker-form.tsx`; the type `Comaker`, `createComakerEntry`, `hydrateComaker` (older shapes: name / relationship / relation / address / occupation) and `namedComakers` in `comakers/comaker.ts`.
- **Fields, three per row, no empty slot:** First Name * · Middle Name · Last Name * / Prefix ▾ · Suffix · Relationship to Borrower / Birthdate · Birthplace · Citizenship / Civil Status ▾ · Contact Number · Monthly Income ₱ / Complete Address (the row) / Occupation: Employer / Business Name · Years in Employment / Business · Primary ID – Type & ID No. / Secondary ID – Type & ID No. · Remarks / Others (two columns). Save stays disabled until First and Last Name; `completeName` is rebuilt from the name parts for the reports.
- **Used by:** Call Report item 9 (`ComakerFields` in each entry card), Application Profile Co-Maker (the same fields, labels and order in its list form), Amortization Schedule, PN & Disclosure's Edit Promissory Note (Signatories with "Save Signatory", and Co-makers). CI's Comaker is read-only (from the Call Report). Never build a page-specific co-maker form.

### Field / FieldGrid / SectionLabel (shared component)

- A printed-form look for read-only "view what was submitted" screens:
  an uppercase `SectionLabel` with a divider underneath, then fields
  sitting on their own hairline rule in a responsive `FieldGrid` (2
  columns on mobile, 4 on desktop).
- **`SectionLabel`:** uppercase label, `fontSize: 11.5 / 700`,
  `letterSpacing: 0.06em`, `#8891A6`, `Divider` (`#EEF0F5`) directly
  underneath.
- **`Field`:** label `fontSize: 11.5`, `#8891A6`, above; value
  `fontSize: 13.5 / 600`, `#14172A`, sitting on a
  `borderBottom: 1px solid #EEF0F5` hairline rule. Returns `null` when
  `value` is falsy, so an all-empty row collapses to nothing. Optional
  `span` for a multi-column field.
- **`FieldGrid`:** `display: grid`, `gridTemplateColumns: repeat(2,
  1fr)` on `xs`, `repeat(4, 1fr)` on `sm`+, `columnGap: 2.5`,
  `rowGap: 1.75`.
- **Status:** a genuine shared component (unlike the recipes above) —
  `src/components/admin-ui/report-field.tsx`, exported from the
  `admin-ui` barrel. Extracted 2026-10-19 from `appraisal-report-view.tsx`
  (the original implementation, still its main consumer); also used by
  `call-report/call-report-result-modal.tsx`'s and
  `call-report/credit-checking-result-modal.tsx`'s own `SectionLabel`
  (their own `FieldRow` — a wider, single-column label/value row, better
  suited to their denser sections — was deliberately kept, not replaced;
  see those files' own code comments for the reasoning).

### Empty state (pattern, not a component)

- A centered box: `1px dashed #E1E4ED`, `borderRadius: 10`–`11px`, muted
  (`#8891A6`) text; some variants add an Iconify glyph + a CTA button
  ("Go to Application List").
- **Screens:** every queue list, `AdditionalFinancialFilesCard`,
  `BankStatementCard`, each bureau results table.
- **Status:** copied per file — **pending component extraction.**

### The showcase page (`/admin/design-system`, `design-system-view.tsx`)

Every demo carries a **Spec** block (dashed `#E1E4ED` box): Component (+ G-number), Source file, exact Specs (sizes, colours, spacing), rules, and the screens that use it — so a UI audit can trace any element on screen back to its component and file. The **Component registry** section lists G2–G42 with purpose, source and every screen that imports it (generated from the code on 2026-11-14 — add a row with each new global). Sections added 2026-11-14: Report & list tables (G26 options), Uploads & files (G32, G41, the file-list row), In-place editing & fields (G38 `saveDisabled`, type-ahead, G20 neutral Remove), the toast (G42) and the navy delete confirm.

### Not present in the admin portal

`Tabs`, breadcrumbs, stepper components, loading spinners/skeletons. Do
not introduce them without a doc update — their absence is deliberate
(state is synchronous `localStorage`; there is no async load to spin on).
**Toasts:** added 2026-11-14 as `AdminToast` (G42) — see below.

## 7. Interaction Patterns

For each: **action → response → visual feedback → does it change
application state?**

| Pattern | Action | Response / feedback | State change? |
| --- | --- | --- | --- |
| **Hover** | pointer over a button/row | button: bg/border shift per recipe; actionable table row: `bgcolor: '#FAFBFF'` | no |
| **Focus** | Tab to a control | MUI default focus ring (visible) | no |
| **Active / pressed** | click | MUI ripple on `Button`/`ButtonBase`/`IconButton` | no |
| **Disabled** | — | greyed, non-interactive; used to gate a submit until inputs valid | no |
| **Loading** | — | *none* — admin data is synchronous `localStorage`; no spinner/skeleton | n/a |
| **Selected** | pick an option (nav mode, officer) | `bgcolor: '#EEF1FE'`, `borderColor: '#1C2A6E'`, a trailing check icon | yes (writes the choice) |
| **Expanded / collapsed** | click a `CollapsibleSection` header | chevron rotates, body animates open/closed | no (view-only, not persisted) |
| **Submitted** | click "Send for Approval" / "Submit" | status advances (`'pending-approval'` etc.), a waiting message replaces the buttons | yes |
| **Approved** | second officer clicks Approve (or the simulated page action) | status → `'approved'`, an approver name is stamped, a "Continue" button appears | yes |
| **Rejected / disapproved** | click Disapprove → type a reason → Confirm | `decision: 'rejected'` + reason stored, routes to Reconsideration | yes |
| **Confirmation** | any destructive/forward action | `ConfirmDialog` opens; action button is navy (`default`) or red (`destructive`) | not until Confirm |
| **Cancel** | Cancel in a dialog / "Try Again" on a terminal screen | dialog closes / returns to the form with values retained | no |
| **Destructive** | "Remove this…" / "Delete file" | `ConfirmDialog` with `confirmDialogActionToneSx.default` (delete is never red); on Confirm the item is removed | yes |
| **Saved** | click "Save Record" on a form | a `savedAt` timestamp is stamped; a `StatusBadge tone="success" "Saved"` appears in the card header | yes (the timestamp — the fields already persisted per keystroke) |

## 8. Forms and Validation

- **Label placement:** above the field (`12.5/600/#3B4256`).
- **Required indicator:** a red (`#F04438`) ` *` appended to the label.
- **Input formatting:** currency via `NumericFormat` (`₱` adornment, comma
  thousands, 2 decimals, no negatives); percent with a `%` end adornment;
  integer with `decimalScale={0}`; date is a native `type="date"` field.
- **Inline validation:** there is **no live inline error text**. The
  submit / primary button stays **disabled** until the required inputs are
  non-empty / valid (e.g. `disabled={!reason.trim()}`,
  `disabled={!canProceed}`). A `ConfirmDialog`'s Confirm button is
  likewise disabled until its reason field is filled.
- **Save behaviour:** every field **persists to `localStorage` on
  keystroke** (via the relevant `setX` context setter). An explicit
  "Save Record" button only stamps a `savedAt` timestamp — it is a
  "done for now" marker, not a commit; nothing is lost without it.
- **Submit behaviour:** a "Submit" / "Send for Approval" advances a status
  field and swaps the button row for a waiting/next-step message; it does
  not itself navigate.
- **Cancel behaviour:** closes the dialog / returns to the form; entered
  values are retained (e.g. the soft-decline "Try Again").
- **Unsaved-changes behaviour:** none — there is nothing to warn about
  because fields persist continuously. No `beforeunload` prompt.
- **File validation:** `accept="image/*,.pdf"` on the input; no size or
  content check; the file becomes a data URL (see §14).

## 9. Feedback Patterns

| Need | Pattern |
| --- | --- |
| **Status** (of a doc, request, step) | a coloured **and labelled** `StatusBadge` (§6). |
| **Success** | a `StatusBadge tone="success"` ("Saved", "Verified", "Approved"); a green terminal-state screen after a decision. |
| **Warning** | a `TONE_COLORS.warning` tinted callout box, or a `StatusBadge tone="warning"` ("Needs review"). |
| **Error / adverse** | a `TONE_COLORS.error` tinted callout box (e.g. the "AI Read" High-risk block); a red terminal-state screen ("Client Notified"). |
| **Informational** | a `TONE_COLORS.info` / `#F9FAFC` tinted callout box ("AI Summary"). |
| **AI review card** | the shared `AiReviewCard` (§6) — a `CollapsibleSection` with the magic-stick icon, gray boxes with a risk-tinted pill, and the AI Control Statement footnote. Compact (`summary` + `recommendation` + a risk pill) or rich (`richResult` — Overall Assessment + typed findings + Recommended Action + Review Basis + Required Verification), by what the screen computes. |
| **Confirmation** | `ConfirmDialog` (§6) — never an inline "are you sure?". |
| **Empty state** | a dashed-border box (`1px dashed #E1E4ED`, `borderRadius: 10`–`11px`) with muted (`#8891A6`) text, and — on a whole-page empty state — an Iconify glyph + a CTA button. |
| **Loading** | *none* — no spinners or skeletons; admin state is synchronous. If a future change adds real latency, add a pattern here first. |
| **Toasts / snackbars** | `AdminToast` (G42): the floating "Saved" confirmation after a save / add / delete. |

**Empty-state copy voice:**

- **Whole-page queue / list with nothing in it:** first-person, e.g.
  *"Nothing waiting on you yet."* / *"Nothing waiting on you right now."*
  — it is the officer's own inbox.
- **A sub-list inside a card / form (deposits, rows, files):** neutral
  *"No {things} added yet."* / *"No files uploaded yet."*
- **A queue that genuinely has no application at all:** state the fact
  plus the way out — *"No applications yet"* + a "Go to Application List"
  button.

Keep it to one short sentence; no apology, no exclamation beyond the
period.

## 10. Navigation and Workflow Patterns

- **Top nav / side nav:** two modes (`nav-mode-context.tsx`), toggled from
  the floating settings popover. Default is top. Page content is identical
  in both. Top nav: Dashboard · Application ▾ · Request ▾ · **⋯** — the
  last is an icon-only 36px `eva:more-horizontal-fill` button (solid, not duotone — the duotone dots had a lighter middle dot) (10px
  radius, `#F1F3F8` on hover, `#EEF1FE` while open or on one of its pages)
  whose menu holds the pages that aren't steps or queues: **Negative List**,
  **Legal Document Management** (`moreItems` in `config-nav-admin.tsx`, `iconOnly: true`; 2026-12-03).
  **Reports** (2026-12-16) left the ⋯ menu on 2026-12-28: the Application Profile's **Reports** side
  panel lists every report (Full Application, Initial Credit Checking Result, Call Report, Credit
  Investigation Report, Financial Statement, Financial Highlights, Cash Flow Statement, Bank Loans,
  Financial Overview, Credit Scoring, Credit Approval, Processing Slip, Amortization Schedule, Promissory
  Note, Disclosure Statement) and each opens **on its own** in `ReportsDialog`
  (`sections/admin/reports/reports-view.tsx`): the blue report header (`ResultPageHeader`, no Back) with
  Close at its right, the report below — the same component its step shows. Every report has content:
  preview providers (`<RegistrationProvider preview>` + `<AdminProvider preview>`, an in-memory copy never
  written back) and `ReportsSampleFiller` fill each blank step with sample data; the header meta says so.
  `lg`, `xl` for Financial Overview.
  `ResultPageHeader`'s `stamp` also takes `{ text }` (2026-12-29) — shown as is in place of "Generated {now}",
  e.g. "Preview only" on a report not yet submitted (the Request Release preview, which uses this header
  with Close only, no Print).
- **Floating settings popover** (`nav-settings-button.tsx`, bottom-right
  gear): "Menu navigation" (the nav-mode toggle), "Page actions" (per-page
  dev/test actions registered via `useRegisterPageActions` — e.g. "Fill
  with Sample Data"), and "Reference → View design system". **It stays on
  top of modals** (2026-12-04: `zIndex.modal + 1`; its popover opens over
  the modal), so a modal can register its own sample action while open
  (e.g. Legal's Request Annotation Fee → "Fill Annotation Fee with Sample
  Data"). **Fill with Sample Data is only ever here** — never a button
  inside a modal or card.
- **Breadcrumbs / tabs / steppers:** none. Period switching inside a modal
  uses a button-group selector, not `Tabs`.
- **Back / Continue:** `ApplicationReviewHeader` carries the back-to-list
  link. A completed step's success screen carries a "Continue to {next
  step}" button — it does **not** auto-navigate (the officer may not be on
  that tab).
- **Queue → detail:** every request/approval area is a table (one row per
  live application, always shown) → a `/current` (or `/[kind]`) detail
  page. The list never gates the live row behind a status.
- **Decision gate:** a single card at the end of a review page — a title,
  a subtitle, and a `Stack` of a green **Proceed/Endorse** button + an
  outlined **Disapprove** button. Proceed routes forward; Disapprove opens
  a reason `ConfirmDialog` then routes to Reconsideration. The buttons are
  **not** gated on document completeness (supporting evidence, not a
  prerequisite).
- **Personal role workspace + role eyebrow:** the request/approval screens
  that belong to one role (CI Fee Approval, Appraiser, Appraisal Fee
  Approval, Appraisal Report Approval) are framed as *that person's*
  workspace — first-person copy, a "My …" title, and a tracked-out
  **ALL-CAPS role eyebrow** above the title (`13 / 700 / #3448B0 /
  uppercase / letterSpacing 0.06em` — see §4.4). This is a deliberate
  info-carrying label (whose workspace this is), not decoration; the two
  officer-facing *status* lists that aren't personal inboxes (Appraisal -
  Request, Payment Verification) skip the "My …" framing but still show an
  "APPRAISAL OFFICER" eyebrow because they're still the officer's page to
  work from.
- **Approval pattern:** a second officer approves on a dedicated screen (or
  via a simulated page action). Approval stamps a fixed dummy approver
  name (see §14).
- **Reconsideration:** the rejection branch — an application sent here is
  already rejected; Approve on Reconsideration re-enters the pipeline at
  Call Report, No routes to the Negative List (a one-way terminal screen).

## 11. Accessibility

Treated as a **floor, not a formal audit.**

- **Keyboard:** all interactive controls are real `<button>` /
  `ButtonBase` / `IconButton` / `TextField` — focusable and operable by
  keyboard. `CollapsibleSection` headers toggle on Enter/Space.
- **Focus visibility:** MUI's default focus ring is kept (not suppressed).
- **Colour contrast:** the token colours were chosen by eye for visual
  consistency; there is **no recorded WCAG contrast pass**. The muted
  `#8891A6` on white is borderline for small text — treat it as
  secondary/meta only.
- **Form labels:** every field has a visible text label above it (§8); no
  placeholder-only fields.
- **Error feedback:** conveyed by a disabled submit + (for decisions) a
  required typed reason, not by colour.
- **Modal focus:** MUI `Dialog` focus-traps, restores focus to the
  trigger, closes on `Esc`.
- **Status not by colour alone:** `StatusBadge` always pairs its tone with
  a text `label`; the pipeline step pill shows the step name; decision
  outcomes show a worded terminal screen. A colour-blind reviewer never
  loses information.
- **Screen readers:** no dedicated SR testing or ARIA-authoring pass has
  been done. Icon-only buttons carry an `aria-label` where added
  individually; this is not yet systematic.

## 12. Visual Showcase Specification

The `/admin/design-system` page must render, in this order, each built
from the **real** shared token/component (label anything showcase-only):

1. **Overview** — what the page is, link to this doc.
2. **Design principles** — the §3 list.
3. **Colour tokens** — `TONE_COLORS` swatches (all 5 keys per tone),
   `STEP_TONE` as step-labelled `StatusBadge`s, the §4.3 structural-hex
   swatch grid.
4. **Typography** — every §4.4 role rendered at its real spec, with the
   spec string beside it.
5. **Spacing & layout** — the spacing scale as labelled bars; the
   container-width table; a `direction={{xs,sm}}` stacking demo.
6. **Buttons & states** — primary / secondary / destructive-secondary /
   ⋮, plus a disabled example.
7. **Form controls & validation** — real `TextField`, `NumericFormat`
   currency, native date, a required field, a disabled field; a note on
   "disabled submit until valid" (labelled *inline pattern, pending
   extraction*).
8. **Cards & containers** — a live `adminCardSx` + `CollapsibleSection`
   with subtitle + badge + `headerAction` + body; a ❌ "Don't" callout.
9. **AI Review card** — a live compact `AiReviewCard` (risk + summary +
   recommendation, with the risk pill and the Control Statement footnote),
   plus a note describing the rich variant used by Initial Credit Checking
   (not duplicated on the showcase).
10. **Tables & lists** — the admin table recipe with 3 sample rows
    (labelled *demo data*).
10a. **FactChip** — a live `FactChipRow` of 6 `FactChip` cells (labelled
    *demo data*; not a shared component — see §6's FactChip entry).
10. **Badges & status indicators** — `StatusBadge` in all tones, with and
    without icon; a `CollapsibleSectionBadge`.
11. **Alerts / feedback** — a tinted callout box in each of the 5 tones;
    an empty-state box.
12. **Dialogs & modals** — buttons that open a `ConfirmDialog` in each
    tone (labelled *these triggers change no state*).
14. **Navigation & workflow** — a description of the floating-settings
    popover contents; a mock Proceed/Disapprove decision card built from
    real buttons.
15. **Loading / empty / error states** — the empty-state box; an explicit
    "no spinners — state is synchronous" note; an error tinted box.
16. **Accessibility states** — a focus-ring demo on real buttons; a
    colour+label status example.
17. **Responsive note** — desktop-first; a short statement + the
    `direction` stacking demo (a full device-frame preview is out of
    scope).
18. **Real screen examples** — links to `/admin/credit-checking` and a
    review page as reference implementations (not embedded).
19. **Component / source mapping** — a table (rendered in the admin table
    recipe): component → source file → related token → feature-note doc →
    screens used.
20. **Known exceptions & simulated behaviour** — the §13 + §14 lists as
    an on-page callout.

## 13. Known Exceptions

| Screen / component | Exception | Reason | Source | Status |
| --- | --- | --- | --- | --- |
| `ConfirmDialog` | Declares a `tone` prop that is destructured (`tone: _tone`) but **never used** — no `renderAction`. Colour comes from `confirmDialogActionToneSx` spread on the caller's `<Button>` instead. | Left from an earlier API idea; fixing it is outside the design-system/doc scope. | `custom-dialog/confirm-dialog.tsx`, `types.ts` | **Permanent (documented, not fixed).** Do not pass `tone`. |
| `ApplicationDetailsCard` | Still uses `p: { xs: 2.5, md: 3 }`, slightly roomier than compact `adminCardSx` (`2/2.5`). | The shared compact baseline landed first; this component will be reviewed during its page migration pass. | `application-details-card.tsx` | Temporary. |
| Initial Credit Checking (split layout) | `<Container maxWidth="xl">` instead of `"lg"`. | Its optional two-column split view needs the extra width; single-column stays `"lg"`. | `initial-credit-checking-view.tsx` | Permanent, scoped to that view. |
| Reconsideration, Payment detail, all `/current` bundle-detail views | `<Container maxWidth="md">` instead of `"lg"`. | Each is one narrow column — a form or an approval detail — with no wide table or side-by-side cards. `"lg"` would leave a large empty gutter. | `reconsideration-view.tsx`, `payment-detail-view.tsx`, `*-bundle-view.tsx` | Permanent, intentional (the `md` tier — see §4.6). |
| Legacy report views (`*-report.tsx`) | Use **zebra striping** (`&:nth-of-type(even): { bgcolor: '#FAFBFD' }`) — the §6 "no zebra" rule does not apply. | These are read-only print-style tables that mirror the source PGFC spreadsheets (Financial Statement, Financial Highlights, Bank Loan, Cash Flow reports); zebra rows match the reference document. The no-zebra rule is for **interactive data tables** (Application List, bureau results, queues). | `financial-statement-report.tsx`, `financial-highlights-report.tsx`, `bank-loan-report.tsx`, `cash-flow-statement-card.tsx` (report body) | Permanent, intentional. |
| Admin login | `22px` card heading (not the `30` page-title role); no nav shell; `440px` centered card on a full-bleed textured background. | Not a review page — an auth screen deliberately outside `AdminLayout` (see `docs/050-admin-login.md`). | `admin-login-view.tsx` | Permanent, intentional. |
| Admin dashboard | Its own greeting block ("Welcome back" + "Hi, {name} 👋") and `26px` stat values instead of a `225` page title. | A welcome/overview screen, not a review screen. Its type roles are documented in §4.4 (Dashboard greeting / Dashboard stat value). | `admin-dashboard-view.tsx` | Permanent, intentional. |
| Form fields | `Field` / `CurrencyField` / `PercentField` / `IntegerField` re-declared per file. | Never extracted into a shared component. | `cash-flow-statement-card.tsx`, `bureau-reports-card.tsx`, `bank-statement-modal.tsx`, `credit-investigation-view.tsx` | Temporary — pending extraction. |
| Admin table | The recipe is copied per screen; `BureauTable` is the closest shared impl but local to its file. | Not extracted. | `bureau-results-tables.tsx` and callers | Temporary — pending extraction. |
| Empty state | Dashed-box pattern copied per screen. | Not extracted. | multiple | Temporary — pending extraction. |
| FactChip / FactChipRow | Label-over-value summary-strip cells copied per screen; `appraisal-report-preview.tsx` is the only file that names/exports `FactChipRow`. | Not extracted. | `application-details-card.tsx`, `appraisal-report-preview.tsx`, `appraisal-appraiser-bundle-view.tsx`, `cash-flow-statement-card.tsx`, `financial-statement-report.tsx`, `payment-detail-view.tsx`, and others | Temporary — pending extraction. |
| Primary button | The navy `bgcolor/radius/px/hover` block is hand-repeated (no `primaryNavyButtonSx` token). | Only `outlinedNavyButtonSx` was tokenised. | `admin-tokens.ts` + call sites | Temporary — candidate token. |
| Cash Flow Statement card | Header-only `CollapsibleSection` (no body, no chevron). | The whole card is just a labelled Manage/View row. | `cash-flow-statement-card.tsx` | Permanent, intentional (a supported mode). |
| AI review card — content varies by screen | All four screens share one `AiReviewCard` shell, but: **Initial Credit Checking** renders the **rich** variant (Overall Assessment + typed findings + Recommended Action + Review Basis + Required Verification) and merges a "View Initial Credit Checking Result" `footer` row; the other three render the **compact** variant (summary + recommendation only). **Initial Credit Checking** uses the **5-level `SCREENING_RISK_STYLES`** scale; the other three use the **3-level `AI_REVIEW_RISK_STYLES`** readiness scale. **Credit Investigation**'s card starts **collapsed once CI Fee is approved** (`expanded={ciFeeStatus !== 'approved'}`); the others start expanded. | Each screen computes different data and has a different workflow — the visual pattern is standardized, the content is not forced identical. | `components/admin-ui/ai-review-card.tsx` + the four view files | Permanent, intentional. |

- **Financial Report approval** (`/admin/report-approvals/financial-report`)
  uses `maxWidth="xl"`, not `md` (2026-11-04): its reports are
  multi-period grids (five periods plus growth columns) that need the same
  width as the Financial Statement Manage modal.

## 14. Simulated and Showcase-Only Behavior

**Whole app:** there is **no backend / API**. All "data" is in
`localStorage` via React Context; every "submission" / "approval" /
"upload" is a local state write.

**Simulated in real admin screens:**

- **AI review / summary / recommendation** — deterministic template
  strings computed from the current data (`*-risk.ts`,
  `bureau-file-summary.ts`), never a model call.
- **Bureau results** — canned sample rows seeded on file upload
  (`seedBureauRows`); the file itself is not parsed.
- **Approvals** — a second-officer approval stamps a fixed dummy name
  (e.g. `'Jaime Reyes'`); there is no real second login or role gate
  (`AdminUser` has no role field).
- **File uploads** — stored as a **data URL**; "View" opens that data URL;
  seeded records point at a bundled `/assets/documents/sample-local-pdf.pdf`.
  No file is uploaded anywhere.
- **"Fill with Sample Data" page actions** — write deterministic sample
  values straight into state; not a workflow.
- **Outreach** ("client notified", "sent to Odoo", email/WhatsApp/Viber
  "Request Documents") — labels only; nothing is sent.
- **Lot Plot generation** (Appraisal Report, per TCT/OCT) — "Generate Lot
  Plot" writes a canned inline SVG placeholder image, printed with the
  appraiser's own manually-typed latitude/longitude; no real AI, mapping,
  or GIS service is called, and there is no address/geocoding lookup
  (`docs/170-request-appraiser.md`'s "Land Title Fields").
- **Loading delays** where they exist (e.g. the borrower selfie timer) are
  fixed `setTimeout`s, not real work — and none are in the admin portal.

**Showcase-only on `/admin/design-system`:**

- The table's 3 rows (`SAMPLE_TABLE_ROWS`) are static demo data.
- The `ConfirmDialog` trigger buttons open a dialog that only closes on
  Confirm/Cancel — they change **no** application state.
- Any field rendered in the "Form controls" block is a bare demo input,
  not wired to context.
- Blocks built from an inline pattern rather than a shared component are
  labelled **"pending component extraction."**

## 15. Maintenance Rule

Review this doc **and** `src/sections/admin/design-system-view.tsx` when
any of these change:

- **Tokens:** `src/components/admin-ui/admin-tokens.ts`
- **Shared components:** `src/components/admin-ui/status-badge.tsx`,
  `src/components/collapsible-section/collapsible-section.tsx`,
  `src/sections/admin/application-review-header.tsx`
- **Shared dialogs:** `src/components/custom-dialog/confirm-dialog.tsx` +
  `types.ts`
- **Form / field helpers:** the local `Field` / `CurrencyField` /
  `ReportFileDropzone` patterns (if any is extracted into
  `src/components/admin-ui/`, document it here and remove its "pending
  extraction" note)
- **Layout:** `src/layouts/admin/layout.tsx`,
  `src/layouts/admin/nav-settings-button.tsx`,
  `src/layouts/admin/nav-mode-context.tsx`
- **Theme (font/scale only):** `src/theme/core/typography.ts`
- **Related UI/UX docs:** `docs/220-ui-ux-audit.md` (token history),
  `docs/230-project-overview.md` (Theming)

## 16. Change History

- **2026-12-04** — `AdminFileDropzone` (G32) gained `accept` (another react-dropzone accept map, wins over `imagesOnly`) — first used for Legal Document Management's `.docx` template; showcase Spec updated.
- **2026-12-03** — Document view modal (`LegalPreviewDialog`) added: PDF / DOCX in the header beside the X, no footer or second Close; demo under Dialogs & modals on the showcase.
- **2026-12-03** — Top nav ⋯ menu (Negative List · Legal Document Management): icon-only 36px solid `eva:more-horizontal-fill`; shown under Navigation & workflow patterns on the showcase.
- **2026-12-03** — `adminRowIconButtonSx` (G45) lighter: `#A0A7B5` at rest (was `#8891A6` — too dark), navy + `#F1F3F8` on hover. Collateral Amendments' Add Collateral is a card-header action — small contained navy (`primaryNavyButtonSx`, px 1.75 / py 0.5 / 12.5px, add-circle icon) like For Document Signing beside it.
- **2026-12-03** — G45: a very subtle dashed line (`#EEF0F5`, the row-rule colour), edge to edge, between the edited row and its form (tried inset `#E1E4ED` dashed, `#E9EBF1` dashed and solid — too strong).
- **2026-12-03** — `AdminTableEditRow` / `AdminTableEditPanel` (G45) settled: back to the first look — a full-width grey band (`#F5F6FA`) under the row, edge to edge with no white margin (the cell padding override), the edited row in the same grey; the inset card and the tint + navy bar were tried and dropped.
- **2026-12-03** — `AdminTableEditRow` (G45) restyled: the edit is the rounded `AdminInlineEdit` box inset 12px under its row (was a square full-bleed grey band with white edges from the compact table's cell padding).
- **2026-12-03** — added `AdminTableEditRow` (G45) + `adminTableEditingRowSx` / `adminRowIconButtonSx` (`admin-table.tsx`): editing a table row opens its fields in a full-width row under that line, inside the table; row Edit / Remove stay small neutral icon buttons. First used by Reviews and Approval's Collateral Amendments; demo on the showcase.
- **2026-11-13** — added `AdminImagePreviewDialog` (G40): image View opens a modal, not a new tab (Presented IDs, document thumbnails). `AdminFileDropzone` gained `single` (one file, replaced on a new pick; the dropzone hides until removed) and `imagesOnly`.
- **2026-11-13** — extracted `AdminDocumentThumb` (G39) from the Application Details card; the Application Profile's Presented IDs show the ID images with it.
- **2026-11-13** — added `AdminInlineEdit` (G38): the Application Profile now edits per group in place (Contact Details, Residential Address …) instead of a section dialog.
- **2026-11-13** — extracted the Small edit dialog as `AdminEditDialog` (G37) and added `AdminCellValue`; the Application Profile moved from inline cell editing to read-only sections with an Edit button that opens the whole section in the dialog.

- **2026-11-13** — every report header (`ResultPageHeader`, the navy
  banner on all report / result pages and the Application Profile) now
  shows the white PG Finance logo (`public/logo/logo-full-white.png`),
  replacing the "PG" text badge and "PG Finance · Credit and Collection"
  line, then a divider and "Generated {date · time}" — when the page was
  opened/generated, set after mount (the "Credit and Collection" label was
  dropped; the Initial Credit Checking Result's own "Report generated" meta
  was removed so it isn't shown twice). `compact` puts the title beside the logo on one row and drops the applicant line (the page shows it — Application Profile). A record page passes `stamp` instead — the Application Profile shows "Updated {last change}" (latest audit entry, else the application's submission).

- **2026-11-12** — added `AdminFileDropzone` (G32) and
  `AdminDecisionHistory` (G33) for Initial Credit Checking's Failed →
  Reconsider flow.

- **2026-11-09** — added `AdminFormTable` (G31) and the `adminFieldSx`
  token; `AdminLabeledField` gained `helper` / `badge`, `AdminChoiceTabs`
  gained `disabled`. Credit Scoring's forms now match the staging app:
  label-above profile fields with source notes, screening and overlay as
  numbered form tables with No / Yes (/ Pending) tabs, the Objective
  Score as one expandable factor table with a total row and the summary
  below, and Final Classification with label-above fields, the override
  note and a boxed attestation.

- **2026-11-06** — added `AdminScrollAcceptDialog` (G30), the scroll-to-
  accept terms dialog; the Call Report's Endorsement Declaration uses it.

- **2026-11-06** — added `AiReviewBox` / `AiRiskPill` / `AiControlStatement`
  (G29): the AI review blocks on Initial Credit Checking, Requirement
  Checklist, Call Report (form + report), Credit Investigation and Financial
  Evaluation now share one look — gray boxes, gray uppercase titles, the
  risk as the only colored pill. The rich variant's "AI Recommended Action"
  box is titled "AI Recommendation" like the others.

- **2026-11-05** — added `AdminLabeledField` (G28), the label-above form
  field, matching the staging app.

- **2026-11-05** — added `AdminReportSignOff` + `formatSignOffDate` (G27):
  every report (Initial Credit Checking, Call Report, CI, Appraisal, the
  three financial reports, Credit Scoring, Credit Approval) now closes with
  the same sign-off, replacing the hand-built Prepared by / Noted by boxes
  and the Call Report's green Endorsed box.

- **2026-11-05** — added `FieldColumnTable` (G26) and split
  `AdminChoiceTabs` out of `AdminChoiceRow` (G22), for Credit Approval's
  column tables.

- **2026-11-05** — added `AdminFieldRow` (G24, one-line label + field) and
  `AdminSectionNav` (G25, the sticky Sections nav), first used by Credit
  Approval.

- **2026-11-05** — added `AdminChecklist` (G23), the checkbox checklist,
  first used by Credit Approval's Legal Documents.

- **2026-11-05** — added `AdminChoiceRow` (G22), the Call Report-style
  label + tab-buttons row, first used by Credit Approval's choices.

- **2026-11-05** — added `AdminNumberedSectionHeader` (G21), the report
  pill section header, first used by Credit Approval.

- **2026-11-04** — added `AdminEntryCard` / `AdminAddEntryButton` (G20),
  the repeatable-entry pattern, first used by the Bank Loans form.

- **2026-10-28 (Bank Loans)** — added `AdminSegmentedControl` (G18) and
  `AdminFormGroupLabel` (G19), first used by the rebuilt Bank Loans form.

- **2026-10-28 (later)** — added `AdminSignOff` (G16) and the sticky
  modal header pattern (G17), both first used by the rebuilt Financial
  Statement form (`docs/120-financial-evaluation.md`).

- **2026-10-20 (second later revision)** — the System Validation card's
  "View Result" button (Call Report page) and the Initial Credit
  Checking page's own "View Initial Credit Checking Result" button
  reverted from inline expand back to opening a `<Dialog>` popup
  (`CallReportResultModal`/`CreditCheckingResultModal`), undoing their
  2026-10-19 inline conversion. Scoped to these two same-page buttons
  only — `ApplicationDetailsCard`'s cross-page actions (below) are
  unaffected. Full detail in
  `docs/080-account-solicitation-call-report.md`'s History.
- **2026-10-20 (later revision)** — `ApplicationDetailsCard`'s 3 actions
  ("View full application", "View call report", "Initial credit checking
  result") changed from inline-expand to `router.push` navigation, each
  to its own dedicated page (`/admin/applications/[id]/full-application`,
  `.../call-report/result`, `.../credit-checking/result`), reached via new
  `paths.admin.*` route builders. New shared `ResultPageHeader`
  (`src/sections/admin/result-page-header.tsx`) gives each of these pages
  a `router.back()` Back control and applicant summary, since they're
  reachable from many different parent pages with no single fixed "back"
  destination. `application-details-card.tsx`'s inline `detailsContent`
  was extracted into an exported `ApplicationFullDetails` component so
  both the card and the new Full Application page render the same
  content. Full detail in
  `docs/080-account-solicitation-call-report.md`'s History.
- **2026-10-19** — added the **Field / FieldGrid / SectionLabel** shared
  component (§6): extracted from `appraisal-report-view.tsx` into
  `src/components/admin-ui/report-field.tsx`, so `call-report-result-modal.tsx`
  and `credit-checking-result-modal.tsx` can share the same `SectionLabel`
  (their own denser `FieldRow` pattern was deliberately kept, not
  replaced). Part of converting Call Report's, Initial Credit Checking's,
  and Application Details' own "view result" popups into inline page
  content — see `docs/080-account-solicitation-call-report.md`'s own
  History entry for the full detail.
- **2026-10-07** — added the **FactChip / FactChipRow** recipe (§6, §12,
  §13): label-over-value summary-strip cells, already reimplemented
  locally across 9+ screens (Application Details Card, Appraisal Report
  Preview, Cash Flow Statement, Financial Statement Report, Payment
  Detail, etc.) but never documented here before. Added a live showcase
  section to `design-system-view.tsx` with 6 demo cells, and a
  pending-extraction entry in Known Exceptions.
- **2026-09-08** — created: the token/component rulebook + the
  `/admin/design-system` live gallery, wired into the floating settings
  popover.
- **2026-09-09** — added the `CollapsibleSection` `subtitle` slot and
  header-only mode; restructured this doc into the full 16-section
  layout (principles, layout/responsive, interaction/forms/feedback/nav
  patterns, accessibility, known exceptions, simulated behaviour); expanded
  the showcase page to match.
- **2026-09-09** — visual-consistency audit follow-up: documented the
  **`md` container tier** (§4.6/§5) and its pages (§13); added the
  **page-subtitle / role-eyebrow / dashboard greeting / dashboard
  stat-value** type roles (§4.4); added the **legacy report zebra-table**
  and **admin-login / admin-dashboard** exceptions (§13); added
  **`#FDF3F2`** to the structural-hex table (§4.3); added
  **empty-state copy voice** guidance (§9). Code follow-ups (same day):
  Call Report → `maxWidth="lg"`; Application List Status column →
  `StatusBadge` (new optional `dot` variant); Payment detail form →
  label-above pattern; Loan History table head → the §6 recipe.
- **2026-09-09** — **AI Review Card standardization**: the four AI
  "review, summary & recommendation" cards (Initial Credit Checking,
  Credit Investigation, Financial Evaluation, Requirement Checklist) now
  share one `AiReviewCard` shell (§6) with compact / rich content slots.
  New `src/components/admin-ui/ai-review-tokens.ts` owns both risk
  scales (`AI_REVIEW_RISK_STYLES` 3-level readiness,
  `SCREENING_RISK_STYLES` 5-level screening — was `RISK_LEVEL_STYLES`)
  plus `AI_CONTROL_STATEMENT`, retiring the byte-identical `RISK_STYLES`
  copies in `requirement-checklist-view.tsx` and
  `credit-investigation-risk.ts`. `AiRecommendationSummary` moved to
  `src/components/admin-ui/` as the rich render-path (still used directly
  by `credit-checking-result-modal.tsx`). `CollapsibleSection` gained an
  optional `icon` prop. Initial Credit Checking and Requirement Checklist
  AI cards are now collapsible (expanded by default); Credit
  Investigation keeps its collapse-on-CI-Fee-approval behaviour. See §13
  for the documented per-screen content differences.
