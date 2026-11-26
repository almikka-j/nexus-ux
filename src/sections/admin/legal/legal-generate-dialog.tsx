'use client';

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
import { adminFieldSx, primaryNavyButtonSx } from 'src/components/admin-ui';

import { LEGAL_TEMPLATES } from './legal-templates';

import type { LegalDocument } from '../credit-approval/credit-approval-types';

// Generate a legal document (docs/220-legal.md): the template's fields — three per row, outlined
// labels, prefilled from the application — then Generate. Every required field must be filled.

export function LegalGenerateDialog({
  open,
  docKey,
  initial,
  onClose,
  onGenerate,
}: {
  open: boolean;
  docKey: LegalDocument | null;
  initial: Record<string, string>;
  onClose: () => void;
  onGenerate: (fields: Record<string, string>) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(initial);
  useEffect(() => {
    if (open) setValues(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, docKey]);

  if (!docKey) return null;
  const template = LEGAL_TEMPLATES[docKey];
  const missing = template.fields.some((field) => field.required && !values[field.key]?.trim());

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
        <Box>
          <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }}>Generate {template.title}</Typography>
          <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>
            Filled from the application — check each field, then generate. Sample template.
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close">
          <Iconify icon="mingcute:close-line" width={20} />
        </IconButton>
      </Stack>
      <DialogContent sx={{ px: 3, pt: 1.5 }}>
        {/* Three per row; a whole-row field (an address, a description) takes its row. */}
        <Box sx={{ display: 'grid', gap: 2, pt: 1, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' } }}>
          {template.fields.map((field) => (
            <Box key={field.key} sx={{ gridColumn: field.span === 12 ? '1 / -1' : undefined }}>
              <TextField
                fullWidth
                size="small"
                type={field.kind === 'date' ? 'date' : 'text'}
                label={`${field.label}${field.required ? ' *' : ''}`}
                value={values[field.key] ?? ''}
                onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}
                InputLabelProps={{ shrink: true }}
                sx={adminFieldSx}
              />
            </Box>
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={missing}
          onClick={() => onGenerate(values)}
          startIcon={<Iconify icon="solar:document-add-bold-duotone" width={18} />}
          sx={{ ...primaryNavyButtonSx, px: 2.5 }}
        >
          Generate
        </Button>
      </DialogActions>
    </Dialog>
  );
}
