'use client';

import { useRouter, useSearchParams } from 'next/navigation';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import GlobalStyles from '@mui/material/GlobalStyles';

import { paths } from 'src/routes/paths';

import { useAdmin } from 'src/auth/admin-context';
import type { CiReport } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { adminCardSx, adminPageSx, formatAdminDate } from 'src/components/admin-ui';

import { CiReportPreview } from './ci-report-preview';
import { ResultPageHeader } from '../result-page-header';
import { buildTranscriptAutoFill } from '../credit-investigation-transcript';

// Light-on-navy buttons for the result banner (same treatment as the other
// result pages' banner action).
const bannerButtonSx = {
  color: 'common.white',
  borderColor: 'rgba(255,255,255,0.35)',
  borderRadius: '10px',
  px: 1.5,
  fontSize: 13,
  fontWeight: 700,
  whiteSpace: 'nowrap',
  '&:hover': { borderColor: 'common.white', bgcolor: 'rgba(255,255,255,0.08)' },
} as const;

// CI Report page (/admin/applications/[id]/credit-investigation/result).
// Opened in a new tab from Credit Approval's assessment, or in the same tab
// from Credit Investigation's "View {Type} Report" (?from=credit-investigation,
// Back returns there). ?type= shows that report — an officer can do both.
//
// Banner actions: Download (the browser's print dialog → Save as PDF, only
// the report prints) and, when opened from Credit Investigation, Revise
// (back to that report's form; clears its reviewed mark) and Mark as
// Reviewed (report.reviewed[type]).
export function CreditInvestigationResultView() {
  const router = useRouter();
  const { signUpData, application } = useRegistration();
  const { review, adminUser, setCiReport } = useAdmin();
  const searchParams = useSearchParams();
  const typeParam = searchParams.get('type');
  const fromStep = searchParams.get('from') === 'credit-investigation';

  if (!signUpData) return null;

  const id = encodeURIComponent(signUpData.email);
  const stored = review.creditInvestigation.report;
  const ciReport: CiReport =
    typeParam === 'commercial' || typeParam === 'consumer' ? { ...stored, type: typeParam } : stored;
  const reportType = ciReport.type || null;
  const applicantName = `${signUpData.firstName} ${signUpData.lastName}`;
  const aiSummary = ciReport.transcriptFileName
    ? buildTranscriptAutoFill([signUpData.email, ciReport.transcriptFileName], applicantName).aiSummary
    : null;
  const typeLabel = reportType === 'commercial' ? 'Commercial' : reportType === 'consumer' ? 'Consumer' : null;
  const reviewed = reportType ? stored.reviewed?.[reportType] ?? null : null;
  const officerName = adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : 'Credit Officer';

  const handleRevise = () => {
    if (!reportType) return;
    setCiReport({ type: reportType, reviewed: { ...stored.reviewed, [reportType]: null } });
    router.push(paths.admin.creditInvestigationReport(id, reportType));
  };

  const handleMarkReviewed = () => {
    if (!reportType) return;
    setCiReport({
      reviewed: { ...stored.reviewed, [reportType]: { at: new Date().toISOString(), by: officerName } },
    });
  };

  const actions = (
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
      <Button
        variant="outlined"
        onClick={() => window.print()}
        startIcon={<Iconify icon="solar:download-minimalistic-bold-duotone" width={16} />}
        sx={bannerButtonSx}
      >
        Download
      </Button>
      {fromStep && reportType && (
        <>
          <Button
            variant="outlined"
            onClick={handleRevise}
            startIcon={<Iconify icon="solar:pen-new-square-bold-duotone" width={16} />}
            sx={bannerButtonSx}
          >
            Revise
          </Button>
          {reviewed ? (
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ color: 'common.white', px: 0.5 }}>
              <Iconify icon="solar:check-circle-bold-duotone" width={18} sx={{ color: '#6CE9A6' }} />
              <Typography sx={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>
                Reviewed · {formatAdminDate(reviewed.at)}
              </Typography>
            </Stack>
          ) : (
            <Button
              variant="contained"
              onClick={handleMarkReviewed}
              startIcon={<Iconify icon="solar:check-circle-bold-duotone" width={16} />}
              sx={{
                bgcolor: 'common.white',
                color: '#1C2A6E',
                borderRadius: '10px',
                px: 1.5,
                fontSize: 13,
                fontWeight: 700,
                whiteSpace: 'nowrap',
                boxShadow: 'none',
                '&:hover': { bgcolor: '#EEF1FE', boxShadow: 'none' },
              }}
            >
              Mark as Reviewed
            </Button>
          )}
        </>
      )}
    </Stack>
  );

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      {/* Download prints the report only (Save as PDF in the print dialog). */}
      <GlobalStyles
        styles={{
          '@media print': {
            'body *': { visibility: 'hidden' },
            '.ci-report-print, .ci-report-print *': { visibility: 'visible' },
            '.ci-report-print': { position: 'absolute', left: 0, top: 0, width: '100%' },
          },
        }}
      />
      <ResultPageHeader title="Credit Investigation Report"
        meta={typeLabel ? `${typeLabel} Report` : undefined}
        backHref={fromStep ? paths.admin.creditInvestigation(id) : undefined}
        action={actions}
      />
      <Box
        className="ci-report-print"
        sx={{ ...adminCardSx, p: { xs: 2.5, md: 3 }, borderRadius: '0 0 16px 16px', borderTop: 'none', mb: 4 }}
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
      </Box>
    </Container>
  );
}
