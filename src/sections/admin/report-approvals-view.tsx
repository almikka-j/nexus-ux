'use client';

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

import { useAdmin, getBundleUploadedAt } from 'src/auth/admin-context';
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

import { useReportApprovalSamples } from './report-approval-samples';
import { FINANCIAL_REPORT_PARTS } from './financial-report-approvals';
import { creditApprovalStatus } from './credit-approval/credit-approval-state';
import { withFacilityEdits } from './credit-approval/credit-approval-report';
import { CREDIT_APPROVAL_STATUS_COPY } from './credit-approval/credit-approval-options';
import { committeeLabel, PRESENTATION_RESULT_COPY, PRESENTATION_STATUS_COPY } from './presentation/presentation-options';
import { approvedCount, presentationStatus } from './presentation/presentation-state';
import { useAmortizationSource } from './amortization-schedule/amortization-source';
import { LOAN_PROCESSING_APPROVAL_COPY } from './loan-processing/loan-processing-approval';
import { memoCount, memorandumStatus, MEMORANDUM_STATUS_COPY } from './reviews-approval/reviews-approval-state';

import type { CallReportApprovalStatus, HeadApprovalStatus } from 'src/auth/admin-context';

// ----------------------------------------------------------------------
// Merged "Report Approvals" list — replaces the two former separate list
// pages call-report-approval-view.tsx and appraisal-approver-view.tsx
// (both deleted). One nav entry ("Report Approvals," replacing the old
// "Call Report - Report Approval" / "Appraisal - Report Approval" pair —
// see config-nav-admin.tsx), one table, up to two rows (one per report
// type).
//
// Every approval type is always listed for the live application (Call
// Report, Appraisal Report, Credit Scoring, and one row per Financial
// Report); only the status badge varies. Sample data comes from
// useReportApprovalSamples() — every request opens filled in and waiting
// on a decision (report-approval-samples.ts).
//
// See docs/165-request-report-approvals.md.
// ----------------------------------------------------------------------

const CALL_REPORT_ROW_STATUS_COPY: Record<CallReportApprovalStatus, { label: string; tone: SemanticTone }> = {
  'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
  'pending-approval': { label: 'For Approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  'for-revision': { label: 'For Revision', tone: 'warning' },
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

export function ReportApprovalsView() {
  const router = useRouter();
  const { signUpData, application } = useRegistration();
  const { review } = useAdmin();
  const { inputs: amortizationInputs } = useAmortizationSource();
  const { callReportApprovalStatus, callReportSubmittedAt } = review.callReport;
  const { appraisalGroups, appraisalNotApplicable } = review.requirementChecklist;
  const { headApprovalStatus, reportBundles } = review.appraisal;
  // Credit Scoring scorecards submitted for approval
  // (credit-scoring-view.tsx's "Set for Approval").
  const { approvalStatus: creditScoringApprovalStatus, submittedSnapshot } = review.creditScoring;


  // Every approval request opens filled in and waiting on a decision.
  useReportApprovalSamples();

  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '';
  const appNo = signUpData ? getLoanNumber(signUpData.email) : '';

  const callReportRowStatusCopy = CALL_REPORT_ROW_STATUS_COPY[callReportApprovalStatus];
  const submittedOnLabel = callReportSubmittedAt ? new Date(callReportSubmittedAt).toLocaleDateString() : '—';

  const allGroupsAssigned = appraisalGroups.every((group) => group.reportId !== null);
  const allBundlesSubmitted = reportBundles.every((bundle) => !!getBundleUploadedAt(bundle));
  const reportSubmitted =
    appraisalNotApplicable || (allGroupsAssigned && reportBundles.length > 0 && allBundlesSubmitted);
  const appraisalRowStatusCopy = APPRAISAL_ROW_STATUS_COPY[reportSubmitted ? headApprovalStatus : 'not-submitted'];
  // Credit Scoring shares the four approval stages (Not Submitted → Approved / Declined).
  const creditScoringRowStatusCopy = APPROVAL_STATUS_COPY[creditScoringApprovalStatus];
  // Loan Processing's documents (2026-12-14) — Check → Approve.
  const slipDraft = review.loanAvailment;
  const amortizationDraft = review.amortization;
  const loanProcessingRows = [
    {
      kind: 'processing-slip' as const,
      label: 'Processing Slip',
      details: [slipDraft.computationType, slipDraft.loanableAmount && `₱${Number(slipDraft.loanableAmount).toLocaleString('en-US')}`].filter(Boolean).join(' · ') || '—',
      requestedBy: slipDraft.preparedBy || '—',
      submittedAt: slipDraft.submittedAt,
      status: LOAN_PROCESSING_APPROVAL_COPY[slipDraft.approval.status],
    },
    {
      kind: 'amortization-schedule' as const,
      label: 'Amortization Schedule',
      details: amortizationInputs.numberOfAmortization ? `${amortizationInputs.computationType || '—'} · ${amortizationInputs.numberOfAmortization} payments` : '—',
      requestedBy: amortizationDraft.preparedBy || '—',
      submittedAt: amortizationDraft.submittedAt,
      status: LOAN_PROCESSING_APPROVAL_COPY[amortizationDraft.approval.status],
    },
  ];

  // Presentation (presentation-view.tsx): the committee votes once it is presented.
  const presentation = review.presentation;
  const presentationCommittee = review.creditApproval.approvalAuthority;
  const presentationRowStatus = presentationStatus(presentation, creditApprovalStatus(review.creditApproval));
  const presentationCount = approvedCount(presentation);
  const presentationDetails = presentationCommittee.length
    ? `${presentationCommittee.map(committeeLabel).join(', ')} · Approved ${presentationCount.approved}/${presentationCount.present}`
    : '—';
  // Before the Credit Approval is approved it reads "Not ready" (For Approval once it is).
  // Memorandum Approval (2026-12-10): the committees' vote — the row opens the voting page; the
  // admin's result and decision are in the Memorandum Approval nav item. Not ready until endorsed.
  const memorandum = review.reviewsApproval.memorandum;
  const memoStatus = memorandumStatus(memorandum);
  const memoTally = memoCount(memorandum);
  const memoDetails = memoStatus === 'draft' ? 'Not endorsed yet' : `${memorandum.subject || 'Memorandum'} · Approved ${memoTally.approved}/${memoTally.total}`;
  const memoRowCopy = memoStatus === 'draft' ? { label: 'Not ready', tone: 'neutral' as const } : MEMORANDUM_STATUS_COPY[memoStatus];
  // Not ready until the presenter sets the attendees and Proceeds (2026-12-10); then the result once recorded.
  const presentationRowCopy =
    presentationRowStatus === 'for-approval' && presentation.sentToVoteAt
      ? presentation.decision
        ? PRESENTATION_RESULT_COPY[presentation.decision]
        : PRESENTATION_STATUS_COPY['for-approval']
      : { label: 'Not ready', tone: 'neutral' as const };

  // Credit Approval reports submitted for review (credit-approval-view.tsx).
  const creditApproval = review.creditApproval;
  const creditApprovalRowStatusCopy = CREDIT_APPROVAL_STATUS_COPY[creditApprovalStatus(creditApproval)];
  const creditApprovalDetails = creditApproval.submittedSnapshot
    ? (({ loanAmount, term }) => `${loanAmount} · ${term}`)(
        withFacilityEdits(creditApproval.submittedSnapshot.report, creditApproval.facilityEdits).recommendation
      )
    : '—';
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
          <Typography sx={{ fontSize: 14, color: '#5A6273', mt: 0.5 }}>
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
                  <TableRow
                    hover
                    onClick={() => router.push(paths.admin.reportApprovalsDetail('credit-approval'))}
                    sx={adminTableBodyRowSx({ clickable: true })}
                  >
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>
                        {applicantName}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                    </TableCell>
                    <TableCell>
                      <AdminTypePill label="Credit Approval" tone="success" />
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={creditApprovalDetails}>
                        {creditApprovalDetails}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={requestedByDisplay}>
                        {requestedByDisplay}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }}>
                        {creditApproval.submittedAt ? new Date(creditApproval.submittedAt).toLocaleDateString() : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={creditApprovalRowStatusCopy.tone} label={creditApprovalRowStatusCopy.label} />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" sx={{ color: '#8891A6' }}>
                        <Iconify icon="eva:arrow-ios-forward-fill" width={18} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                  <TableRow
                    hover
                    onClick={() => router.push(paths.admin.reportApprovalsDetail('presentation'))}
                    sx={adminTableBodyRowSx({ clickable: true })}
                  >
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>
                        {applicantName}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                    </TableCell>
                    <TableCell>
                      <AdminTypePill label="Presentation" tone="info" />
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={presentationDetails}>
                        {presentationDetails}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={requestedByDisplay}>
                        {requestedByDisplay}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }}>
                        {presentationRowStatus === 'for-approval' && review.creditApproval.decidedAt ? new Date(review.creditApproval.decidedAt).toLocaleDateString() : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={presentationRowCopy.tone} label={presentationRowCopy.label} />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" sx={{ color: '#8891A6' }}>
                        <Iconify icon="eva:arrow-ios-forward-fill" width={18} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                  <TableRow
                    hover
                    onClick={() => router.push(paths.admin.reportApprovalsDetail('memorandum'))}
                    sx={adminTableBodyRowSx({ clickable: true })}
                  >
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>
                        {applicantName}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                    </TableCell>
                    <TableCell>
                      <AdminTypePill label="Memorandum Approval" tone="info" />
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={memoDetails}>
                        {memoDetails}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={requestedByDisplay}>
                        {requestedByDisplay}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }}>
                        {memorandum.submittedAt ? new Date(memorandum.submittedAt).toLocaleDateString() : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={memoRowCopy.tone} label={memoRowCopy.label} />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" sx={{ color: '#8891A6' }}>
                        <Iconify icon="eva:arrow-ios-forward-fill" width={18} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                  {/* Loan Processing (2026-12-14): the Processing Slip and the Amortization Schedule —
                      Check → Approve, always listed (docs/260-loan-availment.md § Check and Approve). */}
                  {loanProcessingRows.map((row) => (
                    <TableRow
                      key={row.kind}
                      hover
                      onClick={() => router.push(paths.admin.reportApprovalsDetail(row.kind))}
                      sx={adminTableBodyRowSx({ clickable: true })}
                    >
                      <TableCell>
                        <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>
                          {applicantName}
                        </Typography>
                        <Typography sx={{ fontSize: 12, color: '#8891A6' }}>App No. {appNo}</Typography>
                      </TableCell>
                      <TableCell>
                        <AdminTypePill label={row.label} tone="info" />
                      </TableCell>
                      <TableCell>
                        <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={row.details}>
                          {row.details}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={row.requestedBy}>
                          {row.requestedBy}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography sx={{ fontSize: 13.5, color: '#5A6273' }}>
                          {row.submittedAt ? new Date(row.submittedAt).toLocaleDateString() : '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <StatusBadge tone={row.status.tone} label={row.status.label} />
                      </TableCell>
                      <TableCell>
                        <IconButton size="small" sx={{ color: '#8891A6' }}>
                          <Iconify icon="eva:arrow-ios-forward-fill" width={18} />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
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
