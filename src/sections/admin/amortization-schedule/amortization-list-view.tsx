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

import { pesoAmount } from './amortization-figures';
import { amortizationStatus } from './amortization-state';
import { useAmortizationSource } from './amortization-source';
import { LiveApplicantCell } from '../live-applicant-cell';

// ----------------------------------------------------------------------
// Amortization Schedule list (2026-12-14) — Loan Processing's second page. The live application is
// always listed (the live row): "Ready for Schedule", "In Progress", "Generated", "Submitted". The row
// opens the schedule (amortization-detail-view.tsx). See docs/260-loan-availment.md § Amortization Schedule.
// ----------------------------------------------------------------------

const cellTextSx = { fontSize: 13.5, color: '#5A6273' } as const;
const subTextSx = { fontSize: 12, color: '#8891A6' } as const;

export function AmortizationListView() {
  const router = useRouter();
  const { signUpData } = useRegistration();
  const { review } = useAdmin();
  const { inputs, figures, account } = useAmortizationSource();
  const status = amortizationStatus(review.amortization);

  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '';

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
                {/* What the schedule is (2026-12-16): the loan, the payment, how many, from when to when. */}
                <TableCell sx={{ width: '24%' }}>Applicant</TableCell>
                <TableCell sx={{ width: '15%' }}>Principal</TableCell>
                <TableCell sx={{ width: '16%' }}>Monthly Amortization</TableCell>
                <TableCell sx={{ width: '16%' }}>Payments</TableCell>
                <TableCell sx={{ width: '15%' }}>Release → Maturity</TableCell>
                <TableCell sx={{ width: '14%' }}>Status</TableCell>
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
                  <LiveApplicantCell name={applicantName} email={signUpData.email} subtitle={`PN No. ${account.promissoryNote}`} />
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{figures.principal ? pesoAmount(figures.principal) : '—'}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{figures.amortization ? pesoAmount(figures.amortization) : '—'}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{inputs.numberOfAmortization ? `${inputs.numberOfAmortization} · ${inputs.paymentInterval}` : '—'}</Typography>
                  <Typography sx={subTextSx}>{inputs.computationType || '—'}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{inputs.releaseDate ? formatAdminDate(inputs.releaseDate) : '—'}</Typography>
                  <Typography sx={subTextSx}>{figures.maturityDate ? `to ${formatAdminDate(figures.maturityDate)}` : '—'}</Typography>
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
