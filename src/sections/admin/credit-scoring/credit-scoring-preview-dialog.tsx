'use client';

import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { CreditScoringReport } from './credit-scoring-report';
import type { LiveCreditScoringReport } from './credit-scoring-report';
import type { CreditScoringReportSnapshot } from './credit-scoring-types';

type Props = { open: boolean; onClose: () => void; report: LiveCreditScoringReport | CreditScoringReportSnapshot };

export function CreditScoringPreviewDialog({ open, onClose, report }: Props) {
  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg" scroll="paper"><DialogTitle sx={{ fontWeight: 800 }}>Preview Credit Scoring</DialogTitle><DialogContent dividers sx={{ bgcolor: '#F6F7FA', p: { xs: 1.5, md: 3 } }}><CreditScoringReport report={report} /></DialogContent><DialogActions sx={{ p: 2 }}><Button onClick={onClose} variant="contained" sx={{ bgcolor: '#1C2A6E', textTransform: 'none' }}>Close Preview</Button></DialogActions></Dialog>;
}
