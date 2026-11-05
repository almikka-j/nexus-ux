'use client';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import {
  AdminNotice,
  AdminPreviewCard,
  adminPageSx,
  adminCardSx,
  adminTypographySx,
  AdminDecisionCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { buildCreditApprovalReport } from './credit-approval-report';
import { collectCreditApprovalSource } from './credit-approval-source';
import { CREDIT_APPROVAL_STATUS_COPY } from './credit-approval-options';
import { CreditApprovalReportContent } from './credit-approval-report-content';
import { CreditApprovalPreviewDialog } from './credit-approval-preview-dialog';
import { creditApprovalStatus, isCreditApprovalLocked } from './credit-approval-state';

// Credit Approval process page (docs/175-credit-approval.md): the same
// layout as the other process pages — Application Details, the NEXUS
// Integrated Credit Approval Report in a card (officer parts filled in
// place), then Submit for Review. The decision is made in Report Approvals.

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleString() : '—';
}

export function CreditApprovalView() {
  const { signUpData, application } = useRegistration();
  const { review, setCreditApproval, submitCreditApproval, fillCreditApprovalSample, clearCreditApprovalSample } =
    useAdmin();
  const [previewOpen, setPreviewOpen] = useState(false);
  const draft = review.creditApproval;
  const status = creditApprovalStatus(draft);
  const locked = isCreditApprovalLocked(draft);
  const sampleFilled = draft.aoJustification !== '' || draft.otherPreReleaseConditions !== '';

  // Removing a submitted report also withdraws it from review, so it asks first.
  const removeSample = () => {
    if (draft.submittedAt && !window.confirm('Remove the sample data? This also withdraws the submitted report.')) return;
    clearCreditApprovalSample();
  };

  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'credit-approval-sample',
          label: sampleFilled || locked ? 'Remove Sample Data' : 'Fill with Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick: sampleFilled || locked ? removeSample : fillCreditApprovalSample,
        },
      ],
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [clearCreditApprovalSample, fillCreditApprovalSample, locked, sampleFilled, draft.submittedAt]
    )
  );

  if (!signUpData) return null;

  // Live while open; the frozen submission once submitted.
  const liveSource = collectCreditApprovalSource(signUpData, application, review);
  const live = { source: liveSource, report: buildCreditApprovalReport(liveSource) };
  const { source, report } = locked && draft.submittedSnapshot ? draft.submittedSnapshot : live;

  const missing = [
    !draft.otherPreReleaseConditions.trim() && 'Other Pre-Release Conditions',
    !draft.aoJustification.trim() && 'Account Officer Justification',
  ].filter(Boolean);
  const revising = status === 'returned' || status === 'declined';

  let resolved: { tone: 'info' | 'success'; message: string; icon?: string } | undefined;
  if (status === 'for-review') {
    resolved = {
      tone: 'info',
      icon: 'solar:hourglass-bold-duotone',
      message: `Submitted for review on ${formatDate(draft.submittedAt)} — awaiting the decision in Report Approvals.`,
    };
  } else if (status === 'approved' || status === 'approved-with-conditions') {
    resolved = {
      tone: 'success',
      message: `${CREDIT_APPROVAL_STATUS_COPY[status].label} by ${draft.decidedBy ?? '—'} on ${formatDate(draft.decidedAt)}${draft.decisionRemarks ? `: ${draft.decisionRemarks}` : ''}.`,
    };
  }

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <ApplicationReviewHeader
        step={status === 'not-submitted' ? 'Credit Approval' : CREDIT_APPROVAL_STATUS_COPY[status].label}
        reviewStep="creditApproval"
        hideApplicationCard
      />
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {revising && (
          <AdminNotice tone={status === 'declined' ? 'error' : 'warning'} title={CREDIT_APPROVAL_STATUS_COPY[status].label}>
            {draft.decisionRemarks} — revise the report and submit it for review again.
          </AdminNotice>
        )}

        <ApplicationDetailsCard collapsible officerNotesProcess="Credit Approval" />

        <Box sx={adminCardSx}>
          <Typography sx={adminTypographySx.cardTitle}>Credit Approval Report</Typography>
          <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2.5 }}>
            {locked
              ? 'The report as submitted for review.'
              : 'Auto-populated from the application, the Call Report and the evaluation steps. Only the AO free-text parts are entered here — changes save as you type.'}
          </Typography>
          <CreditApprovalReportContent
            source={source}
            report={report}
            draft={draft}
            applicantId={encodeURIComponent(signUpData.email)}
            assignedOfficer={application.assignedOfficer}
            editable={!locked}
            onChange={setCreditApproval}
          />
        </Box>

        <AdminPreviewCard
          text="View the full formatted Credit Approval report generated from everything above."
          buttonLabel="Preview Credit Approval"
          onClick={() => setPreviewOpen(true)}
        />

        <AdminDecisionCard
          title="Submit for Review"
          subtitle="The report is reviewed and decided in Request → Report Approvals."
          notice={
            !locked && missing.length > 0 ? (
              <AdminNotice tone="warning" title="Complete before submitting">
                {missing.join(', ')}
              </AdminNotice>
            ) : undefined
          }
          primary={
            locked
              ? undefined
              : {
                  label: revising ? 'Resubmit for Review' : 'Submit for Review',
                  tone: 'primary',
                  icon: 'solar:upload-bold',
                  onClick: () => submitCreditApproval(live),
                  disabled: missing.length > 0,
                }
          }
          resolved={resolved}
        />
      </Stack>

      <CreditApprovalPreviewDialog open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </Container>
  );
}
