# Reviews and Approval (Application → Reviews and Approval)

> **Maintenance rule:** update this file whenever `src/sections/admin/reviews-approval/*` or the
> Reviews and Approval step wiring change. Companion to `docs/215-presentation.md` (the step before
> — its Decision leads here) and `docs/220-legal.md` (the step after).

## What it is

A step **between the Presentation and Legal**: `ReviewStep` `'reviewsApproval'`, route
`/admin/applications/[id]/reviews-and-approval` (`paths.admin.reviewsApproval(id)`), nav
**Reviews and Approval** under Presentation, its own listing `applicationsByStep('reviewsApproval')`.

**The flow (2026-12-03, from the business):** Credit Approval → **Presentation** (the heads — SMT /
CRECOM / EXECOM — vote) → once approved, **Proceed to Reviews and Approval** → here the officer
**informs the client** (usually by phone), **generates the Approval Letter**, and — in some cases —
asks for **additional collateral**. Then the decision: **Proceed to Legal**, **Revise Credit
Approval**, or **Amendment Rejected** (the client would not add the collateral). The client email
for this step is the **Loan approval** template (docs/245).

## The page (`reviews-approval-view.tsx`)

`ApplicationReviewHeader` → `ApplicationDetailsCard` — with **Credit approval report** and
**Presentation report** as report buttons (they open in a new tab, like the other step reports; the
Presentation report is `paths.admin.presentationResult(id)` →
`/admin/applications/[id]/presentation/result`, `presentation-result-view.tsx`: I. Decision,
II. Votes, III. Minutes & Directives, IV. Legal Notes, in the report-page layout) — then the Sections
nav beside three cards (2026-12-03):

1. **Approval Letter** — **the Legal page's own table and generator** (`LegalDocumentsTable` with
   `id` / `title` / `subtitle`): one row, `approval-letter`, through the same steps — Requested →
   **Generate** (the template modal, prefilled by the shared `useLegalContext` plus every Offered
   Collateral) → **For Document Signing** → **Upload Signed** → Signed; View / PDF / DOCX the same. Columns (2026-12-03): Document · Status 140 · Updated 170 · actions 380 — the buttons stay on one line from md (wrap only on small screens); shared with the Legal page's Legal Documents table.
   The steps are the shared helpers in `legal-state.ts` (`generateDoc`, `sendDocForSigning`,
   `uploadSignedDoc`) and the template sits in `DOCUMENT_TEMPLATES` (`legal-templates.ts`) — **a
   change to the Legal generation process applies to the Approval Letter too**.
2. **Collateral Amendments** — **optional** (`reviews-approval-collateral.tsx`; empty state "No
   additional collateral needed"). **Add Collateral** opens an inline form with the Offered
   Collateral's fields (Type dropdown, TCT / Ref. No., Market Value, three per row; Location in
   parts — **only when Type is Real Estate**, 2026-12-03; other types save no location). Each is **For Client Agreement** and can be **edited in place** (`AdminTableEditRow`, docs/225 G45) — **Edit** opens the fields in a full-width row right under that line (the expandable-row detail grey, three per row, Cancel / **Save Changes**) — or removed while it is (pencil / trash icon buttons, neutral). Columns: Collateral · Location · Market Value · Status · actions; the Decision settles them.
3. **Decision** (`reviews-approval-decision.tsx`, "Proceed application?") — **Proceed to Legal**
   (green; once the Approval Letter is generated; pending collateral becomes **Agreed** and joins the
   Offered Collateral; opens the Legal page), **Revise Credit Approval** (a reason → the Credit
   Approval goes back to the officer as **Returned** — "Revision requested in Reviews and Approval:
   …" — and its resubmit is re-approved in Report Approvals; a warning notice until then),
   **Amendment Rejected** (always available — not gated on collateral, 2026-12-03; a reason → any
   pending additional collateral is marked rejected).

The client is told of the approval by phone, outside the system (the **Inform Borrower** card was
removed, 2026-12-03); the follow-up email is the Loan approval template (docs/245).

## State (`review.reviewsApproval`, `ReviewsApprovalDraft`)

`decision` ('' | proceed-legal | revise-credit-approval | amendment-rejected), `remarks`, `decidedAt` / `decidedBy`, `collateralAmendments` (type, refNo, marketValue, location, locationParts, status pending / agreed /
rejected, remarks, addedAt / addedBy, decidedAt), `approvalLetter` (a `LegalDocDraft`, key
`approval-letter`), `sampleData`. Actions: `addCollateralAmendment`, `updateCollateralAmendment` / `removeCollateralAmendment` (pending only), `decideReviewsApproval` (the guards above)
(pending only; Rejected needs remarks; Agreed appends to `applicationProfile.collaterals`),
`generateApprovalLetter`, `sendApprovalLetterForSigning`, `uploadSignedApprovalLetter`,
`fillReviewsApprovalSample`, `clearReviewsApprovalSample`. **Fill with Sample Data** (2026-12-03): the Approval Letter **generated** — not yet out for signing (2026-12-03), so For Document Signing and Upload Signed can be tried —
**five** additional collateral **For Client Agreement** (three Real Estate with their location in parts, one Chattel, one Machineries — 2026-12-03) — and **no decision**, so
Proceed to Legal, Revise Credit Approval and Amendment Rejected all show and can be tried. Remove
also takes out any collateral a sample's Proceed to Legal added to the Offered Collateral.

## Pending from the business (not built)

- The real Approval Letter template.
- The real CRECOM / EXECOM member lists (`COMMITTEE_MEMBERS` holds prototype names).
