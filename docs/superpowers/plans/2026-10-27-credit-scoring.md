# Credit Scoring and For-Approval Queue Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the compact Credit Scoring scorecard, automatic scoring and editable final assessment, shared preview, submission snapshot, and dedicated pending-only Credit Scoring Approvals queue.

**Architecture:** Keep scoring, applicability, outcome precedence, draft hydration, and source-prefill logic in pure TypeScript modules under `src/sections/admin/credit-scoring/`. `AdminContext` owns the persisted draft and submitted snapshot, while thin client components render/edit that state. One read-only report component serves both the officer preview and approval detail, preventing presentation drift.

**Tech Stack:** Next.js 14 App Router, React 18, TypeScript, MUI 5, existing AdminContext/localStorage state, Node `node:test`, and `npm run build`.

**Spec:** `docs/superpowers/specs/2026-10-27-credit-scoring-design.md`

## Global Constraints

- The workflow ends at `pending-approval`; do not add Approve, Decline, revision, resubmission, or downstream-stage behavior.
- Support only the existing `Personal` and `Business` products; the Salary criterion set remains visible but N/A.
- Use the exact criterion weights/calibrations and product-applicability matrix in the spec.
- Within-factor N/A rows are excluded from raw max and the result is rescaled to the factor's fixed weight; whole-factor N/A weights are excluded from the normalized denominator.
- The screenshot-exposed `0–49.99 = Unacceptable` rule and the documented provisional remaining bands must live in one exported threshold table.
- Hard stops and overlays follow the spec's deterministic precedence before any manual override.
- The three automatic outcome fields remain manually overridable, retain suggested and selected values separately, and never get overwritten after override.
- Upstream data seeds once and remains editable; no narrative keyword classification and no write-back to upstream state.
- Approval detail renders only the immutable submitted snapshot; an unsubmitted draft never appears in the approvals queue.
- Match the LMS's light admin design system and compact responsive patterns; do not copy the reference's dark theme.
- Do not add dependencies or a backend.

## Review Focus

- Empty numeric input versus numeric zero: empty is Missing, while `0` is a real scored value.
- Boundary equality: every `<=`, `>=`, DPD, ratio, percentage, and score-band boundary must land in the documented band.
- Applicability: Personal N/A criteria must not lower Character's full-weight potential or change the expected 75-point denominator.
- Precedence: a hard stop must remain Decline even with a high score; overlays may worsen but never improve an outcome.
- Snapshot integrity: later draft mutations or source reloads must not change the pending approval report.

---

### Task 1: Credit-scoring domain model and scoring engine

**Files:**
- Create: `src/sections/admin/credit-scoring/credit-scoring-types.ts`
- Create: `src/sections/admin/credit-scoring/credit-scoring-config.ts`
- Create: `src/sections/admin/credit-scoring/credit-scoring-calculations.ts`
- Create: `tests/credit-scoring-calculations.test.mjs`

**Interfaces:**
- Produces: `CreditScoringDraft`, `CreditScoringProfile`, `CreditScoringCriterionId`, `CreditScoringFinalAssessment`, `CreditScoringReportSnapshot`, and all select/status union types.
- Produces: `CREDIT_SCORING_FACTORS`, `CREDIT_SCORE_BANDS`, `RED_FLAG_DEFINITIONS`, `OVERLAY_DEFINITIONS`, and allowed option arrays.
- Produces: `calculateCreditScoring(draft: CreditScoringDraft): CreditScoringComputedResult` and `buildCreditScoringSnapshot(draft, computed, submittedAt): CreditScoringReportSnapshot`.

- [ ] **Step 1: Write table-driven failing tests for all factor calibrations**

In `tests/credit-scoring-calculations.test.mjs`, transpile the pure TypeScript modules and assert every boundary listed by the spec for Credit Bureau/CMAP, DPD, DSCR, bank verification, trends, income stability, salary alternatives, ratios, profitability, LTV, collateral qualities, business stability, relationship conduct, and RAC compliance.

```js
test('DSCR boundaries score exactly', () => {
  assert.deepEqual([2, 1.5, 1.25, 1, 0.99].map(scoreDscr), [15, 12, 9, 6, 0]);
});

test('empty differs from zero', () => {
  assert.equal(scoreNumericCriterion('dscr', null).status, 'missing');
  assert.equal(scoreNumericCriterion('dscr', 0).score, 0);
});
```

- [ ] **Step 2: Run the calculation test and verify it fails**

Run: `node --test tests/credit-scoring-calculations.test.mjs`  
Expected: FAIL because the types/config/calculation exports do not exist.

- [ ] **Step 3: Define the normalized draft, definition-table, result, and snapshot types**

Keep values serializable. Criterion entries use `{ value, evidenceBasis }`; red flags use `{ id, result, comments }`; overlays use `{ id, answer, details }`; manual outcome fields use `{ suggested, selected, overridden }` semantics. Store numeric user input as `number | null`, never an empty-string/zero conflation.

- [ ] **Step 4: Encode the reference criteria and score bands in `credit-scoring-config.ts`**

Use stable string IDs for all criteria, 12 red flags, and 12 overlays. Include label, help/calibration copy, fixed weight, raw max, input kind/options, evidence source label, and Personal/Business applicability in the config so UI and calculations share one source.

- [ ] **Step 5: Implement criterion, factor, normalization, exposure, LTV, and outcome calculations**

`calculateCreditScoring()` must return criterion results, factor results, applicable denominator, total score rounded to two decimals, preliminary grade, aggregate exposure, actual LTV, overlay count, hard-stop state, automatic residual risk/classification/recommendation, and approval-lane copy. Preserve selected manual outcomes when `overridden === true`.

- [ ] **Step 6: Add Review Focus tests to the calculation suite**

Assert Personal Character rescales 17/17 to 20, a reference-shaped 10/75 result becomes 13.33, exact score-band boundaries map correctly, Preliminary High maps to Residual Elevated, any overlay creates the documented floors, three overlays force High residual, hard stop forces Unacceptable/Decline, and manual overrides survive recalculation/reset only through `Use suggested value` semantics.

- [ ] **Step 7: Run the calculation suite**

Run: `node --test tests/credit-scoring-calculations.test.mjs`  
Expected: PASS with no skipped boundaries.

- [ ] **Step 8: Commit**

```bash
git add src/sections/admin/credit-scoring/credit-scoring-types.ts src/sections/admin/credit-scoring/credit-scoring-config.ts src/sections/admin/credit-scoring/credit-scoring-calculations.ts tests/credit-scoring-calculations.test.mjs
git commit -m "feat: add credit scoring engine"
```

### Task 2: Draft creation, conservative upstream prefill, sample data, and persisted context

**Files:**
- Create: `src/sections/admin/credit-scoring/credit-scoring-state.ts`
- Create: `src/sections/admin/credit-scoring/credit-scoring-prefill.ts`
- Create: `src/sections/admin/credit-scoring/sample-credit-scoring.ts`
- Modify: `src/auth/admin-context.tsx:1916-2232,3333-3812,3815-5190`
- Create: `tests/credit-scoring-state.test.mjs`

**Interfaces:**
- Consumes: Task 1 types/config/calculations.
- Produces: `createInitialCreditScoring(): CreditScoringDraft`, `hydrateCreditScoring(value): CreditScoringDraft`, `buildCreditScoringPrefill(input): CreditScoringDraft`, and `buildSampleCreditScoring(prefill): CreditScoringDraft`.
- Produces in `useAdmin()`: focused profile/red-flag/criterion/overlay/final setters, `reloadCreditScoringFromSource`, `fillCreditScoringSample`, `clearCreditScoringSample`, and `submitCreditScoringForApproval(snapshot)`.

- [ ] **Step 1: Write failing state and prefill tests**

Cover blank-state shape, nested legacy-session hydration, profile originals, conservative Credit Bureau/CMAP mapping, current-only PGFC mapping, six-month bank coverage, latest/prior financial-period selection, submitted-appraisal-only totals, no narrative inference, deterministic sample data, and immutable snapshot replacement on submit.

```js
test('hydration fills new nested fields without losing stored edits', () => {
  const hydrated = hydrateCreditScoring({ profile: { requestedAmount: 500000 } });
  assert.equal(hydrated.profile.requestedAmount, 500000);
  assert.equal(hydrated.approvalStatus, 'not-submitted');
  assert.equal(hydrated.redFlags.length, 12);
});
```

- [ ] **Step 2: Run the state test and verify it fails**

Run: `node --test tests/credit-scoring-state.test.mjs`  
Expected: FAIL because state/prefill modules do not exist.

- [ ] **Step 3: Implement blank creation and deep hydration helpers**

`hydrateCreditScoring()` must merge profile, each fixed-ID red flag/overlay, each criterion, final assessment, status, and snapshot independently so old localStorage cannot drop newly introduced fields.

- [ ] **Step 4: Implement the one-time upstream adapter**

Use the exact mapping table and conservative rules in the spec. Reuse `buildInitialCreditCheckingResult`, `computeRatios`, `computeDscr`, `computeIncomeStatement`, and appraisal bundle/report helpers rather than duplicating upstream formulas. Leave any non-exact source blank.

- [ ] **Step 5: Implement deterministic sample data**

Seed both applicable and N/A rows, computed financial/LTV fields, one overlay, editable evidence, and one manual outcome override. Never set `pending-approval` or `submittedSnapshot` from sample fill.

- [ ] **Step 6: Extend `AdminContext` state, hydration, setters, reset, and submission**

Add `creditScoring` to `ApplicationReview` and `createInitialReview()`. Context setters must no-op while pending except reset/logout; submission stores `approvalStatus: 'pending-approval'`, `submittedAt`, and a deep-cloned snapshot together. `resetReview()` clears the feature with the rest of the review.

- [ ] **Step 7: Run state and calculation tests**

Run: `node --test tests/credit-scoring-state.test.mjs tests/credit-scoring-calculations.test.mjs`  
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/auth/admin-context.tsx src/sections/admin/credit-scoring/credit-scoring-state.ts src/sections/admin/credit-scoring/credit-scoring-prefill.ts src/sections/admin/credit-scoring/sample-credit-scoring.ts tests/credit-scoring-state.test.mjs
git commit -m "feat: persist credit scoring drafts"
```

### Task 3: Credit Scoring application menu, queue, route state, and status tone

**Files:**
- Modify: `src/auth/admin-context.tsx:1916-1924`
- Modify: `src/routes/paths.ts:90-137`
- Modify: `src/layouts/admin/config-nav-admin.tsx:25-125`
- Modify: `src/sections/admin/application-list-view.tsx:44-61,220-315`
- Modify: `src/components/admin-ui/admin-tokens.ts:54-63`
- Create: `tests/credit-scoring-navigation.test.mjs`

**Interfaces:**
- Consumes: `ReviewStep` and existing `paths.admin.creditScoring(id)`.
- Produces: `creditScoring` as a navigable/listable review step with label `Credit Scoring`, an info/warning-compatible tone, timestamp tracking, and active sidebar state.

- [ ] **Step 1: Write a failing source-contract navigation test**

Assert `ReviewStep`, `STEP_ORDER`, `STEP_LABELS`, `STEP_TO_PATH`, `STEP_TONE`, `applicationItems`, and `getAdminReviewStep()` all include `creditScoring`, and that the child appears immediately after Financial Evaluation.

- [ ] **Step 2: Run the navigation test and verify it fails**

Run: `node --test tests/credit-scoring-navigation.test.mjs`  
Expected: FAIL on the first missing mapping.

- [ ] **Step 3: Extend the canonical review-step mappings**

Add `creditScoring` everywhere the exhaustive `ReviewStep` record requires it. Extend the active-route regex/map for `/credit-scoring`. Keep the queue URL convention `/admin/credit-checking?step=creditScoring` and detail URL `paths.admin.creditScoring(id)`.

- [ ] **Step 4: Verify the filtered queue and active navigation contract**

Run: `node --test tests/credit-scoring-navigation.test.mjs`  
Expected: PASS, including live-row click-through to the existing detail route.

- [ ] **Step 5: Commit**

```bash
git add src/auth/admin-context.tsx src/routes/paths.ts src/layouts/admin/config-nav-admin.tsx src/sections/admin/application-list-view.tsx src/components/admin-ui/admin-tokens.ts tests/credit-scoring-navigation.test.mjs
git commit -m "feat: add credit scoring application queue"
```

### Task 4: Compact editable Credit Scoring page

**Files:**
- Create: `src/sections/admin/credit-scoring/credit-scoring-field-row.tsx`
- Create: `src/sections/admin/credit-scoring/application-profile-card.tsx`
- Create: `src/sections/admin/credit-scoring/hard-stop-screening-card.tsx`
- Create: `src/sections/admin/credit-scoring/objective-score-card.tsx`
- Create: `src/sections/admin/credit-scoring/risk-overlay-card.tsx`
- Create: `src/sections/admin/credit-scoring/final-classification-card.tsx`
- Create: `src/sections/admin/credit-scoring/credit-scoring-view.tsx`
- Modify: `src/app/admin/applications/[id]/credit-scoring/page.tsx:1-65`
- Create: `tests/credit-scoring-view.test.mjs`

**Interfaces:**
- Consumes: Task 1 calculations/config, Task 2 context actions, `ApplicationReviewHeader`, `ApplicationDetailsCard`, `CollapsibleSection`, and admin UI tokens.
- Produces: `CreditScoringView` and the five editable/reference-matched cards.

- [ ] **Step 1: Write failing component/source-contract tests**

Transpile/render isolated cards with mocked MUI/context where practical and assert: five numbered sections, all 12 red flags, all 12 overlays, seven collapsible factors, one-active-factor accordion behavior, application details collapsed, Changed badges, Override badges plus `Use suggested value`, sticky desktop summary, stacked mobile rows, evidence inputs, attestation, and pending read-only mode.

- [ ] **Step 2: Run the view test and verify it fails**

Run: `node --test tests/credit-scoring-view.test.mjs`  
Expected: FAIL because the components do not exist.

- [ ] **Step 3: Build the shared dense criterion row**

`CreditScoringFieldRow` renders label/help, weight/max, input, evidence basis, earned/max score, and textual status. It consumes config/result objects rather than embedding rules. At phone widths, switch from table-like grid to stacked labeled blocks with no horizontal page scroll.

- [ ] **Step 4: Build Application Profile and Hard-Stop cards**

Use a 3/2/1-column responsive profile grid, show original/current Changed state, and provide segmented No/Yes/Pending controls with compact comments. Header status derives only from calculation output.

- [ ] **Step 5: Build the Objective Score card**

Render seven collapsible factor headers from config/result data. Default to the first incomplete/hold factor, allow one expanded factor at a time, show N/A rows visibly, and render the summary strip with score, grade, exposure, and LTV. Do not recompute in component bodies beyond calling the pure engine.

- [ ] **Step 6: Build Overlay and Final Classification cards**

Overlay rows use No/Yes plus mitigants. Final fields use the exact enums, show suggested versus selected values, allow clearing each manual override, render approval-lane advisory text, and include risk pricing, profitability, exception, watchlist, mitigants, and attestation.

- [ ] **Step 7: Compose `CreditScoringView` and replace the stub page**

On first hydrated blank draft, call the prefill builder once. Register Fill/Remove Sample Data actions. Add Reload from Source with confirmation, saved-state feedback, Save All, validation that focuses the first invalid section, Set for Approval, and a pending read-only confirmation state. Use `ApplicationReviewHeader` with `reviewStep="creditScoring"` and a collapsible `ApplicationDetailsCard` at the top.

- [ ] **Step 8: Run view, state, and calculation tests**

Run: `node --test tests/credit-scoring-view.test.mjs tests/credit-scoring-state.test.mjs tests/credit-scoring-calculations.test.mjs`  
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/app/admin/applications/[id]/credit-scoring/page.tsx src/sections/admin/credit-scoring tests/credit-scoring-view.test.mjs
git commit -m "feat: build credit scoring scorecard"
```

### Task 5: Shared read-only report and officer preview

**Files:**
- Create: `src/sections/admin/credit-scoring/credit-scoring-report.tsx`
- Create: `src/sections/admin/credit-scoring/credit-scoring-preview-dialog.tsx`
- Modify: `src/sections/admin/credit-scoring/credit-scoring-view.tsx`
- Create: `tests/credit-scoring-report.test.mjs`

**Interfaces:**
- Consumes: `CreditScoringDraft | CreditScoringReportSnapshot` plus Task 1 computed results.
- Produces: `CreditScoringReport({ report, submittedAt? })` and `CreditScoringPreviewDialog`.

- [ ] **Step 1: Write a failing read-only-report test**

Assert the report renders identity/profile changes, all factor scores/evidence/statuses, total/grade/exposure/LTV, hard-stop and overlays, suggested versus selected outcomes, attestation, and optional submitted timestamp; assert it renders no enabled form controls.

- [ ] **Step 2: Run the report test and verify it fails**

Run: `node --test tests/credit-scoring-report.test.mjs`  
Expected: FAIL because the report component does not exist.

- [ ] **Step 3: Implement the reusable report**

Use the existing result-page primitives (`FieldTable`, section-pill/header patterns, `StatusBadge`) and the same config order as the editor. The component must accept current-draft computed data for preview and frozen snapshot data for approval detail without reading context itself.

- [ ] **Step 4: Add the bottom preview card and dialog**

Place it after Final Classification and before the action bar. Use an outlined navy `Preview Credit Scoring` button and a `maxWidth="lg"` dialog; current unsaved edits must appear because the dialog receives live draft/computed props.

- [ ] **Step 5: Run report and view tests**

Run: `node --test tests/credit-scoring-report.test.mjs tests/credit-scoring-view.test.mjs`  
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/sections/admin/credit-scoring/credit-scoring-report.tsx src/sections/admin/credit-scoring/credit-scoring-preview-dialog.tsx src/sections/admin/credit-scoring/credit-scoring-view.tsx tests/credit-scoring-report.test.mjs
git commit -m "feat: add credit scoring preview"
```

### Task 6: Dedicated pending-only Credit Scoring Approvals queue and detail

**Files:**
- Modify: `src/routes/paths.ts:90-137`
- Modify: `src/layouts/admin/config-nav-admin.tsx:57-83`
- Create: `src/sections/admin/credit-scoring/credit-scoring-approvals-view.tsx`
- Create: `src/sections/admin/credit-scoring/credit-scoring-approval-detail-view.tsx`
- Create: `src/app/admin/credit-scoring-approvals/layout.tsx`
- Create: `src/app/admin/credit-scoring-approvals/page.tsx`
- Create: `src/app/admin/credit-scoring-approvals/current/page.tsx`
- Create: `tests/credit-scoring-approvals.test.mjs`

**Interfaces:**
- Consumes: Task 2 `review.creditScoring.submittedSnapshot`, Task 5 `CreditScoringReport`, and existing admin list/status patterns.
- Produces: `paths.admin.creditScoringApprovals`, `paths.admin.creditScoringApprovalDetail()`, Request-menu child `Credit Scoring Approvals`, pending-only list, and read-only detail.

- [ ] **Step 1: Write failing approvals flow tests**

Assert route helpers and nav placement after Report Approvals; no row for `not-submitted`; one For Approval row for `pending-approval`; columns Applicant/Application No./Submitted On/Total Score/Final Classification/Recommendation/Status; click-through to `/current`; detail reads `submittedSnapshot`; and neither list nor detail contains Approve/Decline controls or auto-seeding submission logic.

- [ ] **Step 2: Run the approvals test and verify it fails**

Run: `node --test tests/credit-scoring-approvals.test.mjs`  
Expected: FAIL on missing routes/components.

- [ ] **Step 3: Add routes, authenticated layout, and Request menu item**

Follow `report-approvals/layout.tsx` for the auth guard and existing list/detail metadata conventions. Keep Credit Scoring Approvals separate from the merged Report Approvals route.

- [ ] **Step 4: Build the pending-only list**

Use the standard admin table/card recipe and normal empty state. Never create, fill, or submit a scorecard from this page. Render one live prototype row only when both status and snapshot are pending/present.

- [ ] **Step 5: Build the read-only approval detail**

Show back navigation, applicant/application header, For Approval badge, submitted timestamp, total score and final outcome summary, then the shared `CreditScoringReport` with the frozen snapshot. If snapshot/status is absent, show Request Not Found with a back action. End without decision buttons.

- [ ] **Step 6: Run approvals and report tests**

Run: `node --test tests/credit-scoring-approvals.test.mjs tests/credit-scoring-report.test.mjs`  
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/routes/paths.ts src/layouts/admin/config-nav-admin.tsx src/sections/admin/credit-scoring src/app/admin/credit-scoring-approvals tests/credit-scoring-approvals.test.mjs
git commit -m "feat: add credit scoring approval queue"
```

### Task 7: Full regression, responsive verification, and documentation alignment

**Files:**
- Modify if stale: `src/sections/admin/financial-evaluation-view.tsx:39-52`
- Modify if stale: `src/sections/admin/appraisal/pass-fail-card.tsx:20-31`
- Modify: `docs/superpowers/specs/2026-10-27-credit-scoring-design.md:1-4`
- Test: `tests/*.test.mjs`

**Interfaces:**
- Consumes: all prior tasks.
- Produces: buildable feature with no stale “coming soon” comments and an approved/implemented spec status.

- [ ] **Step 1: Run the complete Node test suite**

Run: `node --test tests/*.test.mjs`  
Expected: all tests PASS.

- [ ] **Step 2: Run the production build**

Run: `npm run build`  
Expected: successful Next.js build with all Credit Scoring and approval routes listed and no TypeScript errors.

- [ ] **Step 3: Perform browser verification at desktop and mobile widths**

Verify Application → Credit Scoring queue/detail, source prefill, sample fill/clear, all collapsibles, no horizontal mobile overflow, changed/override states, score updates, preview parity, invalid submission focus, successful lock/snapshot, Request → Credit Scoring Approvals row, and frozen read-only detail. Verify a not-submitted reset produces an empty approval queue.

- [ ] **Step 4: Verify accessibility and snapshot integrity**

Keyboard through factor headers and radio groups, confirm textual status labels, submit a snapshot, then mutate/reload the draft through a controlled test and confirm the approval detail remains unchanged.

- [ ] **Step 5: Remove stale stub comments and mark the spec implemented**

Update only comments that still claim Credit Scoring is “coming soon.” Change the spec status to `Implemented` only after Steps 1–4 pass.

- [ ] **Step 6: Review the final diff for scope**

Run: `git diff --check && git status --short`  
Expected: no whitespace errors; only planned Credit Scoring, navigation, tests, and documentation files changed.

- [ ] **Step 7: Commit**

```bash
git add src/sections/admin/financial-evaluation-view.tsx src/sections/admin/appraisal/pass-fail-card.tsx docs/superpowers/specs/2026-10-27-credit-scoring-design.md tests
git commit -m "test: verify credit scoring workflow"
```

