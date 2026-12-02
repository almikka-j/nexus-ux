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
5. **Legal Decision** — `AdminDecisionCard`: **Docs in Order** · **For Deviation** · **Incomplete**
   (`AdminSegmentedControl`), Remarks, **Save Decision** — enabled only when `canDecide`: Docs in
   Order needs every listed document **Signed**; the other two need remarks. Saved with who and
   when; it can be changed.

## Generate (`legal-generate-dialog.tsx`, `legal-templates.ts`, `legal-export.ts`)

**Sample templates** (`LEGAL_TEMPLATES`, one per legal document type — to be replaced by the legal
team's): title, fields, an HTML body with `{{field}}` placeholders. The **Generate** modal shows
the template's fields, three per row (outlined labels; an address / description takes the row),
**prefilled from the application** (`prefillFields`: borrower, address, loan amount / term /
interest rate — the submitted Credit Approval's recommendation, else the application — collateral
and TCT from the profile's Offered Collateral, spouse, today); **Generate** stays disabled until
every required field is filled. **PDF** opens the rendered document in a print window (Save as
PDF); **DOCX** saves it as a Word-readable `.doc` — no new dependency. **View** on every row (2026-11-26, `legal-preview-dialog.tsx`) shows the document itself on a page — the template with its fields (prefilled from the application while still Requested), money as 150,000.00, a "Signed" stamp once signed — with PDF / DOCX.

## State (`review.legal`, `LegalDraft`)

`documents` (by document: status, fields, generatedAt, signed file name / data URL, signedAt,
updatedAt), `decision`, `remarks`, `decidedAt`, `decidedBy`, `sampleData`; `hydrateLegal` drops
unknown keys. Actions: `generateLegalDocument(key, fields)` (from Requested / Generated only),
`markLegalForSigning()` (refused unless all generated), `uploadSignedLegalDocument(key, name,
data)` (For Signing only), `decideLegal(decision, remarks, by)` (refused unless `canDecide`),
`fillLegalSample(context, officer)`, `clearLegalSample()` (only a sample). A document removed from
the Credit Approval drops from the table; one added appears as Requested.

**Fill with Sample Data** (floating settings): every requested document generated (fields filled),
signed (the sample PDF), and **Docs in Order** with remarks — or, when the Credit Approval requested nothing, **Incomplete** with a remark saying so (Docs in Order can't be decided then).

## Open items

- The legal team's real templates (and true .docx / direct PDF if needed).
- What follows Docs in Order (release / booking), For Deviation and Incomplete.
- Roles: anyone can act (no per-user login in the prototype).
