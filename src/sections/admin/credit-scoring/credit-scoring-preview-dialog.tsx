'use client';

import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';

import { Iconify } from 'src/components/iconify';

import { CreditScoringReport } from './credit-scoring-report';
import type { LiveCreditScoringReport } from './credit-scoring-report';
import type { CreditScoringReportSnapshot } from './credit-scoring-types';

type Props = { open: boolean; onClose: () => void; report: LiveCreditScoringReport | CreditScoringReportSnapshot };

function HeaderChip({ children }: { children: React.ReactNode }) {
  return <Box sx={{ px: 1.25, py: 0.4, borderRadius: '999px', border: '1px solid #E3E7F5', bgcolor: '#F7F8FE', fontSize: 12, fontWeight: 700, color: '#1C2A6E' }}>{children}</Box>;
}

export function CreditScoringPreviewDialog({ open, onClose, report }: Props) {
  const submittedAt = 'submittedAt' in report ? report.submittedAt : null;
  const product = report.draft.profile.product;
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" scroll="paper">
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', p: 3, pb: 2 }}>
        <Box>
          <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#14172A' }}>Credit Scoring Report</Typography>
          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 0.75 }}>
            <HeaderChip>{report.draft.profile.borrowerName || 'Borrower'}</HeaderChip>
            <HeaderChip>{product ? product.charAt(0).toUpperCase() + product.slice(1) : 'Product not set'}</HeaderChip>
            <HeaderChip>{submittedAt ? 'Submitted' : 'Live preview'}</HeaderChip>
          </Stack>
        </Box>
        <IconButton onClick={onClose} aria-label="Close preview" sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}>
          <Iconify icon="solar:close-circle-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
        </IconButton>
      </Box>
      <DialogContent sx={{ px: 3, pb: 3, pt: 1 }}>
        <CreditScoringReport report={report} />
      </DialogContent>
    </Dialog>
  );
}
