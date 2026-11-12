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
that section). **Same layout as the process pages** (redesigned
2026-11-13 — it first copied the staging app's tabbed page):

1. `ApplicationReviewHeader` ("Application Profile") and the
   `ApplicationDetailsCard` (its profile strip hidden here —
   `hideProfileStrip`).
2. A summary notice — warning "40% complete · 3 needed before Credit
   Scoring" with each missing field as a chip that scrolls to its section;
   success "Application Profile complete" when done.
3. The sticky **Sections** nav (`AdminSectionNav`) beside one card per
   section; each card has a title, subtitle and a status badge — "N
   missing" (warning), "Complete" (success), "Optional", "After release",
   or the file count:

| Section | Fields |
|---|---|
| Borrower Profile | CIS No., Company Website, Business SSS/UMID No., SEC/DTI No., SEC dates (editable); Business Type, Business TIN, Discovery (from the application) |
| Application Info | Branch, Industry Type (sample lists), Loan Facility (Call Report), Desired Loan Amount / Terms / Purpose (application), Ave. Sales Income, Other Source of Funds |
| Offered Collateral | List — type, TCT/Ref No., market value, location (only when collateral was offered) |
| Business | Business Type (application), Business Name, Address, Years in Operation |
| Representative | Name, Position, Contact |
| Trade References | List — name, relationship, contact |
| Loans | List — institution, amount, balance, status |
| Deposits | List — bank, account type, balance |
| Documents | What was uploaded — read-only |
| Promissory Notes | Placeholder until the loan is released |

Lists use `AdminEntryCard` + `AdminAddEntryButton`; fields are
`AdminLabeledField` with `adminFieldSx`; fields filled by earlier steps are
greyed with a "From …" note. Required fields still missing show a red asterisk.

## Required fields and stages (PROVISIONAL — confirm with Credit Policy)

`PROFILE_REQUIREMENTS` in `application-profile.ts` — each with the stage
where it is naturally collected:

- **Call Report:** Branch, Industry Type, ≥1 Trade Reference; business
  loans also Business Name, Address, Years in Operation, Representative.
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

## Open items

- Required fields and their stages (Credit Policy).
- Official Branch and Industry Type lists (sample lists for now, labelled).
- Listing badge "Profile incomplete" — planned, not built yet.
- Sample applications have no Application Profile (live application only).
