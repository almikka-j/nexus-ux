'use client';

import type { ReactNode } from 'react';

import { AdminNotice, formatAdminDate, formatSignOffDate, type SemanticTone } from 'src/components/admin-ui';

import type { LoanProcessingApproval } from './loan-processing-approval';

// The officer's view of Check → Approve (docs/260-loan-availment.md § Check and Approve): the Submit
// card's resolved line once submitted, the Returned notice above the form, and the report sign-off.

type Submitted = { submittedAt: string | null; submittedBy: string | null; approval: LoanProcessingApproval };

const at = (iso: string | null) => (iso ? formatAdminDate(iso, { time: true }) : '');

/** The Submit card's resolved line: where the document is in Check → Approve. */
export function approvalResolved(doc: Submitted): { tone: SemanticTone; message: ReactNode; icon?: string } | undefined {
  const { approval } = doc;
  if (approval.status === 'approved') {
    return { tone: 'success', message: `Approved ${at(approval.approvedAt)}${approval.approvedBy ? ` by ${approval.approvedBy}` : ''}.` };
  }
  if (approval.status === 'for-approval') {
    const last = approval.notedAt ? `Noted ${at(approval.notedAt)}${approval.notedBy ? ` by ${approval.notedBy}` : ''}` : `Checked ${at(approval.checkedAt)}${approval.checkedBy ? ` by ${approval.checkedBy}` : ''}`;
    return { tone: 'warning', icon: 'solar:hourglass-bold-duotone', message: `${last} — waiting for approval in Report Approvals.` };
  }
  if (approval.status === 'for-noting') {
    return {
      tone: 'warning',
      icon: 'solar:hourglass-bold-duotone',
      message: `Checked ${at(approval.checkedAt)}${approval.checkedBy ? ` by ${approval.checkedBy}` : ''} — waiting to be noted in Report Approvals.`,
    };
  }
  if (doc.submittedAt) {
    return {
      tone: 'warning',
      icon: 'solar:hourglass-bold-duotone',
      message: `Submitted ${at(doc.submittedAt)}${doc.submittedBy ? ` by ${doc.submittedBy}` : ''} — waiting for checking in Report Approvals.`,
    };
  }
  return undefined;
}

/** Above the form after a Return: who sent it back, at which step, and why. */
export function ReturnedNotice({ approval, label }: { approval: LoanProcessingApproval; label: string }) {
  if (approval.status !== 'returned') return null;
  return (
    <AdminNotice tone="warning" title={`Returned at ${approval.returnedAtStep ?? 'checking'}${approval.returnedBy ? ` by ${approval.returnedBy}` : ''}`}>
      {approval.returnReason || 'No reason given.'} Fix the {label} and Submit it again.
    </AdminNotice>
  );
}

/** The report's sign-off entries after Prepared By: Submitted, Checked (Noted) and Approved By. */
export function approvalSignOff(doc: Submitted, { withSubmitted = true, withNoting = false }: { withSubmitted?: boolean; withNoting?: boolean } = {}) {
  const { approval } = doc;
  const entries = [
    { label: 'Submitted By', name: doc.submittedBy || '—', meta: doc.submittedAt ? formatSignOffDate(doc.submittedAt) : undefined, pending: !doc.submittedAt },
    { label: 'Checked By', name: approval.checkedBy || '—', meta: approval.checkedAt ? formatSignOffDate(approval.checkedAt) : undefined, pending: !approval.checkedAt },
    ...(withNoting
      ? [{ label: 'Noted By', name: approval.notedBy || '—', meta: approval.notedAt ? formatSignOffDate(approval.notedAt) : undefined, pending: !approval.notedAt }]
      : []),
    { label: 'Approved By', name: approval.approvedBy || '—', meta: approval.approvedAt ? formatSignOffDate(approval.approvedAt) : undefined, pending: !approval.approvedAt },
  ];
  return withSubmitted ? entries : entries.slice(1);
}
