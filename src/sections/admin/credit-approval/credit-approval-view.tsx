'use client';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import {
  AdminNotice,
  AdminPreviewCard,
  adminPageSx,
  adminCardSx,
  adminTypographySx,
  AdminSectionNav,
  AdminDecisionCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { buildCreditApprovalReport } from './credit-approval-report';
import { collectCreditApprovalSource } from './credit-approval-source';
import { withSampleValues } from './sample-credit-approval';
import { CREDIT_APPROVAL_STATUS_COPY } from './credit-approval-options';
import { CREDIT_APPROVAL_SECTIONS, CreditApprovalReportContent, creditApprovalReportLinks } from './credit-approval-report-content';
import { CreditApprovalPreviewDialog } from './credit-approval-preview-dialog';
import { creditApprovalStatus, isCreditApprovalLocked } from './credit-approval-state';

// Credit Approval process page (docs/175-credit-approval.md): the same
// layout as the other process pages — Application Details, then the
// Sections nav beside the report card and Preview & Submit. The decision is made in Report Approvals.

const NAV_ITEMS = [...CREDIT_APPROVAL_SECTIONS, { id: 'credit-approval-submit', label: 'Preview & Submit' }];

function formatDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleString() : '—';
}

export function CreditApprovalView() {
  const { signUpData, application } = useRegistration();
  const { review, setCreditApproval, submitCreditApproval, fillCreditApprovalSample, clearCreditApprovalSample } =
    useAdmin();
  const [previewOpen, setPreviewOpen] = useState(false);
  const draft = review.creditApproval;
  const status = creditApprovalStatus(draft);
  const locked = isCreditApprovalLocked(draft);
  const sampleFilled = draft.sampleData || draft.aoJustification !== '';

  // Sample data picks the application's real estate collaterals (the sample
  // description is a house and lot), else all of them, for Collateral Offered.
  const sampleCollaterals = signUpData ? collectCreditApprovalSource(signUpData, application, review).collaterals : [];
  const realEstate = sampleCollaterals.filter((item) => item.type === 'Real Estate');
  const collateralKey = (realEstate.length ? realEstate : sampleCollaterals).map((item) => item.id).join('|');

  // Removing a submitted report also withdraws it from review, so it asks first.
  const removeSample = () => {
    if (draft.submittedAt && !window.confirm('Remove the sample data? This also withdraws the submitted report.')) return;
    clearCreditApprovalSample();
  };

  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'credit-approval-sample',
          label: sampleFilled || locked ? 'Remove Sample Data' : 'Fill with Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick:
            sampleFilled || locked
              ? removeSample
              : () => fillCreditApprovalSample(application?.loanType, collateralKey ? collateralKey.split('|') : []),
        },
      ],
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [clearCreditApprovalSample, fillCreditApprovalSample, locked, sampleFilled, draft.submittedAt, application?.loanType, collateralKey]
    )
  );

  if (!signUpData) return null;

  // Live while open; the frozen submission once submitted.
  const liveSource = collectCreditApprovalSource(signUpData, application, review);
  const live = withSampleValues(
    draft.sampleData,
    { source: liveSource, report: buildCreditApprovalReport(liveSource) },
    draft.facilityEdits.Facility
  );
  const { source, report } = locked && draft.submittedSnapshot ? draft.submittedSnapshot : live;

  const missing = [
    !draft.aoJustification.trim() && 'Account Officer Justification',
    !draft.riskClassification && 'Risk Classification',
    !draft.approvalAuthority && 'Required Approval Authority',
  ].filter(Boolean);
  const revising = status === 'returned' || status === 'declined';

  let resolved: { tone: 'info' | 'success'; message: string; icon?: string } | undefined;
  if (status === 'for-review') {
    resolved = {
      tone: 'info',
      icon: 'solar:hourglass-bold-duotone',
      message: `Submitted for review on ${formatDate(draft.submittedAt)} — awaiting the decision in Report Approvals.`,
    };
  } else if (status === 'approved' || status === 'approved-with-conditions') {
    resolved = {
      tone: 'success',
      message: `${CREDIT_APPROVAL_STATUS_COPY[status].label} by ${draft.decidedBy ?? '—'} on ${formatDate(draft.decidedAt)}${draft.decisionRemarks ? `: ${draft.decisionRemarks}` : ''}.`,
    };
  }

  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <ApplicationReviewHeader
        step={status === 'not-submitted' ? 'Credit Approval' : CREDIT_APPROVAL_STATUS_COPY[status].label}
        reviewStep="creditApproval"
        hideApplicationCard
      />
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {revising && (
          <AdminNotice tone={status === 'declined' ? 'error' : 'warning'} title={CREDIT_APPROVAL_STATUS_COPY[status].label}>
            {draft.decisionRemarks} — revise the report and submit it for review again.
          </AdminNotice>
        )}

        <ApplicationDetailsCard
          collapsible
          officerNotesProcess="Credit Approval"
          profileStage="creditApproval"
          reports={creditApprovalReportLinks(encodeURIComponent(signUpData.email), source.appraisalReportId ?? null)}
        />

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box
            sx={{ width: { xs: 1, md: 240 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}
          >
            <AdminSectionNav items={NAV_ITEMS} />
          </Box>
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            <Box sx={adminCardSx}>
              <Typography sx={adminTypographySx.cardTitle}>Credit Approval Report</Typography>
              <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2.5 }}>
                {locked
                  ? 'The report as submitted for review.'
                  : 'Filled in from the earlier steps. Complete the remaining fields; your changes are saved automatically.'}
              </Typography>
              <CreditApprovalReportContent
                source={source}
                report={report}
                draft={draft}
                applicantId={encodeURIComponent(signUpData.email)}
                assignedOfficer={application.assignedOfficer}
                editable={!locked}
                anchors
                onChange={setCreditApproval}
              />
            </Box>

            <Stack id="credit-approval-submit" spacing={ADMIN_CARD_STACK_SPACING} sx={{ scrollMarginTop: 96 }}>
              <AdminPreviewCard
                text="View the full formatted Credit Approval report generated from everything above."
                buttonLabel="Preview Credit Approval"
                onClick={() => setPreviewOpen(true)}
              />

              <AdminDecisionCard
                title="Submit for Review"
                subtitle="The report is reviewed and decided in Request → Report Approvals."
                notice={
                  !locked && missing.length > 0 ? (
                    <AdminNotice tone="warning" title="Complete before submitting">
                      {missing.join(', ')}
                    </AdminNotice>
                  ) : undefined
                }
                primary={
                  locked
                    ? undefined
                    : {
                        label: revising ? 'Resubmit for Review' : 'Submit for Review',
                        tone: 'primary',
                        icon: 'solar:upload-bold',
                        onClick: () => submitCreditApproval(live),
                        disabled: missing.length > 0,
                      }
                }
                resolved={resolved}
              />
            </Stack>
          </Stack>
        </Stack>
      </Stack>

      <CreditApprovalPreviewDialog open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </Container>
  );
}
