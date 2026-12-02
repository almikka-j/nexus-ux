'use client';

import type { ReactNode } from 'react';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { Iconify } from 'src/components/iconify';
import { adminFieldSx, AdminLabeledField, primaryNavyButtonSx } from 'src/components/admin-ui';

// Review a fee request (Fee Approvals, For Approval — 2026-11-26): the request read-only, then
// Approve, or Decline with a reason. Opened from the row's Review button.

export function ReviewFeeDialog({
  open,
  subtitle,
  details,
  notice,
  onClose,
  onApprove,
  onDecline,
}: {
  open: boolean;
  /** e.g. "Maria Santos · Appraisal fee · ₱5,000". */
  subtitle: string;
  details: [string, ReactNode][];
  /** Above the request — e.g. it was edited while open (Annotation Fee conflict, 2026-12-03). */
  notice?: ReactNode;
  onClose: () => void;
  onApprove: () => void;
  onDecline: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
        <Box>
          <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }}>Review fee request</Typography>
          <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>{subtitle}</Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close">
          <Iconify icon="mingcute:close-line" width={20} />
        </IconButton>
      </Stack>
      <DialogContent sx={{ px: 3, pt: 0.5 }}>
        <Stack spacing={2}>
          {notice}
          <Box sx={{ border: '1px solid #EEF0F5', borderRadius: '12px', overflow: 'hidden' }}>
            {details.map(([label, value], index) => (
              <Stack
                key={label}
                direction="row"
                spacing={2}
                sx={{ px: 1.75, py: 1.1, borderTop: index ? '1px dashed #EEF0F5' : 'none', bgcolor: index % 2 ? 'common.white' : '#FAFBFD' }}
              >
                <Typography sx={{ fontSize: 13, color: '#8891A6', width: 140, flexShrink: 0 }}>{label}</Typography>
                <Box sx={{ fontSize: 13, color: '#14172A', fontWeight: 600, minWidth: 0, wordBreak: 'break-word' }}>{value}</Box>
              </Stack>
            ))}
          </Box>
          <AdminLabeledField
            label={
              <>
                Reason{' '}
                <Box component="span" sx={{ color: '#8891A6', fontWeight: 400 }}>
                  (required to decline)
                </Box>
              </>
            }
          >
            <TextField
              fullWidth
              multiline
              minRows={2}
              size="small"
              placeholder="Why this request is being declined"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              sx={adminFieldSx}
            />
          </AdminLabeledField>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          variant="outlined"
          disabled={!reason.trim()}
          onClick={() => onDecline(reason.trim())}
          startIcon={<Iconify icon="solar:close-circle-bold-duotone" width={18} />}
          // Same as a fee page's Decline.
          sx={{ color: '#B32C22', borderColor: '#F3C4BE', borderRadius: '10px', px: 2.25, '&:hover': { borderColor: '#B32C22', bgcolor: 'rgba(179,44,34,0.04)' } }}
        >
          Decline
        </Button>
        <Button
          variant="contained"
          onClick={onApprove}
          startIcon={<Iconify icon="solar:check-circle-bold-duotone" width={18} />}
          sx={{ ...primaryNavyButtonSx, px: 2.5 }}
        >
          Approve
        </Button>
      </DialogActions>
    </Dialog>
  );
}
