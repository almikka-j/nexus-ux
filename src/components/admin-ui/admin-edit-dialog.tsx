'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';

import { primaryNavyButtonSx } from './admin-tokens';

// ----------------------------------------------------------------------
// The in-place edit box (G38). AdminEditDialog (G37, the modal version) was
// removed on 2026-11-14 — nothing used it; edits happen in place.
// ----------------------------------------------------------------------

export function AdminInlineEdit({
  saveLabel,
  onCancel,
  onSave,
  saveDisabled = false,
  children,
}: {
  saveLabel: string;
  onCancel: () => void;
  onSave: () => void;
  /** Save stays disabled until the required inputs are filled (e.g. a name and a file). */
  saveDisabled?: boolean;
  children: ReactNode;
}) {
  return (
    // Spaced like Initial Credit Checking's CIBI form: 12px padding (8px more
    // on top — the fields' outlined labels sit above their border).
    <Box sx={{ p: 1.5, pt: 2.5, borderRadius: '12px', border: '1px solid #EEF0F5', bgcolor: '#FAFBFD' }}>
      {children}
      {/* Actions: CI "Add document" buttons, 16px under the fields like the CIBI form. */}
      <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mt: 2 }}>
        <Button size="small" onClick={onCancel} sx={{ color: '#5A6273' }}>
          Cancel
        </Button>
        <Button
          size="small"
          variant="contained"
          onClick={onSave}
          disabled={saveDisabled}
          sx={{ ...primaryNavyButtonSx, px: 2, fontWeight: 700 }}
        >
          {saveLabel}
        </Button>
      </Stack>
    </Box>
  );
}
