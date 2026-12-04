'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import TableRow from '@mui/material/TableRow';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';

import { Iconify } from 'src/components/iconify';
import { StatusBadge, AdminTableCard, formatAdminDate, adminTableHeadRowSx, adminTableBodyRowSx } from 'src/components/admin-ui';

import { escapeHtml, PLACEHOLDER_PATTERN } from './legal-templates';

import type { LegalTemplate } from './legal-templates';
import type { ManagedTemplate } from './template-placeholders';

// View a template (Legal Document Management, 2026-12-04): the document as written, every
// placeholder highlighted by kind — from the application (navy), filled in by the officer
// (amber), worked out (green) — so where each field lands is seen at a glance; an uploaded
// template's versions above it.

const KIND_STYLE = {
  system: { bg: '#EEF1FE', border: '#D5DCF7', color: '#1C2A6E', label: 'From the application' },
  typed: { bg: '#FFFAEB', border: '#FEDF89', color: '#B54708', label: 'Filled in by the officer' },
  automatic: { bg: '#ECFDF3', border: '#ABEFC6', color: '#067647', label: 'Worked out automatically' },
} as const;

function highlighted(template: LegalTemplate): string {
  const fields = new Map(template.fields.map((field) => [field.key, field]));
  return template.body.replace(PLACEHOLDER_PATTERN, (raw: string, name: string) => {
    const field = fields.get(name);
    const kind = field ? (field.from ? 'system' : 'typed') : 'automatic';
    const style = KIND_STYLE[kind];
    return `<span title="${escapeHtml(field?.label ?? name)}" style="background:${style.bg};border:1px solid ${style.border};color:${style.color};border-radius:4px;padding:0 3px;font-family:ui-monospace,Menlo,monospace;font-size:12px;white-space:nowrap;">${escapeHtml(raw)}</span>`;
  });
}

export function LegalTemplateViewDialog({
  template,
  managed,
  draft = false,
  onClose,
}: {
  /** The template as the generator uses it (the uploaded one's latest version, or the sample). */
  template: LegalTemplate;
  managed: ManagedTemplate | null;
  /** Showing a draft (nothing published yet). */
  draft?: boolean;
  onClose: () => void;
}) {
  const versions = managed ? [...managed.versions].reverse() : [];
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
        <Box>
          <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }}>{template.title}</Typography>
          <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>
            {managed
              ? `${draft ? 'Draft — not in use until published' : `Published v${template.source?.split('@')[1]} — in use`} · ${template.fields.length} fields`
              : `Sample template — upload the legal team's with Edit · ${template.fields.length} fields`}
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close" sx={{ ml: 2 }}>
          <Iconify icon="mingcute:close-line" width={20} />
        </IconButton>
      </Stack>
      <DialogContent dividers sx={{ bgcolor: '#F5F6FA', p: { xs: 2, md: 3 } }}>
        <Stack spacing={2} sx={{ maxWidth: 720, mx: 'auto' }}>
          {managed && (
            <AdminTableCard compact>
              <colgroup>
                <col style={{ width: 70 }} />
                <col style={{ width: 110 }} />
                <col style={{ width: '26%' }} />
                <col style={{ width: 150 }} />
                <col />
              </colgroup>
              <TableHead>
                <TableRow sx={adminTableHeadRowSx}>
                  <TableCell>Version</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>File</TableCell>
                  <TableCell>Uploaded</TableCell>
                  <TableCell>Remarks</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {versions.map((version) => (
                  <TableRow key={version.version} sx={adminTableBodyRowSx()}>
                    <TableCell sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>v{version.version}</TableCell>
                    <TableCell>
                      {(() => {
                        const status = version.status ?? 'published';
                        if (status === 'draft') return <StatusBadge tone="warning" label="Draft" />;
                        if (status === 'unpublished') return <StatusBadge tone="neutral" label="Unpublished" />;
                        return <StatusBadge tone="success" label="Published" />;
                      })()}
                    </TableCell>
                    <TableCell>
                      <Typography noWrap title={version.fileName} sx={{ fontSize: 13, color: '#3B4256' }}>
                        {version.fileName}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13, color: '#3B4256' }}>{formatAdminDate(version.uploadedAt)}</Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{version.uploadedBy}</Typography>
                    </TableCell>
                    <TableCell sx={{ fontSize: 13, color: '#5A6273' }}>{version.remarks || '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </AdminTableCard>
          )}

          <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
            {Object.values(KIND_STYLE).map((style) => (
              <Stack key={style.label} direction="row" spacing={0.75} alignItems="center">
                <Box sx={{ width: 12, height: 12, borderRadius: '3px', bgcolor: style.bg, border: `1px solid ${style.border}` }} />
                <Typography sx={{ fontSize: 12.5, color: '#5A6273' }}>{style.label}</Typography>
              </Stack>
            ))}
          </Stack>

          {/* The page — serif, like the printed document. */}
          <Box
            sx={{
              bgcolor: 'common.white',
              borderRadius: '6px',
              boxShadow: '0 1px 3px rgba(20, 23, 42, 0.12)',
              px: { xs: 3, md: 6 },
              py: { xs: 4, md: 6 },
              fontFamily: "'Times New Roman', serif",
              fontSize: 15,
              lineHeight: 1.7,
              color: '#111',
              '& p': { my: 1.5 },
              '& ul': { pl: 3 },
              '& table': { borderCollapse: 'collapse' },
              '& img': { maxWidth: '100%' },
            }}
          >
            {!template.letter && !template.source && (
              <Typography component="h1" sx={{ fontFamily: 'inherit', fontSize: 18, fontWeight: 700, textAlign: 'center', textTransform: 'uppercase', letterSpacing: '0.04em', mb: 3 }}>
                {template.title}
              </Typography>
            )}
            {/* The body is the sample (ours) or the uploaded .docx as mammoth's HTML, sanitized on upload. */}
            {/* eslint-disable-next-line react/no-danger */}
            <Box dangerouslySetInnerHTML={{ __html: highlighted(template) }} />
          </Box>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
