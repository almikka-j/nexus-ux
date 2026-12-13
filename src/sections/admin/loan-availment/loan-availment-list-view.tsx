'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';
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

import { useSlipSource } from './loan-availment-source';
import { loanAvailmentStatus } from './loan-availment-state';

// ----------------------------------------------------------------------
// Loan Availment list (2026-12-11) — Loan Processing's first page. The live application is always
// listed (the live row). Nothing waits here (2026-12-14): "Ready for Availment", "In Progress" once
// the Processing Slip is started, "Submitted" once submitted. The row opens the slip (loan-availment-detail-view.tsx). See docs/260-loan-availment.md.
// ----------------------------------------------------------------------

const cellTextSx = { fontSize: 13.5, color: '#5A6273' } as const;

export function LoanAvailmentListView() {
  const router = useRouter();
  const { signUpData } = useRegistration();
  const { review } = useAdmin();
  const source = useSlipSource();
  const slip = review.loanAvailment;
  // Nothing to wait for once here (2026-12-14) — no "Not ready"; the same status as the slip's page.
  const status = loanAvailmentStatus(slip);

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
            Approved loans ready to be availed — prepare and submit the Processing Slip.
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
                <TableCell sx={{ width: '20%' }}>Prepared By</TableCell>
                <TableCell sx={{ width: '16%' }}>Submitted On</TableCell>
                <TableCell sx={{ width: '18%' }}>Status</TableCell>
                <TableCell sx={{ width: 44 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow
                hover
                onClick={() => router.push(paths.admin.loanAvailmentDetail(encodeURIComponent(signUpData.email)))}
                sx={adminTableBodyRowSx({ clickable: true })}
              >
                <TableCell>
                  <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>{applicantName}</Typography>
                  <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{source.creditLine}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx} noWrap>
                    {slip.preparedBy || '—'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>
                    {slip.submittedAt ? formatAdminDate(slip.submittedAt) : '—'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <StatusBadge tone={status.tone} label={status.label} />
                </TableCell>
                <TableCell>
                  <IconButton size="small" sx={{ color: '#8891A6' }}>
                    <Iconify icon="eva:arrow-ios-forward-fill" width={18} />
                  </IconButton>
                </TableCell>
              </TableRow>
            </TableBody>
          </AdminTableCard>
        )}
      </Stack>
    </Container>
  );
}
