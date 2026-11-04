# Requirement Checklist Design Consistency Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate the Requirement Checklist workflow to the compact Credit Scoring design language without changing its document, appraisal, outreach, endorsement, or rejection behavior.

**Architecture:** Keep `RequirementChecklistView` as the workflow orchestrator and retain the existing document-row, section-nav, and request-drawer components. Recompose the page into the same shell used by Credit Scoring and Call Report: full-width application details, then a 220px sticky section navigator beside a compact card stack. Use the shared admin tokens for every migrated spacing and typography role, while extending the existing Requirement Checklist navigator to cover the complete page rather than replacing its progress-aware behavior.

**Tech Stack:** Next.js 14 App Router, React 18, TypeScript, MUI v5, existing `src/components/admin-ui` tokens/components, Node's built-in test runner with TypeScript transpilation harnesses.

**Spec:** `docs/superpowers/specs/2026-07-20-requirement-checklist-rebuild-design.md`, `docs/superpowers/specs/2026-07-28-requirement-checklist-scroll-reduction-design.md`, and `docs/superpowers/specs/2026-08-05-requirement-checklist-endorse-label-design.md`

## Global Constraints

- Credit Scoring is the visual source of truth; Initial Credit Checking and Call Report are the already-migrated implementation references.
- Preserve all document upload/view/remove behavior, reviewed flags, remarks, sample-data actions, automatic sample fill, appraisal groups, outreach history, AI risk calculations, endorsement gate, sales-reject routing, and success-state routing.
- Use `adminPageSx`, `adminCardSx`, `ADMIN_CARD_STACK_SPACING`, `ADMIN_CARD_HEADING_GAP`, and `adminTypographySx`; do not create a second token system.
- Card titles are exactly 16px/800; supporting subtitles are exactly 12px `#8891A6`; title and subtitle have zero added margin between them.
- Standard single-line controls are 40px high with 13px input text; multiline controls may grow naturally.
- Main card spacing is 16px; card padding remains the shared 16px mobile / 20px desktop value.
- Long-page section navigation is 220px wide, sticky at 92px on desktop, displayed above the content on mobile, and uses 96px scroll margins.
- Keep Application Details full-width above the side-navigation/content split.
- Do not change document metadata, persisted state types, risk algorithms, route destinations, visible workflow decisions, or approval semantics.
- Preserve unrelated worktree changes and do not introduce dependencies.
- Every production change follows red-green TDD and ends with a focused commit.

## Current-State Audit

| Area | Current implementation | Required result |
|---|---|---|
| Page shell | Custom `Box` padding of 32/48px and no shared max-width container | `Container maxWidth="lg"` with `adminPageSx` |
| Application Details | Inside the right content column | Full-width before the navigation/content split |
| Section navigation | 240px and covers only the three document groups | 220px; cover Overview, three document groups, AI Review, and Decision while preserving counts/progress |
| Main stack | 20px gaps | Shared 16px gaps |
| Overview heading | 16px/700 title, 12.5px subtitle, 2px extra gap | 16px/800 title, 12px subtitle, zero added gap |
| Document cards | Default 16px/700 collapsible titles and 20px body offset | 16px/800 titles and 16px body offset |
| Document rows | 16px padding and 13.5px labels | Compact 12/10px vertical-horizontal rhythm and 13px labels |
| Appraisal controls | 42px controls with 14px text | 40px controls with 13px text |
| AI Review | Default-density shared card | Compact density with the same shell as migrated pages |
| Endorse card | 16px/700 title, 13.5px subtitle, extra title gap | Shared compact heading hierarchy and 16px content gap |
| Drawer/dialogs | Mixed 14px inputs and older heading sizes | Compact admin field and heading roles |
| Success state | Custom 32/48px page padding | Shared page shell and card rhythm |

## Review Focus

- **Collapsed-section navigation:** clicking a document section must expand it before scrolling, and the heading must remain visible below the fixed admin header.
- **Appraisal Not Applicable:** zero appraisal totals must render as N/A without division errors, while preserved property records still return when applicability is restored.
- **Dynamic collateral groups:** adding, removing, collapsing, and rejecting duplicate collateral numbers must continue working after layout wrappers change.
- **Narrow screens:** the six-entry section navigator, long document labels, row actions, and appraisal controls must wrap without horizontal page overflow.
- **Terminal states:** endorsement success, sales-reject routing, request-drawer history, and confirm dialogs must remain reachable and behaviorally unchanged.

---

### Task 1: Establish the Requirement Checklist test harness and workflow guardrails

**Files:**
- Create: `tests/requirement-checklist-density.test.mjs`
- Reference: `tests/call-report-density.test.mjs`
- Reference: `tests/initial-credit-checking-density.test.mjs`

**Interfaces:**
- Consumes: `RequirementChecklistView`, `RequirementChecklistSectionNav`, `RequirementDocRow`, shared admin tokens.
- Produces: A green Node test harness that renders the real layout/components while mocking only contexts, routing, browser-only APIs, and unrelated child workflows. Later tasks add their own failing design assertions before changing production code.

- [ ] **Step 1: Create the render harness**

Follow the `transpileModule`/`runInNewContext` pattern in the neighboring density tests. Provide complete incomplete, complete, Not Applicable, and one-Appraisal-group fixtures; mock only router/context/browser boundaries.

- [ ] **Step 2: Characterize existing document-row behavior**

Render the real `RequirementDocRow` and assert:

```js
assert.equal(missingRowHasUpload, true);
assert.equal(uploadedRowHasView, true);
assert.equal(reviewedRowHasReviewedBadge, true);
```

- [ ] **Step 3: Characterize the decision gate and Appraisal states**

Assert that Endorse is disabled for missing required documents, enabled when every required document is on file, Appraisal Not Applicable excludes its requirement count, and duplicate collateral numbers disable Add Collateral.

- [ ] **Step 4: Characterize existing section navigation behavior**

Render the real navigator with complete, incomplete, and zero-total fixtures. Assert its current progress calculation, active item, Complete/to-do/N/A labels, and click callback.

- [ ] **Step 5: Run the harness and make it green before committing**

Run: `node --test tests/requirement-checklist-density.test.mjs`

Expected: PASS. These tests protect workflow behavior before the visual refactor starts.

- [ ] **Step 6: Commit the green guardrail suite**

```bash
git add tests/requirement-checklist-density.test.mjs
git commit -m "test: protect requirement checklist workflow"
```

---

### Task 2: Recompose the page shell and responsive two-column structure

**Files:**
- Modify: `src/sections/admin/requirement-checklist-view.tsx:1-1554`
- Test: `tests/requirement-checklist-density.test.mjs`

**Interfaces:**
- Consumes: `adminPageSx`, `ADMIN_CARD_STACK_SPACING`, `ApplicationReviewHeader`, `ApplicationDetailsCard`, existing `RequirementChecklistSectionNav`.
- Produces: The canonical Requirement Checklist page hierarchy and stable section anchors used by Tasks 3-6.

- [ ] **Step 1: Write the failing page-shell and side-layout tests**

Add `Requirement Checklist uses the compact admin page shell` and `Requirement Checklist mirrors the Credit Scoring side-section layout` with these literal expectations:

```js
assert.equal(tree.type, 'Container');
assert.equal(tree.props.maxWidth, 'lg');
assert.equal(tree.props.sx.marker, 'compact-page');
assert.equal(workflowStack.props.spacing, 2);
assert.equal(applicationDetailsIsBeforeSideLayout, true);
assert.equal(sideLayout.props.direction.md, 'row');
assert.equal(sideLayout.props.spacing, 2.5);
assert.equal(navColumn.props.sx.width.md, 220);
assert.equal(navColumn.props.sx.position.md, 'sticky');
assert.equal(navColumn.props.sx.top.md, 92);
```

Assert the ordered section IDs:

```js
[
  'requirement-overview',
  'requirement-credit-investigation',
  'requirement-appraisal',
  'requirement-financial-evaluation',
  'requirement-ai-review',
  'requirement-decision',
]
```

- [ ] **Step 2: Run the focused test and confirm the intended failures**

Run: `node --test tests/requirement-checklist-density.test.mjs`

Expected: FAIL on the custom root `Box`, 240px navigator, 20px stack gaps, Application Details position, and missing six anchors.

- [ ] **Step 3: Replace the custom root shell**

Use this hierarchy without changing render gates or state logic:

```tsx
<Container maxWidth="lg" sx={adminPageSx}>
  <ApplicationReviewHeader ... hideApplicationCard />
  <Stack spacing={ADMIN_CARD_STACK_SPACING}>
    <ApplicationDetailsCard ... />
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
      {/* navigation column */}
      {/* content column */}
    </Stack>
  </Stack>
</Container>
```

- [ ] **Step 4: Normalize the navigation and content columns**

Set the navigation column to `width: { xs: 1, md: 220 }`, `position: { md: 'sticky' }`, `top: { md: 92 }`, and mobile-first ordering. Set the content stack to `spacing={ADMIN_CARD_STACK_SPACING}`, `flex: 1`, `minWidth: 0`, `width: 1`.

- [ ] **Step 5: Move Application Details above the split**

Preserve `collapsible`, `showCreditCheckingResultAction`, `showCallReportAction`, and `officerNotesProcess="Requirement Checklist"`; only its layout position changes.

- [ ] **Step 6: Add six stable section anchors**

Wrap/register Overview, Credit Investigation, Appraisal, Financial Evaluation, AI Review, and Decision using the IDs defined in Task 1 and `sx={{ scrollMarginTop: 96 }}`. Keep `sectionRefs` synchronized with the same keys.

- [ ] **Step 7: Apply the shared shell to `SuccessState`**

Use `Container maxWidth="lg" sx={adminPageSx}`, a 16px gap after Application Details, and the existing success content/actions unchanged.

- [ ] **Step 8: Run tests, lint, and type-check**

Run:

```bash
node --test tests/requirement-checklist-density.test.mjs
npm run lint -- --file src/sections/admin/requirement-checklist-view.tsx
npx tsc --noEmit
```

Expected: Page-shell and structure tests PASS; typography/density tests may remain red until their owning tasks.

- [ ] **Step 9: Commit**

```bash
git add src/sections/admin/requirement-checklist-view.tsx tests/requirement-checklist-density.test.mjs
git commit -m "style: align requirement checklist page structure"
```

---

### Task 3: Expand and normalize the section navigator

**Files:**
- Modify: `src/sections/admin/requirement-checklist-section-nav.tsx:1-230`
- Modify: `src/sections/admin/requirement-checklist-view.tsx`
- Test: `tests/requirement-checklist-density.test.mjs`

**Interfaces:**
- Consumes: the six section anchors from Task 2, `TONE_COLORS`, existing `useActiveSection`, section completion/risk state from `RequirementChecklistView`.
- Produces: a progress-aware six-entry navigator with the existing `onJump(key)` contract.

- [ ] **Step 1: Write and run the failing six-entry navigator tests**

Assert the six ordered labels, discriminated count/label statuses, zero-total N/A behavior, overall progress excluding label-only entries, active state, and expand-before-scroll callback. Run the focused test and confirm failure because the current navigator accepts only three count entries.

- [ ] **Step 2: Change `ChecklistSectionNavItem` to a discriminated status model**

```ts
export type ChecklistSectionNavItem = {
  key: string;
  label: string;
  icon: string;
  collapsed?: boolean;
  status:
    | { kind: 'count'; received: number; total: number }
    | { kind: 'label'; label: string; tone: SemanticTone };
};
```

Count entries contribute to the navigator's overall progress; label entries do not.

- [ ] **Step 3: Build all six navigation entries in page order**

- Overview: percentage label, success when complete and info otherwise.
- Credit Investigation: document count.
- Appraisal: document count or N/A when not applicable.
- Financial Evaluation: document count.
- AI Review: current risk label/tone derived from `level`.
- Decision: Ready when `allRequiredReceived`, otherwise Blocked.

- [ ] **Step 4: Preserve expand-before-scroll for document sections**

`handleJumpToSection(key)` must only mutate collapse state for the three document groups, then call `requestAnimationFrame` and scroll the registered anchor for every key.

- [ ] **Step 5: Preserve active tracking and compact visual treatment**

Keep `IntersectionObserver` root margin at `-96px 0px -70% 0px`, active accent rail, 13px labels, and overall progress bar. Ensure zero-total/Appraisal-N/A entries never produce `NaN` or contribute to the overall percentage denominator.

- [ ] **Step 6: Add navigator edge-case assertions**

Test count, label, N/A, active, and zero-total states. Confirm mobile rendering remains full-width with no horizontal page overflow.

- [ ] **Step 7: Run the focused tests**

Run: `node --test tests/requirement-checklist-density.test.mjs`

Expected: all navigator and layout tests PASS.

- [ ] **Step 8: Commit**

```bash
git add src/sections/admin/requirement-checklist-section-nav.tsx src/sections/admin/requirement-checklist-view.tsx tests/requirement-checklist-density.test.mjs
git commit -m "feat: complete requirement checklist section navigation"
```

---

### Task 4: Standardize overview, collapsible headers, AI review, and decision card

**Files:**
- Modify: `src/sections/admin/requirement-checklist-view.tsx`
- Test: `tests/requirement-checklist-density.test.mjs`

**Interfaces:**
- Consumes: `adminCardSx`, `adminTypographySx`, `ADMIN_CARD_HEADING_GAP`, compact `AiReviewCard`, configurable `CollapsibleSection` props.
- Produces: Exact Credit Scoring heading hierarchy across every top-level Requirement Checklist card.

- [ ] **Step 1: Write and run the failing card-hierarchy tests**

Assert that Overview, all three collapsible document titles, AI Review, and Decision use 16px/800 titles, 12px subtitles, zero title gap, 16px body spacing, and compact AI density. Confirm the focused test fails on the existing 700-weight/default-density values.

- [ ] **Step 2: Normalize the Overview header**

Keep the checklist icon and Request Documents action. Set the title to `{ ...adminTypographySx.cardTitle, fontWeight: 800 }`, subtitle to `adminTypographySx.denseSubtitle`, and remove the existing `mt: 0.25`. Start overview content after 16px.

- [ ] **Step 3: Compact the overview content**

Reduce the progress panel from `mt: 3, p: 2.25` to `mt: 2, p: 1.75`; reduce the guidance and request-history gaps proportionally while preserving all counts, percentage calculations, colors, and click behavior.

- [ ] **Step 4: Normalize all three `CollapsibleSection` headers**

Pass `titleFontWeight={800}` and `bodySx={{ pt: 2 }}` to Credit Investigation, Appraisal, and Financial Evaluation. Keep badges, complete icons, header actions, collapse state, and transitions unchanged.

- [ ] **Step 5: Render AI Review in compact mode**

Pass `sx={adminCardSx}`, `density="compact"`, and title `AI Review, Summary & Recommendation`. Preserve `risk`, `summary`, `recommendation`, expanded state, and toggle behavior.

- [ ] **Step 6: Normalize the Decision card**

Set `Ready to endorse?` to 16px/800, its dynamic subtitle to 12px, zero added title gap, and 16px before actions. Preserve Endorse enablement, Sales Reject, button labels, and handlers.

- [ ] **Step 7: Verify exact heading roles**

Run: `node --test tests/requirement-checklist-density.test.mjs`

Expected: overview, three collapsible titles, AI Review, and decision heading assertions PASS.

- [ ] **Step 8: Commit**

```bash
git add src/sections/admin/requirement-checklist-view.tsx tests/requirement-checklist-density.test.mjs
git commit -m "style: standardize requirement checklist card hierarchy"
```

---

### Task 5: Compact document rows and document-section spacing

**Files:**
- Modify: `src/sections/admin/requirement-doc-row.tsx:1-280`
- Modify: `src/sections/admin/requirement-checklist-view.tsx`
- Test: `tests/requirement-checklist-density.test.mjs`

**Interfaces:**
- Consumes: the existing `RequirementDocRowProps` contract and all current callbacks.
- Produces: the same document interactions in a denser visual row; no prop or state-model change.

- [ ] **Step 1: Write and run the failing document-density tests**

Render missing, needs-review, verified, and reviewed rows. Assert 13px/700 names, compact shell padding, unchanged action/badge visibility, 8px list spacing, and 16px subgroup/property spacing. Confirm failure on the current 13.5px labels and 16px row padding.

- [ ] **Step 2: Compact the row shell**

Change the main row padding to `px: 1.5, py: 1.25`, keep the 13px radius/border, and retain responsive column-to-row actions. Use 13px/700 for the document name, 12px for AI copy, and 11.5px for upload metadata/remarks.

- [ ] **Step 3: Preserve status and action behavior**

Do not change when Verified, Needs Review, Missing, or Reviewed badges display; do not change upload, view, more-menu, checkbox, blob cleanup, or remarks handlers.

- [ ] **Step 4: Compact row stacks in each section**

- Credit Investigation subgroup stack: 16px between subgroups and 8px between rows.
- Appraisal property stack: 16px between properties and 8px between rows.
- Financial Evaluation: 8px between rows.

Keep `sortByAttentionFirst`, row refs, and outstanding-item ordering unchanged.

- [ ] **Step 5: Compact subsection and property headers**

Keep `SectionLabel` at the shared 12px uppercase role. Reduce property-card padding to 16px and keep its TCT/collateral/status controls accessible at mobile widths.

- [ ] **Step 6: Compact the remarks dialog field**

Use 13px text and the standard 10px control radius; preserve multiline behavior and validation.

- [ ] **Step 7: Run row behavior and density tests**

Run: `node --test tests/requirement-checklist-density.test.mjs`

Expected: density assertions PASS for missing, needs-review, verified, and reviewed fixtures; callback behavior remains unchanged.

- [ ] **Step 8: Commit**

```bash
git add src/sections/admin/requirement-doc-row.tsx src/sections/admin/requirement-checklist-view.tsx tests/requirement-checklist-density.test.mjs
git commit -m "style: compact requirement document rows"
```

---

### Task 6: Compact Appraisal controls, request drawer, and dialogs

**Files:**
- Modify: `src/sections/admin/requirement-checklist-view.tsx`
- Modify: `src/sections/admin/request-documents-drawer.tsx:1-260`
- Test: `tests/requirement-checklist-density.test.mjs`

**Interfaces:**
- Consumes: existing Appraisal group handlers, `RequestDocumentsDrawerProps`, `ConfirmDialog` contracts.
- Produces: compact controls and support surfaces with no behavioral API changes.

- [ ] **Step 1: Write and run the failing support-surface tests**

Assert 40px/13px Add Collateral controls, 16px/800 drawer title, 12px drawer subtitle, 13px composer, compact confirmation fields, and responsive action wrapping. Confirm failure on the current 42px/14px controls and older drawer typography.

- [ ] **Step 2: Normalize Add Collateral controls**

Set select, text field, and button to 40px minimum height with 13px text. Reduce the add-collateral panel to 16px padding and a 16px bottom gap. Preserve collateral-type options, Enter-to-add, duplicate detection, helper text, and disabled state.

- [ ] **Step 3: Verify dynamic Appraisal states**

Add tests for no groups, duplicate number, one dynamic group, collapsed group, and Not Applicable. Assertions must prove layout wrappers do not change state transitions or preserved records.

- [ ] **Step 4: Normalize Request Documents drawer typography**

Use a 16px/800 drawer title, 12px supporting applicant line, 13px message/composer text, compact 40px composer action, and existing colors/status treatments. Preserve channel selection, generated draft, Enter-to-send, Shift+Enter behavior, history scrolling, and prototype disclaimer.

- [ ] **Step 5: Normalize confirmation fields**

Use 13px input text and 40px single-line height in Sales Reject and Appraisal Not Applicable confirmation surfaces. Multiline remarks must retain natural height.

- [ ] **Step 6: Run focused tests, lint, and type-check**

Run:

```bash
node --test tests/requirement-checklist-density.test.mjs
npm run lint -- --file src/sections/admin/requirement-checklist-view.tsx --file src/sections/admin/requirement-doc-row.tsx --file src/sections/admin/requirement-checklist-section-nav.tsx --file src/sections/admin/request-documents-drawer.tsx
npx tsc --noEmit
```

Expected: all focused tests PASS with no lint or TypeScript errors.

- [ ] **Step 7: Commit**

```bash
git add src/sections/admin/requirement-checklist-view.tsx src/sections/admin/request-documents-drawer.tsx tests/requirement-checklist-density.test.mjs
git commit -m "style: polish requirement checklist support surfaces"
```

---

### Task 7: Documentation, full verification, and final integration

**Files:**
- Modify: `docs/090-account-solicitation-requirement-checklist.md`
- Verify: all files modified in Tasks 1-6

**Interfaces:**
- Consumes: completed Requirement Checklist design migration.
- Produces: updated operator/developer documentation and a verified branch ready for handoff.

- [ ] **Step 1: Update Requirement Checklist documentation**

Document the full-width Application Details placement, six-entry section navigator, compact card/row hierarchy, responsive behavior, preserved workflow rules, and shared admin token dependencies. Do not describe simulated outreach as a real external send.

- [ ] **Step 2: Run the focused and neighboring design tests**

```bash
node --test tests/admin-ui-tokens.test.mjs tests/initial-credit-checking-density.test.mjs tests/call-report-density.test.mjs tests/requirement-checklist-density.test.mjs
```

Expected: all tests PASS.

- [ ] **Step 3: Run the full available test suite**

Run: `node --test tests/*.test.mjs`

Expected: no new failures. Record any pre-existing failures by exact test name rather than hiding them.

- [ ] **Step 4: Run static verification**

```bash
npm run lint
npx tsc --noEmit
git diff --check
```

Expected: zero lint, type, or whitespace errors.

- [ ] **Step 5: Run a clean production build**

Stop active `next dev` processes, move the existing `.next` directory to a task-specific temporary directory, then run:

```bash
npm run build
```

Expected: exit code 0 and `/admin/applications/[id]/requirement-checklist` listed as a successful dynamic route.

- [ ] **Step 6: Restart one development server and check the route**

```bash
npm run dev
curl -sS -o /tmp/lms-v2-requirement-checklist.html -w '%{http_code}\n' \
  http://localhost:3000/admin/applications/current/requirement-checklist
```

Expected: exactly one dev server and HTTP 200.

- [ ] **Step 7: Perform the manual interaction checklist**

- Desktop: sticky nav, active state, all six jumps, expanded/collapsed document sections.
- Mobile: nav above content, no horizontal overflow, row actions and collateral controls wrap correctly.
- Documents: upload, view, mark reviewed, mark all reviewed, remarks, mark missing.
- Appraisal: add, duplicate rejection, collapse, remove, Not Applicable, restore.
- Outreach: drawer draft, channel switch, send history, close/reopen.
- Decisions: blocked Endorse, enabled Endorse, Sales Reject dialog, success state.

- [ ] **Step 8: Commit documentation and any final test-only corrections**

```bash
git add docs/090-account-solicitation-requirement-checklist.md tests/requirement-checklist-density.test.mjs
git commit -m "docs: document requirement checklist design system"
```

## Self-Review Result

- **Spec coverage:** Existing document, appraisal, outreach, AI, endorsement, rejection, and collapse behavior are explicitly preserved; all requested visual surfaces are assigned to Tasks 2-6.
- **Step scan:** Each production step has one checkable output, with test/verification/commit boundaries kept separate.
- **Type consistency:** Six section keys are identical across the test contract, page anchors, navigator items, active tracking, and jump handler.
- **Review Focus coverage:** Collapsed jumps are covered by Task 3; N/A and zero totals by Task 3; dynamic collateral by Task 6; responsive overflow by Tasks 2/5/6; terminal states by Tasks 6/7.
- **Proportion:** The plan specifies interfaces, exact visual values, behavioral invariants, and verification without transcribing component bodies.
