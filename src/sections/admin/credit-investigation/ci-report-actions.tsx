// src/sections/admin/credit-investigation/ci-report-actions.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import { TONE_COLORS, adminCardSx, adminTypographySx, AdminPreviewCard } from 'src/components/admin-ui';

import { CiReportPreviewDialog } from './ci-report-preview-dialog';

// ----------------------------------------------------------------------
// The CI Report's bottom cards — Preview Report and "Proceed application?"
// — shared by the Credit Investigation page and the separate Commercial /
// Consumer report pages, so both show the same actions with one set of
// handlers. Each card owns its own dialog.
// ----------------------------------------------------------------------

// Previews one report — the report page passes its own type.
export function CiReportPreviewCard({ type }: { type: 'commercial' | 'consumer' }) {
  const [open, setOpen] = useState(false);
  const label = type === 'commercial' ? 'Commercial' : 'Consumer';

  return (
    <>
      <AdminPreviewCard
        text={`View the full formatted ${label} report generated from everything above.`}
        buttonLabel="Preview Report"
        onClick={() => setOpen(true)}
      />
      <CiReportPreviewDialog open={open} onClose={() => setOpen(false)} type={type} />
    </>
  );
}

export function CiDecisionCard() {
  const router = useRouter();
  const { signUpData } = useRegistration();
  const { review, setCreditInvestigation } = useAdmin();
  const { decision, decisionReason } = review.creditInvestigation;
  const [disapproveOpen, setDisapproveOpen] = useState(false);
  const [disapproveReason, setDisapproveReason] = useState('');

  if (!signUpData) return null;
  const id = encodeURIComponent(signUpData.email);

  const handleProceed = () => {
    setCreditInvestigation({ decision: 'approved' });
    router.push(paths.admin.appraisal(id));
  };

  const closeDisapprove = () => {
    setDisapproveOpen(false);
    setDisapproveReason('');
  };

  const confirmDisapprove = () => {
    if (!disapproveReason.trim()) return;
    setCreditInvestigation({ decision: 'rejected', decisionReason: disapproveReason.trim() });
    router.push(paths.admin.reconsideration(id));
  };

  return (
    <>
      <Box sx={adminCardSx}>
        <Typography sx={adminTypographySx.cardTitle}>Proceed application?</Typography>
        <Typography sx={adminTypographySx.denseSubtitle}>
          Decide whether to proceed or disapprove this application.
        </Typography>
        {decision !== 'pending' ? (
          // Decided — the same resolved line AdminDecisionCard shows, in place
          // of the actions (the CI Report card switches to View … Report).
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mt: 2 }}>
            <Iconify
              icon={decision === 'approved' ? 'solar:check-circle-bold-duotone' : 'solar:close-circle-bold-duotone'}
              width={20}
              sx={{ color: TONE_COLORS[decision === 'approved' ? 'success' : 'error'].text, flexShrink: 0 }}
            />
            <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>
              {decision === 'approved'
                ? 'Proceeded — this application moved on to Appraisal.'
                : `Disapproved${decisionReason ? ` — ${decisionReason}` : ''}`}
            </Typography>
          </Stack>
        ) : (
        <Stack direction="row" spacing={1.5} flexWrap="wrap" rowGap={1.5} sx={{ mt: 2 }}>
          <Button
            onClick={handleProceed}
            variant="contained"
            startIcon={<Iconify icon="solar:check-circle-bold-duotone" width={18} />}
            sx={{ bgcolor: '#12B76A', borderRadius: '10px', px: 2.5, '&:hover': { bgcolor: '#0C8A4F' } }}
          >
            Proceed
          </Button>
          <Button
            onClick={() => setDisapproveOpen(true)}
            variant="outlined"
            startIcon={<Iconify icon="solar:close-circle-bold-duotone" width={18} />}
            sx={{
              color: '#5A6273',
              borderColor: '#C7CCDA',
              borderRadius: '10px',
              px: 2.5,
              '&:hover': { color: '#1C2A6E', borderColor: '#1C2A6E', bgcolor: '#F5F7FF' },
            }}
          >
            Disapprove
          </Button>
        </Stack>
        )}
      </Box>

      <ConfirmDialog
        open={disapproveOpen}
        onClose={closeDisapprove}
        title="Reason for disapproval"
        content={
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            placeholder="Explain why…"
            value={disapproveReason}
            onChange={(event) => setDisapproveReason(event.target.value)}
            sx={{ mt: 1, '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
          />
        }
        action={
          <Button
            variant="contained"
            disabled={!disapproveReason.trim()}
            onClick={confirmDisapprove}
            sx={confirmDialogActionToneSx.destructive}
          >
            Confirm
          </Button>
        }
      />
    </>
  );
}
