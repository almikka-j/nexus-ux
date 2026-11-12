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

Layout (full width): page title and intro, the template list on the left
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
Email-safe HTML: 600px tables, inline styles, Arial, no images or external
CSS; a white header with the **PG Finance logo** (`public/logo/logo-full.png`, extracted from `logo-full.svg` — email clients don't render SVG; `{{logo_url}}` must be the hosted, absolute URL) under a navy top rule, and a confidentiality footer (Data
Privacy Act of 2012, do-not-reply). Values are HTML-escaped.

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

## Open items (need a business decision)

- The pending **threshold** that triggers a reminder (`{{threshold_days}}`;
  the sample uses 3 days) and how often it repeats.
- Which **Head** receives each approval type (`{{head_name}}`).
- Whether the per-application and grouped emails are both sent, or one
  replaces the other (e.g. grouped daily, per-application only for very
  old items).
- The real LMS URL (the sample uses `lms.pgfinance.example`).
