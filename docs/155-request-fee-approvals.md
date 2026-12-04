# Fee Approvals (Request → Fee Approvals)

> **Maintenance rule:** update this file whenever `fee-approvals-view.tsx`
> (the merged list), `ci-fee-approval-bundle-view.tsx`, or
> `appraisal-fee-approval-bundle-view.tsx` (the CI Fee detail page, and
> the now per-bundle Appraisal Fee detail page) change. Companion to
> `docs/100-credit-investigation.md` and
> `docs/140-request-credit-investigation-fee.md` (the request side — CI
> Fee's own `ciFeeStatus` data model and inline simulate page actions),
> `docs/170-request-appraiser.md` (where each Appraisal fee bundle is
> requested and submitted, and where the full
> `AppraisalReportBundle.feeApprovalStatus`/`feeNeeded` data model
> lives), `docs/210-request-payments.md` (once either fee is approved,
> the "record payment / mark as paid" action lives entirely on that
> page, not here — Appraisal's own payment is per-bundle too now),
> `docs/170-request-appraiser.md` (Appraisal Fee → Data model)
> (the design doc for the CI Fee-stays-flat / Appraisal-Fee-goes-per-bundle
> restructure), and `docs/225-admin-design-system.md` (the
> `StatusBadge`/`FactChip` header and `ConfirmDialog` approve/decline
> pattern both detail pages follow, per §10/§6).
>
> Supersedes `docs/150-request-credit-investigation-fee-approval.md` and
> `docs/190-request-appraisal-fee-approval.md`'s own list-page sections —
> both former list pages (`ci-fee-approval-view.tsx`,
> `appraisal-fee-approval-view.tsx`) were deleted and merged into this
> one. Those two docs still cover their own detail page in full; see
> them for the CI Fee / Appraisal Fee detail-page behavior this doc only
> summarizes.

> **Copy change (2026-10-28):** every user-visible "CI Fee" label now
> reads **"Credit Investigation Fee"** (card title, buttons, dialogs, the
> Fee Approvals and Payment type pills, page actions). Code identifiers
> (`ciFee*`, `CiFeeCard`, the `ci-fee` route kind) and this doc's
> shorthand are unchanged.

## What this is

**One merged list page**, `/admin/fee-approvals`
(`fee-approvals-view.tsx`) — replaces what used to be two separate list
pages under two separate nav entries ("Credit Investigation - Fee
Approval" and "Appraisal - Fee Approval"). One nav entry, **"Fee
Approvals"** (`approvalItems`, `config-nav-admin.tsx`), one table.

**CI Fee is still one flat row** (no bundle concept — `ciFeeStatus` lives
once per application). **Appraisal Fee is ONE ROW PER BUNDLE** (per
appraiser assignment), not one combined row — fee approval moved from a
single whole-application batch status down onto each
`AppraisalReportBundle` itself, so two bundles on the same application
can be at different approval states and are approved/declined
independently. See
`docs/170-request-appraiser.md` (Appraisal Fee → Data model).

Clicking the CI Fee row navigates to
`paths.admin.feeApprovalsDetail('ci-fee')`
(`ci-fee-approval-bundle-view.tsx`, unchanged); clicking an Appraisal Fee
row navigates to `paths.admin.feeApprovalsDetail('appraisal-fee',
bundleId)` (`appraisal-fee-approval-bundle-view.tsx`, now bundle-scoped —
it looks up ONE bundle by id instead of reading a single
whole-application batch status).

There is no role/permission system in this app (`AdminUser` has no role
field), so nothing mechanically gates who can open it — the earlier
per-screen "CI Head / Approver" / "Appraisal Fee Approver" eyebrow labels
were dropped on the merged page; the page title and subtitle alone frame
it.

## The list page

> **Table (2026-11-26):** the Admin table pattern like the Application List — a **filter bar**
> on top (`adminTableToolbarSx`): search (borrower, loan no., fee type, details, officer,
> status), **Status** (the statuses on screen) and **Type** (Credit Investigation / Appraisal
> Fee); the **Borrower** cell is `AdminTablePrimaryCell` (avatar, name → Applicant Profile,
> loan number → Application Profile); Amount right-aligned; nothing matching → "No fee
> requests match". The rows are one list (`FeeRow`: CI Fee, then each submitted Appraisal Fee
> bundle).

CI Fee's row is unchanged from before the merge. Appraisal Fee's rows are
**one per bundle whose own fee has actually been proposed and submitted**
(`feeNeeded === 'yes' && feeApprovalStatus !== 'not-submitted'`) — a
bundle with no fee, or whose fee hasn't been submitted yet, has nothing
to approve and gets no row:

| Column | CI Fee row | Appraisal Fee row (one per bundle) |
| --- | --- | --- |
| Applicant | name + "App No. …" | name + "App No. …" |
| Type | "CI Fee" pill | "Appraisal Fee" pill |
| Details | `ciFeeAmountDescription` (or "—") | `"{this bundle's appraisal no.} · {N properties} · {appraiser}"` |
| Requested By | `application.assignedOfficer` (or "—" if unassigned) | same |
| Amount | `fCurrency(ciFeeAmount)` | `fCurrency(bundle.feeAmount)` — this bundle's own fee, not a sum |
| Status | `CI_FEE_ROW_STATUS_COPY[ciFeeStatus]` | `APPRAISAL_FEE_ROW_STATUS_COPY[bundle.feeApprovalStatus]` |

Both status-copy maps are unchanged: `CI_FEE_ROW_STATUS_COPY`
(`not-requested`/`pending-approval`/`approved`/`not-applicable`) and
`APPRAISAL_FEE_ROW_STATUS_COPY` (`not-submitted`/`pending-approval`/
`approved`/`declined`) — "Type" is a plain-text pill, not a `StatusBadge`
tone, since it names a category, not a status.

**"Requested By" is the application's assigned officer, not a
per-fee-request field** — neither `CreditInvestigation` nor
`AppraisalReportBundle` tracks who submitted the fee request, so this
reuses `application.assignedOfficer`, the same source
`payment-detail-view.tsx` already uses. Every row on the page shows the
same value, since every fee belongs to the same single live application.

**CI Fee's row always renders, whenever a live application exists**
(`hasApplication`), regardless of `ciFeeStatus` — same convention
`application-list-view.tsx` uses for its own live row. The Appraisal Fee
rows appear/disappear per-bundle as each bundle's own fee is proposed and
submitted — there is no single "the row" to gate the way CI Fee's is; a
fresh session may show zero, one, or several Appraisal Fee rows depending
on how many bundles exist and have submitted fees. The only empty state
for the whole page is "no live application at all" (`!signUpData`),
showing "Nothing waiting on you yet" with a "Go to Application List"
button — CI Fee's row still always shows in that case once an
application exists, even if no Appraisal Fee row does yet.

## Modal only — no fee page from the list (2026-11-26, latest)

The list is the whole flow: **clicking a row opens the same modal as its button** — Review (For Approval → `ReviewFeeDialog`: Approve, or Decline with a reason) or Submit Payment (Pending Payment → `SubmitPaymentDialog`). The list no longer links to the fee detail pages (they still exist at their URLs) and the sample fee page was removed. **One row for the live application**: its first fee waiting on an action (CI Fee, then the Appraisal Fee bundles; the next shows once that one moves on). Sample rows carry **no "Sample" label**. The table **fits the card — no horizontal scroll** (no `minWidth`; fixed layout; Details takes the rest, long text ends in an ellipsis; the button column 184px — room for the 148px button plus the cell's 16px padding each side, so it never touches the table's edge).

## Annotation Fee (2026-12-03)

A third fee type, **Annotation Fee** (`fee-kinds.ts` holds the three names and type-pill tones), from
the Legal page (docs/220): **one row per annotation**, once submitted (For Approval) — **beside
the live application's first CI / Appraisal fee** — with the details "{REM | CM} · {titles}" and the
Total. Approve → Pending Payment → Submit Proof of Payment (the payment modal); Decline sends it back
to the Legal page with the reason. The Type filter has "Annotation Fee". **Edited while For Approval** (2026-12-03): the Legal
page can still edit a fee until it is approved — the row then shows "Edited <date time>" under the
status (hover lists the changes) and the Review dialog an **Edited** line (each change, from → to).
**Conflict guard:** Approve / Decline carry the revision the dialog showed; if the fee was edited in
between (even while the dialog is open — another tab's save syncs in), nothing is decided, the dialog
reloads the latest version under a warning ("This request was edited while you were reviewing it"),
and the approver decides again. `ReviewFeeDialog` takes an optional `notice`. Details in docs/220.

## Submit Payment (2026-11-26)

**Renamed 2026-12-03:** the button (on the row and on the fee page) and the modal's title now read
**Submit Proof of Payment** (was "Submit Payment" / "Submit payment", briefly "Payment Verification"
the same day); the row button is 192px (column 224px) to fit it. The flow, the statuses and the modal's fields are unchanged.

Statuses: **For Approval** → (approve / decline) **Pending Payment** → (Submit Payment) **For Verification** → (Verify Payment) **Paid**. Once a fee is approved (Pending Payment), **Submit Payment is a button on the fee's detail page** — under its "Approved…" line; it opens the Submit payment modal (`FeePaymentAction` → `SubmitPaymentDialog`; fields in `usePaymentFormFields`); and **the row ends with the button too** (2026-11-26): both row buttons alike — outlined navy, small, 136px min width, like the Report List's Present; **Review** on a For Approval row → `ReviewFeeDialog` (the request read-only — Type, Details, Amount, Requested by — Reason (required to decline), Decline / Approve; same actions as the fee page: CI approve sets `approved`, CI decline re-seeds a fresh request, Appraisal uses `approveAppraisalBundleFee` / `declineAppraisalBundleFee`), **Submit Payment** on a Pending Payment row → the Submit payment modal; sample rows act in page state (a declined sample leaves the list); after submitting, both show where the payment stands. The button opens **`SubmitPaymentDialog`** (`submit-payment-dialog.tsx`): title "Submit payment" (16/700 like the other admin dialogs), subtitle "{applicant} · {fee} · ₱{amount}", Upload Proof of Payment (optional — was "Proof of payment" until 2026-12-03; labelled above like the other fields; `AdminFileDropzone` "Choose the file — PDF, JPG or PNG"), **Payment method\*** (`PAYMENT_METHOD_OPTIONS`), **Payment date\***, Deposited to (optional, `DEPOSITED_TO_ROSTER`), **Reference no.\***, Remarks (optional) — label above each field (`AdminLabeledField`), two per row; Cancel / **Submit for verification** (disabled until the three required fields are in). It saves into the fee's `PaymentDetails` (`orNumber` = reference no., `orDate` = payment date) with `submittedAt` / `submittedBy` (the assigned officer). Status helper: `paymentStatus(payment)` / `PAYMENT_STATUS_COPY` in admin-context.

**This page holds For Approval and Pending Payment only** (2026-11-26, superseding a short-lived Verify Payment here): once a fee's payment is submitted it leaves this list for **Payment Verification** (`docs/210`), where it is verified; the detail page then just says "Payment submitted for verification … — in Payment Verification". Pending Payment is **grey** (neutral), apart from For Approval's amber. **Sample rows** (`sample-fees.ts` — the Application List's sample applicants, "Sample" badge): one For Approval, one Pending Payment; a sample row opens **its own fee page** (`/admin/fee-approvals/sample/{n}`, `paths.admin.feeApprovalsSample`, `sample-fee-detail-view.tsx`) laid out like the live approval pages — the header card (icon tile, applicant + Sample, App No. · email, status, the fact strip: Description / CI Fee Amount, or Properties / Appraisal Fee / Requested On), the "{Fee} Details" card (line item — applicant or TCT numbers + appraiser — description, amount, Total), then Approve / Decline — each opens its dialog like a live fee page (Approve? confirm; Reason for declining) — (For Approval) or Submit Payment → the modal (Pending Payment); all in page state, reload starts it over.

## Auto-seed on hydrate

- **CI Fee**: unchanged — if the session hydrates with no live
  application, load the shared sample dataset (guarded so it only fires
  once); then, whenever `ciFeeStatus` is `'not-requested'` or
  `'not-applicable'`, re-seed a fresh `'pending-approval'` request
  (₱3,500, "Field verification + report preparation fee"). Excludes
  `'approved'`.
- **Appraisal Fee**: if there are no `reportBundles` yet, create one from
  every still-unassigned, docs-complete `appraisalGroups` entry with a
  ready-made ₱5,000 fee decision (not yet submitted); then, whenever any
  bundle's own fee is `feeNeeded === 'yes'` and still `'not-submitted'`,
  submit that one bundle's fee for approval. Unlike the old batch-level
  version, this never needs to loop over every bundle re-submitting them
  together — each bundle submits independently, once, the first time it
  has a fee decision and hasn't been submitted yet.

The dev-only **"Simulate: Reset Appraisal Fees"** page action this list
used to register was removed — with fee approval now per-bundle and
potentially several bundles on screen at once, there's no single natural
target for a page-level reset button; the per-bundle detail page
(`appraisal-fee-approval-bundle-view.tsx`, via
`appraisal-appraiser-bundle-view.tsx`'s own simulate actions) is the
place to reset one specific bundle's fee flow.

## The detail pages

`ci-fee-approval-bundle-view.tsx` is unchanged except its back-link. See
`docs/150-request-credit-investigation-fee-approval.md` ("The detail
page" section) for its StatusBadge/FactChip header, fee breakdown, and
Approve/Decline flow.

`appraisal-fee-approval-bundle-view.tsx` now takes a `bundleId` prop and
looks up ONE bundle from `review.appraisal.reportBundles` — same
convention `appraisal-appraiser-bundle-view.tsx` already used for its own
per-bundle lookup. Everything it renders narrowed from "every bundle in
the request, in a loop, with a running total" to "this one bundle" —
simpler than before, not more complex. Approve/Decline call
`approveAppraisalBundleFee(bundleId)` /
`declineAppraisalBundleFee(bundleId, reason)`, applying only to this one
bundle; a sibling bundle on the same application is completely
unaffected by either action. See
`docs/190-request-appraisal-fee-approval.md` ("The detail page" section)
for the still-unchanged "View Appraisal Documents" button and header
card shape.

## Route shape

`paths.admin.feeApprovals` (`/admin/fee-approvals`) is the list.
`paths.admin.feeApprovalsDetail(kind, bundleId?)` is the detail route:
`'ci-fee'` resolves to `/admin/fee-approvals/ci-fee` (no id, same as
before); `'appraisal-fee'` now requires a real `bundleId` and resolves to
`/admin/fee-approvals/appraisal-fee/{bundleId}`. The underlying route is
an optional catch-all segment (`[kind]/[[...bundleId]]/page.tsx`) so both
shapes are served by one route tree — the page component reads
`params.bundleId?.[0]` and passes it to
`AppraisalFeeApprovalBundleView`, ignoring it entirely for `'ci-fee'`.
Replaces the four former path helpers `ciFeeApproval`,
`ciFeeApprovalBundle`, `appraisalFeeApproval`, `appraisalFeeApprovalBundle`
(all removed from `paths.ts`).

## Fabricated Claims — Real vs. Simulated

- **No real approver login** — `AdminUser` has no role field; the merged
  page shows no role-specific eyebrow label at all now.
- **Always one actionable CI Fee request** — the list page's auto-seed
  effect re-arms a `'pending-approval'` request whenever its status
  drifts off that (excluding `'approved'`).
- **Appraisal Fee bundles submit and settle independently** — there is no
  real underlying batch anymore; each bundle's approval, decline, and
  payment record are its own.
- **No request ID** — the `[kind]`/`bundleId` route segments are real
  discriminators, not opaque per-request IDs; at most one CI Fee row and
  a handful of Appraisal Fee rows (one per assigned bundle) exist per
  session.
- All state lives in `review.creditInvestigation` / `review.appraisal` in
  `localStorage`.

## Non-Goals / Open Items

- **No queue of multiple pending CI Fee requests** — one live
  application means at most one CI Fee row.
- **No separate approver persona/login** — the same officer can act on
  either fee type from this one page.
- **No real fee record here** — `ciFeeApprovedAt`/`ciFeePayment` and each
  Appraisal bundle's own approved-fee payment tracking live on
  `docs/210-request-payments.md`.
