'use client';

import { useRef, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { useRouter } from 'src/routes/hooks';
import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin, APPRAISER_ROSTER, getBundleUploadedAt, getBundleCollateralType } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  StatusBadge,
  outlinedNavyButtonSx,
  type SemanticTone,
  adminTypographySx,
  adminPageSx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  AdminTableCard,
  AdminTypePill,
  APPROVAL_STATUS_COPY,
} from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';
import { getAppraisalNumber } from 'src/utils/get-appraisal-number';

import { APPRAISAL_DOC_META } from './requirement-checklist-docs';
import { SAMPLE_APPLICATION } from './sample-application';
import { buildSampleCallReportFields } from './call-report/sample-call-report';
import { FINANCIAL_REPORT_PARTS } from './financial-report-approvals';
import {
  buildSampleAppraisalReport,
  buildSampleChattelReport,
  buildSampleMachineriesReport,
} from './appraisal/sample-appraisal-report';

import type { CallReportApprovalStatus, HeadApprovalStatus } from 'src/auth/admin-context';
import type { CreditScoringApprovalStatus } from './credit-scoring/credit-scoring-types';

// ----------------------------------------------------------------------
// Merged "Report Approvals" list — replaces the two former separate list
// pages call-report-approval-view.tsx and appraisal-approver-view.tsx
// (both deleted). One nav entry ("Report Approvals," replacing the old
// "Call Report - Report Approval" / "Appraisal - Report Approval" pair —
// see config-nav-admin.tsx), one table, up to two rows (one per report
// type).
//
// Unlike the Fee Approvals merge (fee-approvals-view.tsx), the two rows
// here are NOT symmetric:
//
// - The Call Report row always renders whenever a live application
//   exists (`hasApplication`), regardless of status — same convention
//   every other list page here uses. Only its StatusBadge varies.
// - The Appraisal row is genuinely conditional: it only renders once
//   every pledged property's report has actually been submitted
//   (`reportSubmitted`) AND `headApprovalStatus === 'pending'` — this is
//   NOT a status-gating anti-pattern (unlike the old CI/Appraisal Fee
//   list pages' removed status gates), it's a real completeness gate:
//   there is nothing for the Head Approver to review until every report
//   exists. This is preserved unchanged from appraisal-approver-view.tsx.
//
// Both former screens' auto-seed-on-hydrate effects are preserved
// verbatim (not merged into one generic effect — the seeding rules are
// genuinely different), just running together in this one component.
// `loadSample` only needs to fire once if `!hasApplication` — guarded by
// the same `didSeedApplication` ref the Call Report effect used.
//
// See docs/165-request-report-approvals.md.
// ----------------------------------------------------------------------

const CALL_REPORT_ROW_STATUS_COPY: Record<CallReportApprovalStatus, { label: string; tone: SemanticTone }> = {
  'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
  'pending-approval': { label: 'For Approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
};

// Every approval type is always listed for the live application; only the
// status changes. 'not-submitted' covers an Appraisal whose reports aren't
// all in yet (there is no stored status for that stage).
const APPRAISAL_ROW_STATUS_COPY: Record<'not-submitted' | HeadApprovalStatus, { label: string; tone: SemanticTone }> = {
  'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
  pending: { label: 'For Approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  declined: { label: 'Declined', tone: 'error' },
};

const CREDIT_SCORING_ROW_STATUS_COPY: Record<CreditScoringApprovalStatus, { label: string; tone: SemanticTone }> = {
  'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
  'pending-approval': { label: 'For Approval', tone: 'warning' },
};

export function ReportApprovalsView() {
  const router = useRouter();
  const { signUpData, application, hydrated, loadSample } = useRegistration();
  const {
    review,
    setCallReport,
    createAppraisalReportBundle,
    setAppraisalBundleReport,
    setAppraisalBundleChattelReport,
    setAppraisalBundleMachineriesReport,
    submitAppraisalBundleFeeForApproval,
  } = useAdmin();
  const { callReportApprovalStatus, callReportSubmittedAt } = review.callReport;
  const isCallReportEmpty =
    !review.callReport.interactionType &&
    !review.callReport.identityStatus &&
    !review.callReport.callDisposition;
  const { appraisalGroups, appraisalNotApplicable } = review.requirementChecklist;
  const { headApprovalStatus, reportBundles, paymentReceivedAt } = review.appraisal;
  // Credit Scoring scorecards submitted for approval
  // (credit-scoring-view.tsx's "Set for Approval").
  const { approvalStatus: creditScoringApprovalStatus, submittedSnapshot } = review.creditScoring;

  const hasApplication = !!signUpData && !!application.personalInfo;

  // Call Report's auto-seed rule: FIELDS ONLY. Load the sample application
  // once if there's no live application yet; then, if the Call Report is
  // still empty and not submitted, fill its fields — but leave it
  // 'not-submitted' (same convention as call-report-view.tsx's sample
  // fill). Submitting for approval is the officer's own click on the Call
  // Report page; this list never submits (or re-submits) on their behalf.
  const didSeedApplication = useRef(false);
  useEffect(() => {
    if (!hydrated) return;
    if (!hasApplication) {
      if (didSeedApplication.current) return;
      didSeedApplication.current = true;
      loadSample(SAMPLE_APPLICATION);
      return;
    }
    if (callReportApprovalStatus !== 'not-submitted') return;
    // Never overwrite a declined-but-untouched report.
    if (review.callReport.decisionReason) return;
    if (!isCallReportEmpty) return;
    setCallReport({
      ...buildSampleCallReportFields({
        firstName: signUpData?.firstName ?? '',
        assignedOfficer: application.assignedOfficer,
        desiredLoanAmount: application.financialInfo?.desiredLoanAmount,
        loanTermMonths: application.financialInfo?.loanTermMonths,
      }),
      callReportApprovalStatus: 'not-submitted',
      callReportSubmittedAt: null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, hasApplication, callReportApprovalStatus, isCallReportEmpty]);

  // Appraisal Head Approval's auto-seed rule: FIELDS ONLY. Seed one sample
  // bundle with its fee proposal filled in, submit that fee for approval
  // (a request, not a decision — Approve/Decline stays a real click on the
  // Appraisal Fee Approval page), and fill a sample report only once the
  // bundle's fee is genuinely settled (approved by a real click AND the
  // client-advisory payment marked received by a real click) or no fee is
  // needed. Never approves a fee, never re-submits a declined fee, and
  // never fakes the client-advisory / payment timestamps.
  const hasBundleNeedingFeeSubmit = reportBundles.some(
    (bundle) => bundle.feeNeeded === 'yes' && bundle.feeApprovalStatus === 'not-submitted'
  );
  const isPaymentReceived = !!paymentReceivedAt;
  const hasBundleSettledForReport = reportBundles.some(
    (bundle) =>
      !getBundleUploadedAt(bundle) &&
      (bundle.feeNeeded !== 'yes' || (bundle.feeApprovalStatus === 'approved' && isPaymentReceived))
  );
  const hasBundleNeedingReport = reportBundles.some((bundle) => !getBundleUploadedAt(bundle));
  useEffect(() => {
    if (!hydrated) return;
    if (!hasApplication) return;
    if (reportBundles.length === 0) {
      const eligibleGroups = appraisalGroups.filter(
        (group) =>
          group.reportId === null &&
          APPRAISAL_DOC_META.every((meta) => group.documents.find((doc) => doc.key === meta.key)?.status === 'verified')
      );
      // One bundle per collateral kind — a bundle can only ever cover ONE
      // kind (Real Estate, Chattel, or Machineries), same rule the
      // Collateral table's own "Assign Appraiser" modal enforces. Lumping
      // every eligible group together regardless of kind would create a
      // single bundle spanning multiple kinds, which nothing downstream
      // (report forms, previews) is built to handle.
      (['real-estate', 'chattel', 'machineries'] as const).forEach((kind) => {
        const groupIds = eligibleGroups.filter((group) => group.collateralType === kind).map((group) => group.id);
        if (groupIds.length > 0) {
          createAppraisalReportBundle(groupIds, 'inhouse', APPRAISER_ROSTER[0], null, {
            feeNeeded: 'yes',
            feeAmount: '5000',
            feeDescription: 'Site visit + valuation fee',
            feeRemarks: '',
          });
        }
      });
      return;
    }
    // The bundle now exists (created on the previous render's branch
    // above). Submit its fee for approval if it hasn't been submitted yet —
    // only 'not-submitted', so a 'declined' fee (a real decision) is never
    // silently re-submitted. Approval itself is left to a real click.
    const bundleNeedingFeeSubmit = reportBundles.find(
      (bundle) => bundle.feeNeeded === 'yes' && bundle.feeApprovalStatus === 'not-submitted'
    );
    if (bundleNeedingFeeSubmit) {
      submitAppraisalBundleFeeForApproval(bundleNeedingFeeSubmit.id);
      return;
    }
    // Only fill a sample report for a bundle whose fee is genuinely settled
    // (same `feeSettled` gate the appraiser pages use) or that needs no fee.
    const bundleNeedingReport = reportBundles.find(
      (bundle) =>
        !getBundleUploadedAt(bundle) &&
        (bundle.feeNeeded !== 'yes' || (bundle.feeApprovalStatus === 'approved' && isPaymentReceived))
    );
    if (bundleNeedingReport && signUpData) {
      const bundleTctNumbers = appraisalGroups
        .filter((group) => bundleNeedingReport.tctGroupIds.includes(group.id))
        .map((group) => group.tctNumber);
      const applicantNameForReport = `${signUpData.firstName} ${signUpData.lastName}`;
      // Exactly one kind's sample report per bundle. External appraisers
      // upload a file on ANY kind (stored on realEstateReport — see
      // appraiser-assignment-card.tsx's external dropzone), so they always
      // get the Real Estate builder's sample-file shape.
      const bundleCollateralType = getBundleCollateralType(bundleNeedingReport, appraisalGroups);
      if (bundleNeedingReport.appraiserType === 'inhouse' && bundleCollateralType === 'chattel') {
        setAppraisalBundleChattelReport(
          bundleNeedingReport.id,
          buildSampleChattelReport(bundleNeedingReport, bundleTctNumbers, applicantNameForReport, true)
        );
      } else if (bundleNeedingReport.appraiserType === 'inhouse' && bundleCollateralType === 'machineries') {
        setAppraisalBundleMachineriesReport(
          bundleNeedingReport.id,
          buildSampleMachineriesReport(bundleNeedingReport, bundleTctNumbers, applicantNameForReport, true)
        );
      } else {
        setAppraisalBundleReport(
          bundleNeedingReport.id,
          buildSampleAppraisalReport(bundleNeedingReport, bundleTctNumbers, applicantNameForReport, true)
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, hasApplication, reportBundles.length, hasBundleNeedingFeeSubmit, hasBundleSettledForReport, hasBundleNeedingReport]);

  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '';
  const appNo = signUpData ? getLoanNumber(signUpData.email) : '';

  const callReportRowStatusCopy = CALL_REPORT_ROW_STATUS_COPY[callReportApprovalStatus];
  const submittedOnLabel = callReportSubmittedAt ? new Date(callReportSubmittedAt).toLocaleDateString() : '—';

  const allGroupsAssigned = appraisalGroups.every((group) => group.reportId !== null);
  const allBundlesSubmitted = reportBundles.every((bundle) => !!getBundleUploadedAt(bundle));
  const reportSubmitted =
    appraisalNotApplicable || (allGroupsAssigned && reportBundles.length > 0 && allBundlesSubmitted);
  const appraisalRowStatusCopy = APPRAISAL_ROW_STATUS_COPY[reportSubmitted ? headApprovalStatus : 'not-submitted'];
  const creditScoringRowStatusCopy = CREDIT_SCORING_ROW_STATUS_COPY[creditScoringApprovalStatus];
  const creditScoringDetails = submittedSnapshot
    ? `Score ${submittedSnapshot.computed.totalScore.toFixed(2)} · ${submittedSnapshot.computed.finalAssessment.finalClassification.selected}`
    : '—';

  const appraiserName =
    reportBundles.map((bundle) => bundle.appraiserName).filter(Boolean).join(', ') || 'No appraiser assigned';
  const propertyCount = reportBundles.reduce((sum, bundle) => sum + bundle.tctGroupIds.length, 0);
  const firstBundle = reportBundles[0];
  const appraisalNumberDisplay = firstBundle
    ? `${getAppraisalNumber(firstBundle.tctGroupIds)}${reportBundles.length > 1 ? ` +${reportBundles.length - 1} more` : ''}`
    : '—';
  const appraisalDetails = reportBundles.length === 0 ? '—' : `${appraisalNumberDisplay} · ${propertyCount} ${propertyCount === 1 ? 'property' : 'properties'} · ${appraiserName}`;

  // Same "Requested By" source payment-detail-view.tsx and
  // fee-approvals-view.tsx already use (`application.assignedOfficer`) —
  // the officer who owns this application, not a separate per-report
  // submitter field.
  const requestedByDisplay = application.assignedOfficer ?? '—';

  return (
    <Container disableGutters maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <Stack spacing={3}>
        <Box sx={{ px: 1 }}>
          <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>
            Report Approvals
          </Typography>
          <Typography sx={{ fontSize: 14, color: '#667085', mt: 0.5 }}>
            Call Report, Appraisal Report, Credit Scoring, and Financial Report submissions from the officer, past and present.
          </Typography>
        </Box>

        {!signUpData ? (
          <Box sx={{ ...adminCardSx, p: { xs: 4, md: 6 }, textAlign: 'center' }}>
            <Iconify icon="solar:document-text-bold-duotone" width={48} sx={{ color: '#C7CCDA', mb: 2 }} />
            <Typography sx={adminTypographySx.cardTitle}>
              Nothing waiting on you yet
            </Typography>
            <Typography sx={{ fontSize: 14, color: '#8891A6', mb: 2.5 }}>
              There’s no live application in this session yet. Start one from the Application List.
            </Typography>
            <Button
              component={RouterLink}
              href={paths.admin.accountSolicitation}
              variant="outlined"
              sx={{ ...outlinedNavyButtonSx, px: 2.5 }}
            >
              Go to Application List
            </Button>
          </Box>
        ) : (
          <AdminTableCard>
                <TableHead>
                  <TableRow
                    sx={adminTableHeadRowSx}
                  >
                    <TableCell sx={{ width: '19%' }}>Applicant</TableCell>
                    <TableCell sx={{ width: '12%' }}>Type</TableCell>
                    <TableCell sx={{ width: '26%' }}>Details</TableCell>
                    <TableCell sx={{ width: '14%' }}>Requested By</TableCell>
                    <TableCell sx={{ width: '13%' }}>Submitted On</TableCell>
                    <TableCell sx={{ width: '16%' }}>Status</TableCell>
                    <TableCell sx={{ width: 44 }} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow
                    hover
                    onClick={() => router.push(paths.admin.reportApprovalsDetail('call-report'))}
                    sx={adminTableBodyRowSx({ clickable: true })}
                  >
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>
                        {applicantName}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                    </TableCell>
                    <TableCell>
                      <AdminTypePill label="Call Report" tone="info" />
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }}>—</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={requestedByDisplay}>
                        {requestedByDisplay}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }}>{submittedOnLabel}</Typography>
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={callReportRowStatusCopy.tone} label={callReportRowStatusCopy.label} />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" sx={{ color: '#8891A6' }}>
                        <Iconify icon="eva:arrow-ios-forward-fill" width={18} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                  <TableRow
                    hover
                    onClick={() => router.push(paths.admin.reportApprovalsDetail('appraisal'))}
                    sx={adminTableBodyRowSx({ clickable: true })}
                  >
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>
                        {applicantName}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                    </TableCell>
                    <TableCell>
                      <AdminTypePill label="Appraisal Report" tone="warning" />
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={appraisalDetails}>
                        {appraisalDetails}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={requestedByDisplay}>
                        {requestedByDisplay}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }}>—</Typography>
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={appraisalRowStatusCopy.tone} label={appraisalRowStatusCopy.label} />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" sx={{ color: '#8891A6' }}>
                        <Iconify icon="eva:arrow-ios-forward-fill" width={18} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                  <TableRow
                    hover
                    onClick={() => router.push(paths.admin.reportApprovalsDetail('credit-scoring'))}
                    sx={adminTableBodyRowSx({ clickable: true })}
                  >
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>
                        {applicantName}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                    </TableCell>
                    <TableCell>
                      <AdminTypePill label="Credit Scoring" tone="success" />
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={creditScoringDetails}>
                        {creditScoringDetails}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={requestedByDisplay}>
                        {requestedByDisplay}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }}>
                        {submittedSnapshot ? new Date(submittedSnapshot.submittedAt).toLocaleDateString() : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={creditScoringRowStatusCopy.tone} label={creditScoringRowStatusCopy.label} />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" sx={{ color: '#8891A6' }}>
                        <Iconify icon="eva:arrow-ios-forward-fill" width={18} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                  {/* Financial Evaluation's reports, one approval each (always listed). */}
                  {FINANCIAL_REPORT_PARTS.map((part) => {
                    const approval = review.financialReportApprovals[part.key];
                    const statusCopy = APPROVAL_STATUS_COPY[approval.status];
                    return (
                      <TableRow
                        key={part.key}
                        hover
                        onClick={() => router.push(paths.admin.reportApprovalsDetail('financial-report', part.key))}
                        sx={adminTableBodyRowSx({ clickable: true })}
                      >
                        <TableCell>
                          <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>
                            {applicantName}
                          </Typography>
                          <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                        </TableCell>
                        <TableCell>
                          <AdminTypePill label="Financial Report" tone="info" />
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={part.label}>
                            {part.label}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={requestedByDisplay}>
                            {requestedByDisplay}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ fontSize: 13.5, color: '#5A6273' }}>
                            {approval.submittedAt ? new Date(approval.submittedAt).toLocaleDateString() : '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <StatusBadge tone={statusCopy.tone} label={statusCopy.label} />
                        </TableCell>
                        <TableCell>
                          <IconButton size="small" sx={{ color: '#8891A6' }}>
                            <Iconify icon="eva:arrow-ios-forward-fill" width={18} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </AdminTableCard>
        )}
      </Stack>
    </Container>
  );
}
