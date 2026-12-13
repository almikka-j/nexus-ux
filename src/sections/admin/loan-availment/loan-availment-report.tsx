'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';

import { useAdmin } from 'src/auth/admin-context';

import { Iconify } from 'src/components/iconify';
import {
  FieldTable,
  FieldTableRow,
  formatAdminDate,
  formatSignOffDate,
  AdminReportSignOff,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';

import { approvalSignOff } from '../loan-processing/loan-processing-progress';
import { peso, longDate, termLabel, useSlipSource } from './loan-availment-source';

// The Processing Slip as a report (docs/260-loan-availment.md, 2026-12-14) — the report preview like
// the Call Report's (call-report-result-modal.tsx): the page's Preview card ("View the full processing
// slip generated from everything above.") opens it in a modal. Numbered pill headers over FieldTables
// and the sign-off.

const richSx = { fontSize: 13.5, color: '#3B4256', lineHeight: 1.6, '& p': { m: 0 }, '& ul, & ol': { my: 0.5, pl: 2.5 }, '& ul': { listStyleType: 'disc' }, '& ol': { listStyleType: 'decimal' } };

export function ProcessingSlipReportContent() {
  const { review } = useAdmin();
  const source = useSlipSource();
  const draft = review.loanAvailment;
  return (
    <Stack spacing={2.5}>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="I" title="Account" />
        <FieldTable>
          <FieldTableRow pairs={[['Account Name', source.accountName || '—'], ['Credit Line', source.creditLine]]} />
          <FieldTableRow pairs={[['Credit Type', source.creditType], ['Loan Facility', source.loanFacility]]} />
          <FieldTableRow pairs={[['Date of Request', longDate(draft.requestedAt)], ['Expected Date of Release', longDate(draft.expectedReleaseDate)]]} />
          <FieldTableRow pairs={[['Face Value of PO / Invoices', peso(draft.faceValue)], ['Loanable Amount', peso(draft.loanableAmount)]]} />
        </FieldTable>
      </Stack>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="II" title="Computation" />
        <FieldTable>
          <FieldTableRow pairs={[['Type of Computation', draft.computationType || '—'], ['Interest Rate', draft.interestRate ? `${draft.interestRate}%` : '—']]} />
          <FieldTableRow pairs={[['Term', termLabel(draft)], ['Processing Fee', draft.processingFee ? `${draft.processingFee}%` : '—']]} />
          <FieldTableRow pairs={[['Insurance Type', draft.insuranceType || '—']]} />
        </FieldTable>
      </Stack>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="III" title="Remarks" />
        {/* The officer's own rich text (RichTextField). */}
        <FieldTable>
          <FieldTableRow pairs={[['Remarks', <Box key="remarks" sx={richSx} dangerouslySetInnerHTML={{ __html: draft.remarks || '—' }} />]]} />
        </FieldTable>
      </Stack>
      <AdminReportSignOff
        entries={[
          { label: 'Prepared By', name: draft.preparedBy || '—', meta: draft.requestedAt ? formatSignOffDate(draft.requestedAt) : undefined, pending: !draft.requestedAt },
          ...approvalSignOff(draft),
        ]}
      />
    </Stack>
  );
}

export function ProcessingSlipReportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { review } = useAdmin();
  const { submittedAt } = review.loanAvailment;
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', p: 3, pb: 2 }}>
        <Box>
          <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#14172A' }}>Processing Slip</Typography>
          <Typography sx={{ fontSize: 12.5, color: '#8891A6', mt: 0.25 }}>
            {submittedAt ? `Submitted ${formatAdminDate(submittedAt, { time: true })}` : 'Preview — not submitted yet'}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Tooltip title="PDF export coming soon">
            <span>
              <IconButton disabled sx={{ border: '1px solid #E1E4ED', borderRadius: '10px', px: 1.5 }}>
                <Iconify icon="solar:file-download-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
              </IconButton>
            </span>
          </Tooltip>
          <IconButton onClick={onClose} aria-label="Close" sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}>
            <Iconify icon="solar:close-circle-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
          </IconButton>
        </Stack>
      </Box>
      <DialogContent sx={{ px: 3, pb: 3 }}>
        <ProcessingSlipReportContent />
      </DialogContent>
    </Dialog>
  );
}
