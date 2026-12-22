'use client';

import { useState, type ReactNode } from 'react';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Container from '@mui/material/Container';
import TextField from '@mui/material/TextField';
import ListSubheader from '@mui/material/ListSubheader';

import { useAdmin, AdminProvider } from 'src/auth/admin-context';
import { RegistrationProvider } from 'src/auth/registration-context';

import { adminCardSx, adminPageSx, adminFieldSx } from 'src/components/admin-ui';

import { ResultPageHeader } from '../result-page-header';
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

// ----------------------------------------------------------------------
// Reports (2026-12-16, the nav's "⋯" menu): every report's page in one place — pick it from the
// dropdown to see its template, filled with the live application where it has data and with sample
// data where it hasn't (2026-12-17). Read-only; each report is the same component its own step shows.
// ----------------------------------------------------------------------

function CreditScoringTemplate() {
  const { review } = useAdmin();
  const draft = review.creditScoring;
  return <CreditScoringReport report={draft.submittedSnapshot ?? { draft, computed: calculateCreditScoring(draft) }} />;
}

// `wide` — the report needs the wider page its own step uses (Financial Overview: xl, 2026-12-17).
type ReportEntry = { key: string; label: string; step: string; wide?: boolean; render: () => ReactNode };

const REPORT_GROUPS: { title: string; reports: ReportEntry[] }[] = [
  {
    title: 'Application',
    reports: [
      { key: 'call-report', label: 'Call Report', step: 'Call Report', render: () => <CallReportResultContent hideHeader /> },
      { key: 'financial-statement', label: 'Financial Statement', step: 'Financial Evaluation', render: () => <FinancialStatementReportContent /> },
      { key: 'financial-highlights', label: 'Financial Highlights', step: 'Financial Evaluation', render: () => <FinancialHighlightsReportContent /> },
      { key: 'cash-flow-statement', label: 'Cash Flow Statement', step: 'Financial Evaluation', render: () => <CashFlowStatementReportContent /> },
      { key: 'bank-loans', label: 'Bank Loans', step: 'Financial Evaluation', render: () => <BankLoanReportContent /> },
      { key: 'financial-overview', label: 'Financial Overview', step: 'Financial Evaluation', wide: true, render: () => <FinancialOverviewReportContent /> },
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
    ],
  },
];

export const REPORT_LIST = REPORT_GROUPS.flatMap((group) => group.reports);

export function ReportsView() {
  const [selected, setSelected] = useState(REPORT_LIST[0].key);
  const report = REPORT_LIST.find((entry) => entry.key === selected) ?? REPORT_LIST[0];

  const picker = (
    <TextField
      select
      size="small"
      value={selected}
      onChange={(event) => setSelected(event.target.value)}
      inputProps={{ 'aria-label': 'Report' }}
      sx={{ ...adminFieldSx, width: { xs: 1, sm: 280 } }}
    >
      {REPORT_GROUPS.flatMap((group) => [
        <ListSubheader key={`group-${group.title}`} sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#8891A6', lineHeight: '32px' }}>
          {group.title}
        </ListSubheader>,
        ...group.reports.map((entry) => (
          <MenuItem key={entry.key} value={entry.key} sx={{ fontSize: 13.5 }}>
            {entry.label}
          </MenuItem>
        )),
      ])}
    </TextField>
  );

  return (
    <Container maxWidth={report.wide ? 'xl' : 'lg'} sx={adminPageSx}>
      {/* The report page's blue header (ResultPageHeader) with the report picker at its right (2026-12-16). */}
      <ResultPageHeader title={report.label} meta={`From ${report.step} · sample data where the application has none`} hideBack action={picker} />
      <Box sx={{ ...adminCardSx, p: { xs: 2.5, md: 3 }, borderRadius: '0 0 16px 16px', borderTop: 'none', mb: 4 }}>
        {/* Every report has content (2026-12-17): the reports read an in-memory copy of the live
            application (preview providers — never saved), with sample data in each blank step. */}
        <RegistrationProvider preview>
          <AdminProvider preview>
            <ReportsSampleFiller />
            <Box key={report.key}>{report.render()}</Box>
          </AdminProvider>
        </RegistrationProvider>
      </Box>
    </Container>
  );
}
