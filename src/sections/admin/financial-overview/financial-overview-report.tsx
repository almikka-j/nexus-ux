'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { adminTypographySx, primaryNavyButtonSx } from 'src/components/admin-ui';

import { FinancialOverviewDocument } from './financial-overview-document';

// ----------------------------------------------------------------------
// Financial Evaluation Overview report (Financial Summary → 4th row → View;
// inline on the Report Approvals detail) — the read-only
// FinancialOverviewDocument in the report dialog.
// ----------------------------------------------------------------------

export function FinancialOverviewReport({
  open,
  onClose,
  inline = false,
}: {
  open: boolean;
  onClose: () => void;
  inline?: boolean;
}) {
  const { signUpData } = useRegistration();
  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '—';

  if (inline) return <FinancialOverviewDocument />;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg" scroll="paper">
      <DialogTitle sx={{ p: 3, pb: 2 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
          <Box>
            <Typography sx={adminTypographySx.cardTitle}>Financial Evaluation Overview</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>Client Name: {applicantName}</Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Close Financial Evaluation Overview">
            <Iconify icon="mingcute:close-line" width={22} />
          </IconButton>
        </Stack>
      </DialogTitle>
      <Divider />
      <DialogContent sx={{ p: 3 }}>{open && <FinancialOverviewDocument />}</DialogContent>
      <Divider />
      <DialogActions sx={{ p: 2.5 }}>
        <Button onClick={onClose} variant="contained" sx={{ ...primaryNavyButtonSx, px: 3, fontWeight: 700 }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** The report body, for inline rendering (Report Approvals detail). */
export function FinancialOverviewReportContent() {
  return <FinancialOverviewReport open onClose={() => {}} inline />;
}
