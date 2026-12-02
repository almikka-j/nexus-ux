'use client';

import { useMemo, useEffect } from 'react';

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
  AdminSectionNav,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { buildSampleApplicationProfile } from '../application-profile/application-profile';
import { useApplicationProfileStatus } from '../application-profile/use-application-profile-status';
import { creditApprovalStatus } from '../credit-approval/credit-approval-state';
import { PRESENTATION_STATUS_COPY } from './presentation-options';
import { PresentationContent, PRESENTATION_SECTIONS } from './presentation-sections';
import { presentationStatus } from './presentation-state';
import { PresentationDecisionCard } from './presentation-decision';

// Presentation process page (docs/215-presentation.md): the manager prepares
// the presentation to the committee named in the Credit Approval, presents the
// reports, records minutes and directives, then marks it presented. The
// committee votes in Request → Report Approvals. No outcome rule yet.

// The presenter's Decision at the bottom (2026-11-26).
const NAV_ITEMS = [...PRESENTATION_SECTIONS, { id: 'presentation-decision', label: 'Decision' }];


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
    decidePresentation,
    escalatePresentation,
    declinePresentation,
  } = useAdmin();
  const router = useRouter();
  const { showToast, toastElement } = useAdminToast();
  const draft = review.presentation;
  const committees = review.creditApproval.approvalAuthority;
  const status = presentationStatus(draft, creditApprovalStatus(review.creditApproval));
  const officer = application?.assignedOfficer ?? null;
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
      ],
      [draft.sampleData, clearPresentationSample, fillPresentationSample, fillPresentationSampleVotes, officer]
    )
  );

  if (!signUpData) return null;

  const applicantId = encodeURIComponent(signUpData.email);
  const appraisalReportId = review.appraisal.reportBundles[0]?.id ?? null;
  // The presenter's page is always a form — minutes, directives, attendance (2026-11-26);
  // only the committee's vote (Report Approvals) waits for the Credit Approval to be approved.
  const editable = true;
  const statusCopy = PRESENTATION_STATUS_COPY[status];

  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      {toastElement}
      <ApplicationReviewHeader step={statusCopy.label} reviewStep="presentation" hideApplicationCard />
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
            <AdminSectionNav items={NAV_ITEMS} />
          </Box>
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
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
            />
            <PresentationDecisionCard
              key={`${draft.decision}-${draft.decidedAt ?? ''}`}
              draft={draft}
              onProceed={() => {
                decidePresentation(officer);
                router.push(paths.admin.reviewsApproval(applicantId));
              }}
              onEscalate={(key, people) => {
                escalatePresentation(key, people, officer);
                showToast(`Added to the vote — waiting for ${key === 'crecom' ? 'CRECOM' : 'EXECOM'}`);
              }}
              onDecline={(remarks) => {
                declinePresentation(remarks, officer);
                showToast('Application declined');
              }}
            />
          </Stack>
        </Stack>
      </Stack>
    </Container>
  );
}
