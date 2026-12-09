'use client';

import { useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import DialogContent from '@mui/material/DialogContent';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';

import { fileToDataUrl } from 'src/utils/file-to-data-url';

import { Iconify } from 'src/components/iconify';
import {
  StatusBadge,
  adminCardSx,
  AdminTableCard,
  formatAdminDate,
  AdminCardHeading,
  openAdminDocument,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  primaryNavyButtonSx,
  outlinedNavyButtonSx,
} from 'src/components/admin-ui';

import { downloadLegalPdf } from '../legal/legal-export';
import { renderTemplate } from '../legal/legal-templates';
import { APPROVAL_LETTER_STATUS_COPY } from './reviews-approval-state';

import type { LegalDocDraft } from '../legal/legal-types';

// The Approval Letter (docs/218-reviews-and-approval.md, 2026-12-04) — not generated or viewed on
// the page any more: PGFC's letter, auto-populated from the Credit Approval and the Appraisal
// Reports — View (the letter in a modal) and Download (PDF), for the officer to read to the client
// on the call. It is still signed: For Document Signing (the letter as it stands is kept) → Upload
// Signed → Signed. Its own View modal and buttons — the Legal page's table and preview are untouched.

const rowButtonSx = { ...outlinedNavyButtonSx, px: 1.25, py: 0.25, fontSize: 12.5, whiteSpace: 'nowrap' } as const;
const containedRowSx = { ...primaryNavyButtonSx, px: 1.5, py: 0.25, fontSize: 12.5, whiteSpace: 'nowrap' } as const;

export function ApprovalLetterCard({
  letter,
  liveFields,
  onForSigning,
  onUploadSigned,
}: {
  letter: LegalDocDraft;
  /** The letter as it stands now — what View / Download give while it is Ready. */
  liveFields: Record<string, string>;
  onForSigning: () => void;
  onUploadSigned: (fileName: string, fileData: string) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [viewing, setViewing] = useState(false);
  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const [file] = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (file) onUploadSigned(file.name, await fileToDataUrl(file));
  };
  // Once sent, View / Download give the letter that went to the client.
  const fields = approvalLetterViewFields(letter, liveFields);
  const copy = APPROVAL_LETTER_STATUS_COPY[letter.status];

  return (
    <Box id="reviews-approval-letter" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <AdminCardHeading
        title="Approval Letter"
        subtitle="Download the approval letter to read to the client on the call — it fills in from the Credit Approval and the Appraisal Reports. Then send it for the client's signature and upload the signed copy."
      />
      <input ref={fileInput} type="file" accept="image/*,.pdf" hidden onChange={upload} />
      <AdminTableCard compact>
        <TableHead>
          <TableRow sx={adminTableHeadRowSx}>
            <TableCell>Document</TableCell>
            <TableCell sx={{ width: 140 }}>Status</TableCell>
            <TableCell sx={{ width: 170 }}>Updated</TableCell>
            <TableCell align="right" sx={{ width: 380 }} />
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow sx={adminTableBodyRowSx()}>
            <TableCell>
              <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>Loan Approval Letter</Typography>
              {letter.signedFileName && <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{letter.signedFileName}</Typography>}
            </TableCell>
            <TableCell>
              <StatusBadge tone={copy.tone} label={copy.label} />
            </TableCell>
            <TableCell sx={{ fontSize: 12.5, color: '#8891A6', whiteSpace: 'nowrap' }}>{letter.updatedAt ? formatAdminDate(letter.updatedAt, { time: true }) : '—'}</TableCell>
            <TableCell align="right">
              <Stack direction="row" spacing={0.75} justifyContent="flex-end" alignItems="center" flexWrap={{ xs: 'wrap', md: 'nowrap' }} useFlexGap>
                <Button size="small" variant="outlined" onClick={() => setViewing(true)} endIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />} sx={rowButtonSx}>
                  View
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => downloadLegalPdf('approval-letter', fields)}
                  startIcon={<Iconify icon="solar:download-minimalistic-bold-duotone" width={15} />}
                  sx={rowButtonSx}
                >
                  Download
                </Button>
                {letter.status === 'requested' && (
                  <Button size="small" variant="contained" onClick={onForSigning} startIcon={<Iconify icon="solar:pen-2-bold-duotone" width={15} />} sx={containedRowSx}>
                    For Document Signing
                  </Button>
                )}
                {letter.status === 'for-signing' && (
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => fileInput.current?.click()}
                    startIcon={<Iconify icon="solar:upload-minimalistic-bold-duotone" width={15} />}
                    sx={containedRowSx}
                  >
                    Upload Signed
                  </Button>
                )}
                {letter.status === 'signed' && (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => letter.signedFileData && openAdminDocument(letter.signedFileData, letter.signedFileName ?? 'Signed approval letter')}
                    endIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />}
                    sx={rowButtonSx}
                  >
                    View Signed
                  </Button>
                )}
              </Stack>
            </TableCell>
          </TableRow>
        </TableBody>
      </AdminTableCard>
      <ApprovalLetterViewDialog open={viewing} fields={fields} onClose={() => setViewing(false)} />
    </Box>
  );
}

/** The letter's fields as View / Download give them: as it stands while Ready, as sent once out
 * for signing. */
export const approvalLetterViewFields = (letter: LegalDocDraft, liveFields: Record<string, string>) =>
  letter.status === 'requested' || letter.status === 'generated' ? liveFields : letter.fields;

/** View — the letter on a page (Arial, like PGFC's template), Download in the header beside the X.
 * Also opened from the Memorandum Approval's reports (2026-12-10). */
export function ApprovalLetterViewDialog({ open, fields, onClose }: { open: boolean; fields: Record<string, string>; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
        <Box>
          <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }}>Loan Approval Letter</Typography>
          <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>Filled in from the Credit Approval and the Appraisal Reports.</Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0, ml: 2 }}>
          <Button
            size="small"
            variant="outlined"
            onClick={() => downloadLegalPdf('approval-letter', fields)}
            startIcon={<Iconify icon="solar:download-minimalistic-bold-duotone" width={18} />}
            sx={{ ...outlinedNavyButtonSx, px: 1.5 }}
          >
            Download
          </Button>
          <IconButton onClick={onClose} aria-label="Close">
            <Iconify icon="mingcute:close-line" width={20} />
          </IconButton>
        </Stack>
      </Stack>
      <DialogContent dividers sx={{ bgcolor: '#F5F6FA', p: { xs: 2, md: 3 } }}>
        <Box
          sx={{
            maxWidth: 760,
            mx: 'auto',
            bgcolor: 'common.white',
            borderRadius: '6px',
            boxShadow: '0 1px 3px rgba(20, 23, 42, 0.12)',
            px: { xs: 3, md: 6 },
            py: { xs: 4, md: 5 },
            fontFamily: 'Arial, Helvetica, sans-serif',
            fontSize: 13.5,
            lineHeight: 1.45,
            color: '#111',
          }}
          // The template is the system's; the values in it are escaped (renderTemplate).
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: renderTemplate('approval-letter', fields) }}
        />
      </DialogContent>
    </Dialog>
  );
}
