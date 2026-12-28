# Admin — Application Profile

> **Maintenance rule:** update this file whenever
> `src/sections/admin/application-profile/` changes, the profile's state in
> `src/auth/admin-context.tsx` (`applicationProfile`, `borrowerProfile`),
> the progress row / stage notice in `application-details-card.tsx`, or
> the Credit Scoring gate. Companion to `docs/065-admin-applicant-profile.md`
> and `docs/225-admin-design-system.md`.

## What this is

Two profiles, kept apart (as in the staging app):

- **Borrower Profile**: the borrower, across applications. CIS No., Company
  Website, Business SSS/UMID No., SEC/DTI Registration No., SEC Date
  Registered / Expiration (editable), plus Business Type, Business TIN and
  Discovery from the application (read-only). `review.borrowerProfile`.
- **Application Profile**: one application's file, which exists from the
  start and is completed by the **handling officer** as the application
  moves along. It is **required before Credit Scoring**.
  `review.applicationProfile`.

Page: `/admin/applications/[id]/application-profile`
(`paths.admin.applicationProfile(id, tab?)`; `?tab=<section>` scrolls to
that section). **A fusion of the report page and the Borrower Profile**
(Variant A, chosen 2026-11-13 from a mockup; it first copied the staging
app's tabs, then briefly used the Sections-nav layout):

1. The report shell — navy `ResultPageHeader` in **compact** mode: one row, logo · "Application Profile" · "Updated {last change}" (not "Generated"), Download at the right; the applicant, App No. and Officer move into the identity header below ("Application Profile",
   applicant, App No., Officer) with the white sheet attached below.
2. The applicant on **one compact line** (Option 2 of five mockups) —
   `AdminAvatar`, full name (a link to the Applicant Profile) + "Currently at {stage}" badge — the
   **furthest stage reached** in process order (2026-12-28: the review steps, then Loan Availment,
   Amortization Schedule, PN & Disclosure, Request Release, and **Loan Release** once the Request
   Release is approved (2026-12-29) —
   `furthestStage`); View Application opens that stage's page, then "App No. ·
   loan type · Officer"; Officer Notes (and, in Layout 1, Reports / Activity
   Log) at the right. Email and mobile are left to the Borrower Profile
   section (not repeated).
3. A progress box — "Application Profile 40% complete", bar, "N needed
   before Credit Scoring" (green "Ready for Credit Scoring" when done), and
   each missing field as a chip that scrolls to its section.
4. One section per part, each a report pill header
   (`AdminNumberedSectionHeader` with a status badge — "N missing",
   "Complete", "Optional", "After release", file count) over a **report
   table edited in place**: `FieldTable` rows whose values are
   `AdminCellInput` / `AdminCellSelect` (G35), with values from earlier
   steps shown as `AdminCellSource` ("₱450,000 from application"). Lists
   (Offered Collateral, References, Top Customer / Supplier, Business
   Reference, Loans, Credit Cards, Deposits, Co-Maker) are `FieldColumnTable`s
   with **Edit / Remove icons per row** and **Add {entry}** beside the heading —
   see *List rows — edited in place* below.

Sections follow the **loan type** (after the staging personal-loan
sample):

| Section | Personal loan | Business loan |
|---|---|---|
| Borrower Profile | CIS No., Landline No., Secondary ID + No. (editable); Mobile, Residential Address, Email, Primary ID + No., Discovery (application) | CIS No. (editable), Discovery (application) — the business's own details moved to Business Information (2026-11-26) |
| Application Info | **One Edit in the section header** (2026-11-26; Loan Information's four editable fields — Branch, Industry Type, Ave. Sales Income, Other Source of Funds — on one line in the form, 2026-11-27): Loan Information and Offered Collateral open together in one in-place form (`startAppInfoEdit`, `groupFormFields` + `listFormRows`) with one **Save Application Information**; the empty collateral list's Add opens the same form with a new row. **Loan Information**: Branch, Industry Type (sample lists), Loan Facility (Call Report), Desired Loan Amount / Terms / Purpose (application), Ave. Sales Income, Other Source of Funds (pick list `INCOME_SOURCE_TYPES` — the CI Report's Other Source of Income types, now one shared list). **Offered Collateral** (inside the same section like the staging tab): Type (pick list Real Estate / Chattel / Machineries — `COLLATERAL_TYPES`, the same labels as the Requirement Checklist's and Appraiser's Add Collateral), TCT/Ref No. (example follows the type), Market Value (₱), Location as a complete address in parts (Province → City → Barangay, Street, Zip — the profile's address editor; parts kept in `locationParts`, a location saved as one line opens in the Street field); in the table Location takes the widest column — Type / TCT / Market Value have fixed `width`s sized to the longest value each can hold ("Machineries" 112px, "TCT-2024-0000981" 168px, "₱1,000,000,000" 148px, incl. padding) and Location takes the rest (a long address may wrap) — required only when collateral was offered; an empty list shows the shared table empty state (`AdminTableEmptyState compact`, G3: icon, "No collateral added yet", "No collateral was offered on this application. Use Add to record one.") with **Add Collateral**, which opens a blank entry — every empty profile list (Loans, Credit Cards, Deposits, References, Trade References) uses the same empty state with its own Add button, and every other empty block uses it too without a button — No spouse on the application (Spouse's Information and Spouse's Work Information), No co-maker yet (from the Call Report), No documents uploaded yet, No promissory notes yet. One badge for both | same |
| Personal Info | Birthday, Gender, Civil Status, TIN, Spouse (application, read-only) | — |
| Work Info | Section "Work Information", like the staging app's Work Info tab — **one Edit in the section header** (2026-11-26): Borrower's Work Information and References open together in one form, one **Save Work Information**; the empty References list's Add opens the same form with a new row. **Borrower's Work Information:** Employment Status, Employment Type, Department & Job Title, Employer / Business Name, Office Landline No., Office E-mail, Employer / Company Address (one plain text field, not in parts), Annual Gross Income (application's monthly income × 12, correctable), Length of Service / Operation (years), Office Landline No., Office E-mail, Employment Status (application), Employment Type (Direct / Agency / Self-Employed — `EMPLOYMENT_TYPES`, the CI Report's labels), No. of Reg. / Contr. Employees, Unionized?. **Spouse's Work Information** — moved to the Spouse Information section (2026-11-26): the same fields, plus Shipname (if seafarer). **References** (list Edit): Reference Details, Relation, Contact (`references`, optional). Required stays Employer, Department & Job Title, Length of Service (provisional). The printable form shows both work groups and, for a personal loan, these References | — |
| Business Information | **Also on a personal loan** (2026-11-26) — the borrower's own business, after Work Information (before Spouse Information); same section and fields; Sections nav check once it has a Business Name; not required | see the business loan column → |
| ~~Representative~~ (removed 2026-11-27 — no section, no nav entry, not required for a business loan; stored values kept, not shown or printed) / Trade References (under Business Information, both loan types, 2026-11-26) | same as business → | **Representative** (the staging Representative tab; one Edit in the header, **Save Representative**): **Representative Details** — Authorized Person, Position / Designation, Civil Status, Birthdate (no Age — the birthdate tells it, as on the Co-Maker), Birthplace, Citizenship, No. of Dependents, Spouse's Name, Father's Name, Mother's Maiden Name; **Contact Details** — Mobile, Tel., Email; **Address Details** — Residential and Permanent Address (in parts) each with Address Type / Insured. **Trade References**: **Top Customer** and **Top Supplier** (Company, Contact Person, Designation, Contact No., Email — `topCustomers` / `topSuppliers`) and **Business Reference** (the former trade references list), each list with its own Edit. Required (business loan): Authorized Person, one Business Reference. Sample data fills all of it |
| Business Information / Representative / Trade References | — | **Business Information** (2026-11-26, like the staging Business tab; one Edit in the header, one **Save Business Information**): **Business Details** — Business Name, Business Owner (the applicant's name, correctable), Type of Business, Years in Operation, SEC / DTI Registration No., Date Registered, Expiry Date, UMID / SSS No., TIN, With Active Check, No. of Reg. / Contr. Employees, Unionized? (the business's own — `businessRegEmployees` / `businessContrEmployees` / `businessUnionized`, apart from the employer's in Work Information), Business Website; **Contact Details** — Mobile Number, Tel. No., Email Address; **Business Address Details** — Address (in parts), Address Type, Address is Insured. Sample data fills all of it / Name, Position, Contact / list |
| Loans | The staging Loans fields, three per row to save space: Financial Institution · Loan Facility · Approved Loan Amount (₱) → Loan Balance (₱) · Loan Terms (months) · Maturity Date → Loan Collateral (whole row; a pick list — the Call Report's `COLLATERAL_DECLARATION_OPTIONS`). List fields can set `kind` (integer / date), `suffix`, `placeholder`, `span` (twelfths of the form row) and a shorter table `column` title; the table fixes the short columns' widths (Approved Amount 148, Balance 112, Terms 104, Maturity 112px). Status was dropped (not on the staging form) | same |
| Credit Cards | The staging Credit Card fields in the system format: Card Issuer (whole row; the same bank pick list as the Deposits' Bank — `PHILIPPINE_BANKS` — and the same 270px table width) → Credit Limit (₱) · Outstanding Balance (₱) · Expiry Date (date). Status dropped (not on the staging form). Table widths fixed for the short columns (148 / 168 / 128px) | — |
| Deposits | The staging Deposit fields in the system format, three per row: Bank (pick list — the Bank Statement's `PHILIPPINE_BANKS`) · Branch · Account Name → Account Type · Account Number · Date Opened → Contact Person ½ · Contact Number ½. Balance dropped (not on the staging form). The table shows every detail in five columns, each with a muted second line where it pairs (list field `sub`): **Bank** (270px min) over its branch · Account Name (150px min) · **Account Type** over the date opened (MM/DD/YYYY) · Account No. · **Contact Person** over the contact number | same |
| Co-Maker | Co-makers added on the profile (list Edit, `comakers`) with **the universal co-maker fields** (2026-12-28 — the same fields, labels and order as every Add / Edit Co-maker, docs/225 § Co-maker form; 12-track spans of 4, Complete Address 12, Remarks 8; `relation` is now `relationshipToBorrower`, older entries hydrate). The table shows the full name (`comakerName`, a table-only `derive` column) then Birthdate, Birthplace, Civil Status, Citizenship; the Call Report's co-makers are collated into the same table after them (`listExtra.comakers`, read-only — now with every detail; a name already added on the profile isn't repeated). The printable form lists both, with Contact and Occupation | — |
| Documents | (Rendered by the shared `StepDocumentsBrowser`, 2026-11-26 — also the Legal page's Documents.) **Every file uploaded for the application, across the steps** (`collectStepDocuments` in `application-documents.ts`): Borrower Application (ID front / back, selfie, business document), Initial Credit Checking (justification document, CIBI / LOANDEX / CIC / CMAP / NFIS-BAP / PGFC Exposure reports, Decision History proofs), Requirement Checklist (documents and each collateral's documents), Credit Investigation (checklist, the CI Report's additional documents, transcript, CI fee proof), Appraisal (fee proof, the appraiser's report file, photos, lot plots, chattel / machineries attachments) and Financial Evaluation (bank statements, additional financial files) — plus **documents added on the profile** (`addedDocuments`: Document Name · Remarks · File (image / PDF, `AdminFileDropzone`)). Shown as **one collapsible card per step** (`CollapsibleSection`: step name, "N files" badge, "Last uploaded MM/DD/YYYY"), closed until opened except **Added on the profile**, which is the first card (newest first), then the steps in their order; inside Requirement Checklist the files are grouped again — **Main documents** (open), then **Collateral {TCT / ref no.}** per collateral (each collapsible, `StepDocument.group`). A **search** box over the cards (document, file name, remark, group) opens every matching group; no match shows the compact empty state. Inside, the files are a **file list** (Option 1, not a table): the file badge `AdminFileTypeBadge` (G41 — the same icon as a picked file in the upload dropzone), the document name in bold, then file name · upload date · who uploaded ("added on the profile" for those), the remark in italics under it when there is one, and the actions on the right. Upload date (local MM/DD/YYYY; the seeded sample documents carry a sample date two days before the sample was made — `sampleUploadedAt` in admin-context, which also fixes older sessions seeded with the epoch) · Remarks · Actions: **View** (image → preview dialog, PDF → new tab), **Download** (`downloadAdminFile`), **Delete** (added ones only, `ConfirmDialog` destructive, audited; a step's file is kept by that step — the button is disabled with "delete it there"). View / Download are disabled for a step that kept only the file name (bank statements, CI transcript). Files stored as `blob:` links by a step only open in the session that uploaded them. **Add Document** is a header button (the small navy text button, like Edit): it opens one new document above the list, which stays in view — Document Name (type-ahead: MUI `Autocomplete freeSolo` suggesting the document names the app already uses — `DOCUMENT_NAME_SUGGESTIONS` from the Credit Investigation / Financial Evaluation / Appraisal checklists — plus names added before; any new name is accepted) · Remarks, then the file (dropzone); **Save Document** stays disabled until it has a name and a file (`AdminInlineEdit saveDisabled`), and the add is audited. With no files at all, the empty state carries the Add button |
| Promissory Notes | **Inside Documents (2026-11-19, no section or nav item of its own):** a "Promissory Notes" group at the bottom, after the steps' files (open by default), one file-list row per note — the file badge, "Promissory Note N", file · upload date · who uploaded, the remark — with View · Download · Delete (confirm "Delete this promissory note?", audited, toast). Added through **Add Document**: "Promissory Note" is the first name suggestion, and a document saved under that name joins the promissory notes (`profile.promissoryNotes`, toast "Promissory note added"). Sample data still adds one signed note. |

Required fields still missing show a red asterisk.

## Required fields and stages (PROVISIONAL — confirm with Credit Policy)

`PROFILE_REQUIREMENTS` in `application-profile.ts` — each with the stage
where it is naturally collected:

- **Call Report:** Branch, Industry Type; personal loans also Employer /
  Company, Position, Years Employed; business loans also Business Name,
  Address, Years in Operation, Representative, ≥1 Trade Reference.
- **Requirement Checklist:** Offered Collateral (when collateral offered).
- **Financial Evaluation:** Ave. Sales Income, Other Source of Funds.

Loans and Deposits are optional. `profileCompleteness(profile, context)`
returns `{ total, done, percent, missing }`;
`useApplicationProfileStatus()` applies it to the live application
(business loan = loan type business or Business Owner; collateral = the
application's yes/no).

## How the officer knows

1. **Progress on every step** — a thin grey strip along the foot of the
   Application Details card (top of every process page; chosen from five
   layouts, 2026-11-13): full width — "Application Profile 40% · 3 missing" on
   the left, a slim progress bar filling the middle, **Complete ›** on the right (opens the profile at the first missing tab
   in a new tab); "Complete" + View › once done.
2. **Due at this stage** — pages pass `profileStage`; an info notice under
   the card lists the missing fields due at this step or earlier, with
   Complete Profile.
3. **Gate at Credit Scoring** — the Draft actions card shows "Complete the
   Application Profile before scoring" with the missing fields, and **Set
   for Approval** is disabled until it's complete. Credit Scoring's own
   input card was renamed **Scoring Inputs** to avoid two "Application
   Profile"s.

## Layouts (floating settings)

Full width, **Back** above the columns (so they line up — `ResultPageHeader hideBack`), with the **Sections** nav (`AdminSectionNav`, sticky) on the
left — a red dot (`flag`) marks a section with required fields missing —
and the report-style profile in the centre. Two layouts, switched from the
floating settings button ("Layout 1 / Layout 2"), remembered per viewer in
localStorage:

- **Layout 1** (default): no right column; **Reports** and **Activity
  Log** are buttons beside Officer Notes that open them in `AdminSidePanel` drawers (the Officer Notes look); the
  page is capped at 1360px and centred (was 1240px — widened a little so the tables and forms breathe).
- **Layout 2**: full width with a sticky right column — **Reports** (links,
  "View ›" / "Not yet") and **Activity Log** (latest 5, Show all). Below
  `lg` it drops under the profile.

(The two were swapped on 2026-11-13; the saved choice moved to
`hhc-lms-application-profile-layout-v2`, values `buttons` / `side`.)

## Officer Notes, Reports, Activity Log, Download

- **Officer Notes** (button by the name) opens the officer-notes history.
- **Reports** (2026-12-28) — the side panel (Layout 1, the header button) or the right column (Layout
  2) lists every report: Full Application, Initial Credit Checking Result, Call Report, Credit
  Investigation Report, the Financial Evaluation reports, Credit Scoring, Credit Approval, Processing
  Slip, Amortization Schedule, Promissory Note, Disclosure Statement. **View ›** opens that one report on
  its own in a dialog (`ReportsDialog`, `sections/admin/reports/`) with the blue report header and Close.
  No new tabs and no "Not yet": a blank step shows sample data (an in-memory copy, never saved), as the
  header says. It replaced the nav's ⋯ Reports page. Appraisal reports (per bundle) are not listed yet.
- **Activity Log** (right column or dialog) — newest first, built by `buildActivityLog`
  (`application-activity.ts`) from what the review already records:
  application submitted, each step started / completed, Call Report
  submitted / approved (by), Credit Scoring and Credit Approval submitted /
  decided (by), Sales Reject / Reconsideration (by, remarks).
- **Download** (the export icon at the top right of the navy report header, like the report pages') opens `/admin/applications/[id]/application-profile/print`
  (`ApplicationProfilePrintView`) in a new tab — the **Consumer Application
  Profile** laid out like the LMS PDF (letterhead, navy section bars: Client
  Details, Loan Details, Spouse Information, Client Presented ID, Work /
  Business Information, References, Existing Loans, Bank Deposits, Credit
  Card, Co-Maker Details; name + date applied; the e-record disclaimer; page
  2 Terms & Conditions + Authorization and Undertaking + the acceptance
  line). It opens the browser print dialog → **Save as PDF**; print CSS
  hides the admin chrome. Fields the system doesn't capture (place of
  birth, citizenship, mother's maiden name, address types / insured) print
  blank. The PDF's full Privacy Policy text is not reproduced yet.

## Personal Info belongs to the borrower (2026-11-13)

Personal Info is the **borrower's**, not one application's: editing it
updates the **Borrower Profile** (`review.borrowerProfile` — the person's
master record in this prototype), so later applications use it, while the
submitted application stays as filed (flagged as corrected). For a personal
loan it is **one section headed "Personal Information"** (like the staging
app's single tab) with the staging groups as sub-headings. The Sections nav
uses the same names as the headers — Application Information, Personal
Information, Work Information, Business Information, Spouse Information (in that order, 2026-11-26), … **Order:** the **Application Information** section comes first, then Personal Information (Borrower Profile
for business), in both the page and the Sections nav. Loan Information has no
sample-list note under it anymore (Branch / Industry lists are still samples
until the official ones are set).

- **Personal Information** — Name (application), CIS No., Birthday,
  Birthplace, Civil Status, Citizenship, Gender, Mother's Maiden Name, TIN,
  Discovery (beside TIN, so the row is full).
- **Contact Details** — Mobile (application) and Tel. Number on one line,
  Email (application, not editable here) on its own line.
- **Addresses** — **Permanent first, then Residential** (2026-11-26):
  Permanent (address, type, insured) and Residential (address from the
  application + Address Type + Address is Insured) — one table, one Edit
  ("Save Addresses"). In the form, Residential has a **Same as Permanent
  Address** checkbox (`AdminChecklist`, stored as
  `borrowerProfile.residentialSameAsPermanent` Yes / No, audited): ticked, no
  typing — the permanent address (and its type / insured) shows instead (nothing while it is blank), and
  on save the residential address, its parts, type and insured take the
  permanent's. Sample data: No. **The same on every Residential / Permanent pair** (2026-11-26) — the spouse's (Spouse's Details; `spouseResidentialSameAsPermanent`) and the representative's (Address Details; `representativeResidentialSameAsPermanent`, sample Yes): Permanent first, Residential with the checkbox (`SAME_ADDRESS_PAIRS`, applied on every save). Each address's Type / Insured
  row sits right under it (labels "Address Type" / "Address is Insured",
  short enough for one line; the same in Spouse's Information). Every
  field table's label column fits the page's longest label (`labelWidth`:
  216px personal — "Employer / Company Address" (Work Info); 188px business —
  "SEC / DTI Registration No."). Address
  Type uses the CI Report's list (`ADDRESS_TYPES` in
  src/utils/borrower-options.ts: Own / Rent / Rent-free).
- **Presented IDs** — Primary (type / no. from the application + Expiry) and
  Secondary (type, no., expiry) as a column table. Image column: one **View** per ID
  opens Front and Back together in one modal, side by side with their labels
  (2026-11-26; `AdminImagePreviewDialog` `images`).
- **Spouse Information** (2026-11-26 — its own section after Personal
  Information, personal loans only; in the Sections nav too): every spouse
  detail in one place, two groups under **one Edit in the section header**
  (one form, one **Save Spouse Information**) —
  **Spouse's Details** (name and birth date from the application, Birthplace,
  Citizenship, Mother's Maiden Name, contact — mobile, tel, email —
  residential (from the application) and permanent address with type /
  insured) and **Spouse's Work Information** (moved from Work Information).
  Without a spouse: one "No spouse on the application." empty state.

Corrections to application values (`auto` cells) and every change to these
fields go to `borrowerProfile.overrides` / `borrowerProfile.audit`;
application fields (Branch, Work Info, …) to `applicationProfile.audit`.
The edited mark and the Activity Log read both. Business loans keep the
Borrower Profile section (company website, SEC/DTI, …). The PDF prints the
new fields. The identity block's leading visual is the Application
Details card's clipboard icon tile (not an avatar).

## Editing — one group at a time, in place (2026-11-13)

Sections are **read-only** report tables (`AdminCellValue`, `AdminCellAuto`
cells). Each **group** has its own **Edit** — inside Personal Info that is
Personal Information, Contact Details, Addresses (Residential and Permanent
together), Presented IDs — **since 2026-11-27 Personal Information also has one Edit in its header** for all four (Personal Information, Contact Details, Addresses, Presented IDs with the ID image uploads; one **Save Personal Information**); Application Information, Spouse Information and Work Information have **one Edit each, in the section header**, opening all their groups / lists in one form (`startGroupsEdit`, `startAppInfoEdit`, `startWorkEdit`, 2026-11-26);
single-group sections (Application Info, Work Info, Business,
Representative, the business Borrower Profile) keep the Edit in the section
header. Edit turns **only that group** into a form **in place** — no modal —
inside `AdminInlineEdit` (G38): outlined-label fields in **three columns** on desktop (two on tablets, one on phones; 12px gaps and 12px box padding like Initial Credit Checking's CIBI form; full-width fields such as addresses go last so the rows above stay whole; a list entry puts all its fields in one row), then
Cancel / "Save Contact Details". One group is open at a time (`editing`);
its Edit button hides while open. Fields register themselves per group
while the tables render (`fieldsFor(group)`), so the table and its form
can't drift. Saving writes each changed field where it belongs and audits
it (`saveFields`): application fields on `applicationProfile`, the
borrower's details on `borrowerProfile`, and corrections to application
values in `borrowerProfile.overrides`. Lists are edited row by row — see
*List rows — edited in place* below. Loan details from the application / Call Report,
Email and Gross Monthly Income are not editable here. (Replaces the
per-section `AdminEditDialog` and, before it, inline cell editing.)

### List rows — edited in place (2026-12-03, docs/225 G45)

Every profile list — Offered Collateral, References, Top Customer, Top
Supplier, Business Reference, Loans, Credit Cards, Deposits, Co-Maker — edits
**one row at a time, like Reviews and Approval's Collateral Amendments**:

- **Per row:** small neutral icon buttons at the row's end
  (`adminRowIconButtonSx`, pencil / trash, grey → navy, never red) in
  `FieldColumnTable rowActions`. **Edit** opens that row's fields in a
  full-width box **right under the row, inside the table**
  (`AdminTableEditPanel` via `rowDetail`) with Cancel / **Save Changes**.
  **Remove** asks first (`ConfirmDialog`, neutral "Remove") — "Remove this
  loan?" — then removes it, audits it and shows "{Entry} removed".
- **Add:** an **Add {entry}** button beside the list's heading (section
  header for Loans / Credit Cards / Deposits / Co-Maker; beside the
  sub-heading for Offered Collateral, References and the three Trade
  References lists) opens a new entry above the table (`AdminInlineEdit`,
  **Add {entry}**). An empty list keeps its empty state's Add, which opens
  the same form. Save stays disabled until something is typed.
- **One edit at a time:** while anything on the page is being edited the
  row icons and Add buttons are disabled.
- **No section-level list editing any more:** the Application Information
  and Work Information header Edit now open only Loan Information /
  Borrower's Work Information; Offered Collateral and References edit row
  by row like the rest. The list-only sections (Loans, Credit Cards,
  Deposits, Co-Maker) have no header Edit — just Add.
- The Call Report's co-makers in the Co-Maker table stay read-only (no
  icons). Each save / remove records one audit entry ("Loans — 1 entry →
  2 entries"). State: `editing` = `row:{list}:{id}` / `add:{list}:{id}`
  over the shared `listDraft`; `startRowEdit`, `startRowAdd`, `saveRow`,
  `removeRow`, `entryFields`, `listAddButton`, `listHeading`.

**Save / Cancel** sit under the fields like the Credit Investigation's
"Add document" form: 12px above, small buttons, grey Cancel, navy Save.

**Field names** sit on the field's border (MUI outlined label), like the
Call Report's Interaction Record — not a separate label above the field.

**Addresses in parts** — every address (Residential, Permanent, the
spouse's two, Business, Employer) is edited as its parts, like the CI
Report and the borrower's onboarding: Province → City / Municipality →
Barangay (the sample lists in `src/utils/ph-address.ts`; free text when the
list has none), House / Unit No., Street, and Zip Code — a known zip fills
Province and City. The table still shows the whole address,
`composeAddress(parts)` ("street, barangay, city, province, zip"); the
parts are saved beside it in `addressParts[fieldId]` on the borrower or the
application (same owner as the field). An address with no saved parts
opens with the application's own parts (residential, as filed) or the whole
text in Street, so nothing is lost. An address's Address Type and Address
is Insured are edited inside its block, right under Street / Zip
(`partOf`).

**Presented IDs images** — in the IDs table itself: an **Image** column
with **View** (or **Front** · **Back** when both sides exist) that opens
the image full size in a modal (`AdminImagePreviewDialog`, G40 — not a new tab), "Not provided" when there is
none, and a **Selfie with ID** row; a replaced image carries the edited
mark with its history. **When the ID changes**, the officer
replaces its image in the same Edit: the form lists the four ID image
slots (Primary / Secondary × Front / Back), each with its name, **View
current**, and the admin upload dropzone (`AdminFileDropzone single
imagesOnly` — pick one image, ✕ to remove it before saving), and warns when an ID's type or number changed without a
new image ("The Primary ID changed — upload the new ID's image…"). A new
image is saved on the Borrower Profile (`borrowerProfile.idImages[slot]`,
a data URL), shown "Updated on the profile", and audited ("Primary ID —
Front image — Previous image → New image uploaded"); the application keeps
the image it was filed with.

**Form order** (`FORM_ORDER`, by field id) — related fields side by side:
Personal Information = Birthday, Birthplace, Gender · Civil Status,
Citizenship, Mother's Maiden Name · CIS No., TIN; the business Borrower
Profile = Business Type, Business TIN, SSS / UMID · SEC / DTI No. and dates
· CIS No., Website, Discovery; Spouse = name, birth date, birthplace,
citizenship, mother's maiden name, contact, then the two addresses; Work
Info (borrower's and spouse's) follows the staging form, on a 12-track grid
where a field's `span` sets its width (quarter 3 / third 4, the default /
half 6 / `wide` = whole row): Employment Status ¼ · Employment Type ¼ ·
Department & Job Title ½ → Employer / Business Name ½ · Office Landline No. ¼
· Office E-mail ¼ → Employer / Company Address (whole row) → Annual Gross
Income ½ · Length of Service / Operation ½ (spouse: thirds, + Shipname) →
No. of Reg. · Contr. Employees · Unionized? (thirds). The read-only tables
use the same order. The borrower's Annual Gross Income starts as the
application's monthly income × 12 and can now be corrected (an override).

**Section headers** — no "Optional" badge (only "N missing" / "Complete" on required sections). An empty list shows only its empty state's **Add** button; the list's **Edit** appears once it has entries (`listEdit`). Every birthday field is labelled **Birthdate**.

**Saved message** — every group or list save shows the floating `AdminToast` ("{Group} saved", e.g. "Loans saved"); Add Document shows "Document added", Delete "Document deleted".

**View Application** (2026-11-19) — the first header button (before Officer Notes / Reports / Activity Log) opens the application's page at the step it is on now (`STEP_PAGE[currentStep]`, Initial Credit Checking … Credit Approval). The Borrower Profile's Application History links the current application number here.

**Sections nav checks** (2026-11-19) — a complete section gets a green check, one with something missing keeps the red dot: Application Information (with its Offered Collateral) and Work Information / Business / Representative / Trade References when nothing required is missing; Personal Information / Borrower Profile always (it comes from the application); Loans, Credit Cards, Deposits, Co-Maker (profile or Call Report co-makers), and Documents (promissory notes included) once they have an entry. The nav column is 232px so every name stays on one line with its check.

**Paired columns** (2026-11-14) — a detail that belongs to another sits under it as a muted second line (`stackedCell`; list field `sub`), and the header names both ("Bank / Branch"), so tables need fewer columns: Loans = Institution / Facility · Approved Amount · Balance · Terms / Maturity ("Matures MM/DD/YYYY") · Collateral; Credit Cards = Card Issuer / Expiry ("Expires …") · Credit Limit · Outstanding Balance; Deposits = Bank / Branch · Account No. · Account Name · Account Type / Opened · Contact Person / No.; Offered Collateral = TCT / Ref. No. · Type · Market Value · Location; Co-Maker = Name / Relation · Birthdate · Birthplace · Civil Status · Citizenship (2026-11-19: account no./name and the co-maker's four details split back into their own columns); Presented IDs = Category · ID Type / No. · Expiry · Image. Amounts that are compared row to row (Approved / Balance, Limit / Outstanding, Market Value) stay in their own columns. References and Trade References keep three columns — paired, they looked empty.

**Column order** — each table leads with the field that identifies an entry, then how it relates, then the details; where that differs from the form's order the list sets `tableOrder` (form unchanged): Offered Collateral = TCT / Ref. No. · Type · Market Value · Location; Deposits = Bank (branch) · Account No. · Account Name · Account Type (date opened) · Contact Person (number); Co-Maker = Name · Relation · Civil Status · Birthdate · Birthplace · Citizenship. Loans, Credit Cards, References, Trade References and Presented IDs already lead with their identifier.

**Table display** — no shaded first column and dashed lines between rows (`FieldColumnTable labelColumn={false} dashed`; the Documents file lists use the same dashed line); dates read MM/DD/YYYY everywhere in the profile's tables and the printable form (`formatProfileDate`; stored as yyyy-mm-dd). A list table's column `width` is a *minimum* (`minmax(width, 1fr)`) and the spare room is shared equally, so columns stay evenly spaced; only a list with an address (Offered Collateral) keeps its other columns at their fixed width and gives the address the rest.

**Same field, same input (2026-11-14 audit)** — every profile field takes the input type and option list the same field has on the other pages: Gender / Civil Status / ID Type / Discovery / Employment Status from `borrower-options.ts`; Address Type and Other Source of Funds from the CI Report (lifted to `ADDRESS_TYPES` / `INCOME_SOURCE_TYPES`); Employment Type and Unionized as the CI Report; Collateral Type as the Appraiser; Loan Collateral from the Call Report's collateral list; Deposit Bank from the Bank Statement's `PHILIPPINE_BANKS`. Fields that are free text elsewhere stay free text (Financial Institution, Loan Facility, Relation, Account Type, Credit Card Issuer / Status). No other page has: Mother's Maiden Name, CIS No., Address is Insured, ID expiry, spouse mobile / e-mail, Industry Type, Ave. Sales Income, credit cards — those keep the profile's own format.

**Field formats** — each field takes the same format it has elsewhere
(borrower forms and docs/225 "Form fields"): amounts as `NumericFormat`
with separators and the bold info-blue ₱ (lists too), Mobile Number with
the `+63` prefix (stored `+63 9…`), TIN as `000-000-000-000`, native date
fields (Birthday, ID expiry, SEC dates), integers with a unit (Years
Employed / in Operation → "years", also shown in the table), addresses
across both columns, and pick lists — Civil Status, Gender, Discovery,
ID Type, Employment Status — from `src/utils/borrower-options.ts`, the
same lists the borrower's onboarding uses. A stored value no longer in a
list stays selectable.

## Values from earlier steps, corrections and the audit trail

- A value that came from the application or the Call Report shows as the
  value + a grey link icon (`AdminCellAuto`): hover — "From the
  application / Call Report — click to open it"; click opens the Full
  Application / Call Report. A legend under the progress box explains it.
- Borrower and personal details (Mobile, Residential Address, Primary ID /
  No., Discovery, Birthday, Gender, Civil Status, TIN, Spouse, Employment
  Status, Business Type / TIN) can be **corrected here** with the pencil;
  the correction is stored in `applicationProfile.overrides[field]` and
  used by the page and the PDF. Loan details (Loan Facility, Desired Loan
  Amount / Terms / Purpose), Email and Gross Monthly Income are changed at
  their source only.
- **Audit trail — changes pile up:** every saved change — a correction,
  a profile field, a Borrower Profile field — is **appended** (never
  replaced) to `applicationProfile.audit` / `borrowerProfile.audit`
  ({field, label, from, to, by, at}); `by` is the signed-in admin. The cell
  shows a subtle edited mark — a small grey history icon (amber on hover)
  whose tooltip lists **every change to that field, newest first**:
  "Edited 2 times · newest first", then per change who, when, and “from” →
  “to” (`lastEdit(field)` passes the whole `history` to
  `AdminEditedChip`). Each change is also its own Activity Log entry
  ("Residential Address edited — by … “old” → “new”"). List rows record one
  entry per save ("Loans — 1 entry → 2 entries").
- **In the application itself** — the Full Application page and the
  Applicant Profile (live applicant) keep the borrower's submitted value
  but flag a corrected field (Address, Birthday, Gender, Civil Status, ID
  type / number, TIN, Referral source) with the same subtle edited mark; its
  tooltip reads "Corrected on the Application Profile by {who} · {when} →
  “{new value}”" (`useProfileCorrections`, `PersonalIdDetailsSection
  corrections`).

## Sample data

Opening the page with an empty profile fills sample data once
(`buildSampleApplicationProfile` / `buildSampleBorrowerProfile`), matching
the sample application: Branch from the applicant's city (else Head
Office), Industry Type by loan type, Ave. Sales Income = the application's
monthly income, two trade references, one existing loan, one deposit, one signed promissory note (the app's sample PDF, uploaded a day earlier by the assigned officer), a CIS
No., one Offered Collateral (Real Estate, TCT-2024-00981, ₱1,200,000, a
Makati location in parts — always, so the table has a row without typing;
optional when none was offered); business, representative and SEC/DTI rows
only when the application is a business loan. It also includes a **sample correction** (`buildSampleCorrections`): the Residential Address corrected to "12 Rizal Street, Poblacion, {city}, Metro Manila" a day ago, and Branch filled two days ago, by the assigned officer — so the Edited chip, the Activity Log entries and the Full Application flag are visible. The floating settings
button toggles **Fill with Sample Data / Remove Sample Data**. Until the
page is opened, other steps show the profile as incomplete. Demo content
only.

## Open items

- Required fields and their stages (Credit Policy).
- Official Branch and Industry Type lists (sample lists for now, labelled).
- Listing badge "Profile incomplete" — planned, not built yet.
- Sample applications have no Application Profile (live application only).
