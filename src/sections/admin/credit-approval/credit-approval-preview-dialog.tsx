'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';

import { paths } from 'src/routes/paths';
import { useRegistration } from 'src/auth/registration-context';
import { Iconify } from 'src/components/iconify';

import { CreditApprovalDocument } from './credit-approval-document';

// Preview of the Credit Approval report (same shell as the Call Report
// preview); the full report page opens in a new tab like the other result pages.
export function CreditApprovalPreviewDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { signUpData } = useRegistration();

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" scroll="paper">
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', p: 3, pb: 2 }}>
        <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#14172A' }}>Credit Approval Report</Typography>
        <Stack direction="row" spacing={1}>
          {signUpData && (
            <Tooltip title="Open the report page">
              <IconButton
                aria-label="Open the report page"
                onClick={() =>
                  window.open(
                    paths.admin.creditApprovalResult(encodeURIComponent(signUpData.email)),
                    '_blank',
                    'noopener,noreferrer'
                  )
                }
                sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}
              >
                <Iconify icon="solar:square-top-down-bold-duotone" width={18} sx={{ color: '#1C2A6E' }} />
              </IconButton>
            </Tooltip>
          )}
          <IconButton onClick={onClose} aria-label="Close preview" sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}>
            <Iconify icon="solar:close-circle-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
          </IconButton>
        </Stack>
      </Box>
      <DialogContent sx={{ px: 3, pb: 3, pt: 1 }}>
        <CreditApprovalDocument />
      </DialogContent>
    </Dialog>
  );
}
