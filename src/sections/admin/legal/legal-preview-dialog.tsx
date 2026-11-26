'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { Iconify } from 'src/components/iconify';
import { formatAdminDate, outlinedNavyButtonSx } from 'src/components/admin-ui';

import { renderTemplate, LEGAL_TEMPLATES } from './legal-templates';
import { downloadLegalPdf, downloadLegalDocx } from './legal-export';

import type { LegalDocDraft } from './legal-types';

// View a legal document (2026-11-26): the document itself — the template with its fields put in
// (from the Generate modal, or prefilled from the application while still Requested) — on a
// page, with PDF / DOCX; a Signed one carries a "Signed" stamp.

export function LegalPreviewDialog({
  doc,
  fields,
  onClose,
}: {
  doc: LegalDocDraft | null;
  /** The fields shown — the document's own, or the prefilled ones while Requested. */
  fields: Record<string, string>;
  onClose: () => void;
}) {
  if (!doc) return null;
  const template = LEGAL_TEMPLATES[doc.key];
  const signed = doc.status === 'signed';
  return (
    <Dialog open={!!doc} onClose={onClose} fullWidth maxWidth="md">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
        <Box>
          <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }}>{template.title}</Typography>
          <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>
            {doc.status === 'requested' ? 'Preview — filled from the application; Generate to fix the fields.' : 'The generated document.'}
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close">
          <Iconify icon="mingcute:close-line" width={20} />
        </IconButton>
      </Stack>
      <DialogContent dividers sx={{ bgcolor: '#F5F6FA', p: { xs: 2, md: 3 } }}>
        {/* The page — serif, like the printed document. */}
        <Box
          sx={{
            position: 'relative',
            maxWidth: 720,
            mx: 'auto',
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
          }}
        >
          {signed && (
            <Box
              sx={{
                position: 'absolute',
                top: 28,
                right: 28,
                px: 1.5,
                py: 0.5,
                border: '2px solid #0C8A4F',
                borderRadius: '6px',
                color: '#0C8A4F',
                fontFamily: 'inherit',
                fontWeight: 700,
                fontSize: 13,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                transform: 'rotate(-4deg)',
              }}
            >
              Signed{doc.signedAt ? ` · ${formatAdminDate(doc.signedAt)}` : ''}
            </Box>
          )}
          <Typography component="h1" sx={{ fontFamily: 'inherit', fontSize: 18, fontWeight: 700, textAlign: 'center', textTransform: 'uppercase', letterSpacing: '0.04em', mb: 3 }}>
            {template.title}
          </Typography>
          {/* renderTemplate escapes every field; the template body itself is ours. */}
          {/* eslint-disable-next-line react/no-danger */}
          <Box dangerouslySetInnerHTML={{ __html: renderTemplate(doc.key, fields) }} />
          <Stack direction="row" spacing={6} sx={{ mt: 8 }}>
            {['Borrower / Signatory', 'For Prime Global Finance Corp.'].map((line) => (
              <Box key={line} sx={{ flex: 1, borderTop: '1px solid #111', pt: 0.5, textAlign: 'center', fontSize: 12 }}>
                {line}
              </Box>
            ))}
          </Stack>
          <Typography sx={{ fontFamily: 'inherit', fontSize: 11, color: '#999', textAlign: 'center', mt: 6 }}>
            Sample template — to be replaced by the legal team&apos;s template.
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" onClick={() => downloadLegalPdf(doc.key, fields)} startIcon={<Iconify icon="solar:file-download-bold-duotone" width={18} />} sx={outlinedNavyButtonSx}>
          PDF
        </Button>
        <Button variant="outlined" onClick={() => downloadLegalDocx(doc.key, fields)} startIcon={<Iconify icon="solar:file-download-bold-duotone" width={18} />} sx={outlinedNavyButtonSx}>
          DOCX
        </Button>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
