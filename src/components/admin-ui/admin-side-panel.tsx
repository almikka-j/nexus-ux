'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Drawer from '@mui/material/Drawer';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------
// A right-side reference panel (G36) — the Officer Notes drawer's shell as a
// component: white header (navy-tinted icon tile, title, subtitle, close),
// a scrolling #F8F9FC body, and an optional white footer. For read-only
// lists opened from a page (Application Profile's Reports / Activity Log).
// ----------------------------------------------------------------------

export function AdminSidePanel({
  open,
  onClose,
  icon,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  icon: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, maxWidth: '100%', bgcolor: '#F8F9FC' } }}
    >
      <Stack sx={{ height: '100%' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2.5, py: 2, bgcolor: 'common.white' }}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Box
              sx={{ width: 36, height: 36, display: 'grid', placeItems: 'center', borderRadius: '10px', bgcolor: '#EEF1FE', color: '#3448B0' }}
            >
              <Iconify icon={icon} width={20} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: 15, fontWeight: 700, color: '#14172A' }}>{title}</Typography>
              {subtitle && <Typography sx={{ fontSize: 11.5, color: '#8891A6' }}>{subtitle}</Typography>}
            </Box>
          </Stack>
          <IconButton onClick={onClose} aria-label={`Close ${title.toLowerCase()}`}>
            <Iconify icon="solar:close-circle-bold-duotone" width={21} />
          </IconButton>
        </Stack>

        <Divider />

        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 2.5 }}>{children}</Box>

        {footer && <Box sx={{ p: 2, bgcolor: 'common.white', borderTop: '1px solid #E7EAF1' }}>{footer}</Box>}
      </Stack>
    </Drawer>
  );
}
