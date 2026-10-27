# Credit Scoring and For-Approval Queue — Design

**Date:** 2026-10-27  
**Status:** Draft, pending user approval  
**Reference:** `screencapture-nexus-api-staging-pgfinance-ph-acp-credit-scoring-scorecard-page-2026-10-27-16_18_01.png`  
**Existing patterns:** `ApplicationListView`, `ApplicationReviewHeader`, `ApplicationDetailsCard`, Credit Investigation report preview, and the Request approval queues.

## Intent

Add Credit Scoring as the next visible application stage after Financial
Evaluation. An officer opens an application from a dedicated Credit Scoring
queue, completes the reference scorecard, reviews an automatically calculated
risk result, previews the read-only report, saves it, and submits it to a
dedicated Credit Scoring Approvals queue.

For this phase, **For Approval is the workflow endpoint**. The approvals queue
and read-only submitted detail are included, but Approve, Decline, return for
revision, and any next application stage are deliberately deferred.

## Goals

1. Add **Credit Scoring** to the Application menu and show applications at that
   stage in the established application-list table.
2. Replace the existing Credit Scoring “coming soon” page with an editable,
   persisted scorecard matching the supplied reference's content and scoring
   behavior.
3. Reuse the system's application header/details card and admin visual tokens.
4. Automatically compute criterion scores, factor scores, normalized total,
   preliminary grade, overlay result, and suggested final outcome.
5. Allow the officer to override **Residual Risk Rating**, **Final Credit
   Classification**, and **Credit Recommendation**.
6. Add a read-only Credit Scoring preview at the bottom of the page.
7. Add a dedicated **Credit Scoring Approvals** menu/queue whose row opens the
   submitted scorecard read-only.
8. Keep the long form compact and scannable without hiding its scoring basis.

## Non-goals

- No Approve or Decline actions in this phase.
- No downstream stage after approval.
- No backend/API, real multi-user roles, notifications, PDF export, or remote
  persistence; this prototype continues using `AdminContext` + `localStorage`.
- No redesign of Financial Evaluation, Appraisal, Credit Investigation, or the
  existing Report Approvals queue.
- No change to the user's other application records; the shared live/sample
  application convention remains.

## Workflow

1. Financial Evaluation's existing **Endorse to Credit Scoring** action opens
   the Credit Scoring page.
2. The Application menu has a **Credit Scoring** child. Its queue uses the
   existing `ApplicationListView` filtered by a new `creditScoring` review step.
3. Selecting the live row opens
   `/admin/applications/[id]/credit-scoring`.
4. The officer edits the scorecard. State persists as a draft through the same
   local-storage context used by the rest of the prototype.
5. **Preview Credit Scoring** opens a read-only report generated from the exact
   saved/current state. The preview component is also reused by the approval
   detail page so the two views cannot drift.
6. **Save All** explicitly confirms the current persisted draft and shows saved
   feedback; field edits already persist through context, matching existing
   prototype behavior.
7. **Set for Approval** changes the status from `not-submitted` to
   `pending-approval`, stamps the submission date, and locks the officer form
   read-only. The page shows a “Submitted for approval” state.
8. The Request menu has a standalone **Credit Scoring Approvals** item. Its
   queue lists the application with status **For Approval**. The row opens a
   read-only approval-detail page containing the same scorecard preview and no
   decision actions.

## Navigation and routing

### Application menu

Add `Credit Scoring` after `Financial Evaluation` in `applicationItems`:

- label: `Credit Scoring`
- step: `creditScoring`
- list URL: `/admin/credit-checking?step=creditScoring`
- detail URL: `/admin/applications/[id]/credit-scoring`

Extend `ReviewStep`, `STEP_ORDER`, `STEP_LABELS`, `STEP_TO_PATH`, step tones,
active-nav route parsing, and step timestamps with `creditScoring`.

### Request menu

Add a separate item after `Report Approvals`:

- label: `Credit Scoring Approvals`
- list URL: `/admin/credit-scoring-approvals`
- detail URL: `/admin/credit-scoring-approvals/current`

The fixed `current` segment follows other single-live-application prototype
approval routes; there is no backend ID yet.

## Page layout and compact interaction design

The editable page uses `Container maxWidth="lg"`, `ApplicationReviewHeader`,
and a collapsible `ApplicationDetailsCard` at the top. Beneath it, use five
numbered cards matching the reference:

1. Application Profile
2. Mandatory Red Flag / Hard-Stop Screening
3. Objective 100-Point Score Summary
4. Risk / Policy Overlay
5. Residual Risk & Final Classification

Space-saving rules:

- Application Details starts collapsed and keeps the existing fact-chip
  summary visible.
- Application Profile is a compact responsive 3-column grid on desktop,
  2-column on tablet, and 1-column on mobile.
- Red flags and overlays render as dense rows: question, compact segmented
  choice, and one-line evidence/mitigant field. On mobile they stack.
- The seven scoring factors use collapsible headers with weight, completion,
  factor score, and status. Open one factor at a time by default; changing the
  active factor does not lose values.
- Criterion help/calibration copy uses smaller secondary text directly below
  the criterion label. Evidence basis stays visible beside the input on
  desktop and below it on mobile.
- A compact sticky summary strip within the scorecard shows Total Score,
  Preliminary Risk Grade, Aggregate Exposure, and Actual LTV while scrolling.
  It becomes a normal non-sticky block on small screens.
- Reuse `adminCardSx`, `StatusBadge`, existing navy/green/warning/error tones,
  10–12px control radii, and the established 13–14px admin form typography.
- Avoid the reference screenshot's dark theme; match this LMS's existing light
  admin pages.

At the bottom, place a small preview card with explanatory text and a
**Preview Credit Scoring** outlined button. It opens a `maxWidth="lg"` dialog
containing the read-only report. A final action bar below it contains saved
state, **Save All**, and **Set for Approval**.

## Scorecard content

### A. Application Profile

Fields from the reference:

- Product
- Account type
- Income source
- Collateral type
- DSCR basis
- Requested amount (PHP)
- Existing PGFC exposure (PHP)
- Relationship months
- Evaluation date
- Borrower / account name

Prefill every value that is derivable from Registration/Admin state. Prefilled
values remain editable in the scorecard. A changed value is visually marked
with a subtle **Changed** badge and both original/current values are retained
for the preview. Do not write scorecard overrides back into the original
application, Financial Evaluation, Call Report, or Appraisal state.

Supported select values for this phase are deliberately limited to the
products and concepts already present in this repository:

- Product: `Personal`, `Business`.
- Account type: `New`, `Existing`.
- Income source: `Employment / Salary`, `Business`, `Professional /
  Self-employed`, `Rental`, `Remittance`, `Pension`, `Other`.
- Collateral type: `None / Unsecured`, `Real Estate`, `Chattel / Vehicle`,
  `Machineries / Equipment`, `Mixed`.
- DSCR basis: `Bank-based`, `Reconstructed`.

Prefill is a **one-time draft seed**, not a live binding. Later upstream edits
do not silently overwrite scorecard changes; **Reload from source** is an
explicit action with confirmation. The seed builder uses these sources where
they contain an unambiguous value:

| Scorecard input | Existing source |
|---|---|
| Product, borrower name | Registration application/sign-up state |
| Income source | `financialInfo.employmentStatus`, mapped to the supported enum |
| Collateral type | `financialInfo.hasCollateral` plus appraisal-group kinds |
| Requested amount | Call Report proposed amount when present, otherwise desired loan amount |
| Existing exposure | Sum of PGFC exposure rows / in-house loan balances |
| Credit Bureau and CMAP | Existing Initial Credit Checking result and bureau rows |
| Existing PGFC conduct | PGFC exposure/payment-history rows when available |
| Trade, residence, business verification and reputation | Credit Investigation report fields when the stored answer is unambiguous |
| DSCR and financial figures | Existing financial-summary calculation helpers over Financial Evaluation state |
| Verified-bank status and cash-flow trend | Bank Statement and Cash Flow state |
| Collateral value and appraisal assessments | Approved Appraisal report/bundle state |

Relationship months, account type, and any criterion without a trustworthy
source remain editable blanks/defaults rather than being fabricated. Derived
financial values are copied into the draft and may then be edited.

The adapter deliberately maps only these deterministic detailed-source cases;
all other source shapes stay blank for officer input:

- Credit Bureau = `Pending / not verified` until all required bureau reports
  exist; `Adverse` when the stored bureau finding is negative or the shared
  Initial Credit Checking result finds an adverse record; otherwise `Clean`.
- CMAP = `Pending` while its report is missing; `Active / pending` when any
  CMAP case is not `No record found`; otherwise `Clear`.
- Existing PGFC conduct = new-borrower scoring when Account Type is New. For
  Existing, prefill `0 DPD` only when every PGFC row is explicitly current/no
  existing exposure; because the repo stores no numeric DPD, any other payment
  status leaves max DPD blank rather than guessing.
- Verified bank statements = `Verified latest 6 months` only when an uploaded
  statement's inclusive month range covers at least six months; `Partial` when
  at least one uploaded statement covers less; blank when none is uploaded.
- Current Ratio, Debt-to-Equity, current/prior Net Income, Current Net Worth,
  and DSCR use `financial-summary-calcs.ts`. Current = latest populated actual
  period, prior = the immediately preceding populated actual period. DSCR uses
  the selected Bank-based/Reconstructed basis; if that exact result cannot be
  produced, it remains blank.
- Appraised value sums the active submitted appraisal reports' appraised
  values across Real Estate, Chattel, and Machineries. No value is taken from
  an unsubmitted report. Saleability, Marketability, Ownership,
  Transferability, and Independent Valuation remain blank unless the upstream
  report stores an exact structured equivalent; narrative text is never
  classified by keywords.
- Trade Checking, Residence Verification, Business Verification, Borrower
  Reputation, cash-flow trend, income stability, operating history, and
  customer/supplier concentration remain blank unless their upstream state is
  already a matching structured enum/number. Rich text is never interpreted
  as a score.

### B. Mandatory Red Flag / Hard-Stop Screening

Each row stores `result: 'no' | 'yes' | 'pending'` and `comments: string`:

1. AML/CFT, sanctions, prohibited-party, or unverifiable beneficial owner /
   identity concern
2. Confirmed/suspected fraud, forged documents, or deliberate material
   misrepresentation
3. No credible and verifiable source of repayment (except expressly approved
   collateral-only product)
4. Unlawful/prohibited loan purpose, illegal repayment source, or property
   outside commerce
5. Collateral cannot be legally mortgaged / materially disputed / unsaleable
   where security is required
6. Material identity conflict or differing signatures unresolved after
   standard verification
7. Borrower / contracting party lacks legal capacity or authority
8. Final conviction for a crime involving moral turpitude
9. Title / tax declaration refers to a different property or cannot be
   verified by public record
10. Expected negative profitability under performing or default/ROPA scenario
11. Non-curable legal, DOSRI/RPT, SBL, or regulatory breach
12. Other non-mitigable Red Flag under Legal Pre-Screening / applicable RAC

The section status is `CLEAR` only when every row is `no`; any `yes` produces
`HARD STOP`; any `pending` with no `yes` produces `HOLD / VERIFY`. A hard stop
forces the automatic recommendation to Decline and cannot be neutralized by a
numeric score, although the three final outcome fields remain manually
editable as explicitly requested.

### C. Objective 100-Point Score Summary

The scoring engine is a pure module driven by a criterion-definition table so
weights, options, applicability, evidence labels, and thresholds live in one
place and are shared by editor, preview, and tests.

#### 1. Character & Credit Behavior — weight 20

- Credit Bureau, max 7: clean 7; minor cured/explained 4; adverse/pending 0.
- CMAP / case checking, max 3: clear 3; active/pending 0. Fraud/estafa/major
  criminal is also a potential hard stop.
- Existing PGFC conduct — max DPD in last 12 months, max 4: new borrower 2;
  existing 0 DPD 4; 1–7 DPD 3; 8–30 DPD 2; over 30 DPD 0.
- Trade checking, max 2: positive 2; mixed 1; negative/pending 0.
- Residence verification, max 1: positive 1; negative/pending 0.
- Business verification, max 1: positive 1; negative/pending 0.
- Borrower reputation, max 2: no material adverse 2; minor contextual 1;
  material/pending 0.

#### 2. Capacity / Repayment Ability — weight 30

Non-salary capacity set:

- DSCR, max 15: at least 2.00x = 15; 1.50–1.99x = 12; 1.25–1.49x = 9;
  1.00–1.24x = 6; below 1.00x = 0.
- Verified bank statements, max 5: latest 6 months verified 5; partial 2;
  incomplete/not verified 0.
- Six-month cash-flow / income trend, max 5: at least 0% = 5; 0% to -10%
  = 3; below -10% = 1.
- Income stability / source verification, max 5: stable/fully verified 5;
  moderate 3; volatile 1; not verified 0.

Salary capacity set (used only when the selected product/configuration marks
the salary criteria applicable):

- Salary loan amortization / net income, max 15: at most 20% = 15; at most
  25% = 12; at most 30% = 9; over 30% = 0.
- Salary loan total payroll deductions / basic salary, max 10: at most 35%
  = 10; at most 40% = 8; at most 50% = 5; over 50% = 0.
- Employment tenure, max 5: at least 3 years = 5; at least 2 = 4; at least
  1 = 3; below 1 = 0.

Only one capacity set contributes to the factor. Non-applicable rows remain
visible with an `N/A — not counted for this product` status.

The current product applicability matrix is:

| Product | Character | Capacity | Capital | Collateral | Business | Relationship | RAC |
|---|---|---|---|---|---|---|---|
| Personal | Trade checking and Business verification are N/A; other rows apply | Non-salary/DSCR set | N/A | Applies | N/A | Applies | Applies |
| Business | All rows apply | Non-salary/DSCR set | Applies | Applies | Applies | Applies | Applies |

The Salary capacity set remains visible to match the reference but is N/A for
both current products. It is configuration-ready for a future Salary product;
this phase does not add that product or route.

#### 3. Capital & Financial Condition — weight 15

- Current Ratio, max 5: at least 2.00 = 5; at least 1.50 = 4; at least 1.00
  = 3; at least 0.80 = 1; below 0.80 = 0.
- Debt-to-Equity Ratio, max 5: at most 1.00 = 5; at most 2.00 = 4; at most
  3.00 = 3; at most 4.00 = 1; over 4.00 = 0.
- Current-period Net Income, Prior-period Net Income, and Current Net Worth
  are zero-weight supporting inputs.
- Profitability / Net Worth, max 5, computed: positive NI + positive trend +
  positive net worth = 5; positive NI but down versus prior = 4; positive
  current NI with no positive prior = 3; loss but positive net worth = 1;
  non-positive net worth = 0.

#### 4. Collateral / Security — weight 15

- Appraised / eligible collateral value is a zero-weight supporting input.
- Actual LTV, max 8, computed as aggregate exposure / eligible collateral:
  at most 70% = 8; at most 80% = 7; at most 90% = 5; at most 100% = 3;
  over 100% = 0.
- Saleability, max 2: positive 2; limited 1; negative/pending 0.
- Marketability, max 2: positive 2; limited 1; negative/pending 0.
- Ownership / enforceability, max 1: clean/valid 1; curable 0.5;
  disputed/unenforceable/pending 0.
- Transferability, max 1: yes 1; conditional 0.5; no/pending 0.
- Independent valuation compliance, max 1: completed/compliant 1; otherwise 0.

#### 5. Business / Industry / Stability — weight 10

- Operating history, max 4: at least 5 years = 4; at least 3 = 3; at least
  2 = 2; at least 1 = 1; below 1 = 0.
- Revenue / income year-over-year change, max 3: at least 0% = 3; down up to
  10% = 2; down up to 20% = 1; worse = 0.
- Largest customer or supplier concentration, max 3: at most 25% = 3; at
  most 40% = 2; at most 60% = 1; over 60% = 0.

#### 6. Relationship / Account Conduct — weight 5

Computed from account type, relationship months, and maximum DPD:

- New borrower = 3 (neutral).
- Existing, at least 24 months and 0 DPD = 5.
- Existing, at least 12 months and at most 30 DPD = 4.
- Existing, below 12 months and at most 30 DPD = 3.
- Over 30–90 DPD = 2.
- Over 90 DPD = 0.

#### 7. RAC & Policy Compliance — weight 5

Supporting inputs have zero weight: administrative/curable exception count,
bounded RAC exception count, and material policy deviation count.

Computed score: no exceptions = 5; administrative/curable only = 4; one
bounded RAC exception = 3; two or more bounded exceptions or any material
policy deviation = 0.

#### Applicability and normalization

- Criteria that do not apply to the selected product remain visible and are
  marked N/A.
- N/A rows inside an otherwise applicable factor are removed from that
  factor's raw maximum, then the earned raw score is proportionally rescaled
  back to the factor's fixed weight. Example: Personal Character has 17
  applicable raw points because Trade Checking (2) and Business Verification
  (1) are N/A; earning all 17 still earns the factor's full 20 points.
- An entire non-applicable factor is removed from the denominator.
- Total Credit Score = `(earned applicable points / maximum applicable
  points) * 100`, rounded to two decimals. This reproduces the reference's
  13.33 result when 10 earned points are normalized over 75 applicable
  points.
- Missing applicable inputs score zero and mark their criterion/factor
  `Missing` or `Incomplete`; hold/verify inputs score zero and keep their
  explicit warning state.
- Aggregate exposure = Requested Amount + Existing PGFC Exposure.

The reference explicitly exposes `0–49.99 = Unacceptable` for the suggested
final classification and shows that score band as `Very High / Presumptive
Decline`. Other bands must live in one exported threshold table, not be spread
through JSX. Because the screenshot does not display their cutoffs, the first
implementation will use these transparent product defaults (a documented
design call, easy to replace when PG Finance supplies its official matrix):

| Score | Preliminary grade | Suggested classification | Suggested recommendation |
|---|---|---|---|
| 80.00–100 | Low | Acceptable | Approve |
| 70.00–79.99 | Moderate | Acceptable with Conditions | Approve with Conditions |
| 60.00–69.99 | High | High-Risk Endorsable | Endorse |
| 50.00–59.99 | Very High | High-Risk Endorsable | Endorse |
| 0–49.99 | Very High / Presumptive Decline | Unacceptable | Decline |

Hard stops and material overlays take precedence over this table for the
automatic suggestion.

Numeric grade maps to Residual Risk as follows before overlays: Low → Low,
Moderate → Moderate, High → Elevated, and either Very High band → High.

### D. Risk / Policy Overlay

Each row stores `answer: boolean` and `details: string`:

1. Material RAC exception
2. Material policy deviation
3. Capacity below applicable product minimum
4. Material adverse credit bureau / account finding
5. Material collateral weakness / LTV exception
6. Significant borrower / group / industry concentration
7. Related-party / DOSRI / SBL concern
8. Special or unusual repayment structure
9. Prior default / restructuring / cured serious delinquency
10. Material legal / documentation issue
11. Strategic / precedent-setting transaction
12. Unresolved Yellow Flag from Legal Pre-Screening

Any `yes` is counted and displayed in the section header. Material overlays
raise the suggested result using this deterministic precedence:

1. Any hard-stop `yes` always suggests `High` residual risk,
   `Unacceptable`, and `Decline`.
2. Otherwise, start from the numeric score-band result.
3. If any overlay is `yes`, promote residual risk to at least `Elevated`,
   classification to at least `High-Risk Endorsable`, and recommendation to
   at least `Endorse`. Never reduce the severity of a worse numeric result.
4. If three or more overlays are `yes`, promote residual risk to `High`; the
   classification/recommendation remain the worse of this overlay floor and
   the numeric result.

Severity order is Low < Moderate < Elevated < High; Acceptable < Acceptable
with Conditions < High-Risk Endorsable < Unacceptable; Approve < Approve with
Conditions < Endorse < Decline. The pure scoring module owns this precedence
and tests every rule.

### E. Residual Risk & Final Classification

Fields:

- Residual risk rating
- Final credit classification
- Credit recommendation
- Risk-based pricing (% p.a.)
- Risk-adjusted profitability
- Policy / RAC exception
- High-risk watchlist required?
- Key approval conditions / mitigants
- Credit officer attestation checkbox

Allowed values:

- Residual risk: `Low`, `Moderate`, `Elevated`, `High`.
- Final classification: `Acceptable`, `Acceptable with Conditions`,
  `High-Risk Endorsable`, `Unacceptable`.
- Credit recommendation: `Approve`, `Approve with Conditions`, `Endorse`,
  `Decline`.
- Risk-adjusted profitability: `Positive`, `Marginal`, `Negative`,
  `Not assessed`.
- Policy / RAC exception: `None`, `Administrative / Curable`,
  `Bounded RAC Exception`, `Material Policy Deviation`.
- High-risk watchlist required: `No`, `Yes`.

Residual Risk Rating, Final Credit Classification, and Credit Recommendation
are initialized/recommended by the scoring engine. The officer may change any
of the three. Store the suggested value separately from the selected value;
show an **Override** badge when they differ, and disclose both in preview and
the approval detail. Recalculation updates a field only while it has not been
manually overridden. A **Use suggested value** action clears that field's
override.

The recommended approval lane shown by the reference is advisory copy derived
from the selected recommendation: Approve = `Standard credit approval`;
Approve with Conditions = `CRECOM endorsement`; Endorse = `CRECOM endorsement
+ EXECOM approval`; Decline = `No approval lane — decline recommended`. It is
displayed in the form and preview but does not create another workflow in this
phase.

Every score criterion also stores an editable `evidenceBasis: string`.
Upstream-prefilled criteria receive a source label such as `Initial Credit
Checking`, `Financial Evaluation`, or `Approved Appraisal`; the officer may
replace or expand it. Evidence is included in the submitted snapshot.

## Submission rules

**Set for Approval** requires:

- all 12 red-flag questions resolved (none left `pending`),
- the three final outcome selections populated,
- credit officer attestation checked.

Missing objective-scoring evidence does not block submission; it remains
clearly flagged as Missing/Incomplete and contributes zero, matching the
reference's ability to show a scored result with incomplete factors. On
submission, persist `submittedAt` and a snapshot of the computed result. The
officer form becomes read-only while `pending-approval` so the approval queue
cannot display a moving target.

## State model

Add `creditScoring` to `ApplicationReview`:

```ts
type CreditScoringApprovalStatus = 'not-submitted' | 'pending-approval';

type CreditScoring = {
  profile: CreditScoringProfile;
  profileOriginal: CreditScoringProfile;
  redFlags: CreditScoringRedFlagAnswer[];
  criteria: CreditScoringCriterionValues;
  overlays: CreditScoringOverlayAnswer[];
  finalAssessment: CreditScoringFinalAssessment;
  approvalStatus: CreditScoringApprovalStatus;
  submittedAt: string | null;
  submittedSnapshot: CreditScoringReportSnapshot | null;
};
```

The context exposes focused setters (`setCreditScoringProfile`,
`setCreditScoringRedFlag`, `setCreditScoringCriterion`,
`setCreditScoringOverlay`, `setCreditScoringFinalAssessment`) plus
`fillCreditScoringSample`, `clearCreditScoringSample`, and
`submitCreditScoringForApproval`. Hydration merges every nested branch with
its initial value so older `localStorage` sessions do not lose newly added
fields.

## Preview and approval detail

Create one pure read-only `CreditScoringReport` component. It renders:

- applicant/application identity and changed profile fields,
- red-flag summary and evidence,
- all seven factors with applicability, earned/max scores, and bases,
- total/preliminary grade/exposure/LTV summary,
- overlays and mitigants,
- suggested versus selected final outcomes,
- other final-classification fields and attestation,
- submitted timestamp when rendering a submitted snapshot.

The officer's preview uses current draft state. The approval detail uses only
`submittedSnapshot`.

The approval queue contains **only** records whose status is
`pending-approval`; an unsubmitted draft is not an approval request and does
not appear. Its row includes Applicant, Application No., Submitted On, Total
Score, Final Classification, Recommendation, and Status. The queue shows the
normal empty state when nothing has been submitted, and it never auto-submits
or fabricates a request while seeding sample data.

The Credit Scoring application queue itself keeps `ApplicationListView`'s
existing prototype convention: the live application is synthesized on every
review-step list and remains inspectable even before formal endorsement. This
phase does not introduce a new global current-stage state solely for this one
queue. The editable page still enforces the submission gate described above.

## Validation, accessibility, and responsive behavior

- Numeric fields accept finite non-negative values unless the criterion
  explicitly permits a negative percentage (cash-flow/YoY change).
- Empty is distinct from numeric zero.
- Currency and percentages format for display but remain numeric in scoring.
- Radio/segmented groups have programmatic labels; status is expressed with
  text as well as color.
- Collapsible factor headers are keyboard-operable and expose expanded state.
- The score table does not require horizontal scrolling on phone widths;
  criterion rows stack into labeled blocks.
- Submission errors focus/scroll to the first invalid section and show a
  compact section-level message.

## Sample data

The page-actions menu follows Financial Evaluation and other admin forms:
**Fill with Sample Data** populates a deterministic, internally consistent
scorecard but never submits it; **Remove Sample Data** restores a blank draft.
The sample exercises applicable and N/A factors, computed values, at least one
overlay, and a manual final-outcome override so those visual states can be
verified.

## Testing strategy

- Unit tests for every numeric boundary and option score in all seven factors.
- Unit tests for applicability, denominator normalization, missing vs zero,
  aggregate exposure, LTV, profitability, relationship, and RAC calculations.
- Unit tests for hard-stop/overlay precedence and manual-override preservation.
- State tests for old-session hydration, draft persistence, submission gates,
  immutable snapshot creation, and read-only pending state.
- Source/structure tests following the repo's current `node:test` convention
  for menu entries, routes, list mapping, and shared preview reuse.
- `npm run build` as the integration/type check.

## Deferred decisions for the approval phase

The following are intentionally not designed now:

- who is authorized to approve,
- approve/decline controls and confirmation dialogs,
- decline reason and correction/resubmission behavior,
- approval identity/timestamps,
- post-approval application status or next stage.

Adding those later must extend the status model and queue detail without
changing the submitted snapshot produced by this phase.

