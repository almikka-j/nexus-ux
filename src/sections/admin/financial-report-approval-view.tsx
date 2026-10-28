'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { getLoanNumber } from 'src/utils/get-loan-number';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  StatusBadge,
  adminCardSx,
  adminPageSx,
  AdminFactChip,
  AdminFactChipRow,
  adminTypographySx,
  AdminDecisionCard,
  AdminTableEmptyState,
  APPROVAL_STATUS_COPY,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { CashFlowStatementReportContent } from './cash-flow-statement-card';
import { FinancialStatementReportContent } from './financial-statement-report';
import { FinancialHighlightsReportContent } from './financial-highlights-report';
import { FINANCIAL_REPORT_PARTS, FINANCIAL_REPORT_PART_LABEL } from './financial-report-approvals';

import type { FinancialReportPart } from './financial-report-approvals';
import { useReportApprovalSamples } from './report-approval-samples';

// ----------------------------------------------------------------------
// Report Approvals detail for one financial report (Financial Statement,
// Financial Highlights, or Cash Flow Statement) — picked by `?part=`.
// Header facts, the report itself inline, then Your Decision. Approving
// every filled-in report unlocks Financial Evaluation's endorsement
// (docs/205-request-financial-report-approval.md).
// ----------------------------------------------------------------------

// Same fixed simulated approver Call Report approval uses — this prototype
// has no real approver logins.
const APPROVER_NAME = 'Jaime Reyes';

const REPORT_CONTENT: Record<FinancialReportPart, () => JSX.Element> = {
  'financial-statement': FinancialStatementReportContent,
  'financial-highlights': FinancialHighlightsReportContent,
  'cash-flow': CashFlowStatementReportContent,
};

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
}

export function FinancialReportApprovalView() {
  // Open filled in and waiting on a decision (sample data).
  useReportApprovalSamples('financial-report');

  const searchParams = useSearchParams();
  const { review, approveFinancialReport, declineFinancialReport } = useAdmin();
  const { signUpData, application } = useRegistration();
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  const requested = searchParams.get('part');
  const part: FinancialReportPart =
    FINANCIAL_REPORT_PARTS.find((item) => item.key === requested)?.key ?? 'financial-statement';
  const label = FINANCIAL_REPORT_PART_LABEL[part];

  if (!signUpData) {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <AdminTableEmptyState
          icon="solar:document-text-bold-duotone"
          title="Request not found"
          description="There's no live application in this session yet."
        />
      </Container>
    );
  }

  const approval = review.financialReportApprovals[part];
  const statusCopy = APPROVAL_STATUS_COPY[approval.status];
  const applicantName = `${signUpData.firstName} ${signUpData.lastName}`;
  const ReportContent = REPORT_CONTENT[part];

  const closeDecline = () => {
    setDeclineOpen(false);
    setDeclineReason('');
  };

  const confirmDecline = () => {
    if (!declineReason.trim()) return;
    declineFinancialReport(part, declineReason.trim());
    closeDecline();
  };

  let resolved: { tone: 'success' | 'error' | 'neutral'; message: string } | undefined;
  if (approval.status === 'approved') {
    resolved = { tone: 'success', message: `Approved by ${approval.decidedBy ?? APPROVER_NAME} on ${formatDate(approval.decidedAt)}.` };
  } else if (approval.status === 'declined') {
    resolved = { tone: 'error', message: `Declined: ${approval.declineReason ?? 'no reason given'}.` };
  } else if (approval.status === 'not-submitted') {
    resolved = { tone: 'neutral', message: `The ${label} hasn't been submitted for approval yet.` };
  }

  return (
    <Container maxWidth="md" sx={adminPageSx}>
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        <Box>
          <Button
            component={RouterLink}
            href={paths.admin.reportApprovals}
            startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={18} />}
            sx={{ color: '#5A6273', fontWeight: 600, fontSize: 13, px: 0.5 }}
          >
            Back to Report Approvals
          </Button>
        </Box>

        <Box sx={adminCardSx}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            justifyContent="space-between"
            spacing={1}
            sx={{ mb: 2 }}
          >
            <Box>
              <Typography sx={adminTypographySx.cardTitle}>{applicantName}</Typography>
              <Typography sx={adminTypographySx.denseSubtitle}>
                App No. {getLoanNumber(signUpData.email)} · {signUpData.email}
              </Typography>
            </Box>
            <Box sx={{ flexShrink: 0 }}>
              <StatusBadge tone={statusCopy.tone} label={statusCopy.label} />
            </Box>
          </Stack>
          <AdminFactChipRow>
            <AdminFactChip label="Report" value={label} />
            <AdminFactChip label="Requested By" value={application.assignedOfficer ?? '—'} />
            <AdminFactChip label="Submitted On" value={formatDate(approval.submittedAt)} />
            <AdminFactChip label="Status" value={statusCopy.label} />
          </AdminFactChipRow>
        </Box>

        <Box sx={adminCardSx}>
          <Typography sx={adminTypographySx.cardTitle}>{label}</Typography>
          <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>
            Review the {label} below before deciding.
          </Typography>
          <ReportContent />
        </Box>

        <AdminDecisionCard
          title="Your Decision"
          subtitle={`Approving the ${label} counts toward Financial Evaluation's endorsement to Credit Scoring.`}
          primary={
            approval.status === 'pending-approval'
              ? { label: 'Approve', onClick: () => approveFinancialReport(part, APPROVER_NAME) }
              : undefined
          }
          secondary={
            approval.status === 'pending-approval'
              ? { label: 'Decline', tone: 'destructive', onClick: () => setDeclineOpen(true) }
              : undefined
          }
          resolved={resolved}
        />
      </Stack>

      <ConfirmDialog
        open={declineOpen}
        onClose={closeDecline}
        title="Reason for declining"
        content={
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            placeholder={`Explain why this ${label} is being declined…`}
            value={declineReason}
            onChange={(event) => setDeclineReason(event.target.value)}
            sx={{ mt: 1, '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
          />
        }
        action={
          <Button
            variant="contained"
            disabled={!declineReason.trim()}
            onClick={confirmDecline}
            sx={confirmDialogActionToneSx.destructive}
          >
            Confirm
          </Button>
        }
      />
    </Container>
  );
}
