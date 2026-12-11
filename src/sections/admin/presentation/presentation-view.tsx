'use client';

import { useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import {
  adminPageSx,
  useAdminToast,
  AdminNotice,
  formatAdminDate,
  AdminSectionNav,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { buildSampleApplicationProfile } from '../application-profile/application-profile';
import { useApplicationProfileStatus } from '../application-profile/use-application-profile-status';
import { presentationDecisionLabel, PRESENTATION_STAGE_COPY, PRESENTATION_RESULT_COPY } from './presentation-options';
import { PresentationContent, presentationSectionsAt } from './presentation-sections';
import { votingOpen, approvedCount, presentVoters, presentationStage } from './presentation-state';
import { PresentationVoterCard, PresentationResultCard } from './presentation-decision';

import type { PresentationProcessView } from './presentation-types';

/** The floating settings' process views (2026-12-10); `complete` — the steps finished on opening it. */
const PROCESS_VIEWS: { value: PresentationProcessView; label: string; icon: string; complete?: 'voting' | 'legal-notes' | 'result' }[] = [
  { value: 'admin', label: 'Admin View', icon: 'solar:shield-user-bold-duotone' },
  { value: 'attendees', label: 'Add Attendees View', icon: 'solar:user-plus-bold-duotone' },
  { value: 'voting', label: 'Voting View', icon: 'solar:like-bold-duotone', complete: 'voting' },
  { value: 'legal', label: 'Legal Notes View', icon: 'solar:document-text-bold-duotone', complete: 'legal-notes' },
  { value: 'minutes', label: 'Minutes & Directives View', icon: 'solar:notebook-bold-duotone', complete: 'result' },
];

// Presentation process page (docs/215-presentation.md) — one screen, the cards open in turn
// (2026-12-10): set the attendees → Proceed → the vote (Report Approvals, or the Voters View here;
// it moves on once the last attendee votes) → Legal Notes (Legal View, Submit) →
// Minutes & Directives and the Result: Approve (→ Reviews and Approval), Disapprove (Negative
// List) or Defer (→ Requirement Checklist / Credit Approval / Negative List).


export function PresentationView() {
  const { signUpData, application } = useRegistration();
  const {
    review,
    setApplicationProfile,
    setPresentation,
    setPresentationAttendee,
    addPresentationAttendee,
    removePresentationAttendee,
    fillPresentationSample,
    fillPresentationSampleVotes,
    clearPresentationSample,
    votePresentation,
    sendPresentationToVote,
    completePresentationThrough,
    submitPresentationLegalNotes,
    decidePresentation,
    deferPresentationTo,
    addToNegativeList,
  } = useAdmin();
  const router = useRouter();
  const { showToast, toastElement } = useAdminToast();
  const draft = review.presentation;
  const committees = review.creditApproval.approvalAuthority;
  const officer = application?.assignedOfficer ?? null;
  const stage = presentationStage(draft);
  // The floating settings' process views (2026-12-10) — one per process, the whole page in each;
  // each process is done only in its own view: Attendees (add / remove, Proceed) · Voting (Your
  // Vote) · Legal Notes (write, Submit) · Minutes & Directives (write, then the Result). The Admin
  // View (default) sees everything, read-only. Opening a later view finishes the steps before it.
  // The view stays put when a step is done — Submit on the Legal Notes does not open Minutes &
  // Directives (someone else writes them).
  const [view, setView] = useState<PresentationProcessView>('admin');
  // By the Presentation the Application Profile is already 100% (2026-11-26): opening
  // the page completes it (its own sample in this prototype) when anything is missing.
  const profileStatus = useApplicationProfileStatus();
  const profileComplete = profileStatus.missing.length === 0;
  const completeProfile = () => {
    const info = application.personalInfo;
    const sample = buildSampleApplicationProfile({
      monthlyIncome: application.financialInfo?.monthlyIncome ?? 0,
      city: info?.city ?? '',
      isBusinessLoan: profileStatus.context.isBusinessLoan,
      hasCollateral: profileStatus.context.hasCollateral,
      businessType: application.financialInfo?.businessType,
      hasSpouse: !!info?.spouseFirstName || info?.civilStatus === 'Married',
      officer: officer ?? 'Credit Officer',
    });
    setApplicationProfile((current) => ({ ...sample, audit: current.audit }));
  };
  useEffect(() => {
    if (signUpData && !profileComplete) completeProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signUpData?.email, profileComplete]);

  // Sample data (a demo) is always available here (2026-11-26).
  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'presentation-sample',
          label: draft.sampleData ? 'Remove Sample Data' : 'Fill with Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick: draft.sampleData ? clearPresentationSample : () => fillPresentationSample(officer),
        },
        // Sample with every attendee voted (one declined) — to see the results.
        {
          key: 'presentation-sample-votes',
          label: 'Fill with Sample Votes',
          icon: 'solar:like-bold-duotone',
          onClick: () => fillPresentationSampleVotes(officer),
        },
        // The four process views, always listed (2026-12-10) — no Switch to Admin View for now (the
        // page opens in it).
        ...PROCESS_VIEWS.filter((option) => option.value !== 'admin').map((option) => ({
          key: `presentation-view-${option.value}`,
          label: `Switch to ${option.label}`,
          icon: option.icon,
          onClick: () => {
            if (option.complete && !draft.decision) completePresentationThrough(option.complete, officer);
            setView(option.value);
          },
        })),
      ],
      [draft.sampleData, clearPresentationSample, fillPresentationSample, fillPresentationSampleVotes, officer, draft.decision, completePresentationThrough]
    )
  );

  if (!signUpData) return null;

  const applicantId = encodeURIComponent(signUpData.email);
  const appraisalReportId = review.appraisal.reportBundles[0]?.id ?? null;
  // The presenter's page is always a form — minutes, directives, attendance (2026-11-26);
  // only the committee's vote (Report Approvals) waits for the Credit Approval to be approved.
  const editable = true;
  // The Result: recorded in the Minutes & Directives View; once decided every view shows it.
  const showResult = stage === 'decided' || (stage === 'result' && view === 'minutes');
  const hasMinutes = !!(draft.minutes.replace(/<[^>]*>/g, '').trim() || draft.directives.replace(/<[^>]*>/g, '').trim());
  // The stage as the header's step and the Admin View's notice (2026-12-10).
  const stageCopy = stage === 'decided' && draft.decision ? PRESENTATION_RESULT_COPY[draft.decision] : PRESENTATION_STAGE_COPY[stage === 'decided' ? 'result' : stage];
  const votes = approvedCount(draft);
  const votedCount = presentVoters(draft).filter(({ attendee }) => !!attendee.vote).length;
  const tally = (vote: string) => presentVoters(draft).filter(({ attendee }) => attendee.vote === vote).length;
  const stageNotice: Record<typeof stage, string> = {
    attendees: '',
    voting: `${votedCount} of ${votes.present} attendees have voted.`,
    'legal-notes': `All ${votes.present} attendees have voted — ${tally('approved')} approved · ${tally('declined')} declined · ${tally('deferred')} deferred.`,
    result: `Legal Notes submitted${draft.legalNotesSubmittedAt ? ` ${formatAdminDate(draft.legalNotesSubmittedAt, { time: true })}` : ''}${draft.legalNotesSubmittedBy ? ` by ${draft.legalNotesSubmittedBy}` : ''}.`,
    decided: draft.remarks ? `${presentationDecisionLabel(draft.decision, draft.deferAction)} — ${draft.remarks}` : presentationDecisionLabel(draft.decision, draft.deferAction),
  };

  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      {toastElement}
      <ApplicationReviewHeader step={stageCopy.label} reviewStep="presentation" hideApplicationCard />
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {/* No notice before the Credit Approval is approved (removed 2026-11-26) — the page is just read-only. */}
        <ApplicationDetailsCard
          collapsible
          officerNotesProcess="Presentation"
          // No profileStage: no "For this stage, add to the Application Profile" notice here —
          // the profile is complete by the Presentation (2026-11-26).
          // Just View full application and View all officer notes (2026-11-26) — the manage
          // buttons (collateral, Credit Approval, pre-screening) were removed.
        />

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
            <AdminSectionNav
              items={[...presentationSectionsAt(stage, view, hasMinutes), ...(showResult ? [{ id: 'presentation-result', label: 'Result' }] : [])]}
            />
          </Box>
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            {/* Where it stands (2026-12-10) — Voting in Progress, For Legal Notes, For Result … — so
                the Admin View always says what is happening; hidden in the Voters View. */}
            {/* Not while setting the attendees or voting — the Voting card says it (2026-12-10). */}
            {stage !== 'attendees' && stage !== 'voting' && (
              <AdminNotice tone={stageCopy.tone} title={stageCopy.label}>
                {stageNotice[stage]}
              </AdminNotice>
            )}
            <PresentationContent
              draft={draft}
              committees={committees}
              applicantId={applicantId}
              appraisalReportId={appraisalReportId}
              officer={officer}
              editable={editable}
              onChange={setPresentation}
              onAttendee={setPresentationAttendee}
              onAddAttendee={addPresentationAttendee}
              onRemoveAttendee={removePresentationAttendee}
              onToast={showToast}
              stage={stage}
              view={view}
              onSendToVote={() => {
                sendPresentationToVote(officer);
                showToast('Sent to the vote');
              }}
              onSubmitLegalNotes={() => {
                submitPresentationLegalNotes(officer);
                showToast('Legal Notes submitted');
              }}
              afterVoting={
                view === 'voting' && votingOpen(draft) ? (
                  <PresentationVoterCard
                    draft={draft}
                    onVote={(committee, attendeeId, vote, remarks) => {
                      votePresentation(committee, attendeeId, vote, remarks);
                      showToast('Vote saved');
                    }}
                  />
                ) : undefined
              }
            />
            {showResult && (
              <PresentationResultCard
                draft={draft}
                onDecide={(decision, remarks) => {
                  decidePresentation(decision, remarks, officer);
                  if (decision === 'approved') router.push(paths.admin.reviewsApproval(applicantId));
                  else if (decision === 'disapproved') {
                    addToNegativeList({ email: signUpData.email, name: `${signUpData.firstName} ${signUpData.lastName}`.trim(), reason: remarks.trim(), process: 'presentation', outcome: 'Disapproved', recordedBy: officer });
                    showToast('Disapproved — added to the Negative List');
                  } else showToast('Deferred');
                }}
                onDefer={(action) => {
                  deferPresentationTo(action, officer);
                  if (action === 'negative-list') {
                    addToNegativeList({ email: signUpData.email, name: `${signUpData.firstName} ${signUpData.lastName}`.trim(), reason: draft.remarks.trim(), process: 'presentation', outcome: 'Deferred — Added to Negative List', recordedBy: officer });
                    showToast('Added to the Negative List');
                  } else router.push(action === 'credit-approval' ? paths.admin.creditApproval(applicantId) : paths.admin.requirementChecklist(applicantId));
                }}
              />
            )}
          </Stack>
        </Stack>
      </Stack>
    </Container>
  );
}
