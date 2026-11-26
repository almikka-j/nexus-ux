'use client';

import type { AttendeeVote } from './presentation-types';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { Iconify } from 'src/components/iconify';
import {
  adminPageSx,
  useAdminToast,
  formatAdminDate,
  AdminDecisionCard,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminSegmentedControl,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { getLoanNumber } from 'src/utils/get-loan-number';

import { creditApprovalStatus } from '../credit-approval/credit-approval-state';
import { withFacilityEdits } from '../credit-approval/credit-approval-report';
import { PresentationContent } from './presentation-sections';
import { approvedCount, presentVoters, presentationStatus } from './presentation-state';
import { VOTE_OPTIONS, COMMITTEE_SHORT, committeeLabel, PRESENTATION_STATUS_COPY } from './presentation-options';

// Request → Report Approvals → Presentation (docs/215-presentation.md): the
// committee member reviews the presentation and casts their vote. The
// prototype has no per-user login, so the approver picks themself from the
// required committee's present attendees. No outcome rule: votes are
// recorded and counted ("Approved n/m"), never turned into a decision.

// The field look of the other Decision cards (credit-approval-approval-detail-view).
const decisionFieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } };

export function PresentationApprovalDetailView() {
  const { review, votePresentation, fillPresentationSample, fillPresentationSampleVotes, clearPresentationSample } = useAdmin();
  const { signUpData, application } = useRegistration();
  const { showToast, toastElement } = useAdminToast();
  const [attendeeId, setAttendeeId] = useState('');
  const [vote, setVote] = useState<AttendeeVote>('');
  const [remarks, setRemarks] = useState('');
  const draft = review.presentation;
  const committee = review.creditApproval.approvalAuthority;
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

  // Every present attendee votes, whatever their committee (2026-11-26).
  const voters = presentVoters(draft);
  const picked = voters.find(({ attendee }) => attendee.id === attendeeId);
  const voterLabel = (id: string) => {
    const found = voters.find(({ attendee }) => attendee.id === id);
    if (!found) return '';
    const { attendee, committee: group } = found;
    return `${attendee.name?.trim() ? `${attendee.name} — ${attendee.role}` : attendee.role} · ${COMMITTEE_SHORT[group]}`;
  };
  const { approved, present } = approvedCount(draft);
  const snapshot = review.creditApproval.submittedSnapshot;
  const loanAmount = snapshot ? withFacilityEdits(snapshot.report, review.creditApproval.facilityEdits).recommendation.loanAmount : '—';
  const statusCopy = PRESENTATION_STATUS_COPY[status];

  const saveVote = () => {
    if (!picked) return;
    votePresentation(picked.committee, attendeeId, vote, remarks);
    // The saved vote stays shown (it can be changed).
    showToast('Vote saved');
  };

  return (
    <Container maxWidth="md" sx={adminPageSx}>
      {toastElement}
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {backLink}
        <AdminApprovalHeaderCard
          title={`${signUpData.firstName} ${signUpData.lastName}`}
          subtitle={`App No. ${getLoanNumber(signUpData.email)} · ${signUpData.email}`}
          status={statusCopy}
          chips={[
            { label: 'Loan Amount', value: loanAmount },
            { label: 'Committee', value: committeeLabel(committee) },
            { label: 'Approved', value: `${approved} of ${present} present` },
            { label: 'Credit Approval Date', value: review.creditApproval.decidedAt ? formatAdminDate(review.creditApproval.decidedAt) : '—' },
          ]}
        />

          <PresentationContent
            draft={draft}
            committee={committee}
            applicantId={encodeURIComponent(signUpData.email)}
            appraisalReportId={review.appraisal.reportBundles[0]?.id ?? null}
            officer={application?.assignedOfficer ?? null}
            editable={false}
          />

        <AdminDecisionCard
          title="Your Vote"
          subtitle="Every present attendee votes. Approve may be saved as is; a decline needs remarks. Your vote can be changed."
          notice={
            <Stack spacing={2}>
              <TextField
                select
                fullWidth
                size="small"
                value={attendeeId}
                onChange={(event) => {
                  const next = voters.find(({ attendee }) => attendee.id === event.target.value)?.attendee;
                  setAttendeeId(event.target.value);
                  setVote(next?.vote ?? '');
                  setRemarks(next?.remarks ?? '');
                }}
                // Same field look as the other Decision cards (no floating label, 13px) — 2026-11-26.
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (value) =>
                    value ? (
                      voterLabel(value as string)
                    ) : (
                      <Box component="span" sx={{ color: '#8891A6' }}>
                        Select yourself (attendee)
                      </Box>
                    ),
                }}
                inputProps={{ 'aria-label': 'Attendee' }}
                sx={decisionFieldSx}
              >
                {voters.map(({ committee: group, attendee }) => (
                  <MenuItem key={attendee.id} value={attendee.id} sx={{ fontSize: 13 }}>
                    {attendee.name?.trim() ? `${attendee.name} — ${attendee.role}` : attendee.role} · {COMMITTEE_SHORT[group]}
                  </MenuItem>
                ))}
              </TextField>
              <Box sx={{ overflowX: 'auto' }}>
                <AdminSegmentedControl value={vote} options={VOTE_OPTIONS} onChange={setVote} />
              </Box>
              <TextField
                fullWidth
                size="small"
                multiline
                minRows={3}
                value={remarks}
                placeholder={vote === 'declined' ? 'Remarks (required)' : 'Remarks'}
                onChange={(event) => setRemarks(event.target.value)}
                inputProps={{ 'aria-label': 'Remarks' }}
                sx={decisionFieldSx}
              />
            </Stack>
          }
          primary={{
            label: 'Save Vote',
            onClick: saveVote,
            disabled: !attendeeId || !vote || (vote === 'declined' && !remarks.trim()),
          }}
        />
      </Stack>
    </Container>
  );
}
