'use client';

import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';

import { paths } from 'src/routes/paths';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';

import { CiReportPreview } from './ci-report-preview';
import { ReportPreviewDialog, reportHeaderButtonSx } from '../report-preview-dialog';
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

  // The shared report preview (blue header, 2026-12-29) with Open the report page beside Close.
  return (
    <ReportPreviewDialog
      open={open}
      onClose={onClose}
      title={typeLabel ? `${typeLabel} CI Report` : 'Credit Investigation Report'}
      submittedAt={review.stepCompletedAt?.creditInvestigation ?? null}
      actions={
        <Tooltip title="Open the report page">
          <IconButton
            aria-label="Open the report page"
            onClick={() =>
              window.open(
                paths.admin.creditInvestigationResult(encodeURIComponent(signUpData.email), ciReport.type || undefined),
                '_blank',
                'noopener,noreferrer'
              )
            }
            sx={reportHeaderButtonSx}
          >
            <Iconify icon="solar:square-top-down-bold-duotone" width={18} />
          </IconButton>
        </Tooltip>
      }
    >
      <CiReportPreview
        report={ciReport}
        applicantName={applicantName}
        financialInfo={application.financialInfo}
        loanType={application.loanType}
        comakers={review.callReport.comakers}
        aiSummary={aiSummary}
        investigatedBy={{ name: application.assignedOfficer, at: review.stepTimestamps.creditInvestigation ?? null }}
      />
    </ReportPreviewDialog>
  );
}
