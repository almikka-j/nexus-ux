# Legal step — design

**Date:** 2026-11-26 · **Status:** for review · **Companion:** `docs/215-presentation.md`,
`docs/175-credit-approval.md`, `docs/225-admin-design-system.md`

## Intent

After the Presentation, the loan goes to the **legal team**. On **one page** they see what the
committee saw (the reports), the application's documents and the borrower's IDs, and they
prepare the **legal documents the Credit Approval asked for**: generate each from a template,
send them out for notarization and the client's signature, upload the signed copies, then
decide whether the legal side is in order.

## Decided with the business owner

- **Legal** is a new step **after Presentation** (own listing, nav entry, route).
- **Everything on one page**, aligned with the admin design system (separate cards like the
  Presentation page — `AdminCardHeading`, compact `AdminTableCard`, Sections nav).
- The page shows: **Report List**, **Documents** (the application's files), **Presented IDs**,
  and the main table, **Legal Documents**.
- **Legal Documents lists only the documents selected in the Credit Approval's Legal
  Documents** (`creditApproval.legalDocuments`). Each starts as **Requested**.
- Per document: **Generate** — a modal with the template's fields → the document, downloadable
  as **PDF** or **DOCX**; then, once **all are generated**, **For Document Signing** (the legal
  team has it notarized, sends it to the client, the client signs, it comes back); while For
  Signing each document has **Upload Signed Document**.
- Then the legal team decides: **Docs in Order**, **For Deviation**, or **Incomplete**.

## Approaches (generation) — chosen: A

| | How | Trade-off |
|---|---|---|
| **A** | Templates in code (HTML with placeholders). PDF = a print page (Save as PDF), like the Application Profile's Download. DOCX = a Word-readable file from the same HTML (`.doc` / `application/msword`). | No new dependency; formatting is simple. |
| B | Add `docx` + `jspdf` | True .docx / direct PDF file; two dependencies, more code. |
| C | The legal team's own Word templates filled on a server | Needs the real templates and a conversion server — out of reach for the prototype. |

A, because the templates are prototype templates until the legal team provides theirs; B or C
can replace the export later without changing the page.

## Calls made by the builder (correct any)

1. **Templates:** one sample template per legal document type (the 8 in
   `LEGAL_DOCUMENT_OPTIONS`) — clearly a sample, to be replaced by the legal team's.
2. **Docs in Order needs every requested document Signed**; For Deviation and Incomplete can be
   chosen any time and need remarks.
3. **For Document Signing** is one button in the Legal Documents card header — enabled once every
   requested document is Generated; it moves them all to For Signing.
4. **Regenerate** is allowed while a document is Generated (not after For Signing).
5. **Always open** like the Presentation (no gate on the Presentation's votes — there is no
   outcome rule yet). Docs in Order completes the step.
6. **Sample data** fills everything and agrees with itself: every requested document generated
   (fields filled), all signed (sample signed file), and the decision **Docs in Order** with
   remarks.
7. Signed uploads are kept as data URLs (same as every upload in the prototype).

## The page

```
[ Application Details card ]
Sections │ ┌ Report List ───────── compact table · View (the full-screen report viewer)
nav      │ ├ Documents ─────────── every file on the application · View / Download
         │ ├ Presented IDs ─────── Primary / Secondary · View (Front + Back in one modal)
         │ ├ Legal Documents ───── [For Document Signing]
         │ │  Document  Status (Requested → Generated → For Signing → Signed)  Updated  Action
         │ └ Legal Decision ────── Docs in Order | For Deviation | Incomplete · Remarks · Save
```

- **Report List** — the Presentation's `presentationReports` and its full-screen viewer, View
  per row (no Present all).
- **Documents** — `collectStepDocuments` (the Application Profile's Documents source): name,
  file, step, uploaded; View / Download.
- **Presented IDs** — primary / secondary type, number, expiry; View opens Front + Back in one
  `AdminImagePreviewDialog`; selfie.
- **Legal Documents** — columns Document · Status · Updated · Action. Actions by status:
  Requested → **Generate**; Generated → **Regenerate**, **PDF**, **DOCX**; For Signing →
  **PDF**, **DOCX**, **Upload Signed**; Signed → **View signed**, PDF.
- **Generate modal** — the template's fields, three per row, prefilled from the application
  (borrower, address, loan amount / term / rate, collateral and TCT, spouse, date); required
  fields gate **Generate**.
- **Legal Decision** — `AdminDecisionCard` with the three choices (segmented), Remarks, Save.

## Not in scope

- The legal team's real templates, e-signature, notary integration, per-user roles.
- What happens after Docs in Order (release / booking) — later.
