'use client';

import Box from '@mui/material/Box';
import Container from '@mui/material/Container';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { adminCardSx, adminPageSx } from 'src/components/admin-ui';

import { CiReportPreview } from './ci-report-preview';
import { ResultPageHeader } from '../result-page-header';
import { buildTranscriptAutoFill } from '../credit-investigation-transcript';

// CI Report page (/admin/applications/[id]/credit-investigation/result),
// opened in a new tab from Credit Approval's assessment — the same report
// the Preview Report dialog shows, in the result-page shell.
export function CreditInvestigationResultView() {
  const { signUpData, application } = useRegistration();
  const { review } = useAdmin();

  if (!signUpData) return null;

  const ciReport = review.creditInvestigation.report;
  const applicantName = `${signUpData.firstName} ${signUpData.lastName}`;
  const aiSummary = ciReport.transcriptFileName
    ? buildTranscriptAutoFill([signUpData.email, ciReport.transcriptFileName], applicantName).aiSummary
    : null;
  const type = ciReport.type === 'commercial' ? 'Commercial' : ciReport.type === 'consumer' ? 'Consumer' : null;

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <ResultPageHeader title="Credit Investigation Report" meta={[type, applicantName].filter(Boolean).join(' · ')} />
      <Box sx={{ ...adminCardSx, p: { xs: 2.5, md: 3 }, borderRadius: '0 0 16px 16px', borderTop: 'none', mb: 4 }}>
        <CiReportPreview
          report={ciReport}
          applicantName={applicantName}
          financialInfo={application.financialInfo}
          loanType={application.loanType}
          comakers={review.callReport.comakers}
          aiSummary={aiSummary}
          investigatedBy={{ name: application.assignedOfficer, at: review.stepTimestamps.creditInvestigation ?? null }}
        />
      </Box>
    </Container>
  );
}
