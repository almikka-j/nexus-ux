'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  StatusBadge,
  adminPageSx,
  formatAdminDate,
  AdminTableCard,
  adminTypographySx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  outlinedNavyButtonSx,
} from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { useApprovalLetterFields } from '../reviews-approval/approval-letter';

// ----------------------------------------------------------------------
// Loan Availment list (2026-12-11) — Loan Processing's first page. The live application is always
// listed (the live row): "Not ready" until the client Accepts the Approval Letter in Reviews and
// Approval, then "Ready for Availment" (Legal runs in parallel). The availment page itself comes
// next. See docs/230-project-overview.md (Admin nav).
// ----------------------------------------------------------------------

const cellTextSx = { fontSize: 13.5, color: '#5A6273' } as const;

export function LoanAvailmentListView() {
  const { signUpData } = useRegistration();
  const { review } = useAdmin();
  const letter = useApprovalLetterFields();

  const draft = review.reviewsApproval;
  const accepted = draft.clientResponse === 'accepted';
  const status = accepted
    ? { label: 'Ready for Availment', tone: 'info' as const }
    : { label: 'Not ready', tone: 'neutral' as const };

  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '';
  const appNo = signUpData ? getLoanNumber(signUpData.email) : '';

  return (
    <Container disableGutters maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <Stack spacing={3}>
        <Box sx={{ px: 1 }}>
          <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>
            Loan Availment
          </Typography>
          <Typography sx={{ fontSize: 14, color: '#5A6273', mt: 0.5 }}>
            Approved loans the client has accepted, ready to be availed.
          </Typography>
        </Box>

        {!signUpData ? (
          <Box sx={{ ...adminCardSx, p: { xs: 4, md: 6 }, textAlign: 'center' }}>
            <Iconify icon="solar:hand-money-bold-duotone" width={48} sx={{ color: '#C7CCDA', mb: 2 }} />
            <Typography sx={adminTypographySx.cardTitle}>Nothing to avail yet</Typography>
            <Typography sx={{ fontSize: 14, color: '#8891A6', mb: 2.5 }}>
              There’s no live application in this session yet. Start one from the Application List.
            </Typography>
            <Button
              component={RouterLink}
              href={paths.admin.accountSolicitation}
              variant="outlined"
              sx={{ ...outlinedNavyButtonSx, px: 2.5 }}
            >
              Go to Application List
            </Button>
          </Box>
        ) : (
          <AdminTableCard>
            <TableHead>
              <TableRow sx={adminTableHeadRowSx}>
                <TableCell sx={{ width: '26%' }}>Applicant</TableCell>
                <TableCell sx={{ width: '20%' }}>Approved Loan Amount</TableCell>
                <TableCell sx={{ width: '20%' }}>Accepted By</TableCell>
                <TableCell sx={{ width: '16%' }}>Accepted On</TableCell>
                <TableCell sx={{ width: '18%' }}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow sx={adminTableBodyRowSx()}>
                <TableCell>
                  <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>{applicantName}</Typography>
                  <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{letter.amount || '—'}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx} noWrap>
                    {accepted ? draft.clientRespondedBy || '—' : '—'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>
                    {accepted && draft.clientRespondedAt ? formatAdminDate(draft.clientRespondedAt) : '—'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <StatusBadge tone={status.tone} label={status.label} />
                </TableCell>
              </TableRow>
            </TableBody>
          </AdminTableCard>
        )}
      </Stack>
    </Container>
  );
}
