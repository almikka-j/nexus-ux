'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { adminTypographySx } from 'src/components/admin-ui';

import { CiReportPreview } from './ci-report-preview';
import { buildTranscriptAutoFill } from '../credit-investigation-transcript';

// ----------------------------------------------------------------------
// The read-only CI Report preview dialog, shared by the Credit
// Investigation page (Preview Report) and the CI Fee approval detail page
// (View CI Report). Reads the live application's report from context.
// ----------------------------------------------------------------------

export function CiReportPreviewDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { signUpData, application } = useRegistration();
  const { review } = useAdmin();

  if (!signUpData) return null;

  const ciReport = review.creditInvestigation.report;
  const applicantName = `${signUpData.firstName} ${signUpData.lastName}`;
  // Same derivation CiReportCard uses for its own "AI Summary" box, so the
  // preview shows the identical text.
  const aiSummary = ciReport.transcriptFileName
    ? buildTranscriptAutoFill([signUpData.email, ciReport.transcriptFileName], applicantName).aiSummary
    : null;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', p: 3, pb: 2 }}>
        <Box>
          <Typography sx={adminTypographySx.cardTitle}>Credit Investigation Report</Typography>
          {ciReport.type && (
            <Stack direction="row" spacing={0.75} sx={{ mt: 0.75 }}>
              <Box
                sx={{
                  px: 1.25,
                  py: 0.4,
                  borderRadius: '999px',
                  border: '1px solid #E3E7F5',
                  bgcolor: '#F7F8FE',
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#1C2A6E',
                }}
              >
                {ciReport.type === 'commercial' ? 'Commercial' : 'Consumer'}
              </Box>
              <Box
                sx={{
                  px: 1.25,
                  py: 0.4,
                  borderRadius: '999px',
                  border: '1px solid #E3E7F5',
                  bgcolor: '#F7F8FE',
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#1C2A6E',
                }}
              >
                {applicantName}
              </Box>
            </Stack>
          )}
        </Box>
        <IconButton
          onClick={onClose}
          aria-label="Close preview"
          sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}
        >
          <Iconify icon="solar:close-circle-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
        </IconButton>
      </Box>
      <DialogContent sx={{ px: 3, pb: 3 }}>
        <CiReportPreview
          report={ciReport}
          applicantName={applicantName}
          financialInfo={application.financialInfo}
          loanType={application.loanType}
          comakers={review.callReport.comakers}
          aiSummary={aiSummary}
          investigatedBy={{ name: application.assignedOfficer, at: review.stepTimestamps.creditInvestigation ?? null }}
        />
      </DialogContent>
    </Dialog>
  );
}
