'use client';

import type { ReactNode } from 'react';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';

import { openAdminFile } from './admin-decision-history';

// ----------------------------------------------------------------------
// A document thumbnail (G39) — extracted from the Application Details
// card's "Uploaded documents": a 76px rounded image (or a dashed
// placeholder with an icon when nothing was uploaded), the label, and
// "Provided" / "Not provided". Click the image to view it full size in a
// modal (AdminImagePreviewDialog). Used by the Application Details card and the Application
// Profile's Presented IDs.
// ----------------------------------------------------------------------

export const ADMIN_THUMB_SIZE = 76;

/**
 * An uploaded image, full size, in a modal (G40) — the admin dialog shell
 * (16/700 title, close icon, Close action) with the image centred on grey.
 * Used for ID images and document thumbnails instead of a new tab.
 */
export function AdminImagePreviewDialog({
  open,
  onClose,
  src,
  images,
  title,
}: {
  open: boolean;
  onClose: () => void;
  src: string | null;
  /** Several images side by side, each with its label (e.g. an ID's Front and Back, 2026-11-26) — instead of `src`. */
  images?: { src: string; label: string }[];
  title: string;
}) {
  const shown = images?.length ? images : null;
  return (
    <Dialog open={open && (!!src || !!shown)} onClose={onClose} fullWidth maxWidth={shown && shown.length > 1 ? 'lg' : 'md'}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
        <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }}>{title}</Typography>
        <IconButton onClick={onClose} aria-label="Close preview">
          <Iconify icon="mingcute:close-line" width={20} />
        </IconButton>
      </Stack>
      <DialogContent dividers sx={{ p: 2, bgcolor: '#F5F6FA', display: 'flex', justifyContent: 'center' }}>
        {shown ? (
          <Box sx={{ display: 'grid', gap: 2, width: 1, gridTemplateColumns: { xs: '1fr', md: `repeat(${Math.min(shown.length, 2)}, minmax(0, 1fr))` } }}>
            {shown.map((image) => (
              <Stack key={image.label} spacing={1} alignItems="center">
                <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#5A6273', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{image.label}</Typography>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.src} alt={`${title} — ${image.label}`} style={{ maxWidth: '100%', maxHeight: '60vh', objectFit: 'contain', borderRadius: 10 }} />
              </Stack>
            ))}
          </Box>
        ) : src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={title} style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: 10 }} />
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button color="inherit" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Opens an uploaded image / file full size in a new tab (data URL or link). */
export function openAdminDocument(src: string, label: string) {
  if (src.startsWith('data:')) openAdminFile({ fileName: label, fileData: src });
  else window.open(src, '_blank', 'noopener,noreferrer');
}

// Saves an uploaded file (a data URL or a URL) under its file name — the
// Download beside a View (e.g. the Application Profile's Documents).
export function downloadAdminFile(src: string, fileName: string) {
  const link = document.createElement('a');
  link.href = src;
  link.download = fileName || 'document';
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function AdminDocumentThumb({
  label,
  src,
  placeholderIcon = 'solar:card-2-bold-duotone',
  caption,
  action,
}: {
  label: string;
  src: string | null;
  placeholderIcon?: string;
  /** Replaces "Provided" / "Not provided". */
  caption?: string;
  /** e.g. an Upload / Replace button, under the caption. */
  action?: ReactNode;
}) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const open = () => {
    if (src) setPreviewOpen(true);
  };

  return (
    <Stack direction="row" spacing={1.25} alignItems="center">
      {src ? (
        <Tooltip title="View full size">
          <ButtonBase
            onClick={open}
            aria-label={`Open ${label}`}
            sx={{
              width: ADMIN_THUMB_SIZE,
              height: ADMIN_THUMB_SIZE,
              flexShrink: 0,
              borderRadius: '10px',
              overflow: 'hidden',
              border: '1px solid #E1E4ED',
              bgcolor: '#F5F6FA',
              '&:hover, &:focus-visible': { borderColor: '#3448B0' },
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </ButtonBase>
        </Tooltip>
      ) : (
        <Stack
          alignItems="center"
          justifyContent="center"
          sx={{
            width: ADMIN_THUMB_SIZE,
            height: ADMIN_THUMB_SIZE,
            flexShrink: 0,
            borderRadius: '10px',
            border: '1.5px dashed #E1E4ED',
            bgcolor: '#FAFBFD',
          }}
        >
          <Iconify icon={placeholderIcon} width={30} sx={{ color: '#C7CCDA' }} />
        </Stack>
      )}
      <AdminImagePreviewDialog open={previewOpen} onClose={() => setPreviewOpen(false)} src={src} title={label} />
      <Box>
        <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#14172A' }}>{label}</Typography>
        <Typography sx={{ fontSize: 11.5, color: src ? '#12B76A' : '#8891A6', mt: 0.25 }}>
          {caption ?? (src ? 'Provided' : 'Not provided')}
        </Typography>
        {action && <Box sx={{ mt: 0.75 }}>{action}</Box>}
      </Box>
    </Stack>
  );
}
