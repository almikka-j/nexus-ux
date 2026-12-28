'use client';

import { useMemo } from 'react';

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
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  StatusBadge,
  adminPageSx,
  AdminTableCard,
  adminTypographySx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  outlinedNavyButtonSx,
} from 'src/components/admin-ui';

import { longDate } from '../loan-availment/loan-availment-source';
import { pesoAmount } from '../amortization-schedule/amortization-figures';
import { pnDisclosureStatus } from './pn-disclosure-state';
import { usePnDisclosureSource } from './pn-disclosure-source';
import { LiveApplicantCell } from '../live-applicant-cell';

// ----------------------------------------------------------------------
// PN & Disclosure list (2026-12-16) — Loan Processing's third page. The live application is always
// listed (the live row): Ready, In Progress, then Check → Approve. The row opens the page with both
// documents (pn-disclosure-detail-view.tsx). See docs/260-loan-availment.md § PN & Disclosure.
// ----------------------------------------------------------------------

const cellTextSx = { fontSize: 13.5, color: '#5A6273' } as const;

export function PnDisclosureListView() {
  const router = useRouter();
  const { signUpData, application } = useRegistration();
  const { review, adminUser, fillPnDisclosureSample, clearPnDisclosureSample } = useAdmin();
  const { draft, amortization, disclosure, purpose } = usePnDisclosureSource();
  const { figures, account } = amortization;
  const status = pnDisclosureStatus(review.pnDisclosure);
  const officer = application?.assignedOfficer ?? (adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : null);
  const submitted = !!draft.submittedAt;

  // The row's figures come from the Processing Slip and the Amortization Schedule; until those are filled
  // they read "—". Fill with Sample Data (floating settings, 2026-12-28) — the same as on the page: the PN,
  // and a sample schedule when the officer hasn't started one, so the row has every value.
  useRegisterPageActions(
    useMemo(
      () =>
        !signUpData
          ? []
          : [
              ...(submitted
                ? []
                : [{ key: 'pn-disclosure-sample', label: 'Fill with Sample Data', icon: 'solar:magic-stick-3-bold-duotone', onClick: () => fillPnDisclosureSample(amortization.defaults, officer) }]),
              ...(draft.sampleData ? [{ key: 'pn-disclosure-sample-clear', label: 'Remove Sample Data', icon: 'solar:eraser-bold-duotone', onClick: clearPnDisclosureSample }] : []),
            ],
      [signUpData, submitted, fillPnDisclosureSample, clearPnDisclosureSample, amortization.defaults, officer, draft.sampleData]
    )
  );

  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '';

  return (
    <Container disableGutters maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <Stack spacing={3}>
        <Box sx={{ px: 1 }}>
          <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>
            PN & Disclosure
          </Typography>
          <Typography sx={{ fontSize: 14, color: '#5A6273', mt: 0.5 }}>
            Prepare and submit each loan’s Promissory Note and Disclosure Statement.
          </Typography>
        </Box>

        {!signUpData ? (
          <Box sx={{ ...adminCardSx, p: { xs: 4, md: 6 }, textAlign: 'center' }}>
            <Iconify icon="solar:document-text-bold-duotone" width={48} sx={{ color: '#C7CCDA', mb: 2 }} />
            <Typography sx={adminTypographySx.cardTitle}>No documents yet</Typography>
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
                {/* What the two documents say (2026-12-16): the PN's amount and purpose, the Disclosure's net proceeds, the maturity. */}
                <TableCell sx={{ width: '24%' }}>Applicant</TableCell>
                <TableCell sx={{ width: '15%' }}>Principal</TableCell>
                <TableCell sx={{ width: '15%' }}>Net Proceeds</TableCell>
                <TableCell sx={{ width: '18%' }}>Loan Purpose</TableCell>
                <TableCell sx={{ width: '14%' }}>Maturity Date</TableCell>
                <TableCell sx={{ width: '14%' }}>Status</TableCell>
                <TableCell sx={{ width: 44 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow
                hover
                onClick={() => router.push(paths.admin.pnDisclosureDetail(encodeURIComponent(signUpData.email)))}
                sx={adminTableBodyRowSx({ clickable: true })}
              >
                <TableCell>
                  <LiveApplicantCell name={applicantName} email={signUpData.email} subtitle={`PN No. ${account.promissoryNote}`} />
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{figures.principal ? pesoAmount(figures.principal) : '—'}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{figures.principal ? pesoAmount(disclosure.netProceeds) : '—'}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx} noWrap title={purpose}>
                    {purpose || '—'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{longDate(figures.maturityDate)}</Typography>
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
