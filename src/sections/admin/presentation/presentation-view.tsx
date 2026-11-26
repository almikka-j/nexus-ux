'use client';

import { useMemo, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';

import { useAdmin } from 'src/auth/admin-context';
import { paths } from 'src/routes/paths';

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

// Presentation process page (docs/215-presentation.md): the manager prepares
// the presentation to the committee named in the Credit Approval, presents the
// reports, records minutes and directives, then marks it presented. The
// committee votes in Request → Report Approvals. No outcome rule yet.

const NAV_ITEMS = [...PRESENTATION_SECTIONS];

// The manager's actions beside View full application (2026-11-26, from the old Management
// Approval Reports bar) — each opens in a new tab so the presentation stays open. The step
// reports are not repeated here: they are in the Report List.
const manageLinks = (id: string) => [
  { label: 'Adjust Collateral', icon: 'solar:home-2-bold-duotone', href: paths.admin.applicationProfile(id, 'collateral') },
  { label: 'Manage Credit Approval', icon: 'solar:clipboard-list-bold-duotone', href: paths.admin.creditApproval(id) },
  { label: 'View Credit Approval', icon: 'solar:eye-bold-duotone', href: paths.admin.creditApprovalResult(id) },
  { label: 'Manage Pre-Screening', icon: 'solar:clipboard-check-bold-duotone', href: paths.admin.creditChecking(id) },
];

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
  } = useAdmin();
  const { showToast, toastElement } = useAdminToast();
  const draft = review.presentation;
  const committee = review.creditApproval.approvalAuthority;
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
          reports={manageLinks(applicantId)}
          // No View full application here for now (2026-11-26).
          hideFullApplication
        />

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
            <AdminSectionNav items={NAV_ITEMS} />
          </Box>
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            <PresentationContent
              draft={draft}
              committee={committee}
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

          </Stack>
        </Stack>
      </Stack>
    </Container>
  );
}
