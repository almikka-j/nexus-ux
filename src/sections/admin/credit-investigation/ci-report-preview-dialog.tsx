'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';

import { paths } from 'src/routes/paths';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';

import { CiReportPreview } from './ci-report-preview';
import { buildTranscriptAutoFill } from '../credit-investigation-transcript';

// ----------------------------------------------------------------------
// The read-only CI Report preview dialog, shared by the Credit
// Investigation page (Preview Report) and the CI Fee approval detail page
// (View CI Report). Reads the live application's report from context.
// ----------------------------------------------------------------------

// `type` previews that report (Commercial or Consumer — an officer can do
// both); omitted, it previews the report's last-opened type.
export function CiReportPreviewDialog({
  open,
  onClose,
  type,
}: {
  open: boolean;
  onClose: () => void;
  type?: 'commercial' | 'consumer';
}) {
  const { signUpData, application } = useRegistration();
  const { review } = useAdmin();

  if (!signUpData) return null;

  const ciReport = type
    ? { ...review.creditInvestigation.report, type }
    : review.creditInvestigation.report;
  const applicantName = `${signUpData.firstName} ${signUpData.lastName}`;
  // Same derivation CiReportCard uses for its own "AI Summary" box, so the
  // preview shows the identical text.
  const aiSummary = ciReport.transcriptFileName
    ? buildTranscriptAutoFill([signUpData.email, ciReport.transcriptFileName], applicantName).aiSummary
    : null;

  const typeLabel = ciReport.type === 'commercial' ? 'Commercial' : ciReport.type === 'consumer' ? 'Consumer' : null;

  // Same shell as the other report previews (Call Report, Credit Approval):
  // 18/700 title, an "open the report page" icon button and the close X in
  // the header, which stays put while the report scrolls.
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" scroll="paper">
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', p: 3, pb: 2 }}>
        <Box>
          <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#14172A' }}>
            {typeLabel ? `${typeLabel} CI Report` : 'Credit Investigation Report'}
          </Typography>
          <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>{applicantName}</Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Tooltip title="Open the report page">
            <IconButton
              aria-label="Open the report page"
              onClick={() =>
                window.open(
                  paths.admin.creditInvestigationResult(
                    encodeURIComponent(signUpData.email),
                    ciReport.type || undefined
                  ),
                  '_blank',
                  'noopener,noreferrer'
                )
              }
              sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}
            >
              <Iconify icon="solar:square-top-down-bold-duotone" width={18} sx={{ color: '#1C2A6E' }} />
            </IconButton>
          </Tooltip>
          <IconButton onClick={onClose} aria-label="Close preview" sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}>
            <Iconify icon="solar:close-circle-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
          </IconButton>
        </Stack>
      </Box>
      <DialogContent sx={{ px: 3, pb: 3, pt: 1 }}>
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
