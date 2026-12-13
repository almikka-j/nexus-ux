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

import { amortizationStatus } from './amortization-state';
import { useAmortizationSource } from './amortization-source';

// ----------------------------------------------------------------------
// Amortization Schedule list (2026-12-14) — Loan Processing's second page. The live application is
// always listed (the live row): "Ready for Schedule", "In Progress", "Generated", "Submitted". The row
// opens the schedule (amortization-detail-view.tsx). See docs/260-loan-availment.md § Amortization Schedule.
// ----------------------------------------------------------------------

const cellTextSx = { fontSize: 13.5, color: '#5A6273' } as const;

export function AmortizationListView() {
  const router = useRouter();
  const { signUpData } = useRegistration();
  const { review } = useAdmin();
  const { inputs, figures } = useAmortizationSource();
  const status = amortizationStatus(review.amortization);

  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '';
  const appNo = signUpData ? getLoanNumber(signUpData.email) : '';

  return (
    <Container disableGutters maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <Stack spacing={3}>
        <Box sx={{ px: 1 }}>
          <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>
            Amortization Schedule
          </Typography>
          <Typography sx={{ fontSize: 14, color: '#5A6273', mt: 0.5 }}>
            Generate, adjust and submit each loan’s amortization schedule.
          </Typography>
        </Box>

        {!signUpData ? (
          <Box sx={{ ...adminCardSx, p: { xs: 4, md: 6 }, textAlign: 'center' }}>
            <Iconify icon="solar:calendar-mark-bold-duotone" width={48} sx={{ color: '#C7CCDA', mb: 2 }} />
            <Typography sx={adminTypographySx.cardTitle}>No schedules yet</Typography>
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
                <TableCell sx={{ width: '18%' }}>Principal</TableCell>
                <TableCell sx={{ width: '18%' }}>Release Date</TableCell>
                <TableCell sx={{ width: '18%' }}>No. of Amortization</TableCell>
                <TableCell sx={{ width: '20%' }}>Status</TableCell>
                <TableCell sx={{ width: 44 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow
                hover
                onClick={() => router.push(paths.admin.amortizationScheduleDetail(encodeURIComponent(signUpData.email)))}
                sx={adminTableBodyRowSx({ clickable: true })}
              >
                <TableCell>
                  <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>{applicantName}</Typography>
                  <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{figures.principal ? `₱${figures.principal.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—'}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{inputs.releaseDate ? formatAdminDate(inputs.releaseDate) : '—'}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{inputs.numberOfAmortization ? `${inputs.numberOfAmortization} · ${inputs.paymentInterval}` : '—'}</Typography>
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
