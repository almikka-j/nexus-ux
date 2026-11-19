'use client';

import { useState, useCallback } from 'react';

import Stack from '@mui/material/Stack';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------
// The floating "Saved" message (G42, 2026-11-14): a short confirmation
// after a save / add / delete — navy pill at the bottom centre, a check (or
// a trash for a delete — never red), gone after 2.5s. Each page renders the element
// once and calls `showToast(message)`; a new message replaces the last.
// First used by the Application Profile (every group / list save, Add
// Document, Delete) and Credit Scoring's Save All.
// ----------------------------------------------------------------------

export type AdminToastTone = 'success' | 'deleted';

export function useAdminToast() {
  const [toast, setToast] = useState<{ key: number; message: string; tone: AdminToastTone } | null>(null);
  const showToast = useCallback((message: string, tone: AdminToastTone = 'success') => setToast({ key: Date.now(), message, tone }), []);
  const toastElement = (
    <Snackbar
      key={toast?.key}
      open={!!toast}
      autoHideDuration={2500}
      onClose={(_, reason) => reason !== 'clickaway' && setToast(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Stack
        role="status"
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{ px: 2, py: 1.1, borderRadius: '10px', bgcolor: '#1C2A6E', color: 'common.white', boxShadow: '0 8px 24px rgba(20, 23, 42, 0.18)' }}
      >
        <Iconify icon={toast?.tone === 'deleted' ? 'solar:trash-bin-trash-bold-duotone' : 'solar:check-circle-bold-duotone'} width={18} sx={{ color: toast?.tone === 'deleted' ? '#C9D1F5' : '#6CE9A6' }} />
        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{toast?.message}</Typography>
      </Stack>
    </Snackbar>
  );
  return { showToast, toastElement };
}
