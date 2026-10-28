'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';

import { useRouter } from 'src/routes/hooks';
import { paths } from 'src/routes/paths';
import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { Iconify } from 'src/components/iconify';
import { StatusBadge, adminCardSx, adminPageSx } from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';

export function CreditScoringApprovalsView() {
  const router = useRouter();
  const { review } = useAdmin();
  const { signUpData } = useRegistration();
  const scoring = review.creditScoring;
  const visible = scoring.approvalStatus === 'pending-approval' && !!scoring.submittedSnapshot && !!signUpData;
  const snapshot = scoring.submittedSnapshot;
  return (
    <Container maxWidth="xl" sx={adminPageSx}>
      <Stack spacing={2.5}>
        <Box><Typography sx={{ fontSize: { xs: 22, md: 26 }, fontWeight: 800, color: '#14172A' }}>Credit Scoring Approvals</Typography><Typography sx={{ mt: .5, fontSize: 13.5, color: '#8891A6' }}>Scorecards submitted for review. Decision actions will be added in a later phase.</Typography></Box>
        {visible && snapshot && signUpData ? (
          <TableContainer sx={{ ...adminCardSx, p: 0, overflowX: 'auto' }}>
            <Table sx={{ minWidth: 1080 }}>
              <TableHead><TableRow sx={{ '& th': { bgcolor: '#FBFBFD', borderBottom: '1px solid #E1E4ED', fontSize: 11, fontWeight: 800, color: '#8891A6', textTransform: 'uppercase', letterSpacing: '.04em', py: 1.5 } }}><TableCell>Applicant</TableCell><TableCell>Application No.</TableCell><TableCell>Submitted On</TableCell><TableCell align="right">Total Score</TableCell><TableCell>Final Classification</TableCell><TableCell>Recommendation</TableCell><TableCell>Status</TableCell></TableRow></TableHead>
              <TableBody><TableRow hover onClick={() => router.push(paths.admin.creditScoringApprovalDetail())} sx={{ cursor: 'pointer', '& td': { py: 1.6, borderColor: '#EEF0F5' } }}><TableCell><Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{`${signUpData.firstName} ${signUpData.lastName}`}</Typography><Typography sx={{ fontSize: 11.5, color: '#98A1B3' }}>{signUpData.email}</Typography></TableCell><TableCell>{getLoanNumber(signUpData.email)}</TableCell><TableCell>{new Date(snapshot.submittedAt).toLocaleString()}</TableCell><TableCell align="right"><Typography sx={{ fontWeight: 800 }}>{snapshot.computed.totalScore.toFixed(2)}</Typography></TableCell><TableCell>{snapshot.computed.finalAssessment.finalClassification.selected}</TableCell><TableCell>{snapshot.computed.finalAssessment.creditRecommendation.selected}</TableCell><TableCell><StatusBadge tone="warning" label="For Approval" /></TableCell></TableRow></TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Stack alignItems="center" spacing={1} sx={{ ...adminCardSx, py: 7, px: 3, textAlign: 'center' }}><Iconify icon="solar:inbox-line-bold-duotone" width={48} sx={{ color: '#C7CCDA' }} /><Typography sx={{ fontSize: 16, fontWeight: 700 }}>No scorecards for approval</Typography><Typography sx={{ fontSize: 13, color: '#8891A6' }}>Submitted Credit Scoring applications will appear here.</Typography></Stack>
        )}
      </Stack>
    </Container>
  );
}
