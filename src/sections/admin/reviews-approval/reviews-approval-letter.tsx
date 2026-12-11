'use client';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  adminFieldSx,
  AdminTableCard,
  AdminCardHeading,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  outlinedNavyButtonSx,
  primaryNavyButtonSx,
} from 'src/components/admin-ui';

import { downloadLegalPdf } from '../legal/legal-export';
import { renderTemplate } from '../legal/legal-templates';
import { LETTER_EDITABLE_FIELDS, type LetterEditableKey } from './approval-letter-fields';

// The Approval Letter (docs/218-reviews-and-approval.md) — not generated or viewed on the page:
// PGFC's letter, auto-populated from the Credit Approval and the Appraisal Reports — View (the
// letter in a modal) and Download (PDF), for the officer to read to the client on the call. No
// signing any more (2026-12-10): nothing is sent to sign or uploaded — Accepted proceeds to
// Legal without a signed copy. Its own View modal — the Legal page's table and preview are untouched.

const rowButtonSx = { ...outlinedNavyButtonSx, px: 1.25, py: 0.25, fontSize: 12.5, whiteSpace: 'nowrap' } as const;

export function ApprovalLetterCard({
  liveFields,
  editing = false,
  edited = false,
  onSave,
  onReset,
}: {
  /** The letter as it stands now (Legal's edits included). */
  liveFields: Record<string, string>;
  /** Legal View (2026-12-10): an Edit button on the row — the Account Name, Address and Terms and
   * Conditions in a modal, like Legal's document modal. */
  editing?: boolean;
  /** Legal has changed a field — the row says so; the modal offers Use Auto-filled. */
  edited?: boolean;
  onSave?: (changes: Partial<Record<LetterEditableKey, string>>) => void;
  onReset?: () => void;
}) {
  const [viewing, setViewing] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  return (
    <Box id="reviews-approval-letter" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <AdminCardHeading
        title="Approval Letter"
        subtitle="Download the approval letter to read to the client on the call — it fills in from the Credit Approval and the Appraisal Reports."
      />
      <AdminTableCard compact>
        <TableHead>
          <TableRow sx={adminTableHeadRowSx}>
            <TableCell>Document</TableCell>
            <TableCell align="right" sx={{ width: 320 }} />
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow sx={adminTableBodyRowSx()}>
            <TableCell>
              <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>Loan Approval Letter</Typography>
              {edited && <Typography sx={{ fontSize: 12, color: '#8891A6' }}>Edited by Legal</Typography>}
            </TableCell>
            <TableCell align="right">
              <Stack direction="row" spacing={0.75} justifyContent="flex-end" alignItems="center">
                <Button size="small" variant="outlined" onClick={() => setViewing(true)} endIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />} sx={rowButtonSx}>
                  View
                </Button>
                {editing && (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => setEditOpen(true)}
                    startIcon={<Iconify icon="solar:pen-bold-duotone" width={15} />}
                    sx={rowButtonSx}
                  >
                    Edit
                  </Button>
                )}
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => downloadLegalPdf('approval-letter', liveFields)}
                  startIcon={<Iconify icon="solar:download-minimalistic-bold-duotone" width={15} />}
                  sx={rowButtonSx}
                >
                  Download
                </Button>
              </Stack>
            </TableCell>
          </TableRow>
        </TableBody>
      </AdminTableCard>
      <ApprovalLetterViewDialog open={viewing} fields={liveFields} onClose={() => setViewing(false)} />
      <ApprovalLetterEditDialog
        open={editOpen}
        fields={liveFields}
        edited={edited}
        onClose={() => setEditOpen(false)}
        onSave={(changes) => {
          onSave?.(changes);
          setEditOpen(false);
        }}
        onReset={() => {
          onReset?.();
          setEditOpen(false);
        }}
      />
    </Box>
  );
}

/** Legal View's Edit (2026-12-10) — like Legal's document modal (legal-generate-dialog.tsx): the
 * fields prefilled with the letter as it stands, Cancel / Save; Use Auto-filled once edited. */
function ApprovalLetterEditDialog({
  open,
  fields,
  edited,
  onClose,
  onSave,
  onReset,
}: {
  open: boolean;
  fields: Record<string, string>;
  edited: boolean;
  onClose: () => void;
  onSave: (changes: Partial<Record<LetterEditableKey, string>>) => void;
  onReset: () => void;
}) {
  const initial = () => Object.fromEntries(LETTER_EDITABLE_FIELDS.map(({ key }) => [key, fields[key] ?? ''])) as Record<LetterEditableKey, string>;
  const [values, setValues] = useState<Record<LetterEditableKey, string>>(initial);
  useEffect(() => {
    if (open) setValues(initial());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // Only what Legal changed is saved — the rest keeps following the Credit Approval.
  const changes = Object.fromEntries(LETTER_EDITABLE_FIELDS.filter(({ key }) => values[key] !== (fields[key] ?? '')).map(({ key }) => [key, values[key]]));

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
        <Box>
          <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }}>Edit Loan Approval Letter</Typography>
          <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>
            Filled from the Credit Approval — change the name, address or terms and conditions, then save.
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close">
          <Iconify icon="mingcute:close-line" width={20} />
        </IconButton>
      </Stack>
      <DialogContent sx={{ px: 3, pt: 1.5 }}>
        {/* Account Name and Address share the first row; Terms and Conditions takes its own. */}
        <Box sx={{ display: 'grid', gap: 2, pt: 1, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' } }}>
          {LETTER_EDITABLE_FIELDS.map(({ key, label }) => (
            <Box key={key} sx={{ gridColumn: { md: key === 'borrower' ? 'span 1' : key === 'address' ? 'span 2' : '1 / -1' } }}>
              <TextField
                fullWidth
                size="small"
                label={label}
                multiline={key === 'legal_documents'}
                minRows={key === 'legal_documents' ? 3 : undefined}
                value={values[key]}
                onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}
                InputLabelProps={{ shrink: true }}
                sx={adminFieldSx}
              />
            </Box>
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        {edited && (
          <Button
            variant="outlined"
            onClick={onReset}
            startIcon={<Iconify icon="solar:restart-bold-duotone" width={18} />}
            sx={{ ...outlinedNavyButtonSx, mr: 'auto' }}
          >
            Use Auto-filled
          </Button>
        )}
        <Button variant="outlined" color="inherit" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={!Object.keys(changes).length}
          onClick={() => onSave(changes)}
          startIcon={<Iconify icon="solar:diskette-bold-duotone" width={18} />}
          sx={{ ...primaryNavyButtonSx, px: 2.5 }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** View — the letter on a page (Arial, like PGFC's template), Download in the header beside the X.
 * Also opened from the Memorandum Approval's reports (2026-12-10). */
export function ApprovalLetterViewDialog({ open, fields, onClose }: { open: boolean; fields: Record<string, string>; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
        <Box>
          <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }}>Loan Approval Letter</Typography>
          <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>Filled in from the Credit Approval and the Appraisal Reports.</Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0, ml: 2 }}>
          <Button
            size="small"
            variant="outlined"
            onClick={() => downloadLegalPdf('approval-letter', fields)}
            startIcon={<Iconify icon="solar:download-minimalistic-bold-duotone" width={18} />}
            sx={{ ...outlinedNavyButtonSx, px: 1.5 }}
          >
            Download
          </Button>
          <IconButton onClick={onClose} aria-label="Close">
            <Iconify icon="mingcute:close-line" width={20} />
          </IconButton>
        </Stack>
      </Stack>
      <DialogContent dividers sx={{ bgcolor: '#F5F6FA', p: { xs: 2, md: 3 } }}>
        <Box
          sx={{
            maxWidth: 760,
            mx: 'auto',
            bgcolor: 'common.white',
            borderRadius: '6px',
            boxShadow: '0 1px 3px rgba(20, 23, 42, 0.12)',
            px: { xs: 3, md: 6 },
            py: { xs: 4, md: 5 },
            fontFamily: 'Arial, Helvetica, sans-serif',
            fontSize: 13.5,
            lineHeight: 1.45,
            color: '#111',
          }}
          // The template is the system's; the values in it are escaped (renderTemplate).
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: renderTemplate('approval-letter', fields) }}
        />
      </DialogContent>
    </Dialog>
  );
}
