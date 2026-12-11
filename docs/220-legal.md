# Legal (Application → Legal)

> **Maintenance rule:** update this file whenever `src/sections/admin/legal/*`, the `review.legal`
> state / actions in `admin-context.tsx`, the Legal step wiring, or Legal Document Management
> (`legal-documents-view.tsx`, the uploaded templates — 2026-12-04) change. Companion to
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
   (grey modal, sticky white header with the title and close; section cards; the standard modal footer
   (`DialogActions`, fixed at the bottom outside the scroll, 2026-12-11 — like the other modals):
   **Cancel** + **Submit for Approval** (Save Changes when editing; a tooltip says what is missing);
   View has no footer). **Select the collateral first** (2026-12-03, latest): *Collateral* — one field, **Collateral**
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
   **Total** row. Sample data is only in the **floating settings** (no button in the modal): while the modal is open (not View) it adds **Fill Annotation Fee with Sample Data** (`useRegisterPageActions`; the gear stays above modals) — a new request with nothing picked takes the titles still free of the first free title's type; every request gets the sample fees (`SAMPLE_ANNOTATION_INPUTS`, as the page's sample). **The card shows its status** (2026-12-11 — the count is back): a badge beside the title — Not Started / In Progress / Completed (every title annotated and every fee Paid) — and the subtitle "n of m collateral annotated · k fees not yet paid" ("No collateral yet" without collateral); the Legal Decision's notice still says what Docs in Order waits for; the card lists the annotations made — no "Annotations · n" label row (compact table: titles with type · mortgage · count, Total, status —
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
   Approvals** → Approve → Pending Payment → **Submit Proof of Payment** button → **Payment
   Verification** page → Verify → Paid; Decline returns it here with the reason (Re-encode).
   State `review.legal.annotationFees` (an older single `annotationFee` carries over); actions
   `createAnnotationFee` (selected collateral of one type, none already annotated),
   `resubmitAnnotationFee`, `approveAnnotationFee`, `declineAnnotationFee`, `setAnnotationFeePayment`,
   `markAnnotationFeeAsPaid` (by id). **The card memoizes `inAnnotation`** (2026-12-11 fix — the
   modal's floating-settings action depends on it; a new Map every render re-registered the action
   in a loop and froze the page once Request Annotation Fee was clicked). Sample data: **six Real Estate titles (Lot / Blk) and two
   Chattels** are added to the Offered Collateral (only those not there; Remove takes them back out —
   ids `sample-legal-col-`); **and opening the Legal page with fewer than three titles on the Offered
   Collateral adds them too** (2026-12-03), so there are always several titles to pick, and one annotation over two Real Estate titles, approved and paid — the
   rest stay free to select.
6. **Legal Decision** — the standard decision card (`AdminDecisionCard`, docs/225 G10 — buttons like
   Financial Evaluation / Call Report, no segmented control; 2026-12-02): **Docs in Order** (green,
   enabled only when every listed document is **Signed** **and the annotation fees are done** —
   2026-12-04: every title on the Offered Collateral annotated and every annotation fee **Paid**,
   `annotationPending(fees, collateralIds)` in `annotation-fee.ts`, '' once done or when there is no
   collateral; `canDecide`'s 4th argument, checked in the card and in `decideLegal` — an info notice
   says what it still waits for, e.g. "7 of 9 titles not yet annotated" / "1 annotation fee not yet paid"),
   **For Deviation** and **Incomplete** (outlined; each opens a "Reason — …" dialog, Confirm needs
   the reason). Saved with who and when. Docs in Order shows as the resolved line; For Deviation /
   Incomplete show a warning notice with the reason and the buttons stay (it can be changed).

## Generate (`legal-generate-dialog.tsx`, `legal-templates.ts`, `legal-export.ts`)

**The Approval Letter (docs/218) no longer uses this page's process (2026-12-04):** its template
still sits in `DOCUMENT_TEMPLATES` (`approval-letter`, now PGFC's own letter; a field `kind: 'html'`
is put in unescaped — only for the system-built Security list) and it shares `uploadSignedDoc` and
`downloadLegalPdf`, but it has its own cards (View / Download, its own signing) instead of
`LegalDocumentsTable`, no Generate. Nothing on the Legal page changed: `generateDoc` /
`sendDocForSigning` / `uploadSignedDoc`, `useLegalContext()` and `LegalDocumentsTable` work as before.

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

## Legal Document Management (`/admin/legal-documents`, 2026-12-04)

The legal team's templates. Reached from the nav's **⋯** menu. Files: `legal-documents-view.tsx`
(the page), `legal/legal-template-dialog.tsx` (Add / Edit), `legal/legal-template-view-dialog.tsx`
(View), `legal/placeholder-guide.tsx`, `legal/template-placeholders.ts` (system fields, parser,
typed fields → generator template), `legal/legal-template-store.ts` (localStorage
`lms-legal-templates-v1`), `legal/docx-reader.ts` (mammoth).

**The list:** one row per legal document the Legal step generates (`LEGAL_DOCUMENT_OPTIONS`, the
Credit Approval's eight; the Approval Letter is not listed, as it is not generated on this page):
Document (the latest file under it, or "No template uploaded"), **Template in use** (what the Legal step
generates from now: "Uploaded · vN" + file, or "Built-in sample"), **Status** (2026-12-04, its own
column — three only, of the latest version: **Draft** amber (a draft, or nothing uploaded yet — "No template
yet · sample in use"), **Published** green, **Unpublished** grey; under a Draft / Unpublished one, what is in
use: "v1 in use" / "Sample in use"; the version numbers are in Template in use),
Fields ("n from app · n typed"), Updated, and the row actions: a small outlined **Publish vN** /
**Unpublish** button (2026-12-04), then the icons **View** · **Edit** · **Delete**. The button follows the
last version: a **draft** or an **unpublished** one → **Publish vN** (disabled, with "Fix first: …", while
it has unknown / wrong placeholders, a field without a label, or — when a version is already
published — no Remarks); the **published** one → **Unpublish**. Each asks first (navy confirm) and
says what happens: Unpublish puts the previous published version (else the sample) back in use.
Header: **Placeholder Guide** (side panel) and **Add Document** (disabled once every document has
an upload). Edit on a sample row opens Add for that document. The page is full width like the
other admin pages (2026-12-04 — `maxWidth={false}`, `px: { xs: 2, md: 5 }`; it was `lg`).

**Fill with Sample Data** (2026-12-04, floating settings; `sample-legal-templates.ts`): a sample template
for each of the eight documents (those without one of the user's own), so every status and case
shows: Published (Promissory Note v2 with v1 in its history, Disclosure Statement, Spousal Consent);
Draft over a published version (Real Estate Mortgage — v1 in use; uses `collateral.list` and an image);
Draft with nothing published (Chattel Mortgage — sample in use); Draft with a misspelt placeholder
(Secretary's Certificate — `${borower.name}`: Publish disabled, "did you mean"); Unpublished with v1
back in use (Deed of Assignment); Unpublished with nothing published (Continuing Suretyship — sample
in use). Marked `sample: true`; **Remove Sample Data** removes only those. SAMPLE wording.

**Add Document / Edit:** one modal (sticky header with **Show Guide / Hide Guide** (2026-12-04) and
**Save as Draft** (outlined) and **Publish** (navy) (2026-12-04), each disabled with a tooltip that says what is missing —
a draft needs only the document and a readable file (unknown / wrong placeholders, missing labels may stay); Publish needs everything right, and Remarks once a version is already published; section
cards; the **Placeholder Guide** in a sticky column beside them — hidden by the header button or its
own X, the form then takes the full width; the choice is remembered in localStorage
`hhc-lms:legal-template-guide`):
1. *Document*: **Legal Document** (only documents without an upload; fixed on Edit) and the
   **.docx** (`AdminFileDropzone accept`). The file is read in the browser (`readDocx`: mammoth's
   HTML, sanitized, and its raw text). A file that can't be read says why.
2. *Placeholders found in the template*: on upload, at once, grouped as **System fields**, **Lists**,
   **Typed fields**, **Automatic forms**. Anything wrong is listed in a warning with what to do:
   **unknown system field**, with the closest match ("did you mean `${application.no}`"); a suffix on the
   wrong kind of field; spaces or symbols; empty; the old `{{name}}`; a missing `}`. Otherwise a
   success line counts them.
3. *Typed Fields*: Placeholder · Label · Type (text, number, amount, date, signatory, image) · Default
   (a signatory from `LEGAL_SIGNATORIES`, a date, text) · Required · Help Text · Order. Each starts
   from its name (`…_signatory` → signatory; image / screenshot / photo / scan → image;
   amount / price / fee / principal / value → amount; date → date), and a new upload keeps the set-up of the
   fields that are still there. Then **Remarks** (what changed). This field is required on Edit.

**Placeholder rules** (`parsePlaceholders`):
- **System field**: only a name in `SYSTEM_FIELDS`: `application.no`, `date.today`, `borrower.name`
  / `.address` / `.mobile` / `.email` / `.tin` / `.spouse`, `loan.amount` / `.term` /
  `.interest_rate`, `collateral.description` / `.tct_no`; **list** `collateral.list` (one per
  line). Values come from `useLegalContext()`. **A dot alone does not make a system field**: an
  unlisted dotted name is unknown and blocks Save.
- **Typed field**: any other plain name (letters, numbers, `_`).
- **Automatic forms**: `_words` (amount → "… AND 00/100", number → words, date → "30th day of
  November 2026"), `_day` ("30th"), `_month_year` ("November 2026"), `_position` (a signatory's
  position). These work on a typed or a system field. A form written alone (`${release_date_words}`)
  adds its field (`release_date`) when the name fits the type.
- **Image**: `${name}` (15cm wide), `${name:15cm}`, `${name:15cm:10cm}` (max 22cm). Up to 10 images
  per field in the Generate modal, printed one after another. Only `data:image/…` sources render.

**Draft / Publish / Versions / Delete** (2026-12-04): a template has at most one **draft**, its next
version (`status: 'draft'`), updated in place by each Save as Draft; Edit opens the draft if there is
one. **The Legal step only uses the latest published version** (`latestPublished`): a draft-only
template leaves the document on its sample, and while v2 is a draft v1 stays in use. **Publish** turns
the draft (or the changes) into that version, published (`publishedAt`). Versions saved before drafts
existed count as published. **Unpublished** (`setVersionStatus`): a version taken out of use from
the table, kept unchanged and pinned (documents generated from it keep it); it can be published again,
and Edit after it starts a new draft (the next version). View shows the version in use (or the draft, when nothing is published), its
status in the subtitle and each version's Draft / Published in the history. **Delete archives** the upload: the document goes
back to its sample. Every version stays in the store, and **a generated document keeps the template
it was made from**: `prefillFields` puts `__template` (`TEMPLATE_PIN`, `id@version` or `sample`)
in its fields, and `templateFor(key, fields)` renders with it. Fields without a pin, from before
uploads, keep the sample. **View** shows the template as a page, each placeholder highlighted:
from the application (navy), filled in by the officer (amber), worked out (green). An upload's
version history (version, file, uploaded / by, remarks) appears above the page.

**In the Legal step:** Generate, View, PDF / DOCX use `templateFor`, so they use the uploaded
template, its typed fields and its help text. An uploaded template has no added centred title and
no "sample template" footer. **Fill with Sample Data** gives each typed field a value of its type.
Images are left empty. The sample templates write `${name}` too (`v()` in `legal-templates.ts`).
Storage is localStorage: a very large .docx (many pictures) can fill it, and Save then says so.

## State (`review.legal`, `LegalDraft`)

`documents` (by document: status, fields, generatedAt, signed file name / data URL, signedAt,
updatedAt), `decision`, `remarks`, `decidedAt`, `decidedBy`, `sampleData`; `hydrateLegal` drops
unknown keys. Actions: `generateLegalDocument(key, fields)` (from Requested / Generated only),
`markLegalForSigning()` (refused unless all generated), `uploadSignedLegalDocument(key, name,
data)` (For Signing only), `decideLegal(decision, remarks, by)` (refused unless `canDecide`),
`fillLegalSample(context, officer)`, `clearLegalSample()` (only a sample). A document removed from
the Credit Approval drops from the table; one added appears as Requested.

**Fill with Sample Data** (floating settings): **the sample's documents** (2026-12-04, `SAMPLE_LEGAL_DOCUMENTS`, also set on the Credit Approval) — fitting an application still in loan processing over Real Estate and vehicles: **Real Estate Mortgage, Chattel Mortgage, Spousal Consent, Continuing Suretyship Agreement**; no Promissory Note / Disclosure Statement (signed at release / booking). Each mortgage describes its own collateral — the REM every sample Real Estate title and their location, the Chattel Mortgage the vehicles (plate nos.). The documents' fields filled from the application
— **in progress, not finished** (2026-12-03): every requested document **Generated** except the last, still **Requested** (nothing out for signing or signed yet — Generate it, then For Document Signing), **and no Legal Decision** (the officer decides).

## Open items

- The legal team's real templates — now uploadable (Legal Document Management, 2026-12-04); true .docx / direct PDF output if needed (the export is still HTML-based).
- `LEGAL_SIGNATORIES` are SAMPLE names — PGFC's authorized signatories (Board-approved) to replace them.
- New document types (not in the Credit Approval's list) can't be added yet — Add Document is for the eight listed documents.
- Uploaded templates live in the browser's localStorage (prototype); a backend store is needed for real use.
- What follows Docs in Order (release / booking), For Deviation and Incomplete.
- Roles: anyone can act (no per-user login in the prototype).
