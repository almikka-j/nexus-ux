'use client';

import type { ReactNode } from 'react';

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
