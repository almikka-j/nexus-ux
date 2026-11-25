'use client';

import { useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import { AdminSectionNav, primaryNavyButtonSx, outlinedNavyButtonSx } from 'src/components/admin-ui';

import type { PresentationReport } from './presentation-sections';

// The presenter (docs/215-presentation.md): a full-screen modal that shows one
// report page at a time (the report's own page, in an embedded frame — the
// admin layout drops its nav inside a frame) with Previous / Next, so the
// manager goes through the reports one after another. ← / → also move.

export function PresentationPresenterDialog({
  reports,
  index,
  onIndex,
  onClose,
}: {
  reports: PresentationReport[];
  /** The report shown; null = closed. */
  index: number | null;
  onIndex: (index: number) => void;
  onClose: () => void;
}) {
  const open = index !== null;
  const current = index !== null ? reports[index] : null;
  const last = reports.length - 1;

  useEffect(() => {
    if (index === null) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' && index < last) onIndex(index + 1);
      if (event.key === 'ArrowLeft' && index > 0) onIndex(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, last, onIndex]);

  return (
    <Dialog open={open} onClose={onClose} fullScreen PaperProps={{ sx: { bgcolor: '#F5F6FA' } }}>
      {current && index !== null && (
        <Stack sx={{ height: 1 }}>
          {/* Top bar: where we are, the report, and the controls. */}
          <Stack
            direction="row"
            alignItems="center"
            spacing={2}
            sx={{ px: { xs: 2, md: 3 }, py: 1.5, bgcolor: 'common.white', borderBottom: '1px solid #EEF0F5' }}
          >
            {/* The report shown and where we are; the list on the left jumps to any report. */}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 12, color: '#8891A6' }}>
                Report {index + 1} of {reports.length}
              </Typography>
              <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }} noWrap>
                {current.label}
              </Typography>
            </Box>
            <Button
              variant="outlined"
              disabled={index === 0}
              onClick={() => onIndex(index - 1)}
              startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={16} />}
              sx={{ ...outlinedNavyButtonSx, px: 1.75 }}
            >
              Previous
            </Button>
            {index < last ? (
              <Button
                variant="contained"
                onClick={() => onIndex(index + 1)}
                endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={16} />}
                sx={{ ...primaryNavyButtonSx, px: 1.75 }}
              >
                Next
              </Button>
            ) : (
              <Button variant="contained" onClick={onClose} sx={{ ...primaryNavyButtonSx, px: 1.75 }}>
                Finish
              </Button>
            )}
            <Tooltip title="Open in a new tab">
              <IconButton
                aria-label="Open in a new tab"
                onClick={() => window.open(current.href, '_blank', 'noopener,noreferrer')}
                sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}
              >
                <Iconify icon="solar:square-top-down-bold-duotone" width={18} sx={{ color: '#1C2A6E' }} />
              </IconButton>
            </Tooltip>
            <IconButton aria-label="Close" onClick={onClose} sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}>
              <Iconify icon="mingcute:close-line" width={18} sx={{ color: '#5A6273' }} />
            </IconButton>
          </Stack>

          {/* Progress through the reports. */}
          <Box sx={{ height: 3, bgcolor: '#EEF0F5' }}>
            <Box sx={{ height: 1, width: `${((index + 1) / reports.length) * 100}%`, bgcolor: '#1C2A6E', transition: 'width 200ms ease' }} />
          </Box>

          {/* Left: every report (AdminSectionNav in picker mode, G25) — click one to jump,
              to skip ahead or go back (2026-11-26). Right: the report itself. */}
          <Stack direction="row" sx={{ flex: 1, minHeight: 0 }}>
            <Box sx={{ width: 260, flexShrink: 0, p: 2, overflowY: 'auto', display: { xs: 'none', md: 'block' } }}>
              <AdminSectionNav
                title="Reports"
                items={reports.map((report, position) => ({ id: String(position), label: report.label }))}
                value={String(index)}
                onSelect={(id) => onIndex(Number(id))}
              />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box component="iframe" key={current.href + index} src={current.href} title={current.label} sx={{ width: 1, height: 1, border: 0, display: 'block' }} />
            </Box>
          </Stack>
        </Stack>
      )}
    </Dialog>
  );
}
