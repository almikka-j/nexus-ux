'use client';

import type { AttendeeVote } from '../presentation/presentation-types';

import { useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';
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

import { useApprovalLetterFields } from './approval-letter';
import { withSampleLetterFields } from './sample-reviews-approval';
import { ApprovalLetterViewDialog } from './reviews-approval-letter';
import { VOTE_COPY } from '../presentation/presentation-options';
import { MemorandumContent } from './reviews-approval-memorandum';
import { YourVoteCard } from '../presentation/presentation-decision';
import { MemorandumDecisionCard } from './reviews-approval-decision';
import { PRESENTATION_APPROVER } from '../presentation/presentation-state';
import { memoCount, memoVoters, memoToList, MEMO_TO_SHORT, memorandumStatus, reviewsApprovalStage, MEMORANDUM_STATUS_COPY } from './reviews-approval-state';

// Request → Report Approvals → Memorandum Approval (docs/218-reviews-and-approval.md, 2026-12-10):
// the memo the officer endorsed on Reviews and Approval (the client Deferred on the Approval
// Letter). Everyone who voted on the Presentation votes on it — as themselves (the fixed
// simulated approver of the other approval pages, no per-user login): Approve / Decline / Defer,
// the same Your Vote card as the Presentation's. Approved when everyone has voted and most approve.
//
// Two pages, one view (2026-12-10): `mode="vote"` — Report Approvals → Memorandum Approval, where the
// committees vote (Your Vote); `mode="admin"` — the Memorandum Approval nav's page
// (/admin/memorandum-approvals/[id]), where the admin sees the result and decides — no voting:
// Disapproved → Retain Credit Approval / Approved – Not Availed; Approved → Proceed to
// Requirement Checklist / Proceed to Credit Approval (MemorandumDecisionCard).

export function MemorandumApprovalDetailView({ mode = 'vote' }: { mode?: 'vote' | 'admin' }) {
  const adminMode = mode === 'admin';
  const router = useRouter();
  const {
    review,
    hydrated,
    voteReviewsApprovalMemorandum,
    fillMemorandumSampleVotes,
    fillMemorandumApprovalSample,
    proceedMemorandumTo,
    retainReviewsApprovalCreditApproval,
    decideReviewsApproval,
    simulateMemorandumOutcome,
  } = useAdmin();
  const { signUpData, application } = useRegistration();
  const { showToast, toastElement } = useAdminToast();
  const draft = review.reviewsApproval;
  const memo = draft.memorandum;
  const status = memorandumStatus(memo);
  const open = status === 'for-approval' && reviewsApprovalStage(draft) === 'memorandum';
  const me = memoVoters(memo).find(({ attendee }) => attendee.name?.trim().toLowerCase() === PRESENTATION_APPROVER.toLowerCase()) ?? null;
  const officer = application?.assignedOfficer ?? null;
  const [viewingLetter, setViewingLetter] = useState(false);
  // The Approval Letter as the R&A page gives it (a sample value for a blank field while sample data is on).
  const liveLetter = useApprovalLetterFields();
  const letterFields = draft.sampleData ? withSampleLetterFields(liveLetter) : liveLetter;
  // Always something to vote on (a simulation, 2026-12-10): opening the page with no memo endorsed
  // endorses a sample one.
  useEffect(() => {
    // After the stored state has loaded, so the stored draft is not overwritten.
    // Voting page only — the admin's page must not start a new memo after Retain / Proceed.
    if (!adminMode && hydrated && signUpData && status === 'draft') fillMemorandumApprovalSample(officer);
  }, [adminMode, hydrated, signUpData, status, officer, fillMemorandumApprovalSample]);

  useRegisterPageActions(
    useMemo(
      () => [
        // The admin's page (2026-12-10): set where the memo stands — to see each result.
        ...(adminMode
          ? [
              { key: 'memorandum-simulate-ongoing', label: 'Ongoing Vote', icon: 'solar:hourglass-bold-duotone', onClick: () => simulateMemorandumOutcome('ongoing', officer) },
              { key: 'memorandum-simulate-approved', label: 'Approved', icon: 'solar:like-bold-duotone', onClick: () => simulateMemorandumOutcome('approved', officer) },
              { key: 'memorandum-simulate-declined', label: 'Declined', icon: 'solar:dislike-bold-duotone', onClick: () => simulateMemorandumOutcome('disapproved', officer) },
            ]
          : []),
        ...(open && !adminMode
          ? [
              // Fill with Sample Data: a Disapproved vote; Fill with Sample Votes: Approved.
              { key: 'memorandum-approval-sample', label: 'Fill with Sample Data', icon: 'solar:magic-stick-3-bold-duotone', onClick: () => fillMemorandumSampleVotes('disapproved') },
              { key: 'memorandum-approval-sample-votes', label: 'Fill with Sample Votes', icon: 'solar:like-bold-duotone', onClick: () => fillMemorandumSampleVotes('approved') },
            ]
          : status === 'draft' && !adminMode
            ? // Nothing endorsed yet: a sample memo, endorsed, to vote on (2026-12-10).
              [{ key: 'memorandum-approval-sample', label: 'Fill with Sample Data', icon: 'solar:magic-stick-3-bold-duotone', onClick: () => fillMemorandumApprovalSample(officer) }]
            : []),
        // No Legal View here (2026-12-10) — Legal edits the letter on Reviews and Approval only.
      ],
      [open, status, officer, adminMode, fillMemorandumSampleVotes, fillMemorandumApprovalSample, simulateMemorandumOutcome]
    )
  );

  const backHref = adminMode ? paths.admin.memorandumApprovals : paths.admin.reportApprovals;
  const backLabel = adminMode ? 'Back to Memorandum Approval' : 'Back to Report Approvals';
  const backLink = (
    <Box>
      <Button
        component={RouterLink}
        href={backHref}
        startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={18} />}
        sx={{ color: '#5A6273', fontWeight: 600, fontSize: 13, px: 0.5 }}
      >
        {backLabel}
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
            title={adminMode ? 'No memorandum endorsed' : 'No memorandum to vote on'}
            description={
              adminMode
                ? 'A memo shows here once the officer endorses it on Reviews and Approval (the client deferred on the Approval Letter); its result comes from the vote in Report Approvals.'
                : 'A memo shows here once the officer endorses it on Reviews and Approval (the client deferred on the Approval Letter). For a demo, Fill with Sample Data in the floating settings endorses a sample memo.'
            }
            action={
              <Button component={RouterLink} href={backHref} variant="outlined" sx={outlinedNavyButtonSx}>
                {backLabel}
              </Button>
            }
          />
        </Stack>
      </Container>
    );
  }

  const { approved, total } = memoCount(memo);
  const votedCount = memoVoters(memo).filter(({ attendee }) => !!attendee.vote).length;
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
          // The memo at a glance (2026-12-10): what was approved, who it goes to, when and by whom it was
          // endorsed, and the vote so far — each with a value (the letter's amount when the Credit
          // Approval has none yet).
          chips={[
            { label: 'Approved Loan Amount', value: loanAmount !== '—' ? loanAmount : letterFields.amount || '—' },
            { label: 'Memo To', value: memoToList(memo.memoTo).map((pick) => MEMO_TO_SHORT[pick] ?? pick).join(', ') || '—' },
            { label: 'Endorsed', value: memo.submittedAt ? `${formatAdminDate(memo.submittedAt)} · ${memo.endorsedBy || memo.submittedBy || '—'}` : '—' },
            { label: 'Votes', value: status === 'for-approval' ? `${votedCount} of ${total} voted` : `${approved} of ${total} approved` },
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
        <ApprovalLetterViewDialog open={viewingLetter} fields={letterFields} onClose={() => setViewingLetter(false)} />

        {/* Admin (Memorandum Approval nav): the result and the decision — no voting. */}
        {adminMode &&
          (status === 'for-approval' ? (
            <AdminNotice tone="info" title="Waiting for the vote">
              The committees vote in Report Approvals — the result and its decision show here once everyone has voted.
            </AdminNotice>
          ) : (
            <MemorandumDecisionCard
              draft={draft}
              onProceed={(target) => {
                proceedMemorandumTo(target, officer);
                router.push(target === 'credit-approval' ? paths.admin.creditApproval(id) : paths.admin.requirementChecklist(id));
              }}
              onRetain={() => {
                retainReviewsApprovalCreditApproval(officer);
                router.push(paths.admin.reviewsApproval(id));
              }}
              onNotAvailed={(reason) => {
                decideReviewsApproval('not-availed', reason, officer);
                showToast('Approved – Not Availed — thank-you email sent');
              }}
            />
          ))}

        {/* Your Vote (Report Approvals only) — the Presentation's card (docs/225 G10): the Remarks
            field on the card (optional, 2026-12-10), then Approve / Decline / Defer. */}
        {!adminMode && (
        <YourVoteCard
          attendee={me?.attendee ?? null}
          open={open}
          waitingLabel="This memorandum"
          voted={memoVoters(memo).filter(({ attendee }) => !!attendee.vote).length}
          total={total}
          closedMessage="The vote is closed."
          notOnListMessage={`${PRESENTATION_APPROVER} did not vote on the Presentation, so is not on this memo's vote.`}
          onVote={(vote, remarks) => saveVote(vote, remarks)}
          resolved={
            status === 'approved'
              ? { tone: 'success', message: `Memorandum approved — ${approved} of ${total}.` }
              : status === 'disapproved'
                ? { tone: 'error', message: `Memorandum disapproved — ${approved} of ${total} approved.` }
                : undefined
          }
        />
        )}
      </Stack>

    </Container>
  );
}
