# Legal (Application → Legal)

> **Maintenance rule:** update this file whenever `src/sections/admin/legal/*`, the `review.legal`
> state / actions in `admin-context.tsx`, or the Legal step wiring change. Companion to
> `docs/215-presentation.md` (the step before), `docs/175-credit-approval.md` (its Legal Documents
> feed this step), `docs/225-admin-design-system.md`, and the design
> `docs/superpowers/specs/2026-11-26-legal-design.md` / plan `docs/superpowers/plans/2026-11-26-legal.md`.

## What it is

A step **after Reviews and Approval** (2026-12-02; `docs/218-reviews-and-approval.md`) (`ReviewStep` `'legal'`; route `/admin/applications/[id]/legal`,
`paths.admin.legal(id)`; nav **Legal** after Reviews and Approval; its own listing
`applicationsByStep('legal')`). The **legal team** prepares the **legal documents the Credit
Approval asked for**, on **one page**: generate each from a template, send them out for
notarization and the client's signature, upload the signed copies, then decide. It is always open
(like the Presentation). **Docs in Order** completes the step (`STEP_COMPLETED.legal`).

## The page (`legal-view.tsx`, cards in `legal-sections.tsx`)

`ApplicationReviewHeader` (step "Legal") → `ApplicationDetailsCard` → Sections nav
(`LEGAL_SECTIONS`) beside separate cards (`AdminCardHeading`, compact `AdminTableCard`):

1. **Report List** — the Presentation's 11 reports (`presentationReports`), **View** per row opens
   the full-screen report viewer (`PresentationPresenterDialog`).
2. **Documents** — every file on the application (`collectStepDocuments`), **displayed as the
   Application Profile does** (2026-11-26, the shared `StepDocumentsBrowser`): search, one collapsible
   card per step ("N files", "Last uploaded"), groups inside, the file list with View / Download
   (no Delete here).
3. **Presented IDs** — Primary (application's type / no., profile expiry), Secondary (profile),
   Selfie with ID; **View** opens Front + Back together (`AdminImagePreviewDialog images`); the
   profile's ID images win, else the application's upload.
4. **Legal Documents** (the main table) — **only the documents selected in the Credit Approval's
   Legal Documents** (`legalRows(review.legal, creditApproval.legalDocuments)`, in
   `LEGAL_DOCUMENT_OPTIONS` order). Columns Document · Status · Updated · actions:

   | Status | Actions |
   |---|---|
   | **Requested** (grey) | **Generate** |
   | **Generated** (blue) | **Regenerate**, **PDF**, **DOCX** |
   | **For Signing** (amber) | **PDF**, **DOCX**, **Upload Signed** |
   | **Signed** (green) | **View Signed**, **PDF** |

   Header: **For Document Signing** — enabled once every listed document is generated (and at
   least one is still Generated); it moves them all to For Signing (the legal team has them
   notarized, sends them to the client, the client signs, they come back). Regenerate only while
   Generated. **Always has documents** (2026-11-26): opening the page with nothing picked in the Credit Approval takes the Credit Approval sample's picks (`SAMPLE_LEGAL_DOCUMENTS`).
5. **Annotation Fees** (2026-12-03, `legal-annotation-fee.tsx`, `annotation-fee.ts`) — the fee to
   annotate the mortgage on the titles, prepared **in parallel with the Legal Documents**, **one per
   annotation**. **Request Annotation Fee** (card header — renamed from Encode Annotation, 2026-12-03; disabled with a tooltip when there is no Offered
   Collateral or every title is annotated) opens **one modal, laid out like the Financial Statement**
   (grey modal, sticky white header with **Submit for Approval** — a tooltip says what is missing —
   and close; section cards). **Select the collateral first** (2026-12-03, latest): *Collateral* — one field, **Collateral**
   (the app's dropdown multi-select, `MultiSelectField`; each option "ref. no. · type" with the
   location under it; the picked titles are its chips). **The first title picked sets the collateral
   type** — titles of other types and **titles already annotated** are disabled in the list, the
   reason under them ("Already annotated — For Approval", "Chattel — one collateral type per
   annotation"). Once a title is picked, **Selected Collateral · n** shows under the field — a compact table
   (Title / Ref. No. with the type under · Owner — the borrower, or the annotation's own · Location ·
   Market Value); no separate details card; "collateral", not "property" (chattels and machineries
   too). The fee grid is **compact** (`AdminDataGrid compact` — tighter rows and inputs) and opens with a **Basis** band — Loan Amount (the submitted recommendation, else the
   amount applied for) and Type of Mortgage (REM for Real Estate, CM for Chattel / Machineries), not
   part of the Total. Then *Annotation Fee of
   Mortgage* — an `AdminDataGrid` with tinted **computed** rows (Entry Fee, DST, Notarial), white
   **input** rows (Certified True Copy, Tax Mapping, Representation, IT Entry Fee, Legal Research Fund,
   Judicial Form & Entry Fees, Cancellation Fee, Transportation, Others — save on blur) and the
   **Total** row. The card's subtitle is just where the titles stand — "n of m titles not yet annotated", "All m titles annotated" or "No collateral yet" (2026-12-03: short; no badge, no long explanation); the card lists the annotations made — no "Annotations · n" label row (compact table: titles with type · mortgage · count, Total, status —
   For Approval / Declined (reason) / Pending Payment / For Verification / Paid — **View** (the same
   modal, read-only); **editable until approved** (2026-12-03) — **Edit** while For Approval (updates
   the queued request in place, Save Changes; it stays For Approval) and **Re-encode** once Declined
   (resubmits it); Approved and later are locked). **Edit vs approve conflict** (2026-12-03): each save
   bumps the fee's `revision`; an edit while For Approval keeps it For Approval and records
   `lastEdit` (when + what changed, from → to, incl. the Total; an edit that changes nothing saves
   nothing). Fee Approvals approves / declines **only the revision it showed** (`approveAnnotationFee(id,
   revision)` / `declineAnnotationFee(id, reason, revision)` refuse any other) — if the fee was edited
   meanwhile, nothing is decided, the dialog reloads the latest version with a warning, and the
   approver decides again. Its row shows "Edited <date time>" (hover: the changes). The admin state
   also syncs across tabs (`storage` event in `admin-context.tsx`), so the Legal page and Fee Approvals
   open side by side never act on, or write back, a stale copy. **Production:** the backend must do
   the same check (revision / `updatedAt` on the approve endpoint) — the prototype has one browser's
   state only. **Sample rates (to confirm with Legal /
   Finance):** Notarial 0.1% of the loan; DST ₱40 on the first ₱5,000 + ₱20 per ₱5,000 after
   (pro-rated, as on staging); Entry Fee 0.468% (a stand-in for the Registry of Deeds' schedule) —
   they reproduce the staging figures (₱6,364,949.13 → DST ₱25,479.80, Notarial ₱6,364.95, Entry ≈
   ₱29,788). **The fee flow is the CI / Appraisal fees':** each annotation is its own row in **Fee
   Approvals** → Approve → Pending Payment → **Payment Verification** button → **Payment
   Verification** page → Verify → Paid; Decline returns it here with the reason (Re-encode).
   State `review.legal.annotationFees` (an older single `annotationFee` carries over); actions
   `createAnnotationFee` (selected collateral of one type, none already annotated),
   `resubmitAnnotationFee`, `approveAnnotationFee`, `declineAnnotationFee`, `setAnnotationFeePayment`,
   `markAnnotationFeeAsPaid` (by id). Sample data: **six Real Estate titles (Lot / Blk) and two
   Chattels** are added to the Offered Collateral (only those not there; Remove takes them back out —
   ids `sample-legal-col-`); **and opening the Legal page with fewer than three titles on the Offered
   Collateral adds them too** (2026-12-03), so there are always several titles to pick, and one annotation over two Real Estate titles, approved and paid — the
   rest stay free to select.
6. **Legal Decision** — the standard decision card (`AdminDecisionCard`, docs/225 G10 — buttons like
   Financial Evaluation / Call Report, no segmented control; 2026-12-02): **Docs in Order** (green,
   enabled only when every listed document is **Signed** — an info notice says so until then),
   **For Deviation** and **Incomplete** (outlined; each opens a "Reason — …" dialog, Confirm needs
   the reason). Saved with who and when. Docs in Order shows as the resolved line; For Deviation /
   Incomplete show a warning notice with the reason and the buttons stay (it can be changed).

## Generate (`legal-generate-dialog.tsx`, `legal-templates.ts`, `legal-export.ts`)

**Shared with the Approval Letter (2026-12-03, docs/218):** the templates are `DOCUMENT_TEMPLATES`
(the legal documents + `approval-letter`, key type `GeneratedDocKey`), the steps are the pure
helpers `generateDoc` / `sendDocForSigning` / `uploadSignedDoc` (`legal-state.ts`) that both the Legal
actions and the Approval Letter call, the prefill is `useLegalContext()` (`use-legal-context.ts`),
and `LegalDocumentsTable` takes `id` / `title` / `subtitle` so Reviews and Approval reuses it —
change the process here and the Approval Letter follows.

**Sample templates** (`LEGAL_TEMPLATES`, one per legal document type — to be replaced by the legal
team's; **written like the real instruments since 2026-12-03**: KNOW ALL MEN BY THESE PRESENTS,
the parties (the lender's office and signatory as blank lines), WITNESSETH, numbered provisions,
signature blocks, instrumental witnesses and the notarial ACKNOWLEDGMENT — a JURAT for the
Secretary's Certificate, an Affidavit of Good Faith on the Chattel Mortgage; the amount in words and,
with a rate and term, the amortization / interest / net proceeds worked out by `derivedFields`; rates
the system doesn't know — penalty, attorney's fees — left blank; the Approval Letter is a letter
(letterhead, conforme; `letter: true` — no centred title). Preview and PDF / DOCX no longer add
generic signature lines. For legal review): title, fields, an HTML body with `{{field}}` placeholders. The **Generate** modal shows
the template's fields, three per row (outlined labels; an address / description takes the row),
**prefilled from the application** (`prefillFields`: borrower, address, loan amount / term /
interest rate — the submitted Credit Approval's recommendation, else the application — collateral
and TCT from the profile's Offered Collateral, spouse, today); **Generate** stays disabled until
every required field is filled. **PDF** opens the rendered document in a print window (Save as
PDF); **DOCX** saves it as a Word-readable `.doc` — no new dependency. **View** on every row (2026-11-26, `legal-preview-dialog.tsx`) shows the document itself on a page — the template with its fields (prefilled from the application while still Requested), money as 150,000.00, a "Signed" stamp once signed — with PDF / DOCX in the header beside the close X (2026-12-03: no footer and no second Close button).

## State (`review.legal`, `LegalDraft`)

`documents` (by document: status, fields, generatedAt, signed file name / data URL, signedAt,
updatedAt), `decision`, `remarks`, `decidedAt`, `decidedBy`, `sampleData`; `hydrateLegal` drops
unknown keys. Actions: `generateLegalDocument(key, fields)` (from Requested / Generated only),
`markLegalForSigning()` (refused unless all generated), `uploadSignedLegalDocument(key, name,
data)` (For Signing only), `decideLegal(decision, remarks, by)` (refused unless `canDecide`),
`fillLegalSample(context, officer)`, `clearLegalSample()` (only a sample). A document removed from
the Credit Approval drops from the table; one added appears as Requested.

**Fill with Sample Data** (floating settings): the documents' fields filled from the application
— **in progress, not finished** (2026-12-03): every requested document **Generated** except the last, still **Requested** (nothing out for signing or signed yet — Generate it, then For Document Signing), **and no Legal Decision** (the officer decides).

## Open items

- The legal team's real templates (and true .docx / direct PDF if needed).
- What follows Docs in Order (release / booking), For Deviation and Incomplete.
- Roles: anyone can act (no per-user login in the prototype).
