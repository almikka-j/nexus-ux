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

import { useRouter } from 'src/routes/hooks';
import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  StatusBadge,
  outlinedNavyButtonSx,
  adminTypographySx,
  adminPageSx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  AdminTableCard,
} from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { memoCount, memorandumStatus, MEMORANDUM_STATUS_COPY } from './reviews-approval-state';

// ----------------------------------------------------------------------
// Memorandum Approval list (2026-12-10) — its own nav item right under Reviews and Approval
// (moved out of Report Approvals). The live application's memo is always listed (the live row);
// "Not ready" until the officer endorses it in Reviews and Approval. The row opens the memo's
// approval page (memorandum-approval-detail-view.tsx). See docs/218-reviews-and-approval.md.
// ----------------------------------------------------------------------

const cellTextSx = { fontSize: 13.5, color: '#5A6273' } as const;

export function MemorandumApprovalsView() {
  const router = useRouter();
  const { signUpData } = useRegistration();
  const { review } = useAdmin();

  const memorandum = review.reviewsApproval.memorandum;
  const status = memorandumStatus(memorandum);
  const tally = memoCount(memorandum);
  const endorsed = status !== 'draft';
  const statusCopy = endorsed ? MEMORANDUM_STATUS_COPY[status] : { label: 'Not ready', tone: 'neutral' as const };

  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '';
  const appNo = signUpData ? getLoanNumber(signUpData.email) : '';

  return (
    <Container disableGutters maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <Stack spacing={3}>
        <Box sx={{ px: 1 }}>
          <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>
            Memorandum Approval
          </Typography>
          <Typography sx={{ fontSize: 14, color: '#5A6273', mt: 0.5 }}>
            Memorandums endorsed from Reviews and Approval, waiting on the approvers’ votes.
          </Typography>
        </Box>

        {!signUpData ? (
          <Box sx={{ ...adminCardSx, p: { xs: 4, md: 6 }, textAlign: 'center' }}>
            <Iconify icon="solar:document-text-bold-duotone" width={48} sx={{ color: '#C7CCDA', mb: 2 }} />
            <Typography sx={adminTypographySx.cardTitle}>Nothing waiting on you yet</Typography>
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
                <TableCell sx={{ width: '19%' }}>Applicant</TableCell>
                <TableCell sx={{ width: '24%' }}>Subject</TableCell>
                <TableCell sx={{ width: '15%' }}>Endorsed By</TableCell>
                <TableCell sx={{ width: '12%' }}>Endorsed On</TableCell>
                <TableCell sx={{ width: '12%' }}>Votes</TableCell>
                <TableCell sx={{ width: '14%' }}>Status</TableCell>
                <TableCell sx={{ width: 44 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow
                hover
                onClick={() => router.push(paths.admin.memorandumApprovalDetail(encodeURIComponent(signUpData.email)))}
                sx={adminTableBodyRowSx({ clickable: true })}
              >
                <TableCell>
                  <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>{applicantName}</Typography>
                  <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx} noWrap title={memorandum.subject}>
                    {endorsed ? memorandum.subject || 'Memorandum' : 'Not endorsed yet'}
                  </Typography>
                  {endorsed && memorandum.memoTo && (
                    <Typography sx={{ fontSize: 12, color: '#8891A6' }} noWrap title={memorandum.memoTo}>
                      To {memorandum.memoTo}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx} noWrap>
                    {endorsed ? memorandum.submittedBy || memorandum.endorsedBy || '—' : '—'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>
                    {memorandum.submittedAt ? new Date(memorandum.submittedAt).toLocaleDateString() : '—'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography sx={cellTextSx}>{endorsed ? `Approved ${tally.approved}/${tally.total}` : '—'}</Typography>
                </TableCell>
                <TableCell>
                  <StatusBadge tone={statusCopy.tone} label={statusCopy.label} />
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
