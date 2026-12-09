'use client';

import type { AttendeeVote } from '../presentation/presentation-types';

import { useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { Iconify } from 'src/components/iconify';
import {
  AdminNotice,
  adminCardSx,
  adminPageSx,
  useAdminToast,
  formatAdminDate,
  AdminCardHeading,
  AdminDecisionCard,
  AdminOverflowActions,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { getLoanNumber } from 'src/utils/get-loan-number';

import { withFacilityEdits } from '../credit-approval/credit-approval-report';

import { ReasonDialog } from './reviews-approval-decision';
import { useApprovalLetterFields } from './approval-letter';
import { withSampleLetterFields } from './sample-reviews-approval';
import { ApprovalLetterViewDialog, approvalLetterViewFields } from './reviews-approval-letter';
import { VOTE_COPY, COMMITTEE_SHORT } from '../presentation/presentation-options';
import { MemorandumContent } from './reviews-approval-memorandum';
import { PRESENTATION_APPROVER } from '../presentation/presentation-state';
import { memoCount, memoVoters, memorandumStatus, reviewsApprovalStage, MEMORANDUM_STATUS_COPY } from './reviews-approval-state';

// Request → Report Approvals → Memorandum Approval (docs/218-reviews-and-approval.md, 2026-12-10):
// the memo the officer endorsed on Reviews and Approval (the client Deferred on the Approval
// Letter). Everyone who voted on the Presentation votes on it — as themselves (the fixed
// simulated approver of the other approval pages, no per-user login): Approve / Decline / Defer,
// the same Your Vote card as the Presentation's. Approved when everyone has voted and most approve.

export function MemorandumApprovalDetailView() {
  const { review, hydrated, voteReviewsApprovalMemorandum, fillMemorandumSampleVotes, fillMemorandumApprovalSample } = useAdmin();
  const { signUpData, application } = useRegistration();
  const { showToast, toastElement } = useAdminToast();
  const draft = review.reviewsApproval;
  const memo = draft.memorandum;
  const status = memorandumStatus(memo);
  const open = status === 'for-approval' && reviewsApprovalStage(draft) === 'memorandum';
  const me = memoVoters(memo).find(({ attendee }) => attendee.name?.trim().toLowerCase() === PRESENTATION_APPROVER.toLowerCase()) ?? null;
  const [asking, setAsking] = useState<'declined' | 'deferred' | null>(null);
  const officer = application?.assignedOfficer ?? null;
  const [viewingLetter, setViewingLetter] = useState(false);
  // The Approval Letter as the R&A page gives it (a sample value for a blank field while sample data is on).
  const liveLetter = useApprovalLetterFields();
  const letterFields = draft.sampleData ? withSampleLetterFields(liveLetter) : liveLetter;
  // Always something to vote on (a simulation, 2026-12-10): opening the page with no memo endorsed
  // endorses a sample one.
  useEffect(() => {
    // After the stored state has loaded, so the stored draft is not overwritten.
    if (hydrated && signUpData && status === 'draft') fillMemorandumApprovalSample(officer);
  }, [hydrated, signUpData, status, officer, fillMemorandumApprovalSample]);

  useRegisterPageActions(
    useMemo(
      () =>
        open
          ? [
              // Fill with Sample Data: a Disapproved vote; Fill with Sample Votes: Approved.
              { key: 'memorandum-approval-sample', label: 'Fill with Sample Data', icon: 'solar:magic-stick-3-bold-duotone', onClick: () => fillMemorandumSampleVotes('disapproved') },
              { key: 'memorandum-approval-sample-votes', label: 'Fill with Sample Votes', icon: 'solar:like-bold-duotone', onClick: () => fillMemorandumSampleVotes('approved') },
            ]
          : status === 'draft'
            ? // Nothing endorsed yet: a sample memo, endorsed, to vote on (2026-12-10).
              [{ key: 'memorandum-approval-sample', label: 'Fill with Sample Data', icon: 'solar:magic-stick-3-bold-duotone', onClick: () => fillMemorandumApprovalSample(officer) }]
            : [],
      [open, status, officer, fillMemorandumSampleVotes, fillMemorandumApprovalSample]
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

  if (!signUpData || status === 'draft') {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <Stack spacing={ADMIN_CARD_STACK_SPACING}>
          {backLink}
          <AdminTableEmptyState
            icon="solar:document-text-bold-duotone"
            title="No memorandum to vote on"
            description="A memo shows here once the officer endorses it on Reviews and Approval (the client deferred on the Approval Letter). For a demo, Fill with Sample Data in the floating settings endorses a sample memo."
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

  const { approved, total } = memoCount(memo);
  const committees = review.creditApproval.approvalAuthority;
  const id = encodeURIComponent(signUpData.email);
  const appraisalId = review.appraisal.reportBundles[0]?.id ?? null;
  const openTab = (href: string) => window.open(href, '_blank', 'noopener,noreferrer');
  const snapshot = review.creditApproval.submittedSnapshot;
  const recommended = snapshot ? withFacilityEdits(snapshot.report, review.creditApproval.facilityEdits).recommendation.loanAmount : '';
  const loanAmount = recommended && recommended !== '—' ? recommended : '—';
  const saveVote = (vote: AttendeeVote, remarks: string) => {
    if (!me) return;
    voteReviewsApprovalMemorandum(me.committee, me.attendee.id, vote, remarks);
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
          status={MEMORANDUM_STATUS_COPY[status]}
          // Facts the memo itself does not show (its subject, sign-off and votes are in the report below).
          chips={[
            { label: 'Approved Loan Amount', value: loanAmount },
            { label: 'Committee', value: committees.length ? committees.map((key) => COMMITTEE_SHORT[key]).join(', ') : '—' },
          ]}
          // The reports the approver weighs the memo against — in the first card, like the process
          // pages' Application Details (each in a new tab; the Approval Letter in its View modal).
          actions={
            <AdminOverflowActions
              actions={[
                { label: 'Approval Letter', icon: 'solar:letter-bold-duotone', onClick: () => setViewingLetter(true) },
                { label: 'Credit approval report', icon: 'solar:document-text-bold-duotone', onClick: () => openTab(paths.admin.creditApprovalResult(id)) },
                { label: 'Presentation report', icon: 'solar:presentation-graph-bold-duotone', onClick: () => openTab(paths.admin.presentationResult(id)) },
                { label: 'Appraisal report', icon: 'solar:home-2-bold-duotone', onClick: () => openTab(appraisalId ? paths.admin.appraisalReportResult(appraisalId) : paths.admin.appraisal(id)) },
                { label: 'Financial evaluation report', icon: 'solar:chart-2-bold-duotone', onClick: () => openTab(paths.admin.financialEvaluationResult(id)) },
              ]}
            />
          }
        />

        {/* The memo as a report — its own numbered sections, no extra heading. */}
        <Box sx={adminCardSx}>
          <MemorandumContent memo={memo} committees={committees} />
        </Box>
        <ApprovalLetterViewDialog open={viewingLetter} fields={approvalLetterViewFields(draft.approvalLetter, letterFields)} onClose={() => setViewingLetter(false)} />

        {/* Your Vote — the Presentation's card (docs/225 G10): Approve; Decline / Defer ask for remarks. */}
        <AdminDecisionCard
          title="Your Vote"
          subtitle={
            me
              ? `Voting as ${me.attendee.name} — ${me.attendee.role} · ${COMMITTEE_SHORT[me.committee]}. Decline and Defer need remarks; your vote can be changed until everyone has voted.`
              : `${PRESENTATION_APPROVER} did not vote on the Presentation, so is not on this memo's vote.`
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
          primary={me && open ? { label: 'Approve', onClick: () => saveVote('approved', ''), disabled: me.attendee.vote === 'approved' } : undefined}
          secondary={me && open ? { label: 'Decline', tone: 'destructive', onClick: () => setAsking('declined') } : undefined}
          more={me && open ? [{ label: 'Defer', tone: 'neutral', icon: 'solar:clock-circle-bold-duotone', onClick: () => setAsking('deferred') }] : undefined}
          resolved={
            status === 'approved'
              ? { tone: 'success', message: `Memorandum approved — ${approved} of ${total}.` }
              : status === 'disapproved'
                ? { tone: 'error', message: `Memorandum disapproved — ${approved} of ${total} approved.` }
                : undefined
          }
        />
      </Stack>

      <ReasonDialog
        open={!!asking}
        title={asking === 'declined' ? 'Reason for declining' : 'Reason for deferring'}
        placeholder="Explain why…"
        destructive={asking === 'declined'}
        onClose={() => setAsking(null)}
        onConfirm={(reason) => asking && saveVote(asking, reason)}
      />
    </Container>
  );
}
