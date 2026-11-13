import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

// ----------------------------------------------------------------------
// A small file badge (G41, 2026-11-14): a page with a folded corner and the
// file's type (PDF, JPG, PNG …) in the admin navy. The one file icon for an
// uploaded file — the upload dropzone's picked files (AdminFileDropzone) and
// the Application Profile's Documents list.
// ----------------------------------------------------------------------

/** "PDF", "JPG" … — from the file name's extension, else a data URL's type. */
export function adminFileType(fileName: string, href?: string | null): string {
  const extension = /\.([a-z0-9]{2,4})$/i.exec(fileName)?.[1];
  if (extension) return extension.toUpperCase().replace('JPEG', 'JPG');
  if (href?.startsWith('data:image/png')) return 'PNG';
  if (href?.startsWith('data:image')) return 'JPG';
  if (href?.startsWith('data:application/pdf')) return 'PDF';
  return 'FILE';
}

export function AdminFileTypeBadge({ fileName, href }: { fileName: string; href?: string | null }) {
  return (
    <Box
      aria-hidden
      sx={{
        position: 'relative',
        width: 18,
        height: 22,
        flexShrink: 0,
        borderRadius: '3px 6px 3px 3px',
        bgcolor: '#EEF1FE',
        border: '1px solid #D5DCF7',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        pb: '2px',
        '&::before': { content: '""', position: 'absolute', top: -1, right: -1, width: 6, height: 6, bgcolor: '#D5DCF7', borderRadius: '0 6px 0 3px' },
      }}
    >
      <Typography component="span" sx={{ fontSize: 6, fontWeight: 800, letterSpacing: '0.02em', color: '#1C2A6E', lineHeight: 1 }}>
        {adminFileType(fileName, href)}
      </Typography>
    </Box>
  );
}
