'use client';

import Box from '@mui/material/Box';
import Container from '@mui/material/Container';

import { useAdmin } from 'src/auth/admin-context';
import { adminCardSx, adminPageSx } from 'src/components/admin-ui';

import { ResultPageHeader } from '../result-page-header';
import { creditApprovalStatus } from './credit-approval-state';
import { CreditApprovalDocument } from './credit-approval-document';
import { CREDIT_APPROVAL_STATUS_COPY } from './credit-approval-options';

// Credit Approval report page (/admin/applications/[id]/credit-approval/result),
// opened in a new tab from the preview — same shape as the Call Report result.
export function CreditApprovalResultView() {
  const { review } = useAdmin();
  const draft = review.creditApproval;
  const status = CREDIT_APPROVAL_STATUS_COPY[creditApprovalStatus(draft)].label;
  const meta = draft.submittedAt
    ? `${status} · Submitted ${new Date(draft.submittedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}`
    : 'Live preview — not yet submitted';

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <ResultPageHeader title="Credit Approval Report" meta={meta} />
      <Box sx={{ ...adminCardSx, p: { xs: 2.5, md: 3 }, borderRadius: '0 0 16px 16px', borderTop: 'none', mb: 4 }}>
        <CreditApprovalDocument />
      </Box>
    </Container>
  );
}
