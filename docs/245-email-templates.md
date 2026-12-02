# Admin — Email Templates

> **Maintenance rule:** update this file whenever
> `src/sections/admin/email-templates/` changes (a template added, its
> wording, merge tags or layout). Companion to
> `docs/225-admin-design-system.md` (the page uses the admin cards,
> `AdminSectionNav`, `AdminChoiceTabs`, `FieldTable`) and
> `docs/165-request-report-approvals.md` (the approvals the reminders are
> about).

## What this is

A **reference page for the developers**, not part of the loan workflow:
`/admin/email-templates` (`paths.admin.emailTemplates`), opened from the
settings menu → Reference → **View email templates**. No email is sent
from this prototype.

Layout (full width): the standard page header (`pageTitle` "Email Templates", one-line `pageSubtitle`) and an info notice listing what is still to be decided, the template list on the left
(`AdminSectionNav` in picker mode, "Approval reminders": Per application ·
Grouped applications) and, on the right, **only the selected template's
card** — clicking another template swaps it (no scrolling). The card:
name and summary, **Preview | HTML** tabs, a FieldTable (When sent, To,
Subject, Preheader), then the merge tags.

- **Preview** renders the email with sample data in an `iframe` (its own
  document, so the app's styles don't leak in).
- **HTML** shows the source with `{{merge_tags}}` and a **Copy HTML**
  button.

## The templates

`approval-reminder-templates.ts` builds each email from data
(`buildSingleReminderEmail`, `buildDigestReminderEmail`), so the preview
(`*_SAMPLE`) and the copyable source (`*_TAGS`) come from the same code.
Email-safe HTML: 600px tables, inline styles, Inter (Google Fonts link; system sans fallback) at regular weight with 500–600 only for emphasis, no other external CSS.
Laid out like a letter (2026-11-13, after the sample PGFC client email): a 16px-rounded white box (Outlook desktop shows square corners),
a **navy header like the report pages** — white logo
(`public/logo/logo-full-white.png`, `{{logo_white_url}}`), the title and a
meta line — then a roomy white body, then a footer with the colour logo
(`public/logo/logo-full.png`, `{{logo_url}}`), "© {{year}} PG Finance. All
rights reserved.", the do-not-reply + Data Privacy Act confidentiality
line and PG Finance's email-security disclaimer. Logos are PNG (email
clients don't render SVG) and must be hosted, absolute URLs. Values are HTML-escaped.

1. **Approval reminder — per application.** One application whose
   approval has been pending too long. Subject "Approval overdue:
   {{application_no}} ({{borrower_name}}) — pending {{days_pending}}
   days"; details table (Application No., Borrower, Loan, Waiting for,
   Submitted by / on, Pending for — highlighted); **Review Application**
   button.
2. **Approval reminder — grouped.** All of one Head's overdue approvals in
   one email, oldest first. Subject "{{total_pending}} applications are
   waiting for your approval"; two figures (Waiting for approval, Oldest
   pending); a list (Borrower + App No., Waiting for + amount, days pending
   + Review link per row — the row repeats per application); **Open Report
   Approvals** button.

3. **Loan approval — to the client** (2026-12-03, docs/218). Sent from Reviews and Approval after the
   officer has told the borrower by phone and generated the Approval Letter (**attached**; the card
   shows an Attachment row). Subject "Your PG Finance loan is approved — {{application_no}}"; a
   details table (Application No., Loan, Approved Amount, Term, Interest Rate, Collateral) and, when
   the approval needs it, a highlighted **Additional Collateral Needed** row with a line asking the
   client to tell their officer if they agree (both left out when `{{additional_collateral}}` is
   blank); Next steps (read, sign and return the letter; loan documents next); the officer's name and
   phone. Its footer speaks to the client (no reply; contact your officer; Data Privacy Act; we never
   ask for your password or PIN) instead of the staff confidentiality line (`frame(..., note)`).
   The list on the left is now titled **Templates** (Reminder — per application · Reminder — grouped
   · Loan approval (client)).

## Open items (need a business decision)

- The pending **threshold** that triggers a reminder (`{{threshold_days}}`;
  the sample uses 3 days) and how often it repeats.
- Which **Head** receives each approval type (`{{head_name}}`).
- Whether the per-application and grouped emails are both sent, or one
  replaces the other (e.g. grouped daily, per-application only for very
  old items).
- The real LMS URL (the sample uses `lms.pgfinance.example`).
