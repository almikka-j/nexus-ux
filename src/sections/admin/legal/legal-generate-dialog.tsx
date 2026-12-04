'use client';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { Iconify } from 'src/components/iconify';
import { adminFieldSx, AdminFileDropzone, primaryNavyButtonSx } from 'src/components/admin-ui';

import { useManagedTemplates } from './legal-template-store';
import { imageList, templateFor, LEGAL_SIGNATORIES } from './legal-templates';

import type { GeneratedDocKey } from './legal-types';
import type { LegalTemplateField } from './legal-templates';

const MAX_IMAGES = 10;
const toDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

// Generate a legal document (docs/220-legal.md): the template's fields — three per row, outlined
// labels, prefilled from the application — then Generate. Every required field must be filled.
// An uploaded template (Legal Document Management, 2026-12-04) adds its typed fields — a signatory
// picks from LEGAL_SIGNATORIES, an image takes up to 10 pictures, a help text shows under a field —
// and the template it is generated from rides along in the fields (TEMPLATE_PIN).

export function LegalGenerateDialog({
  open,
  docKey,
  initial,
  onClose,
  onGenerate,
}: {
  open: boolean;
  docKey: GeneratedDocKey | null;
  initial: Record<string, string>;
  onClose: () => void;
  onGenerate: (fields: Record<string, string>) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(initial);
  useEffect(() => {
    if (open) setValues(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, docKey]);

  useManagedTemplates();
  if (!docKey) return null;
  const template = templateFor(docKey, initial);
  const filled = (field: LegalTemplateField) => (field.kind === 'image' ? imageList(values[field.key]).length > 0 : !!values[field.key]?.trim());
  const missing = template.fields.some((field) => field.required && !filled(field));
  const set = (key: string, value: string) => setValues((current) => ({ ...current, [key]: value }));
  const label = (field: LegalTemplateField) => `${field.label}${field.required ? ' *' : ''}`;

  const input = (field: LegalTemplateField) => {
    if (field.kind === 'image') {
      const images = imageList(values[field.key]);
      return (
        <Box>
          <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#3B4256', mb: 0.75 }}>
            {label(field)} · {images.length}/{MAX_IMAGES} {images.length === 1 ? 'image' : 'images'}
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: images.length ? 1 : 0 }}>
            {images.map((src, index) => (
              <Box key={index} sx={{ position: 'relative', width: 76, height: 76, borderRadius: '10px', overflow: 'hidden', border: '1px solid #EEF0F5', bgcolor: '#F5F6FA' }}>
                <Box component="img" src={src} alt={`${field.label} ${index + 1}`} sx={{ width: 1, height: 1, objectFit: 'cover' }} />
                <IconButton
                  size="small"
                  aria-label={`Remove image ${index + 1}`}
                  onClick={() => set(field.key, JSON.stringify(images.filter((_, at) => at !== index)))}
                  sx={{ position: 'absolute', top: 2, right: 2, p: 0.25, bgcolor: 'rgba(255,255,255,0.9)', '&:hover': { bgcolor: 'common.white' } }}
                >
                  <Iconify icon="mingcute:close-line" width={14} />
                </IconButton>
              </Box>
            ))}
          </Stack>
          {images.length < MAX_IMAGES && (
            <AdminFileDropzone
              imagesOnly
              files={[]}
              label="Add images — one per title, in order"
              onChange={(picked) =>
                Promise.all(picked.map(toDataUrl)).then((added) => set(field.key, JSON.stringify([...images, ...added].slice(0, MAX_IMAGES))))
              }
            />
          )}
          {field.help && <Typography sx={{ fontSize: 12, color: '#8891A6', mt: 0.5 }}>{field.help}</Typography>}
        </Box>
      );
    }
    if (field.kind === 'signatory') {
      return (
        <TextField select fullWidth size="small" label={label(field)} value={values[field.key] ?? ''} onChange={(event) => set(field.key, event.target.value)} helperText={field.help} InputLabelProps={{ shrink: true }} sx={adminFieldSx}>
          {LEGAL_SIGNATORIES.map((person) => (
            <MenuItem key={person.name} value={person.name}>
              {person.name} — {person.position}
            </MenuItem>
          ))}
        </TextField>
      );
    }
    return (
      <TextField
        fullWidth
        size="small"
        multiline={(values[field.key] ?? '').includes('\n')}
        type={field.kind === 'date' ? 'date' : 'text'}
        label={label(field)}
        value={values[field.key] ?? ''}
        onChange={(event) => set(field.key, event.target.value)}
        helperText={field.help}
        inputProps={{ inputMode: field.kind === 'money' || field.kind === 'number' ? 'decimal' : undefined }}
        InputLabelProps={{ shrink: true }}
        sx={adminFieldSx}
      />
    );
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
        <Box>
          <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }}>Generate {template.title}</Typography>
          <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>
            Filled from the application — check each field, then generate. {template.source ? 'Uploaded template.' : 'Sample template.'}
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
              {input(field)}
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
