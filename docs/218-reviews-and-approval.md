# Reviews and Approval (Application → Reviews and Approval)

> **Maintenance rule:** update this file whenever `src/sections/admin/reviews-approval/*` or the
> Reviews and Approval step wiring change. Companion to `docs/215-presentation.md` (the step before
> — its Decision leads here) and `docs/220-legal.md` (the step after).

## What it is

A step **between the Presentation and Legal** (2026-12-02): `ReviewStep` `'reviewsApproval'`, route
`/admin/applications/[id]/reviews-and-approval` (`paths.admin.reviewsApproval(id)`), nav
**Reviews and Approval** under Presentation, its own listing `applicationsByStep('reviewsApproval')`.
The Presentation's **Proceed to Reviews and Approval** opens this page.

## The page (`reviews-approval-view.tsx`)

`ApplicationReviewHeader` → `ApplicationDetailsCard` → Sections nav beside separate cards, **read-only
for now** — everything comes from `review.presentation`:

1. **Presentation Decision** — the decision badge (Proceed to Reviews and Approval / Proceed to
   CRECOM / Proceed to EXECOM / Declined), when and by whom; the members selected for CRECOM / EXECOM,
   or the Decline remarks.
2. **Votes** — the Presentation's vote progress and attendee table (`PresentationVotes`, shared with
   the Presentation's Voting card).
3. **Legal Notes** — the presenter's notes for the legal team.

No state of its own; never stamped completed (`STEP_COMPLETED.reviewsApproval` → false).

## Pending from the business (not built)

- This step's own actions (who reviews / approves here, and its outcome).
- The real CRECOM / EXECOM member lists (`COMMITTEE_MEMBERS` holds prototype names).
