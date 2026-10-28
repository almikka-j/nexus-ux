'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { Iconify } from 'src/components/iconify';
import { StatusBadge, adminCardSx, outlinedNavyButtonSx, adminPageSx } from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { CreditScoringReport } from './credit-scoring-report';
import { useReportApprovalSamples } from '../report-approval-samples';

export function CreditScoringApprovalDetailView() {
  // Open filled in and waiting on a decision (sample data).
  useReportApprovalSamples('credit-scoring');

  const { review } = useAdmin();
  const { signUpData } = useRegistration();
  const { approvalStatus, submittedSnapshot } = review.creditScoring;
  if (approvalStatus !== 'pending-approval' || !submittedSnapshot || !signUpData) {
    return <Container maxWidth="md" sx={adminPageSx}><Stack alignItems="center" spacing={2} sx={{ ...adminCardSx, p: 6, textAlign: 'center' }}><Iconify icon="solar:document-text-bold-duotone" width={48} sx={{ color: '#C7CCDA' }} /><Typography sx={{ fontSize: 20, fontWeight: 800 }}>Request Not Found</Typography><Typography sx={{ fontSize: 13.5, color: '#8891A6' }}>This scorecard has not been submitted for approval.</Typography><Button component={RouterLink} href={paths.admin.reportApprovals} variant="outlined" sx={outlinedNavyButtonSx}>Back to Report Approvals</Button></Stack></Container>;
  }
  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <Stack spacing={2.5}>
        <Button component={RouterLink} href={paths.admin.reportApprovals} startIcon={<Iconify icon="eva:arrow-ios-back-fill" />} sx={{ alignSelf: 'flex-start', color: '#667085', textTransform: 'none' }}>Report Approvals</Button>
        <Box sx={{ ...adminCardSx, p: { xs: 2, md: 2.5 } }}><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2}><Box><Typography sx={{ fontSize: 20, fontWeight: 800 }}>{`${signUpData.firstName} ${signUpData.lastName}`}</Typography><Typography sx={{ mt: .3, fontSize: 12.5, color: '#8891A6' }}>{getLoanNumber(signUpData.email)} • Submitted {new Date(submittedSnapshot.submittedAt).toLocaleString()}</Typography></Box><Stack direction="row" spacing={2} alignItems="center"><Box><Typography sx={{ fontSize: 10.5, color: '#98A1B3', textTransform: 'uppercase' }}>Total score</Typography><Typography sx={{ fontSize: 18, fontWeight: 900 }}>{submittedSnapshot.computed.totalScore.toFixed(2)}</Typography></Box><StatusBadge tone="warning" label="For Approval" /></Stack></Stack></Box>
        <CreditScoringReport report={submittedSnapshot} />
      </Stack>
    </Container>
  );
}
