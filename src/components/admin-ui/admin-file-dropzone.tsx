'use client';

import { useDropzone } from 'react-dropzone';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';

import { adminTypographySx } from './admin-tokens';
import { AdminFileTypeBadge } from './admin-file-type-badge';

// ----------------------------------------------------------------------
// A compact drag-and-drop upload for one or several files (G32): the
// picked files listed above a dashed "Choose files" row, each removable.
// Images and PDFs. First used by Initial Credit Checking's Reconsider
// dialog (proof files). `single`: one file — a new pick replaces it and
// the dropzone hides until it's removed (like the CI's Add document);
// `imagesOnly`: images only (e.g. an ID image); `accept` (2026-12-04): other
// file types — e.g. { '.docx': [...] } for Legal Document Management's templates.
// ----------------------------------------------------------------------

export function AdminFileDropzone({
  files,
  onChange,
  label = 'Choose files — images or PDF',
  single = false,
  imagesOnly = false,
  accept,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  label?: string;
  single?: boolean;
  imagesOnly?: boolean;
  /** react-dropzone's accept map; wins over imagesOnly. */
  accept?: Record<string, string[]>;
}) {
  const { getRootProps, getInputProps } = useDropzone({
    multiple: !single,
    accept: accept ?? (imagesOnly ? { 'image/*': [] } : { 'image/*': [], 'application/pdf': [] }),
    onDrop: (accepted) => onChange(single ? accepted.slice(0, 1) : [...files, ...accepted]),
  });

  return (
    <Stack spacing={1}>
      {files.map((file, index) => (
        <Stack
          key={`${file.name}-${index}`}
          direction="row"
          spacing={1.25}
          alignItems="center"
          sx={{ px: 1.25, py: 0.75, borderRadius: '10px', border: '1px solid #EEF0F5', bgcolor: '#F9FAFC' }}
        >
          <AdminFileTypeBadge fileName={file.name} />
          <Typography noWrap sx={{ ...adminTypographySx.fieldLabel, color: '#3B4256', flex: 1, minWidth: 0 }}>
            {file.name}
          </Typography>
          <IconButton size="small" aria-label={`Remove ${file.name}`} onClick={() => onChange(files.filter((_, i) => i !== index))}>
            <Iconify icon="mingcute:close-line" width={16} />
          </IconButton>
        </Stack>
      ))}
      {!(single && files.length > 0) && (
      <Box
          {...getRootProps()}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            minHeight: 44,
            px: 1.25,
            borderRadius: '10px',
            cursor: 'pointer',
            border: '1.5px dashed #B0B8CC',
            bgcolor: '#EEF1FE',
            '&:hover': { borderColor: '#1C2A6E', bgcolor: '#E4E9FD' },
          }}
        >
          <input {...getInputProps()} />
          <Iconify icon="solar:upload-minimalistic-bold-duotone" width={18} sx={{ color: '#1C2A6E' }} />
          <Typography sx={{ ...adminTypographySx.fieldLabel, color: '#1C2A6E' }}>
            {files.length ? 'Add more files' : label}
          </Typography>
        </Box>
      )}
    </Stack>
  );
}
