'use client';

import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';

import { Iconify } from 'src/components/iconify';
import { StatusBadge, TONE_COLORS, APPROVAL_STATUS_COPY } from 'src/components/admin-ui';

import { isFinancialReportPartFilled } from './financial-report-approvals';

import type { FinancialReportPart } from './financial-report-approvals';

// ----------------------------------------------------------------------
// The approval status line and "Submit for Approval" button shown on each
// financial report row (Financial Summary's Financial Statement / Financial
// Highlights rows and the Cash Flow Statement card). Approval itself happens
// in Request → Report Approvals.
// ----------------------------------------------------------------------

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
}

export function FinancialReportApprovalStatus({ part }: { part: FinancialReportPart }) {
  const { review } = useAdmin();
  const approval = review.financialReportApprovals[part];
  const filled = isFinancialReportPartFilled(part, review);
  const copy = APPROVAL_STATUS_COPY[approval.status];

  let meta = '';
  if (!filled) meta = 'Needs approval once filled in.';
  else if (approval.status === 'pending-approval') meta = `Submitted ${formatDate(approval.submittedAt)}`;
  else if (approval.status === 'approved') meta = `Approved by ${approval.decidedBy ?? 'the approver'} · ${formatDate(approval.decidedAt)}`;
  else if (approval.status === 'declined') meta = `Declined: ${approval.declineReason ?? 'no reason given'}`;
  else meta = 'Needs approval before endorsement.';

  return (
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 0.75 }}>
      {filled && <StatusBadge tone={copy.tone} label={copy.label} />}
      <Typography
        sx={{
          fontSize: 12,
          color: approval.status === 'declined' && filled ? TONE_COLORS.error.text : '#8891A6',
        }}
      >
        {meta}
      </Typography>
    </Stack>
  );
}

/** Rendered only for a filled-in report that still needs to be (re)submitted. */
export function FinancialReportSubmitButton({ part }: { part: FinancialReportPart }) {
  const { review, submitFinancialReportForApproval } = useAdmin();
  const { status } = review.financialReportApprovals[part];
  const canSubmit =
    isFinancialReportPartFilled(part, review) && (status === 'not-submitted' || status === 'declined');
  if (!canSubmit) return null;

  return (
    <Button
      onClick={() => submitFinancialReportForApproval(part)}
      variant="contained"
      size="small"
      startIcon={<Iconify icon="solar:send-square-bold" width={15} />}
      sx={{
        height: 32,
        px: 1.5,
        fontSize: 12.5,
        fontWeight: 700,
        borderRadius: '9px',
        bgcolor: '#1C2A6E',
        boxShadow: 'none',
        whiteSpace: 'nowrap',
        '&:hover': { bgcolor: '#14205A', boxShadow: 'none' },
      }}
    >
      Submit for Approval
    </Button>
  );
}
