# Approvals, Previews & Financial Report Approvals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every process page's preview and decision area cohesive ("Preview & Submit"), fix Credit Scoring's preview card and pills, rename "CI Fee" to "Credit Investigation Fee", add a per-report approval flow for the Financial Evaluation financial reports, and fix the Call Report and Appraisal approval detail pages. Everything uses the global admin design.

**Architecture:**
- **New shared components.** Four small components are added to `src/components/admin-ui`: a preview card, a decision card, a fact-chip strip, and an inline notice. Every touched page uses them instead of hand-built copies.
- **New approval state.** Financial report approvals become a new `review.financialReportApprovals` slice in `AdminContext`, with three parts: Financial Statement, Financial Highlights, and Cash Flow. Each part has its own submit / approve / decline lifecycle.
- **Where the approvals surface.** Each part appears as its own "Financial Report" row in Report Approvals, with a detail page that renders that report inline. Endorsement from Financial Evaluation is gated on those approvals.

**Tech Stack:** Next.js 14 App Router, React 18, TypeScript, MUI v5, `src/components/admin-ui` tokens and table primitives, Node built-in test runner (`node --test`) with the TypeScript-transpile + `node:vm` harness used by `tests/*-density.test.mjs` and the source-level guards in `tests/admin-design-consistency.test.mjs`.

**Spec:** the user's request of 2026-10-28 (no separate spec doc), translated from Filipino and quoted here:
> 1. On Call Report and Requirement Checklist, in the side navigation, the "Proceed application" / "Decision" section should become **Preview & Submit**.
> 2. On Credit Scoring, give the "View the full formatted report generated from everything above." card the same card design layout as the other previews.
> 3. On Credit Scoring, fix the **HOLD / VERIFY** pill and the **"No approval lane — decline recommended"** pill.
> 4. On Initial Credit Checking and Call Report, make the preview a **separate card**, so it is cohesive like the other pages.
> 5. Change the term **"CI Fee"** to Credit Investigation (Fee).
> 6. **Financial Summary:**
>    - Financial Statement, Financial Highlights, and Cash Flow each get their own report approval request. Each needs approval, so each has an approval under Request → Report Approvals.
>    - In Report Approvals, set the type of approval to **Financial Report**, and show **which part** of the financial report it is, since they are approved one at a time.
>    - At least **one** of Financial Statement, Financial Highlights, or Cash Flow must be filled in. **Whichever is filled in needs approval.**
>    - Fix the design so the approval status details are visible, and so the officer is informed that a part needs approval before it can proceed to endorsement.
>    - Fix the submit-for-approval buttons.
> 7. **Report Approvals → Call Report approval:**
>    - The first card should show details.
>    - There should be a decision card at the bottom.
> 8. **Report Approvals → Appraisal report approval:**
>    - Fix the page.
>    - Display the appraisal report on the page.
> 9. In all changes, follow the global design. If something isn't in the global design yet, create it and tell me. Make the design cohesive.

Related docs:
- `docs/225-admin-design-system.md` and `docs/226-admin-design-consistency-migration.md`
- `docs/080-account-solicitation-call-report.md`, `docs/090-account-solicitation-requirement-checklist.md`
- `docs/120-financial-evaluation.md`, `docs/165-request-report-approvals.md`
- `docs/160-request-call-report-approval.md`, `docs/200-request-appraisal-report-approval.md`
- `docs/140-request-credit-investigation-fee.md`, `docs/150-request-credit-investigation-fee-approval.md`, `docs/155-request-fee-approvals.md`
- Credit Scoring: `docs/superpowers/specs/2026-10-27-credit-scoring-design.md`

## Not in the global design yet (requirement 9: created and flagged)

| # | Gap | Today | Plan |
|---|---|---|---|
| G9 | **Preview card** (icon + one-line text + outlined "Preview …" button) | Hand-copied in Credit Investigation, Appraiser ×3 and Credit Scoring (which has a different, title-based layout); embedded inside other cards on Initial Credit Checking and Call Report | Task 1: `AdminPreviewCard` |
| G10 | **Decision card** (title + subtitle + primary/secondary actions + resolved-state message) | Re-typed on 8+ pages. Call Report approval's has no heading at all. | Task 1: `AdminDecisionCard` |
| G11 | **Fact chip strip** (label-over-value strip) | §6 recipe only; local `FactChip` copies in 9 files | Task 1: `AdminFactChip` / `AdminFactChipRow` (approval detail pages migrate here; other copies stay until touched) |
| G12 | **Inline notice** (tinted info / warning box with icon, e.g. "Approval needed before endorsement") | One-off `#F5F7FF` box in Requirement Checklist; ad-hoc `Alert`s elsewhere | Task 1: `AdminNotice` (`tone: 'info' \| 'warning' \| 'success' \| 'error'`) |
| G13 | **Approval lifecycle copy** (Not Submitted / For Approval / Approved / Declined) | Duplicated status maps in Report Approvals and each detail page | Task 1: `APPROVAL_STATUS_COPY` |

## Global Constraints

**Design rules:**
- Use the existing tokens and primitives:
  - `adminPageSx`, `adminCardSx`, `ADMIN_CARD_STACK_SPACING`
  - `adminTypographySx.cardTitle` (16/800) and `.denseSubtitle` (12px)
  - `StatusBadge`, `TONE_COLORS`, and the `AdminTable*` primitives
- Do not add a second token system.
- Inputs are 13px; single-line controls are 40px, preferably via `size="small"`.

**Preview & Submit:**
- The side-nav label is exactly **`Preview & Submit`**, the same as Credit Scoring.
- Its anchor wraps the preview card (when the page has one) **and** the decision card.
- The anchor uses `scrollMarginTop: 96`.

**Copy:**
- **"CI Fee" → "Credit Investigation Fee"** in user-visible copy only.
- Code identifiers (`ciFee*`, `CiFeeCard`, routes `ci-fee`, `paths.admin.feeApprovalsDetail('ci-fee')`) and persisted state keys do **not** change.

**Financial report parts.** These are fixed, in this order:

| Key | Label |
|---|---|
| `financial-statement` | Financial Statement |
| `financial-highlights` | Financial Highlights |
| `cash-flow` | Cash Flow Statement |

**Financial report approval rules (requirement 6):**
- A part is **filled** when it has any non-empty data (predicates defined in Task 7).
- **Endorse to Credit Scoring** is enabled only when **at least one part is filled and every filled part is `approved`**.
- Unfilled parts never block endorsement.

**Report Approvals:**
- Every type is always listed for the live application (existing rule, `docs/165`), including the three Financial Report rows.
- Type pill: **"Financial Report"**.
- Details column: the part label.

**Rules of change:**
- Do not change any other route, decision outcome, or persisted key.
- New state gets a hydrate fallback, so existing `localStorage` sessions load.
- Every task: failing test first, then implementation, then `npm run lint` and `npx tsc --noEmit` clean, then the affected doc section plus that day's `docs/240-tasks.md` entry, then one focused commit.

## Review Focus

- **Editing an approved financial report:** after Save in Manage, the part must return to *Not Submitted* (needs re-approval). It must not stay *Approved* over changed numbers.
- **No financial part filled:** Endorse stays disabled, and the notice says "Fill in at least one of …". It must not read as "awaiting approval".
- **Declined part:**
  - The officer sees the decline reason on the Financial Summary row and can resubmit.
  - Report Approvals shows *Declined* until the part is resubmitted.
- **Old sessions:** a `localStorage` review without `financialReportApprovals` hydrates to all *Not Submitted*, with no crash.
- **Credit Scoring header at ~360px:** the status pill must stay pill-sized beside or under the title, never stretched full-width, and the long approval-lane text must wrap as body text, not as a pill.

---

### Task 1: Shared preview, decision, fact-chip, notice and approval-copy components (G9–G13)

**Files:**
- Create: `src/components/admin-ui/admin-cards.tsx`; add `export * from './admin-cards';` to `src/components/admin-ui/index.ts`
- Modify: `docs/225-admin-design-system.md` (§6: one entry each for G9–G13)
- Test: `tests/admin-cards.test.mjs` (same transpile + vm harness as `tests/admin-table.test.mjs`)

**Interfaces — Produces** (exported from `src/components/admin-ui`):

```ts
export function AdminPreviewCard(props: {
  text: string;                    // e.g. 'View the full formatted report generated from everything above.'
  buttonLabel: string;             // e.g. 'Preview Report'
  onClick: () => void;
  disabled?: boolean;
  disabledText?: string;           // replaces `text` while disabled
  icon?: string;                   // default 'solar:document-text-bold-duotone'
}): JSX.Element;
// adminCardSx; row { xs: column, sm: row }, space-between, spacing 1.5;
// icon 18 #5A6273 + text 13px #5A6273; Button outlined (outlinedNavyButtonSx, px 2, flexShrink 0)
// with the same startIcon. This is the exact layout already used by Credit Investigation's Preview Report card.

export type AdminDecisionAction = {
  label: string;
  onClick: () => void;
  icon?: string;
  disabled?: boolean;
  tone?: 'success' | 'primary' | 'neutral' | 'destructive';
};
export function AdminDecisionCard(props: {
  title: string;                   // cardTitle
  subtitle: ReactNode;             // denseSubtitle
  primary?: AdminDecisionAction;   // contained: success = #12B76A/#0C8A4F, primary = #1C2A6E/#14205A
  secondary?: AdminDecisionAction; // outlined: neutral = #5A6273/#C7CCDA, destructive = #B32C22/#F3C4BE
  resolved?: { tone: SemanticTone; message: ReactNode }; // replaces the actions after a decision
  notice?: ReactNode;              // rendered above the actions (e.g. <AdminNotice/>)
}): JSX.Element;                   // actions row: Stack row, spacing 1.5, flexWrap, rowGap 1.5, mt: 2

export function AdminFactChip(props: { label: string; value: ReactNode }): JSX.Element;
export function AdminFactChipRow(props: { children: ReactNode }): JSX.Element;
// docs/225 §6 FactChip values verbatim:
// label 11/700 uppercase 0.04em #9AA2B4; value 13.5/700 #14172A; flex '1 1 128px', px 1.75, py 1;
// row: wrap, radius 12, border #EEF0F5, bg #FAFBFD, sm+ divider #EEF0F5 between cells.

export function AdminNotice(props: { tone: 'info' | 'warning' | 'success' | 'error'; children: ReactNode; title?: string }): JSX.Element;
// Stack row, spacing 1.25, p 1.5, radius 10px, bgcolor TONE_COLORS[tone].bg;
// icon 18 (info: solar:info-circle-bold-duotone, warning/error: solar:danger-triangle-bold, success: solar:check-circle-bold) in TONE_COLORS[tone].text;
// optional title 12.5/700; body 12.5px #5A6273, lineHeight 1.55.

export type ApprovalStatus = 'not-submitted' | 'pending-approval' | 'approved' | 'declined';
export const APPROVAL_STATUS_COPY: Record<ApprovalStatus, { label: string; tone: SemanticTone }>;
// not-submitted → 'Not Submitted' / neutral, pending-approval → 'For Approval' / warning,
// approved → 'Approved' / success, declined → 'Declined' / error
```

Steps:
- [ ] **Step 1: Write failing tests**, one per export:
  - `AdminPreviewCard shows text, button, and disabled text`: renders the text and the button label; when `disabled`, the button has `disabled` and `disabledText` replaces `text`.
  - `AdminDecisionCard renders heading, actions, and resolved state`: title `sx` is the `cardTitle` marker; the actions row has `sx.mt === 2`; both actions fire `onClick`; with `resolved`, there are no buttons and the message is shown.
  - `AdminFactChipRow uses the FactChip recipe values`: assert the values listed in the interface comment.
  - `AdminNotice uses tone colours`: `tone: 'warning'` gives `bgcolor === TONE_COLORS.warning.bg`.
  - `APPROVAL_STATUS_COPY maps all four statuses`.
- [ ] **Step 2: Run** `node --test tests/admin-cards.test.mjs`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `admin-cards.tsx` per the interfaces.
- [ ] **Step 4: Run** the tests: PASS. Lint and tsc clean.
- [ ] **Step 5: Document G9–G13** in `docs/225` §6 and commit: `feat: add shared preview, decision, fact chip and notice components`.

---

### Task 2: Call Report — separate preview card + "Preview & Submit" nav

**Files:**
- Modify: `src/sections/admin/call-report-view.tsx` (decision card ≈ :296–415)
- Modify: `src/sections/admin/call-report/system-validation-card.tsx` (remove the in-card "View" result button ≈ :150–160)
- Modify: `src/sections/admin/call-report/call-report-section-nav.tsx` (last item)
- Modify: `docs/080-account-solicitation-call-report.md`
- Test: `tests/call-report-density.test.mjs`

**Interfaces — Consumes:** Task 1's `AdminPreviewCard` and `AdminDecisionCard`.

**Target:**
- `SystemValidationCard` drops its `onViewResult` prop and button.
- In its place, a separate `AdminPreviewCard` sits directly above the decision card:
  - text "View the full call report generated from everything above."
  - button "Preview Call Report", which opens the existing `CallReportResultModal`
- Both cards sit inside one anchor `Box id="call-report-preview-submit"` with `scrollMarginTop: 96`. It replaces `call-report-decision`.
- The nav's last item becomes `{ id: 'call-report-preview-submit', label: 'Preview & Submit' }`, replacing "Proceed Application".
- The decision card keeps its title "Proceed application?" and all existing actions and states, rebuilt on `AdminDecisionCard`.

Steps:
- [ ] **Step 1: Update tests:**
  - In `Call Report page mirrors the Credit Scoring side-section layout`, the expected ID list ends `'call-report-system-validation', 'call-report-endorsement', 'call-report-preview-submit'`.
  - New test `Call Report preview is its own card`: an `AdminPreviewCard` node with `buttonLabel: 'Preview Call Report'` precedes the `AdminDecisionCard` inside `#call-report-preview-submit`; `SystemValidationCard` gets no `onViewResult`.
  - Source assertion: the nav file contains `label: 'Preview & Submit'` and not `'Proceed Application'`.
- [ ] **Step 2: Run** `node --test tests/call-report-density.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** per the Target.
- [ ] **Step 4: Run** the full suite, lint and tsc. `/admin/applications/current/call-report` returns 200.
- [ ] **Step 5: Update** doc 080 (section list and preview) and commit: `feat: give call report a preview card and Preview & Submit nav`.

---

### Task 3: Requirement Checklist — "Preview & Submit" nav entry

**Files:**
- Modify: `src/sections/admin/requirement-checklist-view.tsx` (`SECTION_IDS.decision`, the Decision nav item, the decision card)
- Modify: `docs/090-account-solicitation-requirement-checklist.md` ("Sticky section nav" table)
- Test: `tests/requirement-checklist-density.test.mjs`

**Target:**
- The nav item with key `requirement-decision` is relabelled **`Preview & Submit`**. Keep its status: Ready (success) / Blocked (warning).
- The anchor ID is renamed `requirement-preview-submit`.
- The decision card ("Ready to endorse?") is rebuilt on `AdminDecisionCard`, with the same title, dynamic subtitle, Endorse / Sales Reject actions and gating.
- There is no preview card: this page has no formatted report.

Steps:
- [ ] **Step 1: Update tests** (`SECTION_IDS` constant and the label list): the last ID is `requirement-preview-submit` and the last label is `Preview & Submit`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the full suite, lint and tsc.
- [ ] **Step 5: Update** doc 090 and commit: `feat: rename requirement checklist decision nav to Preview & Submit`.

---

### Task 4: Initial Credit Checking — separate preview card

**Files:**
- Modify: `src/sections/admin/initial-credit-checking-view.tsx` (AI Review `footer` ≈ :555–575; decision card ≈ :578–620)
- Modify: `docs/070-account-solicitation-initial-credit-checking.md`
- Test: `tests/initial-credit-checking-density.test.mjs`

**Target:**
- The "View Initial Credit Checking Result" row moves out of `AiReviewCard`'s `footer` into its own `AdminPreviewCard`:
  - text "View the full credit checking result generated from everything above."
  - button "Preview Result"
  - opens the existing `CreditCheckingResultModal`
- It sits directly above the "Approved?" decision card. The decision card is rebuilt on `AdminDecisionCard` with the same behaviour.

Steps:
- [ ] **Step 1: Write the failing test** `Initial Credit Checking preview is its own card`: `AiReviewCard` has no `footer`, and an `AdminPreviewCard` with `buttonLabel: 'Preview Result'` precedes the decision card in the workflow stack.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the full suite, lint and tsc. `/admin/applications/current/credit-checking` returns 200.
- [ ] **Step 5: Update** doc 070 and commit: `feat: give initial credit checking a separate preview card`.

---

### Task 5: Credit Scoring — preview card layout and status pills

**Files:**
- Modify: `src/sections/admin/credit-scoring/credit-scoring-view.tsx` (`#credit-scoring-preview` card ≈ :140–147)
- Modify: `src/sections/admin/credit-scoring/hard-stop-screening-card.tsx:24-30`
- Modify: `src/sections/admin/credit-scoring/final-classification-card.tsx:42-46`
- Modify: `src/sections/admin/credit-scoring/credit-scoring-report.tsx:88` (same label map as the card)
- Test: `tests/credit-scoring-view.test.mjs`

**Interfaces — Consumes:** `AdminPreviewCard`.

**Target:**
- **Preview card.** The "Credit Scoring Preview" title + subtitle + button card becomes `AdminPreviewCard`:
  - text **"View the full formatted report generated from everything above."**
  - button **"Preview Credit Scoring"**, which opens the existing preview dialog
  - It keeps `id="credit-scoring-preview"`; "Preview & Submit" already points here.
  - Draft actions follow as the decision card (`AdminDecisionCard`, title "Draft actions", same three buttons).
- **Pills.** Root cause: both header rows are a `Stack` that becomes a column on `xs`, so the `StatusBadge` stretches to full width. Also, "No approval lane — decline recommended" is a sentence, not a status.
  - Header rows: `alignItems={{ xs: 'flex-start', sm: 'center' }}`, and wrap the badge in `<Box sx={{ flexShrink: 0 }}>`.
  - Hard-stop labels become title case, matching every other `StatusBadge`: `'Hard Stop' | 'Hold / Verify' | 'Clear'`. The same change applies to `credit-scoring-report.tsx`'s `redFlagStatus`.
  - Final classification header: the pill shows the short recommendation (`computed.creditRecommendation`, e.g. "Decline", tone `error`; others `info`). The lane sentence (`computed.approvalLane`) moves to a `denseSubtitle` line under the title: "Approval lane: {approvalLane}".

Steps:
- [ ] **Step 1: Write the failing tests** (source-level, like the existing `credit-scoring-view.test.mjs` checks):
  - The view uses `<AdminPreviewCard` with the exact text above.
  - `hard-stop-screening-card.tsx` contains `'Hold / Verify'` and not `'HOLD / VERIFY'`.
  - `final-classification-card.tsx` passes `label={computed.creditRecommendation}` to `StatusBadge` and renders `Approval lane:`.
- [ ] **Step 2: Run** `node --test tests/credit-scoring-view.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the full suite, lint and tsc. `/admin/applications/current/credit-scoring` returns 200.
- [ ] **Step 5: Commit:** `style: align credit scoring preview card and status pills`.

---

### Task 6: "CI Fee" → "Credit Investigation Fee" (copy only)

**Files (user-visible strings only):**
- `config-nav-admin.tsx`
- `credit-investigation/ci-fee-card.tsx`
- `credit-investigation-view.tsx` (page-action labels)
- `ci-fee-approval-bundle-view.tsx`
- `fee-approvals-view.tsx` (type pill)
- `payment-view.tsx`, `payment-detail-view.tsx`
- `appraisal-appraiser-view.tsx`, `appraisal/head-approval-card.tsx`
- `cash-flow-statement.ts`, `credit-investigation/sample-ci-report.ts`
- Docs: `140`, `150`, `155`, `210`

Test: `tests/admin-design-consistency.test.mjs`.

**Rule:**
- Replace `CI Fee` with `Credit Investigation Fee` in string literals and JSX text only. Keep "CI" in comments and identifiers.
- Where a column is narrow, it is fine for the full term to wrap: e.g. the Fee Approvals and Payment type pills, which are `AdminTypePill` with `whiteSpace: nowrap`, so use the full label and confirm the column width at ~1280px.

Steps:
- [ ] **Step 1: Write the failing guard** `no user-visible "CI Fee" copy remains`. Walk `src/**/*.ts(x)`, strip line and block comments, and assert that no string literal or JSX text node matches `/\bCI Fee\b/`. Use the regex `/(['"`>])[^'"`<]*\bCI Fee\b/` on comment-stripped source.
- [ ] **Step 2: Run it.** Expected: FAIL, listing the files above.
- [ ] **Step 3: Replace the copy.**
- [ ] **Step 4: Run** the full suite, lint and tsc. Fee Approvals, Payment and CI Fee detail return 200.
- [ ] **Step 5: Update the docs' user-facing wording** (titles and quoted labels) and commit: `copy: rename CI Fee to Credit Investigation Fee`.

---

### Task 7: Financial report approval state (data model)

**Files:**
- Create: `src/sections/admin/financial-report-approvals.ts` (pure helpers)
- Modify: `src/auth/admin-context.tsx`:
  - types near :1969
  - initial state near :3536
  - hydrate near :3826
  - context API near :2044
  - actions near :4161
- Test: `tests/financial-report-approvals.test.mjs`

**Interfaces — Produces:**

```ts
// financial-report-approvals.ts
export type FinancialReportPart = 'financial-statement' | 'financial-highlights' | 'cash-flow';
export const FINANCIAL_REPORT_PARTS: { key: FinancialReportPart; label: string }[]; // order and labels from Global Constraints
export type FinancialReportApproval = {
  status: ApprovalStatus;          // from admin-ui (Task 1)
  submittedAt: string | null;
  decidedAt: string | null;
  decidedBy: string | null;
  declineReason: string | null;
};
export function createInitialFinancialReportApprovals(): Record<FinancialReportPart, FinancialReportApproval>; // all 'not-submitted', nulls
export function hydrateFinancialReportApprovals(stored: unknown): Record<FinancialReportPart, FinancialReportApproval>; // missing or invalid parts → initial
export function isFinancialReportPartFilled(part: FinancialReportPart, review: Pick<AdminReviewState, 'financialStatement' | 'financialHighlights' | 'cashFlowStatement'>): boolean;
//   financial-statement:  some period has a non-empty field (any value !== '' / null)
//   financial-highlights: same rule over FinancialHighlights periods
//   cash-flow:            cashFlowStatement.savedAt !== null
export function getFinancialEndorsementGate(review: ...same Pick... & { financialReportApprovals: Record<FinancialReportPart, FinancialReportApproval> }): {
  canEndorse: boolean;             // ≥1 filled AND every filled part approved
  filledParts: FinancialReportPart[];
  blockingParts: FinancialReportPart[]; // filled but not approved
  reason: 'none-filled' | 'awaiting-approval' | null;
};

// AdminContext additions
review.financialReportApprovals: Record<FinancialReportPart, FinancialReportApproval>;
submitFinancialReportForApproval(part: FinancialReportPart): void;   // only when filled; → 'pending-approval', submittedAt = now, clears decision fields
approveFinancialReport(part: FinancialReportPart, approverName: string): void; // pending → 'approved'
declineFinancialReport(part: FinancialReportPart, reason: string): void;       // pending → 'declined', declineReason
resetFinancialReportApproval(part: FinancialReportPart): void;       // → 'not-submitted' (called after a Manage save)
```

Steps:
- [ ] **Step 1: Write failing tests** (pure helpers, vm harness):
  - `fresh approvals are all not submitted`
  - `hydrate fills missing parts and ignores junk`
  - `filled predicates per part`, using minimal review fixtures
  - `gate: none filled blocks with none-filled`
  - `gate: filled parts must all be approved`: Financial Statement filled + approved and Cash Flow filled + pending gives `canEndorse: false` and `blockingParts: ['cash-flow']`
  - `gate: unfilled parts never block`
- [ ] **Step 2: Run** `node --test tests/financial-report-approvals.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** the helpers. Then wire up the `AdminContext` slice, the initial state, `hydrateFinancialReportApprovals(storedReview.financialReportApprovals)` in hydrate, and the four actions, mirroring `creditScoring`'s pattern. `fillFinancialEvaluationSample` / `clearFinancialEvaluationSample` reset approvals to initial.
- [ ] **Step 4: Run** the tests: PASS. Full suite, lint and tsc clean.
- [ ] **Step 5: Commit:** `feat: add per-part financial report approval state`.

---

### Task 8: Financial Evaluation — approval status, submit buttons, endorsement gate

**Files:**
- Modify: `src/sections/admin/financial-summary-card.tsx` (rows ≈ :71–125)
- Modify: `src/sections/admin/cash-flow-statement-card.tsx` (card row ≈ :1210–1245)
- Modify: the Manage modals' Save handlers: `financial-statement-modal.tsx`, `financial-highlights-modal.tsx`, and the Cash Flow manage modal in `cash-flow-statement-card.tsx`. Each calls `resetFinancialReportApproval(part)`.
- Modify: `src/sections/admin/financial-evaluation-view.tsx` (decision card ≈ :205–235)
- Modify: `docs/120-financial-evaluation.md` ("Financial Summary", "Cash Flow Statement", "Decision Gate")
- Test: `tests/financial-evaluation-density.test.mjs`

**Interfaces — Consumes:** Task 7 (`FINANCIAL_REPORT_PARTS`, `isFinancialReportPartFilled`, `getFinancialEndorsementGate`, the context actions); Task 1 (`AdminDecisionCard`, `AdminNotice`, `APPROVAL_STATUS_COPY`).

**Target — each part row** (Financial Statement and Financial Highlights in Financial Summary; Cash Flow Statement in its own card):
- **Left side:** label (13/700) and description (11.5px), then an approval line: `StatusBadge` from `APPROVAL_STATUS_COPY[status]`, plus `denseSubtitle` meta:
  - pending: "Submitted {date}"
  - approved: "Approved by {decidedBy} · {date}"
  - declined: "Declined: {declineReason}" (in `TONE_COLORS.error.text`)
  - not filled: "Not filled in. Optional."
- **Right side:** `Manage`, `View`, and one approval button. Buttons are `size="small"`, height 32, `px: 1.5`, `fontSize: 12.5`, all the same height.
  - filled + not-submitted or declined: **"Submit for Approval"** (contained `#1C2A6E`, `startIcon solar:send-square-bold`)
  - pending: no button (the badge says For Approval)
  - approved: no button
  - not filled: no button
- Bank Loans keeps Manage / View only (not part of approval, see Open Questions).

**Target — decision card** (`AdminDecisionCard`, title "Proceed application?"):
- **Notice** (`AdminNotice`):
  - `reason === 'none-filled'`, warning: "Fill in at least one of Financial Statement, Financial Highlights, or Cash Flow Statement, then submit it for approval."
  - `reason === 'awaiting-approval'`, info: "Waiting on approval for: {blocking part labels}. Each filled-in financial report must be approved in Report Approvals before endorsement."
- **Endorse to Credit Scoring:** `disabled={!canEndorse}`.
- **Disapprove:** unchanged.

Steps:
- [ ] **Step 1: Write failing tests** (render harness; extend the mocks with `financialReportApprovals` and the four actions):
  - `financial part rows show approval status and a Submit for Approval button only when filled and not yet submitted`
  - `endorse is disabled until every filled part is approved`
  - `the notice explains why endorsement is blocked`, for each `reason`
  - `saving in Manage resets that part's approval` (source-level: each modal's save path calls `resetFinancialReportApproval('…')`)
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the full suite, lint and tsc. `/admin/applications/current/financial-evaluation` returns 200.
- [ ] **Step 5: Update** doc 120. The Decision Gate is **no longer informational only**; record the new rule and its 2026-10-28 date. Commit: `feat: require approval of filled financial reports before endorsement`.

---

### Task 9: Report Approvals — Financial Report rows and detail page

**Files:**
- Modify: `src/routes/paths.ts`:
  - `reportApprovalsDetail(kind: 'call-report' | 'appraisal' | 'credit-scoring' | 'financial-report', part?: FinancialReportPart)`
  - routes to `/admin/report-approvals/financial-report?part={part}`
- Modify: `src/app/admin/report-approvals/[kind]/page.tsx`: `kind === 'financial-report'` renders `<FinancialReportApprovalView />`
- Create: `src/sections/admin/financial-report-approval-view.tsx`
- Modify: `financial-statement-report.tsx`, `financial-highlights-report.tsx`, and `cash-flow-statement-card.tsx`'s `CashFlowStatementReport`. Extract each dialog's body into an exported `…ReportContent` component (no Dialog); the dialogs render it.
- Modify: `src/sections/admin/report-approvals-view.tsx`: three rows
- Modify: `docs/165-request-report-approvals.md`; create `docs/205-request-financial-report-approval.md`
- Test: `tests/credit-scoring-approvals.test.mjs` (rename `report-approvals.test.mjs` if preferred) and a new `tests/financial-report-approval.test.mjs`

**Interfaces — Consumes:** Task 7 (state and actions); Task 1 (`AdminFactChipRow`, `AdminDecisionCard`, `APPROVAL_STATUS_COPY`); `AdminTypePill`.

**Produces:**

```ts
export function FinancialStatementReportContent(): JSX.Element;
export function FinancialHighlightsReportContent(): JSX.Element;
export function CashFlowStatementReportContent(): JSX.Element;
export function FinancialReportApprovalView(): JSX.Element; // reads ?part= via useSearchParams; unknown part → 'financial-statement'
```

**Target — list:**
- One row per part, always listed, in part order after Credit Scoring.
- Type: `AdminTypePill label="Financial Report" tone="info"`.
- Details: the part label.
- Requested By: assigned officer.
- Submitted On: `submittedAt` or "—".
- Status: `APPROVAL_STATUS_COPY`.
- Clicking a row opens `reportApprovalsDetail('financial-report', part)`.

**Target — detail page** (`Container maxWidth="md"`, `adminPageSx`, `ADMIN_CARD_STACK_SPACING`):
1. Back link "Report Approvals".
2. **Header card:**
   - identity: applicant name (`cardTitle`) + "App No. · email" (`denseSubtitle`) + `StatusBadge`
   - `AdminFactChipRow`: Report = part label · Requested By · Submitted On · Status
3. **Report card:** "Review the {part label} below before deciding." + the part's `…ReportContent`.
4. **Decision card:** `AdminDecisionCard` titled "Your Decision".
   - **pending:** primary **Approve** (`success`) calls `approveFinancialReport(part, 'Jaime Reyes')` (same fixed approver name convention as Call Report approval). Secondary **Decline** (`destructive`) opens a `ConfirmDialog` with a required reason, which calls `declineFinancialReport`.
   - **otherwise:** `resolved` with the status message.

Steps:
- [ ] **Step 1: Write failing tests:**
  - List: three `Financial Report` rows with the part labels, each linking to `reportApprovalsDetail('financial-report', '<part>')`.
  - `[kind]/page.tsx` handles `'financial-report'`.
  - Detail page: renders the matching `…ReportContent` for each part; Approve and Decline call the right action; non-pending shows the `resolved` message.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** (content extraction first, then the dialogs reuse it, then the page and rows).
- [ ] **Step 4: Run** the full suite, lint and tsc. `/admin/report-approvals` and `/admin/report-approvals/financial-report?part=cash-flow` return 200.
- [ ] **Step 5: Update docs** (165: the new row type; 205: the new detail page) and commit: `feat: add financial report approvals to report approvals`.

---

### Task 10: Call Report approval detail — header details and decision card

**Files:**
- Modify: `src/sections/admin/call-report-approval-bundle-view.tsx` (header card ≈ :150–192, decision ≈ :204–260)
- Modify: `docs/160-request-call-report-approval.md`
- Test: `tests/report-approval-details.test.mjs` (new)

**Target:**
- **Header card:** identity (`cardTitle` / `denseSubtitle` / `StatusBadge`), plus an `AdminFactChipRow` replacing the lone "Submitted on" box:
  - **Interaction Type**: `callReport.interactionType` label
  - **Identity Status**
  - **Call Disposition**
  - **Requested By**: assigned officer
  - **Submitted On**
- **Report card:** unchanged (`CallReportResultContent`).
- **Decision card:** `AdminDecisionCard` titled **"Your Decision"**, with subtitle "This call report is waiting on your decision before Requirement Checklist unlocks." Actions: Approve Call Report (`primary`) and Decline (`destructive`, existing Sales Reject reason flow). When not pending, `resolved` shows the existing approved / declined message.

Steps:
- [ ] **Step 1: Write failing tests:**
  - The header contains an `AdminFactChipRow` with the five labels above.
  - An `AdminDecisionCard` titled "Your Decision" exists, with the Approve and Decline actions when pending.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the full suite, lint and tsc. `/admin/report-approvals/call-report` returns 200.
- [ ] **Step 5: Update** doc 160 and commit: `feat: add details and decision card to call report approval`.

---

### Task 11: Appraisal report approval detail — fix page and show the report

**Files:**
- Modify: `src/sections/admin/appraisal-approver-bundle-view.tsx` (empty state ≈ :158, header ≈ :210–285, bundle list ≈ :293–306, decision ≈ :308–360)
- Modify: `docs/200-request-appraisal-report-approval.md`
- Test: `tests/report-approval-details.test.mjs`

**Step 0 (investigate before coding):**
- Open `/admin/report-approvals/appraisal` on the dev server, with and without "Fill with Sample Data" on the Appraisal step.
- Record what is broken in the plan's ledger: e.g. the empty state when no bundles exist, the reports not rendering, or the layout.
- The fix in Step 3 must address exactly what was observed, plus the Target below.

**Target:**
- **Header card:** identity + `StatusBadge`, plus `AdminFactChipRow`: Appraisal No. · Properties · Appraiser · Requested By · Submitted On.
- **One report card per bundle** (`adminCardSx`):
  - **Header:** "Appraisal Report · {appraisal no.}" (`cardTitle`) and "Review the full appraisal report below before deciding." (`denseSubtitle`).
  - **Body:** the full formatted report `AppraisalReportPreview` (the same component the Appraiser's "Preview Appraisal Report" opens), not the summary view.
  - **Not yet submitted:** if a bundle has no submitted report, show `AdminNotice tone="info"` with "Report not submitted yet."
- **Decision card:** `AdminDecisionCard` titled "Your Decision", with the same actions and states as today.
- **Empty state** (no live application or no bundles): `AdminTableEmptyState`, with the existing copy and CTA.

Steps:
- [ ] **Step 1: Write failing tests:**
  - Each bundle renders `AppraisalReportPreview` inside a card titled with its appraisal number.
  - An unsubmitted bundle shows the notice.
  - The header has the five fact chips.
  - The decision card is an `AdminDecisionCard`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** (Step 0 findings + Target).
- [ ] **Step 4: Run** the full suite, lint and tsc. `/admin/report-approvals/appraisal` returns 200 and visibly shows the report.
- [ ] **Step 5: Update** doc 200 and commit: `fix: show the full appraisal report on appraisal approval`.

---

## Self-Review Result

**Spec coverage:**

| Requirement | Task(s) |
|---|---|
| 1. Preview & Submit nav | 2 (Call Report), 3 (Requirement Checklist) |
| 2. Credit Scoring preview card layout | 5 |
| 3. Credit Scoring pills | 5 |
| 4. Initial Credit Checking and Call Report separate preview cards | 4, 2 |
| 5. CI Fee rename | 6 |
| 6. Financial reports: one approval each | 7, 9 |
| 6. Type and part in Report Approvals | 9 |
| 6. At least one filled; every filled part approved | 7, 8 |
| 6. Status design and endorsement notice | 8 |
| 6. Submit buttons | 8 |
| 7. Call Report approval details and decision card | 10 |
| 8. Appraisal approval page fix and inline report | 11 |
| 9. Global design, new components flagged | Task 1, G9–G13 |

**Type consistency:**
- `ApprovalStatus` and `APPROVAL_STATUS_COPY` are produced in Task 1 and consumed in Tasks 7–10.
- `FinancialReportPart` and the action names match across Tasks 7–9.
- `reportApprovalsDetail`'s new signature is used only in Task 9.

**Review Focus coverage:**
- Edit-after-approval reset: Task 8 test 4.
- None-filled notice: Task 8 test 3.
- Declined resubmit: Task 8 test 1 (decline shows the reason + button) and Task 9 (list status).
- Old-session hydrate: Task 7 test 2.
- 360px pills: Task 5 (`flexShrink: 0` + `alignItems`), plus a manual check.

**Proportion:** interfaces, exact values, copy and test assertions; no component bodies.

## Open questions (defaults in bold; implementation proceeds on the default unless told otherwise)

1. **Bank Loans:** you listed Financial Statement, Financial Highlights and Cash Flow. Should Bank Loans (also in Financial Summary) need approval too? **Default: no, it stays Manage / View only.**
2. **Editing after approval:** **Default: saving in Manage resets that part to Not Submitted (needs re-approval).** Alternative: keep Approved and only flag "edited after approval".
3. **Requirement Checklist "Preview & Submit":** this page has no formatted report to preview. **Default: rename the nav entry only, no new preview card.** Should it get a "Preview Checklist" card too?
4. **Rename scope:** **Default: only "CI Fee" becomes "Credit Investigation Fee".** Should "CI Report" also become "Credit Investigation Report"?
5. **Who approves financial reports:** **Default: the same simulated approver ("Jaime Reyes") used by Call Report approval**, since there are no real approver logins in this prototype.
6. **Governance note:** Task 8 turns Financial Evaluation's endorsement from informational into a hard approval gate. This changes the credit approval workflow, so confirm it reflects approved HHC/PGFC credit policy (or is prototype-only) before it is presented as policy.
