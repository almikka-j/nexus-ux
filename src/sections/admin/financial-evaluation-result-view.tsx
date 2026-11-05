'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';

import { adminCardSx, adminPageSx, AdminNumberedSectionHeader } from 'src/components/admin-ui';

import { ResultPageHeader } from './result-page-header';
import { CashFlowStatementReportContent } from './cash-flow-statement-card';
import { FinancialStatementReportContent } from './financial-statement-report';
import { FinancialHighlightsReportContent } from './financial-highlights-report';

// Financial Evaluation report page (/admin/applications/[id]/financial-evaluation/result),
// opened in a new tab from Credit Approval's assessment: the three
// financial reports Report Approvals reviews, one after another.
export function FinancialEvaluationResultView() {
  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <ResultPageHeader title="Financial Evaluation Report" meta="Financial Statement · Financial Highlights · Cash Flow" />
      <Box sx={{ ...adminCardSx, p: { xs: 2.5, md: 3 }, borderRadius: '0 0 16px 16px', borderTop: 'none', mb: 4 }}>
        <Stack spacing={3}>
          <Stack spacing={1.25}>
            <AdminNumberedSectionHeader title="Financial Statement" />
            <FinancialStatementReportContent />
          </Stack>
          <Stack spacing={1.25}>
            <AdminNumberedSectionHeader title="Financial Highlights" />
            <FinancialHighlightsReportContent />
          </Stack>
          <Stack spacing={1.25}>
            <AdminNumberedSectionHeader title="Cash Flow Statement" />
            <CashFlowStatementReportContent />
          </Stack>
        </Stack>
      </Box>
    </Container>
  );
}
