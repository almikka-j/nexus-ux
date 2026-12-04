# Reviews and Approval (Application → Reviews and Approval)

> **Maintenance rule:** update this file whenever `src/sections/admin/reviews-approval/*` or the
> Reviews and Approval step wiring change (last: 2026-12-04 — PGFC letter, Client's Response,
> the Revise loop). Companion to `docs/215-presentation.md` (the step before
> — its Decision leads here) and `docs/220-legal.md` (the step after).

## What it is

A step **between the Presentation and Legal**: `ReviewStep` `'reviewsApproval'`, route
`/admin/applications/[id]/reviews-and-approval` (`paths.admin.reviewsApproval(id)`), nav
**Reviews and Approval** under Presentation, its own listing `applicationsByStep('reviewsApproval')`.

**The flow (2026-12-04, from the business):** Credit Approval → **Presentation** (the heads — SMT /
CRECOM / EXECOM — vote) → once approved, **Proceed to Reviews and Approval** → here the officer
**downloads the Approval Letter and reads it to the client** on the call — and, in some cases, asks
for **additional collateral**. The letter is **signed** (CONFORME) and the signed copy uploaded; the
client **accepts, defers or declines**. Then the decision: **Proceed to Legal**,
**Revise Credit Approval** (the Credit Approval is really revised and **the process loops** — Report
Approvals, a fresh Presentation, back here), or **Amendment Rejected** (the client would not add the
collateral). The client email for this step is the **Loan approval** template (docs/245).

## The page (`reviews-approval-view.tsx`)

`ApplicationReviewHeader` → `ApplicationDetailsCard` — with **Credit approval report** and
**Presentation report** as report buttons (they open in a new tab, like the other step reports; the
Presentation report is `paths.admin.presentationResult(id)` →
`/admin/applications/[id]/presentation/result`, `presentation-result-view.tsx`: I. Decision,
II. Votes, III. Minutes & Directives, IV. Legal Notes, in the report-page layout) — then the Sections
nav beside three cards (2026-12-03):

**The cards (2026-12-04):**

1. **Approval Letter** (`reviews-approval-letter.tsx` → `ApprovalLetterCard`) — **not generated or
   edited**: PGFC's own letter (the NEXUS Approval Letter — template `approval-letter` in
   `legal-templates.ts`), **auto-populated** by `useApprovalLetterFields()` (`approval-letter.ts`; the
   pure builder `approvalLetterFields` / `securityHtml` in `approval-letter-fields.ts`): Date; Account
   Name / Address (the Credit Approval's, else the profile); **Facility** (the Credit Approval's
   Facility edit, else the Call Report's facility), **Amount** (Final Recommended Amount), **Term**;
   **Security** — per TCT from the Appraisal Reports (TCT No., Registered owner, Location, Lot Area;
   else the Offered Collateral's ref. no. and location); **Terms and Conditions** — "LEGAL DOCUMENTS
   WILL PROVIDE." + the Credit Approval's legal documents; then the fixed Interest Rate / Principal
   repayment rows, the conditions for all loan facilities, the 60 days, the contact line (as in
   PGFC's template) and CONFORME. One row: **View** (`ApprovalLetterViewDialog` — the letter on a page,
   Arial, Download beside the X) and **Download** (PDF via the print window; letterhead logo
   `/logo/logo-full.png`). **No DOCX, no Generate.** Once sent for signing, View / Download give the
   letter as it was sent. The same row carries the signing: **For Document Signing** (keeps the
   letter's fields as sent) → **Upload Signed** → Signed (**View Signed**).
2. **Collateral Amendments** — **optional** (`reviews-approval-collateral.tsx`; empty state "No
   additional collateral needed"). **Add Collateral** opens an inline form with the Offered
   Collateral's fields (Type dropdown, TCT / Ref. No., Market Value, three per row; Location in
   parts — **only when Type is Real Estate**; other types save no location). Each is **For Client Agreement** and can be **edited in place** (`AdminTableEditRow`, docs/225 G45) — **Edit** opens the fields in a full-width row right under that line (the expandable-row detail grey, three per row, Cancel / **Save Changes**) — or removed while it is (pencil / trash icon buttons, neutral). Columns: Collateral · Location · Market Value · Status · actions; the Decision settles them.
3. **Client's Decision** (`ClientDecisionCard`, `reviews-approval-decision.tsx`, 2026-12-04) — its
   own card: the heading with **joined buttons on the right, in line with the title and centred against it** —
   `AdminChoiceTabs` (G22, the Call Report's tab buttons) in `AdminCardHeading`'s action:
   **Accepted · Deferred · Declined**, one pick (navy when picked); Deferred / Declined ask for the
   reason ("Reason — Deferred", "Explain why…"); clicking the picked one again clears it; once
   recorded a toned notice under the heading shows it (date, reason). It can change until the step is
   decided; after (and while a revision is open) the buttons are disabled with the pick still shown.
**Revise Credit Approval** (2026-12-04) is not in the Decision card: it is a button in the
**Application Details card, right after "Credit approval report"** (a `reports` item with `onClick`
instead of `href` — `ApplicationDetailsCard` takes either), shown until the step is decided and while
no revision is open; it opens the same reason dialog (`ReasonDialog`, exported from
`reviews-approval-decision.tsx`) and then the loop below.

4. **Decision** (`ReviewsApprovalDecisionCard`, "Proceed application?") — buttons only: **Proceed to Legal**
   (green; needs the client's **Accept** and the **signed letter**; pending collateral becomes
   **Agreed** and joins the Offered Collateral; opens the Legal page), Revise Credit Approval (from the Application Details
   card, above — a reason → **the loop**: the Credit Approval goes back to the officer as **Returned** — "Revision
   requested in Reviews and Approval: …" — and the page opens it to revise; the Presentation starts a
   fresh round; this step starts over — letter, client's response and decision cleared, additional
   collateral kept, the round kept in `revisions`. Until the revised report is presented again
   (`presentation.decision === 'proceed'`) a warning notice shows and every button here is off; the
   subtitle then reads "Round N …"), **Amendment Rejected** (always available; a reason → any pending
   additional collateral is marked rejected).

The client is told of the approval by phone, outside the system (the **Inform Borrower** card was
removed, 2026-12-03); the follow-up email is the Loan approval template (docs/245).

## State (`review.reviewsApproval`, `ReviewsApprovalDraft`)

`decision` ('' | proceed-legal | revise-credit-approval | amendment-rejected), `remarks`, `decidedAt` / `decidedBy`,
**`clientResponse`** ('' | accepted | deferred | declined), `clientRemarks`, `clientRespondedAt` /
`clientRespondedBy`, `collateralAmendments` (type, refNo, marketValue, location, locationParts, status
pending / agreed / rejected, remarks, addedAt / addedBy, decidedAt), `approvalLetter` (a
`LegalDocDraft`, key `approval-letter`: `requested` reads **Ready** → `for-signing` → `signed`; a letter
stored as `generated` under the old flow hydrates back to Ready), **`revisions`** (each Revise Credit
Approval: reason, requestedAt, requestedBy), `sampleData`. Actions: `addCollateralAmendment`,
`updateCollateralAmendment` / `removeCollateralAmendment` (pending only), **`respondReviewsApprovalClient`**
(`canRespond`: until the step is decided; Deferred / Declined need a reason; '' clears it),
`decideReviewsApproval` (Proceed needs `canProceedToLegal` = signed letter + accepted; Revise also
resets `presentation` to `createInitialPresentation()` and calls `restartForRevision`),
`sendApprovalLetterForSigning(fields)` (`sendLetterForSigning`),
`uploadSignedApprovalLetter`, `fillReviewsApprovalSample(officer)`, `clearReviewsApprovalSample`
(revision rounds are kept). **Fill with Sample Data:** the letter **Ready** — with sample data on, a
letter field the application can't fill yet reads a sample value (`withSampleLetterFields`), so the
download has no blanks — **five** additional collateral **For Client Agreement** (three Real Estate
with their location in parts, one Chattel, one Machineries), **no client's response and no
decision**, so Accept / Defer / Decline, signing, Proceed to Legal, Revise Credit Approval and
Amendment Rejected can all be tried. Remove also takes out any collateral a sample's Proceed to
Legal added to the Offered Collateral.

## Pending from the business (not built)

- Whether the Approval Letter's contact line (in PGFC's template, a named person and mobile) should instead be the assigned account officer.
- The real CRECOM / EXECOM member lists (`COMMITTEE_MEMBERS` holds prototype names).
