'use client';

import { useMemo } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  adminPageSx,
  AdminTypePill,
  AdminTableCard,
  formatAdminDate,
  adminTypographySx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
} from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { NEGATIVE_LIST_PROCESS_COPY } from './negative-list';

// ----------------------------------------------------------------------
// Negative List (docs/130-sales-reject-application.md, 2026-12-10): a normal listing — one row per
// applicant, newest first, with **where in the process** they were rejected or added
// (Reconsideration · Presentation · Reviews and Approval), the decision, the reason, who recorded it
// and when. Entries from before the process was recorded came from Reconsideration (the only writer
// then). Fill with Sample Data (floating settings) adds one sample per process.

const cellTextSx = { fontSize: 13.5, color: '#5A6273' } as const;

export function NegativeListView() {
  const { negativeList, fillNegativeListSample, clearNegativeListSample } = useAdmin();
  const hasSample = negativeList.some((entry) => entry.sample);

  useRegisterPageActions(
    useMemo(
      () => [
        { key: 'negative-list-sample', label: 'Fill with Sample Data', icon: 'solar:magic-stick-3-bold-duotone', onClick: fillNegativeListSample },
        ...(hasSample
          ? [{ key: 'negative-list-sample-clear', label: 'Remove Sample Data', icon: 'solar:trash-bin-minimalistic-bold-duotone', onClick: clearNegativeListSample }]
          : []),
      ],
      [hasSample, fillNegativeListSample, clearNegativeListSample]
    )
  );

  const rows = [...negativeList].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));

  return (
    <Container disableGutters maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <Stack spacing={3}>
        <Box sx={{ px: 1 }}>
          <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>
            Negative List
          </Typography>
          <Typography sx={{ fontSize: 14, color: '#5A6273', mt: 0.5 }}>
            Applicants rejected or added to the Negative List, and the process where it happened.
          </Typography>
        </Box>

        {rows.length ? (
          <AdminTableCard>
            <TableHead>
              <TableRow sx={adminTableHeadRowSx}>
                <TableCell sx={{ width: '20%' }}>Applicant</TableCell>
                <TableCell sx={{ width: '15%' }}>Process</TableCell>
                <TableCell sx={{ width: '17%' }}>Outcome</TableCell>
                <TableCell sx={{ width: '24%' }}>Reason</TableCell>
                <TableCell sx={{ width: '12%' }}>Recorded By</TableCell>
                <TableCell sx={{ width: '12%' }}>Recorded On</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((entry) => {
                const process = NEGATIVE_LIST_PROCESS_COPY[entry.process ?? 'reconsideration'];
                const outcome = entry.outcome ?? 'Not Approved — Client Notified';
                return (
                  <TableRow key={entry.email} sx={adminTableBodyRowSx()}>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }} noWrap title={entry.name}>
                        {entry.name}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6' }} noWrap title={entry.email}>
                        App No. {getLoanNumber(entry.email)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <AdminTypePill label={process.label} tone={process.tone} />
                    </TableCell>
                    <TableCell>
                      <Typography sx={cellTextSx} noWrap title={outcome}>
                        {outcome}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={cellTextSx} noWrap title={entry.reason}>
                        {entry.reason || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={cellTextSx} noWrap>
                        {entry.recordedBy || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={cellTextSx}>{formatAdminDate(entry.recordedAt)}</Typography>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </AdminTableCard>
        ) : (
          <Box sx={{ ...adminCardSx, p: { xs: 4, md: 6 }, textAlign: 'center' }}>
            <Iconify icon="solar:shield-check-bold-duotone" width={48} sx={{ color: '#C7CCDA', mb: 2 }} />
            <Typography sx={adminTypographySx.cardTitle}>No records yet</Typography>
            <Typography sx={{ fontSize: 14, color: '#8891A6' }}>
              Applicants rejected in Reconsideration, the Presentation or Reviews and Approval are listed here.
            </Typography>
          </Box>
        )}
      </Stack>
    </Container>
  );
}
