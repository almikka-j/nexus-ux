'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { Iconify } from 'src/components/iconify';
import {
  adminPageSx,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { CreditScoringReport } from './credit-scoring-report';
import { useReportApprovalSamples } from '../report-approval-samples';

// Report Approvals detail for a submitted Credit Scoring scorecard: the
// shared approval header card, then the read-only submitted snapshot. No
// decision actions yet (docs/165-request-report-approvals.md).
export function CreditScoringApprovalDetailView() {
  // Open filled in and waiting on a decision (sample data).
  useReportApprovalSamples('credit-scoring');

  const { review } = useAdmin();
  const { signUpData, application } = useRegistration();
  const { approvalStatus, submittedSnapshot } = review.creditScoring;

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

  if (approvalStatus !== 'pending-approval' || !submittedSnapshot || !signUpData) {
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

  return (
    <Container maxWidth="md" sx={adminPageSx}>
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {backLink}
        <AdminApprovalHeaderCard
          icon="solar:chart-square-bold-duotone"
          title={`${signUpData.firstName} ${signUpData.lastName}`}
          subtitle={`App No. ${getLoanNumber(signUpData.email)} · ${signUpData.email}`}
          status={{ tone: 'warning', label: 'For Approval' }}
          chips={[
            { label: 'Total Score', value: computed.totalScore.toFixed(2) },
            { label: 'Final Classification', value: computed.finalAssessment.finalClassification.selected },
            { label: 'Recommendation', value: computed.finalAssessment.creditRecommendation.selected },
            { label: 'Requested By', value: application.assignedOfficer ?? '—' },
            { label: 'Submitted On', value: new Date(submittedSnapshot.submittedAt).toLocaleDateString() },
          ]}
        />
        <CreditScoringReport report={submittedSnapshot} />
      </Stack>
    </Container>
  );
}
