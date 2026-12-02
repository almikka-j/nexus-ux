'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableHead from '@mui/material/TableHead';
import TableCell from '@mui/material/TableCell';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import {
  adminPageSx,
  AdminTypePill,
  AdminTableCard,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
} from 'src/components/admin-ui';

import { DOCUMENT_TEMPLATES } from './legal/legal-templates';

// ----------------------------------------------------------------------

// Legal Document Management (2026-12-03): the library of document
// templates the Legal step generates from (promissory note, mortgages,
// approval letter …) — one row per template, read-only for now.
export function LegalDocumentsView() {
  const templates = Object.values(DOCUMENT_TEMPLATES);

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <Stack spacing={4}>
        <Box sx={{ px: 1 }}>
          <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>
            Legal Document Management
          </Typography>
          <Typography sx={{ fontSize: 14, color: '#5A6273', mt: 0.5 }}>
            The document templates used to generate each application&apos;s legal documents.
          </Typography>
        </Box>

        <AdminTableCard minWidth={640}>
          <colgroup>
            <col style={{ width: '52%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '16%' }} />
          </colgroup>
          <TableHead>
            <TableRow sx={adminTableHeadRowSx}>
              <TableCell>Document</TableCell>
              <TableCell>Type</TableCell>
              <TableCell align="right">Fields</TableCell>
              <TableCell align="right">Prefilled</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {templates.map((template) => (
              <TableRow key={template.key} sx={adminTableBodyRowSx()}>
                <TableCell>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Iconify icon="solar:document-text-bold-duotone" width={20} sx={{ color: '#1C2A6E', flexShrink: 0 }} />
                    <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>{template.title}</Typography>
                  </Stack>
                </TableCell>
                <TableCell>
                  <AdminTypePill label={template.letter ? 'Letter' : 'Legal document'} />
                </TableCell>
                <TableCell align="right" sx={{ fontSize: 13.5, color: '#3B4256', fontVariantNumeric: 'tabular-nums' }}>
                  {template.fields.length}
                </TableCell>
                <TableCell align="right" sx={{ fontSize: 13.5, color: '#3B4256', fontVariantNumeric: 'tabular-nums' }}>
                  {template.fields.filter((field) => field.from).length}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </AdminTableCard>
      </Stack>
    </Container>
  );
}
