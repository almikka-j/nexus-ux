// ----------------------------------------------------------------------
// Approval-reminder email templates (docs/245-email-templates.md) — design
// reference for the developers who will send them. Plain email HTML:
// 600px tables, inline styles, web-safe fonts, no external CSS or images,
// so it renders the same in Gmail / Outlook / mobile. Each template builds
// from data; the Email Templates page renders it twice — with sample data
// (preview) and with {{merge_tags}} (the copyable source for the backend).
//
// Not yet decided (business): the pending threshold that triggers a
// reminder, how often it repeats, and which Head receives each step —
// shown as {{threshold_days}} / {{head_name}} until set.
// ----------------------------------------------------------------------

export type ReminderApplication = {
  applicationNo: string;
  borrowerName: string;
  loanType: string;
  amount: string;
  /** The approval waiting on the Head, e.g. "Call Report Approval". */
  approval: string;
  submittedBy: string;
  submittedOn: string;
  daysPending: string;
  reviewUrl: string;
};

export type SingleReminderData = ReminderApplication & {
  /** Absolute URL of the PNG logo (email clients don't show SVG). */
  logoUrl: string;
  headName: string;
  thresholdDays: string;
};

export type DigestReminderData = {
  logoUrl: string;
  headName: string;
  thresholdDays: string;
  totalPending: string;
  oldestDays: string;
  approvalsUrl: string;
  applications: ReminderApplication[];
};

export type EmailTemplateOutput = { subject: string; preheader: string; html: string };

const NAVY = '#1C2A6E';
const TEXT = '#14172A';
const MUTED = '#667085';
const LINE = '#EEF0F5';
const SOFT = '#F5F6FA';
const ALERT_BG = '#FEF0D6';
const ALERT_TEXT = '#B36A05';
const FONT = "Arial, 'Helvetica Neue', Helvetica, sans-serif";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// The shared frame: preheader, white header with the PG Finance logo (navy
// top rule), white body, footer.
function frame(preheader: string, logoUrl: string, body: string) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PG Finance</title>
</head>
<body style="margin:0;padding:0;background:${SOFT};">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${SOFT};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border:1px solid ${LINE};border-radius:12px;">
<tr><td style="padding:20px 28px 18px;border-top:4px solid ${NAVY};border-bottom:1px solid ${LINE};border-radius:12px 12px 0 0;font-family:${FONT};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td><img src="${escapeHtml(logoUrl)}" width="168" height="32" alt="PG Finance" style="display:block;border:0;height:32px;width:168px;"></td>
<td align="right" style="font-size:12px;color:${MUTED};">Loan Management System</td>
</tr></table>
</td></tr>
<tr><td style="padding:28px;font-family:${FONT};color:${TEXT};font-size:14px;line-height:1.6;">
${body}
</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid ${LINE};font-family:${FONT};color:${MUTED};font-size:11.5px;line-height:1.6;">
This is an automated reminder from the PG Finance Loan Management System. Please do not reply to this email.<br>
CONFIDENTIAL: this message contains borrower information intended only for authorized PG Finance personnel, handled under the Data Privacy Act of 2012. If you received it in error, delete it and notify the sender.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function button(label: string, url: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px;"><tr>
<td style="background:${NAVY};border-radius:10px;">
<a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 22px;font-family:${FONT};font-size:14px;font-weight:bold;color:#FFFFFF;text-decoration:none;">${escapeHtml(label)}</a>
</td></tr></table>`;
}

function detailRow(label: string, value: string, highlight = false) {
  return `<tr>
<td style="padding:9px 12px;width:42%;background:${SOFT};border-bottom:1px solid ${LINE};color:${MUTED};font-size:13px;">${escapeHtml(label)}</td>
<td style="padding:9px 12px;border-bottom:1px solid ${LINE};font-size:13px;font-weight:bold;color:${highlight ? ALERT_TEXT : TEXT};">${escapeHtml(value)}</td>
</tr>`;
}

/** Template 1 — one application waiting too long on the Head's approval. */
export function buildSingleReminderEmail(data: SingleReminderData): EmailTemplateOutput {
  const subject = `Approval overdue: ${data.applicationNo} (${data.borrowerName}) — pending ${data.daysPending} days`;
  const preheader = `The ${data.approval} for ${data.borrowerName} has been waiting ${data.daysPending} days for your decision.`;
  const body = `
<p style="margin:0 0 4px;font-size:12px;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;color:${ALERT_TEXT};">Approval overdue</p>
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:${TEXT};">An application is waiting for your approval</h1>
<p style="margin:0 0 16px;">Hi ${escapeHtml(data.headName)},</p>
<p style="margin:0 0 20px;">The <b>${escapeHtml(data.approval)}</b> for <b>${escapeHtml(data.borrowerName)}</b> has been waiting for your decision for <b style="color:${ALERT_TEXT};">${escapeHtml(data.daysPending)} days</b>. Please review it so the application can move to the next step.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${LINE};border-radius:10px;border-collapse:separate;overflow:hidden;">
${detailRow('Application No.', data.applicationNo)}
${detailRow('Borrower', data.borrowerName)}
${detailRow('Loan', `${data.loanType} · ${data.amount}`)}
${detailRow('Waiting for', data.approval)}
${detailRow('Submitted by', data.submittedBy)}
${detailRow('Submitted on', data.submittedOn)}
${detailRow('Pending for', `${data.daysPending} days`, true)}
</table>
${button('Review Application', data.reviewUrl)}
<p style="margin:16px 0 0;font-size:12px;color:${MUTED};">You receive this reminder because an approval assigned to you has been pending for more than ${escapeHtml(data.thresholdDays)} days.</p>`;
  return { subject, preheader, html: frame(preheader, data.logoUrl, body) };
}

/** Template 2 — one email listing every application waiting too long. */
export function buildDigestReminderEmail(data: DigestReminderData): EmailTemplateOutput {
  const subject = `${data.totalPending} applications are waiting for your approval`;
  const preheader = `${data.totalPending} approvals are past ${data.thresholdDays} days — the oldest has waited ${data.oldestDays} days.`;
  const stat = (label: string, value: string, highlight = false) =>
    `<td width="50%" style="padding:12px 14px;background:${SOFT};border:1px solid ${LINE};border-radius:10px;">
<div style="font-size:11px;font-weight:bold;letter-spacing:0.05em;text-transform:uppercase;color:${MUTED};">${escapeHtml(label)}</div>
<div style="font-size:20px;font-weight:bold;color:${highlight ? ALERT_TEXT : TEXT};">${escapeHtml(value)}</div>
</td>`;
  const rows = data.applications
    .map(
      (application) => `<tr>
<td style="padding:10px 8px;border-bottom:1px solid ${LINE};font-size:12.5px;vertical-align:top;">
<b>${escapeHtml(application.borrowerName)}</b><br><span style="color:${MUTED};">${escapeHtml(application.applicationNo)}</span>
</td>
<td style="padding:10px 8px;border-bottom:1px solid ${LINE};font-size:12.5px;vertical-align:top;">${escapeHtml(application.approval)}<br><span style="color:${MUTED};">${escapeHtml(application.amount)}</span></td>
<td align="right" style="padding:10px 8px;border-bottom:1px solid ${LINE};font-size:12.5px;vertical-align:top;white-space:nowrap;">
<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:${ALERT_BG};color:${ALERT_TEXT};font-weight:bold;">${escapeHtml(application.daysPending)} days</span><br>
<a href="${escapeHtml(application.reviewUrl)}" style="color:${NAVY};font-weight:bold;text-decoration:none;">Review &rsaquo;</a>
</td>
</tr>`
    )
    .join('\n');
  const body = `
<p style="margin:0 0 4px;font-size:12px;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;color:${ALERT_TEXT};">Approvals overdue</p>
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:${TEXT};">${escapeHtml(data.totalPending)} applications are waiting for your approval</h1>
<p style="margin:0 0 20px;">Hi ${escapeHtml(data.headName)}, these approvals assigned to you have been pending for more than ${escapeHtml(data.thresholdDays)} days. They are listed oldest first.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;border-spacing:8px 0;margin:0 -8px 20px;"><tr>
${stat('Waiting for approval', data.totalPending)}
${stat('Oldest pending', `${data.oldestDays} days`, true)}
</tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr>
<th align="left" style="padding:8px;border-bottom:2px solid ${LINE};font-size:11px;letter-spacing:0.05em;text-transform:uppercase;color:${MUTED};">Borrower</th>
<th align="left" style="padding:8px;border-bottom:2px solid ${LINE};font-size:11px;letter-spacing:0.05em;text-transform:uppercase;color:${MUTED};">Waiting for</th>
<th align="right" style="padding:8px;border-bottom:2px solid ${LINE};font-size:11px;letter-spacing:0.05em;text-transform:uppercase;color:${MUTED};">Pending</th>
</tr>
${rows}
</table>
${button('Open Report Approvals', data.approvalsUrl)}`;
  return { subject, preheader, html: frame(preheader, data.logoUrl, body) };
}

// ----------------------------------------------------------------------
// Sample data (preview) and merge tags (the copyable source).

const sampleApplication = (overrides: Partial<ReminderApplication>): ReminderApplication => ({
  applicationNo: 'PGFC-000142',
  borrowerName: 'Cesenia Santos',
  loanType: 'Personal Loan',
  amount: '₱450,000.00',
  approval: 'Call Report Approval',
  submittedBy: 'Ramon Cruz',
  submittedOn: 'Nov 5, 2026 · 9:05 AM',
  daysPending: '8',
  reviewUrl: 'https://lms.pgfinance.example/admin/report-approvals',
  ...overrides,
});

// The app's own copy for the preview; real emails need the hosted, absolute URL.
const SAMPLE_LOGO_URL = '/logo/logo-full.png';

export const SINGLE_REMINDER_SAMPLE: SingleReminderData = {
  ...sampleApplication({}),
  logoUrl: SAMPLE_LOGO_URL,
  headName: 'Jaime Reyes',
  thresholdDays: '3',
};

export const DIGEST_REMINDER_SAMPLE: DigestReminderData = {
  logoUrl: SAMPLE_LOGO_URL,
  headName: 'Jaime Reyes',
  thresholdDays: '3',
  totalPending: '4',
  oldestDays: '12',
  approvalsUrl: 'https://lms.pgfinance.example/admin/report-approvals',
  applications: [
    sampleApplication({ applicationNo: 'PGFC-000131', borrowerName: 'Arvin Mendoza', approval: 'Credit Scoring Approval', amount: '₱120,000.00', daysPending: '12' }),
    sampleApplication({ daysPending: '8' }),
    sampleApplication({ applicationNo: 'PGFC-000150', borrowerName: 'Liza Villanueva', approval: 'Appraisal Report Approval', amount: '₱1,200,000.00', daysPending: '5' }),
    sampleApplication({ applicationNo: 'PGFC-000158', borrowerName: 'Jonalyn Bautista', approval: 'Financial Statement Approval', amount: '₱80,000.00', daysPending: '4' }),
  ],
};

const tag = (name: string) => `{{${name}}}`;

const taggedApplication: ReminderApplication = {
  applicationNo: tag('application_no'),
  borrowerName: tag('borrower_name'),
  loanType: tag('loan_type'),
  amount: tag('loan_amount'),
  approval: tag('approval_name'),
  submittedBy: tag('submitted_by'),
  submittedOn: tag('submitted_on'),
  daysPending: tag('days_pending'),
  reviewUrl: tag('review_url'),
};

export const SINGLE_REMINDER_TAGS: SingleReminderData = {
  ...taggedApplication,
  logoUrl: tag('logo_url'),
  headName: tag('head_name'),
  thresholdDays: tag('threshold_days'),
};

// The digest's rows repeat per application — one tagged row stands for the loop.
export const DIGEST_REMINDER_TAGS: DigestReminderData = {
  logoUrl: tag('logo_url'),
  headName: tag('head_name'),
  thresholdDays: tag('threshold_days'),
  totalPending: tag('total_pending'),
  oldestDays: tag('oldest_days_pending'),
  approvalsUrl: tag('approvals_url'),
  applications: [taggedApplication],
};
