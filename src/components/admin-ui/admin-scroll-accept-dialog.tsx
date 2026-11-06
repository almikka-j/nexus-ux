'use client';

import type { ReactNode } from 'react';

import { useState, useCallback } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { confirmDialogActionToneSx } from 'src/components/custom-dialog';

// ----------------------------------------------------------------------
// A terms-and-conditions style dialog (G30): the text sits in a scrolling
// box and the accept button stays disabled until it has been scrolled to
// the end (or immediately, when the text fits without scrolling). First
// used by the Call Report's Account Officer Endorsement Declaration.
// ----------------------------------------------------------------------

const END_TOLERANCE = 8;

export function AdminScrollAcceptDialog({
  open,
  title,
  acceptLabel = 'I Accept',
  onAccept,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  acceptLabel?: string;
  onAccept: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const [readToEnd, setReadToEnd] = useState(false);

  const check = (el: HTMLElement) => {
    if (el.scrollHeight - el.scrollTop - el.clientHeight <= END_TOLERANCE) setReadToEnd(true);
  };
  // Re-checks on mount so text that needs no scrolling enables the button.
  const scrollRef = useCallback((el: HTMLDivElement | null) => {
    if (el) check(el);
  }, []);

  const close = () => {
    setReadToEnd(false);
    onClose();
  };

  return (
    <Dialog fullWidth maxWidth="sm" open={open} onClose={close}>
      <DialogTitle sx={{ pb: 1 }}>{title}</DialogTitle>
      <DialogContent sx={{ pb: 1 }}>
        <Box
          ref={scrollRef}
          onScroll={(event) => check(event.currentTarget)}
          sx={{
            maxHeight: 320,
            overflowY: 'auto',
            p: 2,
            borderRadius: '12px',
            bgcolor: '#FAFBFD',
            border: '1px solid #EEF0F5',
          }}
        >
          {children}
        </Box>
        <Typography sx={{ mt: 1, fontSize: 12, color: '#8891A6' }}>
          {readToEnd ? 'You have read the full text.' : 'Scroll to the end to accept.'}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button
          variant="contained"
          disabled={!readToEnd}
          onClick={() => {
            setReadToEnd(false);
            onAccept();
          }}
          sx={confirmDialogActionToneSx.default}
        >
          {acceptLabel}
        </Button>
        <Button variant="outlined" color="inherit" onClick={close}>
          Cancel
        </Button>
      </DialogActions>
    </Dialog>
  );
}
