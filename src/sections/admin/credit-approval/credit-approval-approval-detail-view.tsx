'use client';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';
import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  adminPageSx,
  adminTypographySx,
  AdminDecisionCard,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminSegmentedControl,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
  formatAdminDate,
} from 'src/components/admin-ui';

import { withFacilityEdits } from './credit-approval-report';
import { creditApprovalStatus } from './credit-approval-state';
import { CreditApprovalReportContent } from './credit-approval-report-content';
import { authorityLabels,
  RISK_OPTIONS,
  optionLabel,
  DECISION_OPTIONS,
  AUTHORITY_OPTIONS,
  CREDIT_APPROVAL_STATUS_COPY,
} from './credit-approval-options';

import type { CreditApprovalDecision } from './credit-approval-types';

// Report Approvals detail for a Credit Approval submitted for review — the
// same layout as the other approval pages: the shared header card, the
// submitted report inside a titled card, then Your Decision. Returned and
// Declined reopen the report on the Credit Approval page for revision
// (docs/175-credit-approval.md).

// Same fixed simulated approver the other approval pages use.
const APPROVER_NAME = 'Jaime Reyes';

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } };

function formatDate(iso: string | null) {
  return iso ? formatAdminDate(iso) : '—';
}

export function CreditApprovalApprovalDetailView() {
  const { review, decideCreditApproval } = useAdmin();
  const { signUpData, application } = useRegistration();
  const draft = review.creditApproval;
  // Starts from the officer's recommended decision; the approver may change it.
  const [decision, setDecision] = useState<CreditApprovalDecision>(draft.recommendedDecision ?? '');
  const [remarks, setRemarks] = useState('');
  // Stored data can load after the first render — pick up the recommendation then.
  useEffect(() => {
    if (draft.recommendedDecision) setDecision((current) => current || draft.recommendedDecision);
  }, [draft.recommendedDecision]);
  const status = creditApprovalStatus(draft);
  const snapshot = draft.submittedSnapshot;

  const backLink = (
    <Box>
      <Button
        component={RouterLink}
        href={paths.admin.reportApprovals}
        startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={18} />}
        sx={{ color: '#5A6273', fontWeight: 600, fontSize: 13, px: 0.5 }}
      >
        Back to Report Approvals
      </Button>
    </Box>
  );

  if (status === 'not-submitted' || !snapshot || !signUpData) {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <Stack spacing={ADMIN_CARD_STACK_SPACING}>
          {backLink}
          <AdminTableEmptyState
            icon="solar:document-text-bold-duotone"
            title="Request not found"
            description="This credit approval report has not been submitted for review."
            action={
              <Button component={RouterLink} href={paths.admin.reportApprovals} variant="outlined" sx={outlinedNavyButtonSx}>
                Back to Report Approvals
              </Button>
            }
          />
        </Stack>
      </Container>
    );
  }

  const isPending = status === 'for-review';
  const needsRemarks = decision !== '' && decision !== 'approved';
  const statusCopy = CREDIT_APPROVAL_STATUS_COPY[status];

  const saveDecision = () => {
    decideCreditApproval(decision, remarks, APPROVER_NAME);
    setDecision('');
    setRemarks('');
  };

  let resolved: { tone: 'success' | 'warning' | 'error'; message: string } | undefined;
  if (!isPending) {
    resolved = {
      tone: statusCopy.tone === 'success' ? 'success' : status === 'declined' ? 'error' : 'warning',
      message: `${statusCopy.label} by ${draft.decidedBy ?? APPROVER_NAME} on ${formatDate(draft.decidedAt)}${draft.decisionRemarks ? `: ${draft.decisionRemarks}` : '.'}${status === 'returned' || status === 'declined' ? ' The officer can revise and resubmit the report.' : ''}`,
    };
  }

  return (
    <Container maxWidth="md" sx={adminPageSx}>
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {backLink}
        <AdminApprovalHeaderCard
          title={`${signUpData.firstName} ${signUpData.lastName}`}
          subtitle={`App No. ${snapshot.source.applicationNo} · ${signUpData.email}`}
          status={statusCopy}
          chips={[
            { label: 'Loan Amount', value: withFacilityEdits(snapshot.report, draft.facilityEdits).recommendation.loanAmount },
            { label: 'Risk Classification', value: optionLabel(RISK_OPTIONS, draft.riskClassification) },
            { label: 'Approval Authority', value: authorityLabels(draft.approvalAuthority) },
            { label: 'Requested By', value: application.assignedOfficer ?? '—' },
            { label: 'Submitted On', value: formatDate(draft.submittedAt) },
          ]}
        />

        <Box sx={adminCardSx}>
          <Typography sx={adminTypographySx.cardTitle}>Credit Approval Report</Typography>
          <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2.5 }}>
            Review the submitted report below before deciding.
          </Typography>
          <CreditApprovalReportContent
            source={snapshot.source}
            report={snapshot.report}
            draft={draft}
            applicantId={encodeURIComponent(signUpData.email)}
            assignedOfficer={application.assignedOfficer}
            editable={false}
            onChange={() => {}}
          />
        </Box>

        <AdminDecisionCard
          title="Your Decision"
          subtitle={`${draft.recommendedDecision ? `Recommended by the account officer: ${optionLabel(DECISION_OPTIONS, draft.recommendedDecision)}. ` : ''}Approved may be saved as is; every other decision needs remarks.`}
          notice={
            isPending ? (
              <Stack spacing={2}>
                <Box sx={{ overflowX: 'auto' }}>
                  <AdminSegmentedControl value={decision} options={DECISION_OPTIONS} onChange={setDecision} />
                </Box>
                <TextField
                  fullWidth
                  size="small"
                  multiline
                  minRows={3}
                  value={remarks}
                  placeholder={needsRemarks ? 'Remarks (required)' : 'Remarks'}
                  onChange={(event) => setRemarks(event.target.value)}
                  inputProps={{ 'aria-label': 'Remarks' }}
                  sx={fieldSx}
                />
              </Stack>
            ) : undefined
          }
          primary={
            isPending
              ? { label: 'Save Decision', onClick: saveDecision, disabled: !decision || (needsRemarks && !remarks.trim()) }
              : undefined
          }
          resolved={resolved}
        />
      </Stack>
    </Container>
  );
}
