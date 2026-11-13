'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { confirmDialogActionToneSx } from 'src/components/custom-dialog';

// ----------------------------------------------------------------------
// The "Small edit dialog" pattern as a component (G37): Dialog fullWidth,
// a 16/700 title, the fields, then a text Cancel and a contained-navy
// primary that echoes the verb ("Save Personal Info"). `md` for a section
// with many fields, `sm` for a few. First used by the Application Profile's
// section Edit buttons.
// ----------------------------------------------------------------------

export function AdminEditDialog({
  open,
  title,
  saveLabel,
  onClose,
  onSave,
  children,
  maxWidth = 'md',
}: {
  open: boolean;
  title: string;
  saveLabel: string;
  onClose: () => void;
  onSave: () => void;
  children: ReactNode;
  maxWidth?: 'sm' | 'md';
}) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth={maxWidth} scroll="paper">
      <DialogTitle sx={{ fontSize: 16, fontWeight: 700, pb: 1.5 }}>{title}</DialogTitle>
      <DialogContent dividers sx={{ pt: 2.5 }}>
        {children}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button color="inherit" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="contained" onClick={onSave} sx={confirmDialogActionToneSx.default}>
          {saveLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ----------------------------------------------------------------------
// The same edit, in place (G38): a group's read-only table turns into this
// bordered form — the fields, then a text Cancel and a contained-navy Save
// that echoes the group ("Save Contact Details"). For editing one part of a
// long record without a modal (Application Profile groups).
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
          sx={{ bgcolor: '#1C2A6E', borderRadius: '10px', px: 2, boxShadow: 'none', fontWeight: 700, '&:hover': { bgcolor: '#14205A', boxShadow: 'none' } }}
        >
          {saveLabel}
        </Button>
      </Stack>
    </Box>
  );
}
