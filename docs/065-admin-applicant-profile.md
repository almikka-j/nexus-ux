# Admin — Applicant Profile

> **Maintenance rule:** update this file whenever `applicant-profile-view.tsx`
> changes — new/removed sections, changed fabricated-history rules, changed
> routing, or changes to how it's reached from `application-list-view.tsx`.
> Companion to `docs/230-project-overview.md`,
> `docs/070-account-solicitation-initial-credit-checking.md` (source of
> `bureauFindingStatus`/`stepTimestamps` referenced below), and
> `docs/225-admin-design-system.md` (the admin design system — this page
> follows it, with one documented deviation noted below).

## What this is

A read-only **borrower profile** — "who is this person, and what loans have
they applied for" — rendered by `ApplicantProfileView`
(`src/sections/admin/applicant-profile-view.tsx`) at
`/admin/applications/profile/[email]`.

It is deliberately a *person* profile, not an *application* detail screen:
loan-specific figures (amount, purpose, employment, income) live on each row
in the Loan History table, not mixed into the person's own details. This is
the second iteration of this screen — see "History" below for what changed
and why.

## How it's reached

Clicking an applicant's **name** in `ApplicationListView`
(`application-list-view.tsx`'s `handleNameClick`) opens this profile —
independent of clicking elsewhere on the row, which still routes to the
applicant's current review-step screen (Initial Credit Checking / Call
Report / etc.) for actionable rows only. This split matters: the row click
is a *work* action (go review this step), the name click is an *inspect*
action (go see who this person is), and they can both exist on the same row
without conflicting (`stopPropagation` on the name's `onClick`).

**Back** (2026-11-26) returns to the page the profile was opened from (`router.back()` — Fee Approvals, Payment Verification, a step list, the Application List …); opened in a fresh tab it falls back to Account Solicitation. It used to always go to Account Solicitation.

The **loan number** under the name (2026-11-26, `handleLoanNumberClick`) opens
the **Application Profile** — the live application's row only (the
Application Profile page shows the live application; sample rows' numbers
stay plain text).

The applicant's **name in `ApplicationDetailsCard`**, the Application
details card at the top of every process page (Initial Credit Checking,
Call Report, Requirement Checklist, Credit Investigation, Financial
Evaluation, and the rest), also links here (a `RouterLink`, `cardTitle`
style, underlined navy on hover). Added 2026-10-28.

**Sample rows** (no working step page) open this profile when the row
itself is clicked too (since 2026-11-12) — except samples at Initial
Credit Checking, which open their Initial Credit Checking Result report.

`paths.admin.applicantProfile(email)` builds the route.

## Two data sources, one component

`ApplicantProfileView` resolves `email` against two possible sources and
renders identically either way:

- **The live applicant** (`isLive = liveSignUpData?.email === email`) — real
  data from `useRegistration()` (`signUpData`/`application`) and
  `useAdmin()`'s `review` (for `stepTimestamps`/`assignedOfficer` context).
  This is the only applicant with genuine multi-step review history, since
  `AdminContext.review` is a single global slot, not keyed per-applicant.
- **A sample applicant** — looked up in `SAMPLE_APPLICATIONS`
  (`sample-applications.ts`) by email. No `review` state exists for these;
  a persistent `Alert` states "there's nothing to approve or submit here."

If neither resolves, the page renders "Application not found."

**History:** this component used to be sample-only (`SampleApplicationView`,
`sample-application-view.tsx`, route `/admin/applications/sample/[email]`),
with an application-history section built as a **step timeline** from
`review.stepTimestamps` (only meaningful for the live applicant — sample
rows only ever got one entry, their fixture's parked step). It was
generalized to also handle the live applicant, then further reworked when it
became clear "application history" should mean *loans this person has
applied for* (a per-loan record), not *review steps this one application has
passed through* (a per-step record) — see "Loan History" below.

## Page layout

The page `Container` is `maxWidth="lg"`. It was widened from `"md"` on
2026-10-28 so the Application History table (7 columns plus nested
releases) fits without scrolling. This is a page-level choice, not a
global rule.

1. **Back link** — "← Application List" (`paths.admin.applications`).
2. **Sample-only info `Alert`** — only when `!isLive`.
3. **User details card** (`adminCardSx`) — see below. First card; leads with
   the person's identity.
4. **Loan History card** — see below.

**History:** the person-identity header (avatar, name, email/mobile) used to
be its own standalone block above both cards, separate from the "User
details" card below it (which then repeated full name/email/mobile as its
own `DetailField`s under a "Contact" heading) — visually three chunks doing
overlapping work. It was merged into a single header *inside* the User
details card (no more duplicate contact fields), and User details was moved
ahead of Loan History so the page reads person-first, loans-second.

### User details card

- **Header** follows the global identity-card header pattern
  (`docs/225-admin-design-system.md`, "Identity card header"; changed
  2026-10-28):
  - `AdminAvatar size={52}` (initial on the shared per-email palette).
  - Full name in `cardTitle` (16/800), with the prefix, middle name and
    extension composed in.
  - A `StatusBadge` "Sample" (neutral) when `!isLive`.
  - One `denseSubtitle` contact line: email · `+63 {mobile}`.
  - A "Currently at {step}" `StatusBadge` toned by `STEP_TONE`.
  - The collapse chevron.
  - Nothing else duplicates the contact details.
- **Personal & ID information** and **Uploaded documents** (only when
  `application.personalInfo` exists) use the **same report layout as the Full
  Application report**. Both render the shared `PersonalIdDetailsSection` /
  `UploadedDocumentsSection` exported from `application-details-card.tsx`,
  which `ApplicationFullDetails` also uses, so the two pages can't drift apart.
  - Each section has a navy pill header with an icon.
  - Personal & ID information is a `FieldTable` with two label/value pairs per
    row: birthday, gender, civil status, ID type/number, address,
    barangay/city/province, zip code, TIN, referral source, and agent code
    (only when `referralSource === 'Agent'`).
  - Uploaded documents shows ID front/back, selfie, and business document
    (see "Document preview pattern" below).
  - The components take `personalInfo` / `financialInfo` / `selfiePhoto` as
    props rather than reading the registration context, since this page
    renders either the live application or a sample one.
  - Changed 2026-10-28. Previously these were loose `DetailField` rows under
    plain uppercase labels.

No loan-specific data (loan number, type, current step, officer) renders in
this card — see "Loan History" for where that context lives instead.

**Collapsible.** A chevron `ButtonBase` at the end of the header row toggles
local `detailsExpanded` state (`useState(true)`, defaults open), wrapping
Personal & ID information + Uploaded documents in an MUI `Collapse`. The
avatar/name/contact header itself never collapses — that's the card's
identity, not detail to hide. The chevron only renders when
`personalInfo` exists (nothing to collapse otherwise). This is a local,
purpose-built toggle rather than the shared `CollapsibleSection`
(`src/components/collapsible-section/`), because that component's header is
a plain string title and can't host the avatar/name/contact block. This is
now the documented "Identity card header" pattern in
`docs/225-admin-design-system.md`, not an exception.

## Application History

Replaced "Loan History" on 2026-10-28. One application can be released in
several tranches, so the profile lists **applications**, each with its
**loan releases**. `ApplicationHistoryTable` (local to
`applicant-profile-view.tsx`) is built on the global table primitives
(`AdminTableCard`, `adminTableHeadRowSx`, `AdminTableExpandableRow`; see
`docs/225-admin-design-system.md` §6).

- **Application No. link (2026-11-19):** the current (live) application's
  number is a navy link to its Application Profile
  (`paths.admin.applicationProfile`); past applications are fabricated and
  have no profile, so theirs stays plain text. A click on the link doesn't
  toggle the row.

- **Columns:** chevron | Application No. | Type & Purpose | Approved
  (right) | Releases (right, count) | Status (`StatusBadge`) | Date Applied
  (right).
- **First row** is always the current application: `getLoanNumber(email)`,
  status label = the current step (`STEP_LABELS[currentStep]`, tone
  `info`), Approved "—", Releases "No loan releases yet". It is not
  expandable. `currentStep` is the live applicant's most recently entered
  step (`review.stepTimestamps` in `PIPELINE_STEP_ORDER`), or a sample
  row's fixed `sampleEntry.step`.
- **Expanding a row** with releases shows a nested table: Release No. |
  Released On | Amount (right) | Term | Status (`Active` → `info`,
  `Paid Off` → `success`). Rows start collapsed. Rows without releases
  have no chevron.
- **Data:** `buildApplicationHistory({ email, current })` in
  `src/sections/admin/application-history.ts` (pure, unit-tested in
  `tests/application-history.test.mjs`).

### Fabricated past applications and releases

**This prototype tracks exactly one real application per borrower**, and
there is no loan-release model in `RegistrationContext` / `AdminContext`.
`buildApplicationHistory` therefore fabricates the rest deterministically
per email, using `hashSeed()` (a running `hash * 31 + charCode`
accumulator, never `Math.random()`), so a borrower always shows the same
history.

- **Past applications:** 0–2 (`hashSeed(email) % 3`, the same count rule
  as the former `buildPastLoans`). Each is seeded by
  `` `${email}:${index}` ``.
- **Each past application:** a `PGFC-######` number, personal/business
  type, a purpose from a fixed list, and a status. The status is
  `Cancelled` when `seed % 5 === 0`, else `Declined` when `seed % 7 === 0`,
  else `Approved`.
- **Approved applications:** an approved amount of ₱50,000–₱440,000 and
  **1–3 releases**. Releases are equal tranches rounded down to ₱1,000, so
  the total never exceeds the approved amount. They are dated 30 days
  after applying and then every 90 days, with terms of 6 / 12 / 24 / 36
  months. A release is `Paid Off` once its term has ended, otherwise
  `Active`.
- **Cancelled / Declined applications** have no approved amount and no
  releases.
- **Release numbers:** `{application no.}-R{n}`.

## Decision history

Removed 2026-11-13 — the profile no longer shows a Decision history card;
the Sales Reject reason and Reconsideration remarks/files are on the
Initial Credit Checking Result report.

## Document preview pattern

`DocumentPreview`/`BusinessDocumentPreview` (now only in
`application-details-card.tsx`, behind `UploadedDocumentsSection`; this
page's local copies were removed) use the established **small
76px-square thumbnail + label/status row** pattern shared across the admin
app (`application-details-card.tsx`, `bureau-reports-card.tsx`,
`requirement-doc-row.tsx`) — not a large aspect-ratio photo card. Each shows
a `Provided`/`Not provided` status line beneath the label, colored green
when present. `BusinessDocumentPreview` is a separate component (not just
`DocumentPreview` with a different prop) because the business document can
be a PDF — it renders via `FileThumbnail` (which already handles
image-vs-non-image), where `DocumentPreview` assumes a plain `<img>`.

## Fabricated Claims — Real vs. Simulated

Consistent with the rest of this prototype (see `docs/230-project-overview.md`'s "No
real backend" note):

- Everything under **User details** is real submitted data (or absent,
  rendered as `—`) — nothing here is invented.
- The **current loan row** in Loan History is entirely real data.
- Every **past loan row** in Loan History is fabricated (see "Fabricated
  past loans" above) — there is no real multi-loan history to draw from.
- The current-step badge/pill reflects real `stepTimestamps` for the live
  applicant; for sample rows it's just their fixed fixture step.

## Verification checklist

After changing this screen:

1. Confirm both `isLive` and sample-row cases still resolve correctly (test
   with the live applicant's email and at least one `SAMPLE_APPLICATIONS`
   email).
2. Confirm the name click in `application-list-view.tsx` still opens this
   route and doesn't also trigger the row's own click-through
   (`stopPropagation`).
3. Confirm `buildPastLoans()` is still deterministic — reload the same
   profile twice and confirm identical fake history both times.
4. Confirm any new `PersonalInfo`/`FinancialInfo` field that should be
   borrower-identity data goes in **User details**, not Loan History, and
   vice versa for anything loan-specific.
5. Run `npx tsc --noEmit -p .` and `npx eslint src --ext .ts,.tsx`.
