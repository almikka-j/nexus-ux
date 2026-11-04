'use client';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  AdminNotice,
  adminPageSx,
  adminCardSx,
  AdminPreviewCard,
  adminTypographySx,
  AdminDecisionCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { ChoiceInput } from './credit-approval-fields';
import { buildCreditApprovalReport } from './credit-approval-report';
import { resolveCreditApprovalSource } from './credit-approval-source';
import { CreditApprovalReportContent } from './credit-approval-report-content';
import { CreditApprovalPreviewDialog } from './credit-approval-preview-dialog';
import { creditApprovalStatus, isCreditApprovalLocked } from './credit-approval-state';
import { AUTHORITY_OPTIONS, CREDIT_APPROVAL_STATUS_COPY } from './credit-approval-options';

// Credit Approval process page (docs/175-credit-approval.md): the same
// layout as the other process pages — Application Details, the NEXUS
// Integrated Credit Approval Report in a card (officer parts of I–V filled
// in place), Preview, then Submit for Review. Proceeding despite negative
// findings asks for the officer's justification, which becomes section VI
// of the report. The decision is made in Report Approvals.

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } };

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleString() : '—';
}

export function CreditApprovalView() {
  const { signUpData, application } = useRegistration();
  const { review, setCreditApproval, submitCreditApproval, fillCreditApprovalSample, clearCreditApprovalSample } =
    useAdmin();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [justifyOpen, setJustifyOpen] = useState(false);
  const [justification, setJustification] = useState('');
  const draft = review.creditApproval;
  const status = creditApprovalStatus(draft);
  const locked = isCreditApprovalLocked(draft);
  const sampleFilled = draft.sampleProfile !== '';

  // Removing a submitted report also withdraws it from review, so it asks first.
  const removeSample = () => {
    if (draft.submittedAt && !window.confirm('Remove the sample data? This also withdraws the submitted report.')) return;
    clearCreditApprovalSample();
  };

  useRegisterPageActions(
    useMemo(
      () =>
        sampleFilled || locked
          ? [{ key: 'credit-approval-sample', label: 'Remove Sample Data', icon: 'solar:trash-bin-trash-bold', onClick: removeSample }]
          : [
              {
                key: 'credit-approval-sample-positive',
                label: 'Fill Sample — Positive Application',
                icon: 'solar:check-circle-bold',
                color: '#0C8A4F',
                onClick: () => fillCreditApprovalSample('positive'),
              },
              {
                key: 'credit-approval-sample-negative',
                label: 'Fill Sample — Negative Application',
                icon: 'solar:danger-triangle-bold',
                color: '#B32C22',
                onClick: () => fillCreditApprovalSample('negative'),
              },
            ],
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [clearCreditApprovalSample, fillCreditApprovalSample, locked, sampleFilled, draft.submittedAt]
    )
  );

  if (!signUpData) return null;

  // Live while open; the frozen submission once submitted.
  const liveSource = resolveCreditApprovalSource(signUpData, application, review);
  const live = { source: liveSource, report: buildCreditApprovalReport(liveSource) };
  const { source, report } = locked && draft.submittedSnapshot ? draft.submittedSnapshot : live;
  const { negativeFindings } = live.report;

  const missing = [
    !draft.riskClassification && 'Risk Classification',
    !draft.approvalAuthority && 'Required Approval Authority',
  ].filter(Boolean);
  const revising = status === 'returned' || status === 'declined';

  const handleSubmit = () => {
    if (negativeFindings.length === 0) {
      submitCreditApproval(live, '');
      return;
    }
    setJustification(draft.aoJustification);
    setJustifyOpen(true);
  };
  const closeJustify = () => setJustifyOpen(false);
  const confirmJustified = () => {
    if (!justification.trim()) return;
    submitCreditApproval(live, justification);
    closeJustify();
  };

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
              : 'Filled in from the application, the Call Report and the evaluation steps. Complete the fields below — changes save as you type.'}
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
            locked ? undefined : (
              <Stack spacing={2}>
                <ChoiceInput
                  label="Required Approval Authority"
                  value={draft.approvalAuthority}
                  options={AUTHORITY_OPTIONS}
                  hint="Selected manually until the approval matrix is set (system-determined later)."
                  onChange={(approvalAuthority) => setCreditApproval({ approvalAuthority })}
                />
                {negativeFindings.length > 0 && (
                  <AdminNotice tone="error" title="Negative findings — a justification is required to proceed">
                    {negativeFindings.join(' · ')}
                  </AdminNotice>
                )}
                {missing.length > 0 && (
                  <AdminNotice tone="warning" title="Complete before submitting">
                    {missing.join(', ')}
                  </AdminNotice>
                )}
              </Stack>
            )
          }
          primary={
            locked
              ? undefined
              : {
                  label: revising ? 'Resubmit for Review' : 'Submit for Review',
                  tone: 'primary',
                  icon: 'solar:upload-bold',
                  onClick: handleSubmit,
                  disabled: missing.length > 0,
                }
          }
          resolved={resolved}
        />
      </Stack>

      <CreditApprovalPreviewDialog open={previewOpen} onClose={() => setPreviewOpen(false)} />

      <ConfirmDialog
        open={justifyOpen}
        onClose={closeJustify}
        title="Justify proceeding with this application"
        content={
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <AdminNotice tone="error" title="Negative findings">
              {negativeFindings.join(' · ')}
            </AdminNotice>
            <TextField
              autoFocus
              fullWidth
              multiline
              minRows={4}
              placeholder="Explain why the application should still proceed for review…"
              value={justification}
              onChange={(event) => setJustification(event.target.value)}
              inputProps={{ 'aria-label': 'Account Officer Justification' }}
              sx={fieldSx}
            />
          </Stack>
        }
        action={
          <Button
            variant="contained"
            disabled={!justification.trim()}
            onClick={confirmJustified}
            sx={confirmDialogActionToneSx.default}
          >
            Submit for Review
          </Button>
        }
      />
    </Container>
  );
}
