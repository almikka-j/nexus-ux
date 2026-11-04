# Credit Approval Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add **Application → Credit Approval**: a listing (same as every other step) whose row opens the NEXUS Integrated Credit Approval Report page — auto-populated from the earlier steps, with the officer inputs and the final decision on the page itself.

**Architecture:** New review step `creditApproval` reusing `ApplicationListView` (`?step=creditApproval`) and a new route `/admin/applications/[id]/credit-approval`. A pure builder (`buildCreditApprovalReport`) derives every auto-populated value live from existing state (application, call report, CI, appraisal, financial evaluation, credit scoring); `AdminContext` stores only the editable fields in `review.creditApproval`. The page renders the PDF's sections I–VII as admin cards using the report standard (pill section header + `FieldTable`).

**Tech Stack:** Next.js 14 App Router, React 18, TypeScript, MUI 5, AdminContext/localStorage, `node --test`.

**Spec:** `NEXUS CREDIT APPROVAL REPORTS. _Vr 1..xlsx.pdf` (user-supplied, 2026-11-05) + decisions below.

## Global Constraints

- Decision is made **on the Credit Approval page itself**: `Approved | Approved with Conditions | Returned / Deferred | Declined` — no Report Approvals row.
- **Required Approval Authority** is a manual select (`SMT | CRECOM | EXECOM`) labeled "Pending approval matrix" — no invented thresholds (needs the official Credit/BOD approval matrix).
- "KYC" = our **Call Report**: header/summary fields not on the loan application come from `review.callReport` (`amlIsPep`, `loanFacility` / `proposedFacilityProduct`, `loanPurpose`, `proposalInterestRate`, `proposedLoanTermMonths`, `proposedLoanAmount`, `primaryRiskDrivers`, `reasonKeyCondition`).
- Fields with no source anywhere (**DOSRI, Loan Cycle**) are editable on this page.
- Loan Product / Sub-Loan Facility / Facility Type show the system's existing values (call report facility + `loanType`); the PDF's option lists are NOT hard-coded as new policy.
- Mode of Payments is fixed copy `Post Dated Check` (from the PDF).
- Never auto-submit/auto-decide: sample data only via the floating **Fill with Sample Data / Remove Sample Data** action.
- Use only `src/components/admin-ui` tokens/components; anything missing gets added there and reported to the user. No page widths in global.
- Docs: update only affected sections + maintenance header; add to `docs/240-tasks.md`.

## Review Focus

- Upstream step not done yet (e.g. no appraisal, no credit scoring snapshot): every auto row shows `—` + a "Not yet available" badge, never a crash or `NaN`.
- Decided report: once a decision is saved the inputs lock; changing it needs an explicit "Reopen".
- "Approved with Conditions" / "Returned" / "Declined" require remarks before saving.
- Sample fill on a decided report must not overwrite the decision.
- Old localStorage without `creditApproval` hydrates to the blank draft.

---

### Task 1: Global — `AdminNumberedSectionHeader` (G21)

**Files:** Modify `src/components/admin-ui/admin-cards.tsx`, `src/components/admin-ui/index.ts`, `tests/admin-cards.test.mjs`, `docs/225-admin-design-system.md`.

**Produces:** `AdminNumberedSectionHeader({ index?: string; title: string })` — the navy pill header the 5 local `NumberedSectionHeader` copies already draw (copy styling from `call-report/call-report-result-modal.tsx:54`).

- [ ] Test: renders `"I. CREDIT FACILITY SUMMARY"`-style label from `index` + `title`. Run `node --test tests/admin-cards.test.mjs` → FAIL, implement, → PASS.
- [ ] Doc G21 in 225 (component inventory + change history). Migrating the 5 local copies is a follow-up, not this plan.
- [ ] Commit `feat: add shared numbered section header`.

### Task 2: Step, route and navigation

**Files:** `src/auth/admin-context.tsx` (`ReviewStep`), `src/components/admin-ui/admin-tokens.ts` (`STEP_TONE`), `src/routes/paths.ts`, `src/layouts/admin/config-nav-admin.tsx`, `src/sections/admin/application-list-view.tsx` (`STEP_ORDER`, `STEP_LABELS`, `STEP_TO_PATH`), `src/app/admin/applications/[id]/credit-approval/page.tsx`, tests for nav + list.

**Produces:** `ReviewStep` gains `'creditApproval'`; `paths.admin.creditApproval(id)` → `/admin/applications/${id}/credit-approval`; nav item `{ title: 'Credit Approval', step: 'creditApproval', path: paths.admin.applicationsByStep('creditApproval') }` after Credit Scoring; `getAdminReviewStep` regex includes `credit-approval`.

- [ ] Tests: nav lists Credit Approval after Credit Scoring; `getAdminReviewStep('/admin/applications/x/credit-approval', null) === 'creditApproval'`; list live row on `?step=creditApproval` routes to `creditApproval(id)`. FAIL → implement → PASS.
- [ ] Page file renders `CreditApprovalView` (stub until Task 4), metadata `Credit Approval | HHC LMS Admin`.
- [ ] Commit `feat: add credit approval step and route`.

### Task 3: State and report builder

**Files:** Create `src/sections/admin/credit-approval/credit-approval-types.ts`, `credit-approval-state.ts`, `credit-approval-report.ts`, `sample-credit-approval.ts`; modify `src/auth/admin-context.tsx`; test `tests/credit-approval-state.test.mjs`.

**Produces:**
- `ComplianceStatus = '' | 'compliant' | 'deviation' | 'pending-verification'`; `RiskClassification = '' | 'standard' | 'elevated' | 'high-endorsable' | 'unacceptable'`; `ApprovalAuthority = '' | 'smt' | 'crecom' | 'execom'`; `CreditApprovalDecision = '' | 'approved' | 'approved-with-conditions' | 'returned' | 'declined'`.
- `CreditApprovalDraft = { dosri: '' | 'yes' | 'no'; loanCycle: string; creditStrengths: string; racCompliance, productPolicyCompliance, regulatoryCompliance: ComplianceStatus; policyDeviationReference: string; riskClassification: RiskClassification; classificationBasis: string; creditConditions: string; legalDocuments: string; otherPreReleaseConditions: string; aoJustification: string; approvalAuthority: ApprovalAuthority; decision: CreditApprovalDecision; decisionRemarks: string; decidedAt: string | null; decidedBy: string | null }`.
- `createInitialCreditApproval()`, `hydrateCreditApproval(value)`, `decideCreditApprovalDraft(draft, decision, remarks, decidedBy, decidedAt)` (rejects missing remarks for non-`approved`), `reopenCreditApprovalDraft(draft)`, `isCreditApprovalLocked(draft)`.
- `buildCreditApprovalReport({ signUpData, application, review }): CreditApprovalReport` — header facts, Section I particulars, Section II six step rows `{ source, covers, status: 'complete' | 'in-progress' | 'not-started', summary }`, Section III indicators (DSCR via `computeDscr`, appraised value + LTV from submitted appraisal / credit scoring `actualLtv`, payment history from CI/credit checking, overall risk from credit scoring residual risk), Section IV auto parts (recommended amount/rate/term, risks/mitigants from credit scoring `keyConditionsMitigants` + call report `primaryRiskDrivers`/`reasonKeyCondition`). Missing source → `null`.
- Context: `setCreditApproval(partial)`, `decideCreditApproval(decision, remarks)`, `reopenCreditApproval()`, `fillCreditApprovalSample()`, `clearCreditApprovalSample()`.

- [ ] Tests (Review Focus 1, 3, 5): blank review → every auto value `null`, no throw; hydration of `{}`; decide without remarks for `declined` is a no-op; `approved` sets `decidedAt/decidedBy`; locked after decision; reopen clears decision only; sample fill never sets `decision`. FAIL → implement → PASS.
- [ ] Commit `feat: add credit approval state and report builder`.

### Task 4: Credit Approval page

**Files:** Create `src/sections/admin/credit-approval/credit-approval-view.tsx` (+ small section components in the same folder if the view passes ~400 lines); test `tests/credit-approval-view.test.mjs`.

**Consumes:** Task 1 header, Task 3 builder/context. Layout: `Container maxWidth="lg"` + `adminPageSx`, `ApplicationReviewHeader`, `Stack spacing={ADMIN_CARD_STACK_SPACING}` of `adminCardSx` cards:

| Card | Content |
|---|---|
| Header | `AdminFactChipRow`: Application No. (`getLoanNumber`), Loan Product, Sub-Loan Facility, Facility Type, Loan Cycle, Date; `FieldTable`: Account/Business Name, Address, Contact No., Nature of Work, DOSRI (Yes/No select), PEP (call report) |
| I. Credit Facility Summary | `FieldTable` Particulars → NEXUS Assessment (6 rows) |
| II. Consolidated Credit Assessment | 6 rows: source, what it covers, `StatusBadge` + summary, link to that step's page |
| III. Key Credit Indicators | `FieldTable` Indicator / Result / Policy note (5 rows) |
| IV. Credit Risk & Policy Review | Loan amount / rate / term chips; Strengths (text); Risks + Mitigants (auto); RAC / Product & Credit Policy / Regulatory AML-KYC as `AdminSegmentedControl` (Compliant · Deviation · Pending Verification); Deviation reference; Risk Classification (4 options) + basis |
| V. Other Terms & Conditions | Credit Conditions, Legal Documents, Other Pre-Release Conditions (text) |
| VI. Account Officer Recommendation | Justification (text) |
| VII. Final Credit Approval | Approval Authority (SMT/CRECOM/EXECOM, "Pending approval matrix" hint), Decision as `AdminSegmentedControl` (4 options) + remarks field inside an `AdminDecisionCard` whose primary button is **Save Decision** (resolved state shows decision, by, date + **Reopen**), `AdminSignOff` (Recommended by: Account Officer · Reviewed by: AMD Head · Endorsed by: Credit Head) |

Floating action via `useRegisterPageActions`: Fill with Sample Data / Remove Sample Data (same rule as Credit Scoring).

- [ ] Tests: section headers I–VII in order; missing upstream shows `—`; a compliance segmented change calls `setCreditApproval`; decision with empty remarks for Declined is disabled; decided state locks inputs and shows Reopen; floating action label toggles. FAIL → implement → PASS.
- [ ] `npx tsc --noEmit`, `npm run lint`, full `node --test tests/`, build in scratch worktree.
- [ ] Commit `feat: add credit approval report page`.

### Task 5: Sample listing rows + docs

**Files:** `src/sections/admin/sample-applications.ts` (one or two samples on `creditApproval`), new `docs/175-credit-approval.md`, `docs/230-project-overview.md` (admin flow + "where to look"), `docs/225` change history, `docs/240-tasks.md`.

- [ ] Test: `?step=creditApproval` shows live row first + samples.
- [ ] Commit `docs: document credit approval`.

---

**Flagged (needs business owner, not built):** official approval-authority matrix (SMT/CRECOM/EXECOM thresholds); "Standards requirements for each Loan Product" content; mapping the PDF's Loan Product / Sub-Loan Facility / Facility Type lists to the system's call-report facility types; whether this decision should later gate loan release (BOD/Credit Committee governance).
