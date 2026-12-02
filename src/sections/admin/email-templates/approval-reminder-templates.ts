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

/** Absolute URLs of the PNG logos (email clients don't show SVG) + the © year. */
export type EmailBrand = { logoUrl: string; logoWhiteUrl: string; year: string };

export type SingleReminderData = ReminderApplication &
  EmailBrand & {
  headName: string;
  thresholdDays: string;
};

export type DigestReminderData = EmailBrand & {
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
const MUTED = '#5A6273';
const LINE = '#EEF0F5';
const SOFT = '#F5F6FA';
const PAGE = '#F7F8FA';
const ALERT_BG = '#FEF0D6';
const ALERT_TEXT = '#B36A05';
// Inter like the sample PGFC letter; clients without it fall back to system sans.
const FONT = "Inter, 'Segoe UI', Roboto, 'Helvetica Neue', Helvetica, Arial, sans-serif";
const BODY = '#3B4256';

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// The shared frame, laid out like a letter: a navy header like the report
// pages' (white logo, title, meta line), a roomy white body, then a footer
// with the colour logo, the copyright and the disclaimers.
type Brand = { logoUrl: string; logoWhiteUrl: string; year: string };

// The footer's first line: staff reminders are internal and confidential; a client email
// (Loan approval, 2026-12-03) speaks to the borrower.
const STAFF_NOTE =
  'This is an automated reminder from the PG Finance Loan Management System. Please do not reply to this email. CONFIDENTIAL: this message contains borrower information intended only for authorized PG Finance personnel, handled under the Data Privacy Act of 2012. If you received it in error, delete it and notify the sender.';
const CLIENT_NOTE =
  'This email was sent by PG Finance about your loan application. Please do not reply to this email — contact your account officer instead. Your personal information is handled under the Data Privacy Act of 2012. PG Finance will never ask for your password or PIN by email.';

function frame(brand: Brand, header: { title: string; meta: string }, preheader: string, body: string, note: string = STAFF_NOTE) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PG Finance</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${PAGE};">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE};">
<tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:16px;border-collapse:separate;overflow:hidden;">
<tr><td style="background:${NAVY};padding:28px 40px 26px;border-radius:16px 16px 0 0;font-family:${FONT};">
<img src="${escapeHtml(brand.logoWhiteUrl)}" width="168" height="32" alt="PG Finance" style="display:block;border:0;height:32px;width:168px;">
<div style="margin-top:22px;font-size:21px;line-height:1.3;font-weight:600;color:#FFFFFF;">${escapeHtml(header.title)}</div>
<div style="margin-top:6px;font-size:13px;color:rgba(255,255,255,0.75);">${escapeHtml(header.meta)}</div>
</td></tr>
<tr><td style="padding:36px 40px 32px;font-family:${FONT};color:${BODY};font-size:14px;font-weight:400;line-height:1.7;">
${body}
</td></tr>
<tr><td style="padding:28px 40px 36px;border-top:1px solid ${LINE};border-radius:0 0 16px 16px;font-family:${FONT};">
<img src="${escapeHtml(brand.logoUrl)}" width="96" height="18" alt="PG Finance" style="display:block;border:0;height:18px;width:96px;">
<p style="margin:12px 0 14px;font-size:13px;color:#8891A6;">&copy; ${escapeHtml(brand.year)} PG Finance. All rights reserved.</p>
<p style="margin:0 0 10px;font-size:11.5px;line-height:1.6;color:#8891A6;">${escapeHtml(note)}</p>
<p style="margin:0;font-size:11.5px;line-height:1.6;color:#8891A6;">PG Finance puts the security of the client at a high priority. Therefore, we have put efforts into ensuring that the message is error and virus-free. Unfortunately, full security of the email cannot be ensured as, despite our efforts, the data included in emails could be infected, intercepted, or corrupted. Therefore, the recipient should check the email for threats with proper software, as the sender does not accept liability for any damage inflicted by viewing the content of this email.</p>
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
<a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 22px;font-family:${FONT};font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;">${escapeHtml(label)}</a>
</td></tr></table>`;
}

function detailRow(label: string, value: string, highlight = false) {
  return `<tr>
<td style="padding:9px 12px;width:42%;background:${SOFT};border-bottom:1px solid ${LINE};color:${MUTED};font-size:13px;">${escapeHtml(label)}</td>
<td style="padding:9px 12px;border-bottom:1px solid ${LINE};font-size:13px;font-weight:500;color:${highlight ? ALERT_TEXT : TEXT};">${escapeHtml(value)}</td>
</tr>`;
}

/** Template 1 — one application waiting too long on the Head's approval. */
export function buildSingleReminderEmail(data: SingleReminderData): EmailTemplateOutput {
  const subject = `Approval overdue: ${data.applicationNo} (${data.borrowerName}) — pending ${data.daysPending} days`;
  const preheader = `The ${data.approval} for ${data.borrowerName} has been waiting ${data.daysPending} days for your decision.`;
  const body = `
<p style="margin:0 0 16px;">Hi ${escapeHtml(data.headName)},</p>
<p style="margin:0 0 20px;">The <span style="font-weight:600;color:${TEXT};">${escapeHtml(data.approval)}</span> for <span style="font-weight:600;color:${TEXT};">${escapeHtml(data.borrowerName)}</span> has been waiting for your decision for <span style="font-weight:600;color:${ALERT_TEXT};">${escapeHtml(data.daysPending)} days</span>. Please review it so the application can move to the next step.</p>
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
  return { subject, preheader, html: frame(data, { title: 'An application is waiting for your approval', meta: `Approval overdue · ${data.applicationNo} · pending ${data.daysPending} days` }, preheader, body) };
}

/** Template 2 — one email listing every application waiting too long. */
export function buildDigestReminderEmail(data: DigestReminderData): EmailTemplateOutput {
  const subject = `${data.totalPending} applications are waiting for your approval`;
  const preheader = `${data.totalPending} approvals are past ${data.thresholdDays} days — the oldest has waited ${data.oldestDays} days.`;
  const stat = (label: string, value: string, highlight = false) =>
    `<td width="50%" style="padding:12px 14px;background:${SOFT};border:1px solid ${LINE};border-radius:10px;">
<div style="font-size:11px;font-weight:600;letter-spacing:0.05em;text-transform:uppercase;color:${MUTED};">${escapeHtml(label)}</div>
<div style="font-size:20px;font-weight:600;color:${highlight ? ALERT_TEXT : TEXT};">${escapeHtml(value)}</div>
</td>`;
  const rows = data.applications
    .map(
      (application) => `<tr>
<td style="padding:10px 8px;border-bottom:1px solid ${LINE};font-size:12.5px;vertical-align:top;">
<span style="font-weight:600;color:${TEXT};">${escapeHtml(application.borrowerName)}</span><br><span style="color:${MUTED};">${escapeHtml(application.applicationNo)}</span>
</td>
<td style="padding:10px 8px;border-bottom:1px solid ${LINE};font-size:12.5px;vertical-align:top;">${escapeHtml(application.approval)}<br><span style="color:${MUTED};">${escapeHtml(application.amount)}</span></td>
<td align="right" style="padding:10px 8px;border-bottom:1px solid ${LINE};font-size:12.5px;vertical-align:top;white-space:nowrap;">
<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:${ALERT_BG};color:${ALERT_TEXT};font-weight:600;">${escapeHtml(application.daysPending)} days</span><br>
<a href="${escapeHtml(application.reviewUrl)}" style="color:${NAVY};font-weight:600;text-decoration:none;">Review &rsaquo;</a>
</td>
</tr>`
    )
    .join('\n');
  const body = `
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
  return { subject, preheader, html: frame(data, { title: `${data.totalPending} applications are waiting for your approval`, meta: `Approvals overdue · oldest pending ${data.oldestDays} days` }, preheader, body) };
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
const SAMPLE_BRAND: EmailBrand = {
  logoUrl: '/logo/logo-full.png',
  logoWhiteUrl: '/logo/logo-full-white.png',
  year: String(new Date().getFullYear()),
};

export const SINGLE_REMINDER_SAMPLE: SingleReminderData = {
  ...sampleApplication({}),
  ...SAMPLE_BRAND,
  headName: 'Jaime Reyes',
  thresholdDays: '3',
};

export const DIGEST_REMINDER_SAMPLE: DigestReminderData = {
  ...SAMPLE_BRAND,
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
  logoWhiteUrl: tag('logo_white_url'),
  year: tag('year'),
  headName: tag('head_name'),
  thresholdDays: tag('threshold_days'),
};

// The digest's rows repeat per application — one tagged row stands for the loop.
export const DIGEST_REMINDER_TAGS: DigestReminderData = {
  logoUrl: tag('logo_url'),
  logoWhiteUrl: tag('logo_white_url'),
  year: tag('year'),
  headName: tag('head_name'),
  thresholdDays: tag('threshold_days'),
  totalPending: tag('total_pending'),
  oldestDays: tag('oldest_days_pending'),
  approvalsUrl: tag('approvals_url'),
  applications: [taggedApplication],
};

// ----------------------------------------------------------------------
// Template 3 — Loan approval, to the client (2026-12-03, docs/218-reviews-and-approval.md): sent
// from Reviews and Approval after the officer has told the borrower by phone, with the Approval
// Letter attached. When the approval needs additional collateral, it says so (highlighted).
// ----------------------------------------------------------------------

export type LoanApprovalData = EmailBrand & {
  borrowerName: string;
  applicationNo: string;
  loanType: string;
  approvedAmount: string;
  term: string;
  interestRate: string;
  collateral: string;
  /** Blank when none is needed — the row and the paragraph are left out. */
  additionalCollateral: string;
  officerName: string;
  officerPhone: string;
  branch: string;
};

export function buildLoanApprovalEmail(data: LoanApprovalData): EmailTemplateOutput {
  const subject = `Your PG Finance loan is approved — ${data.applicationNo}`;
  const preheader = `Good news, ${data.borrowerName}: your ${data.loanType} of ${data.approvedAmount} is approved. Your approval letter is attached.`;
  const extra = data.additionalCollateral.trim();
  const body = `
<p style="margin:0 0 16px;">Hi ${escapeHtml(data.borrowerName)},</p>
<p style="margin:0 0 20px;">As ${escapeHtml(data.officerName)} told you over the phone, your loan application has been <span style="font-weight:600;color:${TEXT};">approved</span>. Here are the approved terms — your <span style="font-weight:600;color:${TEXT};">Approval Letter</span> is attached.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${LINE};border-radius:10px;border-collapse:separate;overflow:hidden;">
${detailRow('Application No.', data.applicationNo)}
${detailRow('Loan', data.loanType)}
${detailRow('Approved Amount', data.approvedAmount)}
${detailRow('Term', data.term)}
${detailRow('Interest Rate', data.interestRate)}
${detailRow('Collateral', data.collateral)}
${extra ? detailRow('Additional Collateral Needed', extra, true) : ''}
</table>
${extra ? `<p style="margin:20px 0 0;">The approval needs the <span style="font-weight:600;color:${ALERT_TEXT};">additional collateral</span> above. Please let your account officer know if you agree to add it.</p>` : ''}
<p style="margin:20px 0 8px;font-weight:600;color:${TEXT};">Next steps</p>
<ol style="margin:0;padding-left:20px;">
<li style="margin-bottom:6px;">Read the attached Approval Letter.</li>
<li style="margin-bottom:6px;">Sign it to show you agree, and return it to ${escapeHtml(data.branch)} or to your account officer.</li>
<li>We then prepare your loan documents for signing.</li>
</ol>
<p style="margin:20px 0 0;">Questions? Call ${escapeHtml(data.officerName)}, your account officer, at <span style="font-weight:600;color:${TEXT};">${escapeHtml(data.officerPhone)}</span>.</p>`;
  return {
    subject,
    preheader,
    html: frame(data, { title: 'Your loan is approved', meta: `${data.applicationNo} · ${data.loanType}` }, preheader, body, CLIENT_NOTE),
  };
}

export const LOAN_APPROVAL_SAMPLE: LoanApprovalData = {
  ...SAMPLE_BRAND,
  borrowerName: 'Maria Santos',
  applicationNo: 'PGFC-000142',
  loanType: 'SME Loan',
  approvedAmount: '₱500,000.00',
  term: '24 months',
  interestRate: '18% per annum',
  collateral: 'Real Estate — TCT-2024-00981 — Makati City',
  additionalCollateral: 'Real Estate — TCT-2024-01277 — Pasig City',
  officerName: 'Ramon Cruz',
  officerPhone: '0917 555 0142',
  branch: 'PG Finance Makati Branch',
};

export const LOAN_APPROVAL_TAGS: LoanApprovalData = {
  logoUrl: tag('logo_url'),
  logoWhiteUrl: tag('logo_white_url'),
  year: tag('year'),
  borrowerName: tag('borrower_name'),
  applicationNo: tag('application_no'),
  loanType: tag('loan_type'),
  approvedAmount: tag('approved_amount'),
  term: tag('loan_term'),
  interestRate: tag('interest_rate'),
  collateral: tag('collateral'),
  additionalCollateral: tag('additional_collateral'),
  officerName: tag('officer_name'),
  officerPhone: tag('officer_phone'),
  branch: tag('branch'),
};
