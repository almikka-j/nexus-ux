'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';

import { useAdmin, AdminProvider } from 'src/auth/admin-context';
import { useRegistration, RegistrationProvider } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { adminCardSx } from 'src/components/admin-ui';

import { ResultPageHeader } from '../result-page-header';
import { ApplicationFullDetails } from '../application-details-card';
import { CiReportPreview } from '../credit-investigation/ci-report-preview';
import { CreditCheckingResultContent } from '../call-report/credit-checking-result-modal';
import { ReportsSampleFiller } from './reports-sample-filler';
import { BankLoanReportContent } from '../bank-loan-report';
import { CashFlowStatementReportContent } from '../cash-flow-statement-card';
import { CreditScoringReport } from '../credit-scoring/credit-scoring-report';
import { FinancialStatementReportContent } from '../financial-statement-report';
import { FinancialHighlightsReportContent } from '../financial-highlights-report';
import { CreditApprovalDocument } from '../credit-approval/credit-approval-document';
import { CallReportResultContent } from '../call-report/call-report-result-modal';
import { calculateCreditScoring } from '../credit-scoring/credit-scoring-calculations';
import { ProcessingSlipReportContent } from '../loan-availment/loan-availment-report';
import { AmortizationReportContent } from '../amortization-schedule/amortization-report';
import { FinancialOverviewReportContent } from '../financial-overview/financial-overview-report';
import { PromissoryNoteContent, DisclosureStatementContent } from '../pn-disclosure/pn-disclosure-reports';
import { ReleaseRequestContent } from '../release-request/release-request-report';

// ----------------------------------------------------------------------
// Reports (2026-12-28: moved from the nav's "⋯" page into the Application Profile's Reports button):
// the profile's side panel lists every report; each opens on its own in a dialog with the blue report
// header (2026-12-28). Filled with the live application where it has data and with sample
// data where it hasn't (2026-12-17). Read-only; each report is the same component its own step shows.
// ----------------------------------------------------------------------

function CreditScoringTemplate() {
  const { review } = useAdmin();
  const draft = review.creditScoring;
  return <CreditScoringReport report={draft.submittedSnapshot ?? { draft, computed: calculateCreditScoring(draft) }} />;
}

function CreditInvestigationTemplate() {
  const { signUpData, application } = useRegistration();
  const { review } = useAdmin();
  const report = review.creditInvestigation.report;
  return (
    <CiReportPreview
      report={report}
      applicantName={signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : ''}
      financialInfo={application.financialInfo}
      loanType={application.loanType}
      comakers={review.callReport.comakers}
      aiSummary={null}
      investigatedBy={{ name: application.assignedOfficer, at: review.stepTimestamps.creditInvestigation ?? null }}
    />
  );
}

// `wide` — the report needs the wider page its own step uses (Financial Overview: xl, 2026-12-17).
type ReportEntry = { key: string; label: string; step: string; wide?: boolean; render: () => ReactNode };

const REPORT_GROUPS: { title: string; reports: ReportEntry[] }[] = [
  {
    title: 'Application',
    reports: [
      { key: 'full-application', label: 'Full Application', step: 'Borrower Application', render: () => <ApplicationFullDetails /> },
      { key: 'credit-checking', label: 'Initial Credit Checking Result', step: 'Initial Credit Checking', render: () => <CreditCheckingResultContent hideHeader /> },
      { key: 'call-report', label: 'Call Report', step: 'Call Report', render: () => <CallReportResultContent hideHeader /> },
      { key: 'credit-investigation', label: 'Credit Investigation Report', step: 'Credit Investigation', render: () => <CreditInvestigationTemplate /> },
    ],
  },
  {
    title: 'Financial Evaluation',
    reports: [
      { key: 'financial-statement', label: 'Financial Statement', step: 'Financial Evaluation', render: () => <FinancialStatementReportContent /> },
      { key: 'financial-highlights', label: 'Financial Highlights', step: 'Financial Evaluation', render: () => <FinancialHighlightsReportContent /> },
      { key: 'cash-flow-statement', label: 'Cash Flow Statement', step: 'Financial Evaluation', render: () => <CashFlowStatementReportContent /> },
      { key: 'bank-loans', label: 'Bank Loans', step: 'Financial Evaluation', render: () => <BankLoanReportContent /> },
      { key: 'financial-overview', label: 'Financial Overview', step: 'Financial Evaluation', wide: true, render: () => <FinancialOverviewReportContent /> },
    ],
  },
  {
    title: 'Approval',
    reports: [
      { key: 'credit-scoring', label: 'Credit Scoring', step: 'Credit Scoring', render: () => <CreditScoringTemplate /> },
      { key: 'credit-approval', label: 'Credit Approval', step: 'Credit Approval', render: () => <CreditApprovalDocument /> },
    ],
  },
  {
    title: 'Loan Processing',
    reports: [
      { key: 'processing-slip', label: 'Processing Slip', step: 'Loan Availment', render: () => <ProcessingSlipReportContent /> },
      { key: 'amortization-schedule', label: 'Amortization Schedule', step: 'Amortization Schedule', render: () => <AmortizationReportContent /> },
      { key: 'promissory-note', label: 'Promissory Note', step: 'PN & Disclosure', render: () => <PromissoryNoteContent /> },
      { key: 'disclosure-statement', label: 'Disclosure Statement', step: 'PN & Disclosure', render: () => <DisclosureStatementContent /> },
      { key: 'release-request', label: 'Request for Loan Release', step: 'Request Release', render: () => <ReleaseRequestContent /> },
    ],
  },
];

export const REPORT_LIST = REPORT_GROUPS.flatMap((group) => group.reports);

export type ReportKey = (typeof REPORT_LIST)[number]['key'];

/** One report at a time (2026-12-28): opened from the Application Profile's Reports list. */
export function ReportsDialog({ reportKey, onClose }: { reportKey: string | null; onClose: () => void }) {
  const report = REPORT_LIST.find((entry) => entry.key === reportKey);

  const close = (
    <IconButton
      onClick={onClose}
      aria-label="Close"
      sx={{ color: 'rgba(255,255,255,0.85)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: '10px' }}
    >
      <Iconify icon="mingcute:close-line" width={18} />
    </IconButton>
  );

  return (
    <Dialog
      open={!!report}
      onClose={onClose}
      fullWidth
      maxWidth={report?.wide ? 'xl' : 'lg'}
      scroll="body"
      PaperProps={{ sx: { bgcolor: 'transparent', boxShadow: 'none', borderRadius: '16px', overflow: 'visible' } }}
    >
      {report && (
        <>
          {/* The report page's blue header (ResultPageHeader) with Close at its right. */}
          <ResultPageHeader title={report.label} meta={`From ${report.step} · sample data where the application has none`} hideBack action={close} />
          <Box sx={{ ...adminCardSx, p: { xs: 2.5, md: 3 }, borderRadius: '0 0 16px 16px', borderTop: 'none' }}>
            {/* Every report has content (2026-12-17): the reports read an in-memory copy of the live
                application (preview providers — never saved), with sample data in each blank step. */}
            <RegistrationProvider preview>
              <AdminProvider preview>
                <ReportsSampleFiller />
                <Box key={report.key}>{report.render()}</Box>
              </AdminProvider>
            </RegistrationProvider>
          </Box>
        </>
      )}
    </Dialog>
  );
}
