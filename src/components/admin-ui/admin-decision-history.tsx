'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';

import { StatusBadge } from './status-badge';

import type { SemanticTone } from './admin-tokens';

// ----------------------------------------------------------------------
// The Decision History list (G33): every recorded decision on an
// application, oldest first — what happened, at which step, who and when,
// the remarks, and the proof files (each opens in a new tab). Shown in the
// Application Details card, the Applicant Profile and Call Report Approval.
// ----------------------------------------------------------------------

export type AdminDecisionHistoryItem = {
  id: string;
  kind: 'sales-reject' | 'reconsideration' | 'rejected';
  step: string;
  at: string;
  by: string;
  /** Shown above the Remarks when given (e.g. the Sales Reject reason). */
  reason?: string;
  remarks: string;
  files: { fileName: string; fileData: string }[];
};

const KIND_COPY: Record<AdminDecisionHistoryItem['kind'], { label: string; tone: SemanticTone }> = {
  'sales-reject': { label: 'Sales Reject', tone: 'error' },
  reconsideration: { label: 'Reconsidered — Proceed', tone: 'success' },
  rejected: { label: 'Rejected on Reconsideration', tone: 'error' },
};

/** Opens an uploaded file (stored as a data URL) in a new tab. */
export function openAdminFile(file: { fileName: string; fileData: string }) {
  // Data URLs can't be opened directly in a new tab, so open a blob.
  fetch(file.fileData)
    .then((response) => response.blob())
    .then((blob) => window.open(URL.createObjectURL(blob), '_blank', 'noopener,noreferrer'));
}

export function AdminDecisionHistory({ items }: { items: AdminDecisionHistoryItem[] }) {
  if (!items.length) {
    return <Typography sx={{ fontSize: 12.5, color: '#98A1B3' }}>No decisions recorded yet.</Typography>;
  }
  return (
    <Stack spacing={1.25}>
      {items.map((item) => {
        const copy = KIND_COPY[item.kind];
        return (
          <Box key={item.id} sx={{ p: 1.5, borderRadius: '12px', border: '1px solid #EEF0F5', bgcolor: '#FAFBFD' }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <StatusBadge tone={copy.tone} label={copy.label} />
              <Typography sx={{ fontSize: 12, color: '#8891A6' }}>
                {[item.step, item.by, item.at ? new Date(item.at).toLocaleString() : ''].filter(Boolean).join(' · ')}
              </Typography>
            </Stack>
            {item.reason !== undefined && (
              <>
                <Typography sx={{ mt: 1, fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#98A1B3' }}>
                  Reason
                </Typography>
                <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', lineHeight: 1.5 }}>
                  {item.reason || '—'}
                </Typography>
              </>
            )}
            <Typography sx={{ mt: 1, fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#98A1B3' }}>
              Remarks
            </Typography>
            <Typography sx={{ fontSize: 13, color: '#3B4256', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
              {item.remarks || '—'}
            </Typography>
            {item.files.length > 0 && (
              <>
                <Typography sx={{ mt: 1, fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#98A1B3' }}>
                  Proof files
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
                  {item.files.map((file) => (
                    <Button
                      key={file.fileName}
                      size="small"
                      variant="outlined"
                      onClick={() => openAdminFile(file)}
                      startIcon={<Iconify icon="solar:file-text-bold-duotone" width={16} />}
                      sx={{ borderRadius: '8px', color: '#1C2A6E', borderColor: '#C7CEEA', textTransform: 'none', fontSize: 12 }}
                    >
                      {file.fileName}
                    </Button>
                  ))}
                </Stack>
              </>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}
