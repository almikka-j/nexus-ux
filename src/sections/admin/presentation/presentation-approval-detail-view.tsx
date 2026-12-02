'use client';

import type { AttendeeVote } from './presentation-types';

import { useMemo, useState } from 'react';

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
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  adminPageSx,
  useAdminToast,
  formatAdminDate,
  AdminDecisionCard,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminNotice,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { fCurrency } from 'src/utils/format-number';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { creditApprovalStatus } from '../credit-approval/credit-approval-state';
import { withFacilityEdits } from '../credit-approval/credit-approval-report';
import { PresentationContent } from './presentation-sections';
import { approverVoter, approvedCount, presentationStatus, PRESENTATION_APPROVER } from './presentation-state';
import { VOTE_COPY, COMMITTEE_SHORT, PRESENTATION_STATUS_COPY } from './presentation-options';

// Request → Report Approvals → Presentation (docs/215-presentation.md): the
// committee member reviews the presentation and casts their vote — as
// themselves, no attendee field (2026-11-26): the prototype has no per-user
// login, so the approver is the fixed simulated approver of the other approval
// pages. Approved / Declined / Deferred. No outcome rule: votes are recorded
// and counted ("Approved n/m"), never turned into a decision.

export function PresentationApprovalDetailView() {
  const { review, votePresentation, fillPresentationSample, fillPresentationSampleVotes, clearPresentationSample } = useAdmin();
  const { signUpData, application } = useRegistration();
  const { showToast, toastElement } = useAdminToast();
  const draft = review.presentation;
  // The approver's own attendee row (null when they are not on the list).
  const me = approverVoter(draft);
  // Decline / Defer ask for remarks in a dialog (2026-12-03).
  const [asking, setAsking] = useState<'declined' | 'deferred' | null>(null);
  const [reason, setReason] = useState('');
  const closeAsking = () => {
    setAsking(null);
    setReason('');
  };
  const committees = review.creditApproval.approvalAuthority;
  const status = presentationStatus(draft, creditApprovalStatus(review.creditApproval));
  const officer = application?.assignedOfficer ?? null;

  // The same sample actions as the Presentation page, in the floating settings (2026-11-26).
  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'presentation-approval-sample',
          label: draft.sampleData ? 'Remove Sample Data' : 'Fill with Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick: draft.sampleData ? clearPresentationSample : () => fillPresentationSample(officer),
        },
        {
          key: 'presentation-approval-sample-votes',
          label: 'Fill with Sample Votes',
          icon: 'solar:like-bold-duotone',
          onClick: () => fillPresentationSampleVotes(officer),
        },
      ],
      [draft.sampleData, clearPresentationSample, fillPresentationSample, fillPresentationSampleVotes, officer]
    )
  );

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

  if (!signUpData) {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <Stack spacing={ADMIN_CARD_STACK_SPACING}>
          {backLink}
          <AdminTableEmptyState
            icon="solar:presentation-graph-bold-duotone"
            title="Request not found"
            description="The presentation opens once the Credit Approval is approved."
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

  const { approved, present } = approvedCount(draft);
  const snapshot = review.creditApproval.submittedSnapshot;
  // The Credit Approval's recommended amount once submitted, else the amount applied for (2026-12-03 —
  // the presentation is always open, so the header never reads "—" for want of a snapshot).
  const recommended = snapshot ? withFacilityEdits(snapshot.report, review.creditApproval.facilityEdits).recommendation.loanAmount : '';
  const desired = application?.financialInfo?.desiredLoanAmount;
  const loanAmount = recommended && recommended !== '—' ? recommended : desired ? fCurrency(desired) : '—';
  const creditApprovalDate = review.creditApproval.decidedAt ?? review.creditApproval.submittedAt;
  const statusCopy = PRESENTATION_STATUS_COPY[status];

  const saveVote = (vote: AttendeeVote, remarks: string) => {
    if (!me) return;
    votePresentation(me.committee, me.attendee.id, vote, remarks);
    // The saved vote stays shown (it can be changed).
    showToast('Vote saved');
  };

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      {toastElement}
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {backLink}
        <AdminApprovalHeaderCard
          title={`${signUpData.firstName} ${signUpData.lastName}`}
          subtitle={`App No. ${getLoanNumber(signUpData.email)} · ${signUpData.email}`}
          status={statusCopy}
          chips={[
            // Five facts like the other approval headers (2026-12-03); committees by their short names.
            { label: 'Loan Amount', value: loanAmount },
            { label: 'Committee', value: committees.length ? committees.map((key) => COMMITTEE_SHORT[key]).join(', ') : '—' },
            { label: 'Votes', value: `${approved} of ${present} approved` },
            { label: 'Presented By', value: application?.assignedOfficer ?? '—' },
            { label: 'Credit Approval', value: creditApprovalDate ? formatAdminDate(creditApprovalDate) : '—' },
          ]}
        />

          <PresentationContent
            draft={draft}
            committees={committees}
            applicantId={encodeURIComponent(signUpData.email)}
            appraisalReportId={review.appraisal.reportBundles[0]?.id ?? null}
            officer={application?.assignedOfficer ?? null}
            editable={false}
          />

        {/* Your Vote — the standard decision card (docs/225 G10, 2026-12-03), like Your Decision on
            the other approval pages: Approve (green); Decline / Defer ask for remarks in a dialog.
            The saved vote shows above the buttons and can be changed. */}
        <AdminDecisionCard
          title="Your Vote"
          subtitle={
            me
              ? `Voting as ${me.attendee.name} — ${me.attendee.role} · ${COMMITTEE_SHORT[me.committee]}. Decline and Defer need remarks; your vote can be changed.`
              : `${PRESENTATION_APPROVER} is not on the attendee list of this presentation.`
          }
          notice={
            me?.attendee.vote ? (
              <AdminNotice
                tone={VOTE_COPY[me.attendee.vote].tone}
                title={`You voted ${VOTE_COPY[me.attendee.vote].label}${me.attendee.updatedAt ? ` — ${formatAdminDate(me.attendee.updatedAt, { time: true })}` : ''}`}
              >
                {me.attendee.remarks || 'No remarks.'}
              </AdminNotice>
            ) : undefined
          }
          primary={me ? { label: 'Approve', onClick: () => saveVote('approved', ''), disabled: me.attendee.vote === 'approved' } : undefined}
          secondary={me ? { label: 'Decline', tone: 'destructive', onClick: () => setAsking('declined') } : undefined}
          more={me ? [{ label: 'Defer', tone: 'neutral', icon: 'solar:clock-circle-bold-duotone', onClick: () => setAsking('deferred') }] : undefined}
        />
      </Stack>

      <ConfirmDialog
        open={!!asking}
        onClose={closeAsking}
        title={asking === 'declined' ? 'Reason for declining' : 'Reason for deferring'}
        content={
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            placeholder="Explain why…"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            sx={{ mt: 1, '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
          />
        }
        action={
          <Button
            variant="contained"
            disabled={!reason.trim()}
            onClick={() => {
              if (asking) saveVote(asking, reason);
              closeAsking();
            }}
            sx={asking === 'declined' ? confirmDialogActionToneSx.destructive : confirmDialogActionToneSx.default}
          >
            Confirm
          </Button>
        }
      />
    </Container>
  );
}
