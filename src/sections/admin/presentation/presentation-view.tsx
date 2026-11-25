'use client';

import { useMemo } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import {
  FieldTable,
  StatusBadge,
  adminPageSx,
  adminCardSx,
  FieldTableRow,
  useAdminToast,
  formatAdminDate,
  AdminSectionNav,
  adminTypographySx,
  AdminDecisionCard,
  ADMIN_CARD_STACK_SPACING,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { buildSampleApplicationProfile } from '../application-profile/application-profile';
import { useApplicationProfileStatus } from '../application-profile/use-application-profile-status';
import { creditApprovalStatus } from '../credit-approval/credit-approval-state';
import { creditApprovalReportLinks } from '../credit-approval/credit-approval-report-content';
import { committeeLabel, PRESENTATION_STATUS_COPY } from './presentation-options';
import { PresentationContent, PRESENTATION_SECTIONS } from './presentation-sections';
import { approvedCount, missingToPresent, presentationStatus } from './presentation-state';

// Presentation process page (docs/215-presentation.md): the manager prepares
// the presentation to the committee named in the Credit Approval, presents the
// reports, records minutes and directives, then marks it presented. The
// committee votes in Request → Report Approvals. No outcome rule yet.

const NAV_ITEMS = [...PRESENTATION_SECTIONS, { id: 'presentation-submit', label: 'Mark as Presented' }];

export function PresentationView() {
  const { signUpData, application } = useRegistration();
  const {
    review,
    setApplicationProfile,
    setPresentation,
    setPresentationAttendee,
    addPresentationAttendee,
    removePresentationAttendee,
    markPresented,
    fillPresentationSample,
    clearPresentationSample,
  } = useAdmin();
  const { showToast, toastElement } = useAdminToast();
  const draft = review.presentation;
  const committee = review.creditApproval.approvalAuthority;
  const status = presentationStatus(draft, creditApprovalStatus(review.creditApproval));
  const officer = application?.assignedOfficer ?? null;
  // By the Presentation the Application Profile must be 100% (2026-11-26).
  const profileStatus = useApplicationProfileStatus();
  const profileComplete = profileStatus.missing.length === 0;
  // Fill with Sample Data also completes the Application Profile (its own sample), so it reads 100%.
  const fillSample = () => {
    if (!profileComplete) {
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
    }
    fillPresentationSample(officer);
  };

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
                onClick: draft.sampleData ? clearPresentationSample : fillSample,
              },
            ],
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [status, draft.sampleData, clearPresentationSample, fillPresentationSample, officer, profileComplete]
    )
  );

  if (!signUpData) return null;

  const applicantId = encodeURIComponent(signUpData.email);
  const appraisalReportId = review.appraisal.reportBundles[0]?.id ?? null;
  const { approved, present } = approvedCount(draft, committee);
  const missing = [...missingToPresent(draft, committee), ...(profileComplete ? [] : ['Application Profile (100%)'])];
  const editable = status !== 'not-ready';
  const statusCopy = PRESENTATION_STATUS_COPY[status];

  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      {toastElement}
      <ApplicationReviewHeader step={status === 'preparing' ? 'Presentation' : statusCopy.label} reviewStep="presentation" hideApplicationCard />
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {/* No notice before the Credit Approval is approved (removed 2026-11-26) — the page is just read-only. */}
        <ApplicationDetailsCard
          collapsible
          officerNotesProcess="Presentation"
          profileStage="presentation"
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
                Present the reports to the committee, record the minutes and directives, then mark it as presented. The
                committee votes in Request → Report Approvals.
              </Typography>
              <Stack spacing={2.5}>
                <Stack spacing={1.25} id="presentation-status" sx={{ scrollMarginTop: 96 }}>
                  <AdminNumberedSectionHeader title="Status" action={<StatusBadge tone={statusCopy.tone} label={statusCopy.label} />} />
                  <FieldTable>
                    <FieldTableRow pairs={[['Required Committee', committeeLabel(committee)], ['Approved', committee ? `${approved} of ${present} present` : '—']]} />
                    <FieldTableRow
                      pairs={[
                        ['Presented On', draft.presentedAt ? formatAdminDate(draft.presentedAt, { time: true }) : '—'],
                        ['Presented By', officer ?? '—'],
                      ]}
                    />
                  </FieldTable>
                </Stack>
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

            <Box id="presentation-submit" sx={{ scrollMarginTop: 96 }}>
              <AdminDecisionCard
                title="Mark as Presented"
                subtitle="Opens the committee vote in Request → Report Approvals. Needs the Application Profile at 100%, the presentation file, the minutes and a present attendee in the required committee."
                primary={
                  status === 'preparing'
                    ? {
                        label: 'Mark as Presented',
                        tone: 'primary',
                        icon: 'solar:presentation-graph-bold-duotone',
                        onClick: () => {
                          markPresented();
                          showToast('Marked as presented');
                        },
                        disabled: missing.length > 0,
                      }
                    : undefined
                }
                resolved={
                  draft.presentedAt
                    ? {
                        tone: 'info',
                        icon: 'solar:presentation-graph-bold-duotone',
                        message: `Presented on ${formatAdminDate(draft.presentedAt, { time: true })} — ${approved} of ${present} present attendees approved so far.`,
                      }
                    : undefined
                }
              />
            </Box>
          </Stack>
        </Stack>
      </Stack>
    </Container>
  );
}
