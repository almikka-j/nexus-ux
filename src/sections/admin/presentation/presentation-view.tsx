'use client';

import { useMemo, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import {
  adminPageSx,
  adminCardSx,
  useAdminToast,
  AdminSectionNav,
  adminTypographySx,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { buildSampleApplicationProfile } from '../application-profile/application-profile';
import { useApplicationProfileStatus } from '../application-profile/use-application-profile-status';
import { creditApprovalStatus } from '../credit-approval/credit-approval-state';
import { creditApprovalReportLinks } from '../credit-approval/credit-approval-report-content';
import { PRESENTATION_STATUS_COPY } from './presentation-options';
import { PresentationContent, PRESENTATION_SECTIONS } from './presentation-sections';
import { presentationStatus } from './presentation-state';

// Presentation process page (docs/215-presentation.md): the manager prepares
// the presentation to the committee named in the Credit Approval, presents the
// reports, records minutes and directives, then marks it presented. The
// committee votes in Request → Report Approvals. No outcome rule yet.

const NAV_ITEMS = [...PRESENTATION_SECTIONS];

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

  // Sample data only once the presentation is open (never before the Credit Approval is approved).
  useRegisterPageActions(
    useMemo(
      () =>
        status === 'not-ready'
          ? []
          : [
              {
                key: 'presentation-sample',
                label: draft.sampleData ? 'Remove Sample Data' : 'Fill with Sample Data',
                icon: 'solar:magic-stick-3-bold-duotone',
                onClick: draft.sampleData ? clearPresentationSample : () => fillPresentationSample(officer),
              },
            ],
      [status, draft.sampleData, clearPresentationSample, fillPresentationSample, officer]
    )
  );

  if (!signUpData) return null;

  const applicantId = encodeURIComponent(signUpData.email);
  const appraisalReportId = review.appraisal.reportBundles[0]?.id ?? null;
  const editable = status !== 'not-ready';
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
          reports={creditApprovalReportLinks(applicantId, appraisalReportId)}
        />

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
            <AdminSectionNav items={NAV_ITEMS} />
          </Box>
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            <Box sx={adminCardSx}>
              <Typography sx={adminTypographySx.cardTitle}>Presentation</Typography>
              <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2.5 }}>
                Present the reports to the committee and record the minutes and directives. The committee votes in Request →
                Report Approvals.
              </Typography>
              <Stack spacing={2.5}>
                {/* No Status section (removed 2026-11-26) — the status shows on the page header. */}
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
            </Box>

          </Stack>
        </Stack>
      </Stack>
    </Container>
  );
}
