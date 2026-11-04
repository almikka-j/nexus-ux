'use client';

import { useState } from 'react';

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
import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  adminCardSx,
  adminPageSx,
  adminTypographySx,
  AdminDecisionCard,
  outlinedNavyButtonSx,
  APPROVAL_STATUS_COPY,
  AdminTableEmptyState,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { CreditScoringReport } from './credit-scoring-report';
import { useReportApprovalSamples } from '../report-approval-samples';

// Report Approvals detail for a submitted Credit Scoring scorecard — the same
// layout as the other approval pages: the shared header card, the submitted
// snapshot inside a titled card, then Your Decision (Approve / Decline with a
// reason). A declined scorecard reopens on the Credit Scoring page for
// revision (docs/165-request-report-approvals.md).

// Same fixed simulated approver the other approval pages use — this
// prototype has no real approver logins.
const APPROVER_NAME = 'Jaime Reyes';

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
}

export function CreditScoringApprovalDetailView() {
  // Open filled in and waiting on a decision (sample data).
  useReportApprovalSamples('credit-scoring');

  const { review, approveCreditScoring, declineCreditScoring } = useAdmin();
  const { signUpData, application } = useRegistration();
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const { approvalStatus, submittedSnapshot, decidedAt, decidedBy, declineReason: storedReason } = review.creditScoring;

  const backLink = (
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
  );

  if (approvalStatus === 'not-submitted' || !submittedSnapshot || !signUpData) {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <Stack spacing={ADMIN_CARD_STACK_SPACING}>
          {backLink}
          <AdminTableEmptyState
            icon="solar:document-text-bold-duotone"
            title="Request not found"
            description="This scorecard has not been submitted for approval."
            action={
              <Button component={RouterLink} href={paths.admin.reportApprovals} variant="outlined" sx={outlinedNavyButtonSx}>
                Back to Report Approvals
              </Button>
            }
          />
        </Stack>
      </Container>
    );
  }

  const { computed } = submittedSnapshot;
  const statusCopy = APPROVAL_STATUS_COPY[approvalStatus];
  const isPending = approvalStatus === 'pending-approval';

  const closeDecline = () => {
    setDeclineOpen(false);
    setDeclineReason('');
  };

  const confirmDecline = () => {
    if (!declineReason.trim()) return;
    declineCreditScoring(declineReason.trim());
    closeDecline();
  };

  let resolved: { tone: 'success' | 'error'; message: string } | undefined;
  if (approvalStatus === 'approved') {
    resolved = { tone: 'success', message: `Approved by ${decidedBy ?? APPROVER_NAME} on ${formatDate(decidedAt)}.` };
  } else if (approvalStatus === 'declined') {
    resolved = {
      tone: 'error',
      message: `Declined: ${storedReason ?? 'no reason given'}. The officer can revise and resubmit the scorecard.`,
    };
  }

  return (
    <Container maxWidth="md" sx={adminPageSx}>
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {backLink}
        <AdminApprovalHeaderCard
          title={`${signUpData.firstName} ${signUpData.lastName}`}
          subtitle={`App No. ${getLoanNumber(signUpData.email)} · ${signUpData.email}`}
          status={statusCopy}
          chips={[
            { label: 'Total Score', value: computed.totalScore.toFixed(2) },
            { label: 'Final Classification', value: computed.finalAssessment.finalClassification.selected },
            { label: 'Recommendation', value: computed.finalAssessment.creditRecommendation.selected },
            { label: 'Requested By', value: application.assignedOfficer ?? '—' },
            { label: 'Submitted On', value: formatDate(submittedSnapshot.submittedAt) },
          ]}
        />

        <Box sx={adminCardSx}>
          <Typography sx={adminTypographySx.cardTitle}>Credit Scoring Report</Typography>
          <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>
            Review the submitted scorecard below before deciding.
          </Typography>
          <CreditScoringReport report={submittedSnapshot} />
        </Box>

        <AdminDecisionCard
          title="Your Decision"
          subtitle="Approving the scorecard confirms its credit classification and recommendation."
          primary={isPending ? { label: 'Approve', onClick: () => approveCreditScoring(APPROVER_NAME) } : undefined}
          secondary={isPending ? { label: 'Decline', tone: 'destructive', onClick: () => setDeclineOpen(true) } : undefined}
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
            placeholder="Explain why this scorecard is being declined…"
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
