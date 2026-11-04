'use client';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { Iconify } from 'src/components/iconify';
import {
  adminPageSx,
  adminCardSx,
  adminTypographySx,
  AdminDecisionCard,
  AdminSegmentedControl,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { DECISION_OPTIONS } from './credit-approval-options';
import { isCreditApprovalLocked } from './credit-approval-state';
import { buildCreditApprovalReport } from './credit-approval-report';
import { collectCreditApprovalSource } from './credit-approval-source';
import { CreditApprovalReportContent } from './credit-approval-report-content';

import type { CreditApprovalDecision } from './credit-approval-types';

// Credit Approval process page (docs/175-credit-approval.md): the same
// layout as the other process pages — Application Details, the NEXUS
// Integrated Credit Approval Report in a card (officer parts filled in
// place), then the decision.

// Same fixed simulated approver the approval pages use — no real logins.
const APPROVER_NAME = 'Jaime Reyes';

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } };

export function CreditApprovalView() {
  const { signUpData, application } = useRegistration();
  const {
    review,
    setCreditApproval,
    decideCreditApproval,
    reopenCreditApproval,
    fillCreditApprovalSample,
    clearCreditApprovalSample,
  } = useAdmin();
  const [decision, setDecision] = useState<CreditApprovalDecision>('');
  const [remarks, setRemarks] = useState('');
  const draft = review.creditApproval;
  const locked = isCreditApprovalLocked(draft);
  const sampleFilled = draft.aoJustification !== '';

  // Removing a decided report erases the decision too, so it asks first.
  const removeSample = () => {
    if (locked && !window.confirm('Remove the sample data? This also erases the saved decision.')) return;
    clearCreditApprovalSample();
  };

  // Always in floating settings; Remove also clears a decided report.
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
      [clearCreditApprovalSample, fillCreditApprovalSample, locked, sampleFilled]
    )
  );

  if (!signUpData) return null;

  // Live while open; frozen at the moment of decision once decided.
  const liveSource = collectCreditApprovalSource(signUpData, application, review);
  const live = { source: liveSource, report: buildCreditApprovalReport(liveSource) };
  const { source, report } = locked && draft.decidedSnapshot ? draft.decidedSnapshot : live;
  const decisionLabel = DECISION_OPTIONS.find((option) => option.value === draft.decision)?.label;
  const needsRemarks = decision !== '' && decision !== 'approved';

  const saveDecision = () => {
    decideCreditApproval(decision, remarks, APPROVER_NAME, live);
    setDecision('');
    setRemarks('');
  };

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <ApplicationReviewHeader step={decisionLabel ?? 'Credit Approval'} reviewStep="creditApproval" hideApplicationCard />
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {locked && (
          <Alert severity="info" icon={<Iconify icon="solar:lock-keyhole-bold-duotone" />}>
            {decisionLabel} by {draft.decidedBy} on {draft.decidedAt ? new Date(draft.decidedAt).toLocaleString() : '—'}.
            The report is locked — use Reopen under Decision to make changes.
          </Alert>
        )}

        <ApplicationDetailsCard collapsible officerNotesProcess="Credit Approval" />

        <Box sx={adminCardSx}>
          <Typography sx={adminTypographySx.cardTitle}>Credit Approval Report</Typography>
          <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2.5 }}>
            Filled in from the application, the Call Report and the evaluation steps. Complete the fields below —
            changes save as you type.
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

        <AdminDecisionCard
          title="Decision"
          subtitle="Approved may be saved as is; every other decision needs remarks."
          notice={
            locked ? undefined : (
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
            )
          }
          primary={
            locked
              ? undefined
              : {
                  label: 'Save Decision',
                  onClick: saveDecision,
                  disabled: !decision || (needsRemarks && !remarks.trim()),
                }
          }
          resolved={
            locked
              ? {
                  tone: draft.decision === 'declined' ? 'error' : draft.decision === 'returned' ? 'warning' : 'success',
                  message: `${decisionLabel}${draft.decisionRemarks ? `: ${draft.decisionRemarks}` : ''}`,
                  action: { label: 'Reopen', icon: 'solar:restart-bold', onClick: reopenCreditApproval },
                }
              : undefined
          }
        />
      </Stack>

    </Container>
  );
}
