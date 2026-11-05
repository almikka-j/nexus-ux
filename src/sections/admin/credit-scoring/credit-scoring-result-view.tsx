'use client';

import Box from '@mui/material/Box';
import Container from '@mui/material/Container';

import { useAdmin } from 'src/auth/admin-context';
import { adminCardSx, adminPageSx } from 'src/components/admin-ui';

import { ResultPageHeader } from '../result-page-header';
import { CreditScoringReport } from './credit-scoring-report';
import { calculateCreditScoring } from './credit-scoring-calculations';

// Credit Scoring report page (/admin/applications/[id]/credit-scoring/result),
// opened in a new tab from Credit Approval's assessment: the submitted
// scorecard, or the live one before submission.
export function CreditScoringResultView() {
  const { review } = useAdmin();
  const draft = review.creditScoring;
  const snapshot = draft.submittedSnapshot;
  const meta = snapshot
    ? `Submitted ${new Date(snapshot.submittedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}`
    : 'Live preview — not yet submitted';

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <ResultPageHeader title="Credit Scoring Report" meta={meta} />
      <Box sx={{ ...adminCardSx, p: { xs: 2.5, md: 3 }, borderRadius: '0 0 16px 16px', borderTop: 'none', mb: 4 }}>
        <CreditScoringReport report={snapshot ?? { draft, computed: calculateCreditScoring(draft) }} />
      </Box>
    </Container>
  );
}
