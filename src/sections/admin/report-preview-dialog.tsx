'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';

import { Iconify } from 'src/components/iconify';
import { adminCardSx } from 'src/components/admin-ui';

import { ResultPageHeader } from './result-page-header';

// Every report preview (2026-12-29): the report page's blue header (ResultPageHeader, as the Application
// Profile's Reports) — "Preview only" in place of "Generated …" until the report is submitted, then
// "Submitted {date}" — Close at its right (no download / print), the report in the card under it.

/** White-on-navy icon button for the blue header (Close, Open the report page). */
export const reportHeaderButtonSx = {
  color: 'rgba(255,255,255,0.85)',
  border: '1px solid rgba(255,255,255,0.25)',
  borderRadius: '10px',
} as const;

export function ReportPreviewDialog({
  open,
  onClose,
  title,
  submittedAt,
  meta,
  actions,
  maxWidth = 'lg',
  applicant,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** null / undefined → "Preview only". */
  submittedAt?: string | null;
  /** Extra detail after App No. (e.g. the report type). */
  meta?: string;
  /** Extra header buttons before Close (e.g. Open the report page) — use `reportHeaderButtonSx`. */
  actions?: ReactNode;
  maxWidth?: 'md' | 'lg' | 'xl';
  /** Another applicant than the live one (e.g. the Design System demo). */
  applicant?: { name: string; email: string };
  children: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth={maxWidth}
      scroll="body"
      PaperProps={{ sx: { bgcolor: 'transparent', boxShadow: 'none', borderRadius: '16px', overflow: 'visible' } }}
    >
      {open && (
        <>
          <ResultPageHeader
            title={title}
            meta={meta}
            applicant={applicant}
            hideBack
            stamp={submittedAt ? { label: 'Submitted', at: submittedAt } : { text: 'Preview only' }}
            action={
              <Stack direction="row" spacing={1}>
                {actions}
                <IconButton onClick={onClose} aria-label="Close" sx={reportHeaderButtonSx}>
                  <Iconify icon="mingcute:close-line" width={18} />
                </IconButton>
              </Stack>
            }
          />
          <Box sx={{ ...adminCardSx, p: { xs: 2.5, md: 3 }, borderRadius: '0 0 16px 16px', borderTop: 'none' }}>{children}</Box>
        </>
      )}
    </Dialog>
  );
}
