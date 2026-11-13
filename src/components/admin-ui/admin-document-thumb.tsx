'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';

import { openAdminFile } from './admin-decision-history';

// ----------------------------------------------------------------------
// A document thumbnail (G39) — extracted from the Application Details
// card's "Uploaded documents": a 76px rounded image (or a dashed
// placeholder with an icon when nothing was uploaded), the label, and
// "Provided" / "Not provided". Click the image to open it full size in a
// new tab. Used by the Application Details card and the Application
// Profile's Presented IDs.
// ----------------------------------------------------------------------

export const ADMIN_THUMB_SIZE = 76;

/** Opens an uploaded image / file full size in a new tab (data URL or link). */
export function openAdminDocument(src: string, label: string) {
  if (src.startsWith('data:')) openAdminFile({ fileName: label, fileData: src });
  else window.open(src, '_blank', 'noopener,noreferrer');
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
  const open = () => {
    if (src) openAdminDocument(src, label);
  };

  return (
    <Stack direction="row" spacing={1.25} alignItems="center">
      {src ? (
        <Tooltip title="Open full size">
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
