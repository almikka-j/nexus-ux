'use client';

import { useRef, useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';

import { paths } from 'src/routes/paths';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { ConfirmDialog } from 'src/components/custom-dialog';
import { Iconify } from 'src/components/iconify';
import {
  AdminNotice,
  openAdminFile,
  adminPageSx,
  AdminPreviewCard,
  AdminDecisionCard,
  outlinedNavyButtonSx,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from './application-review-header';
import { ApplicationDetailsCard } from './application-details-card';
import { CallReportResultModal } from './call-report/call-report-result-modal';
import { InteractionRecordCard } from './call-report/interaction-record-card';
import { ApplicationValidationCard } from './call-report/application-validation-card';
import { AmlKycCard } from './call-report/aml-kyc-card';
import { CustomerUnderstandingCard } from './call-report/customer-understanding-card';
import { ProposedLoanPackageCard } from './call-report/proposed-loan-package-card';
import { RiskDispositionCard } from './call-report/risk-disposition-card';
import { SystemValidationCard } from './call-report/system-validation-card';
import { EndorsementDeclarationDialog } from './call-report/endorsement-declaration-card';
import { CallReportSectionNav } from './call-report/call-report-section-nav';
import { SALES_REJECT_REASONS, buildDecisionReason } from './call-report/call-report-decline';
import { buildSampleCallReportFields } from './call-report/sample-call-report';
import {
  isSampleDecision,
  SAMPLE_REJECT_REASON,
  buildSampleReconsideration,
} from './call-report/sample-reconsideration';

// ----------------------------------------------------------------------

export function CallReportView() {
  const router = useRouter();
  const { signUpData, application } = useRegistration();
  const { review, hydrated, adminUser, setCallReport, setCreditChecking, setDecisionHistory } = useAdmin();
  const [callReportResultModalOpen, setCallReportResultModalOpen] = useState(false);
  const [disapproveDialogOpen, setDisapproveDialogOpen] = useState(false);
  const [declarationOpen, setDeclarationOpen] = useState(false);
  const [reasonCategory, setReasonCategory] = useState('');
  const [reasonRemarks, setReasonRemarks] = useState('');

  const { callReport } = review;

  // Came back from a Failed Initial Credit Checking via Reconsideration.
  // Older reconsiderations (before the decision history) only set
  // review.reconsideration — they count too.
  const reconsideredEntry = [...review.decisionHistory].reverse().find((entry) => entry.kind === 'reconsideration');
  const reconsidered =
    reconsideredEntry ??
    (review.reconsideration.decision === 'approved'
      ? { by: '', at: '', remarks: review.reconsideration.notes, files: [] }
      : undefined);
  // "{reason} — {remarks}" from the Sales Reject dialog.
  const rejectText = review.creditChecking.decisionReason || review.callReport.decisionReason || '';
  const splitAt = rejectText.indexOf(' — ');
  const failedReason =
    splitAt < 0
      ? { reason: rejectText, remarks: '' }
      : { reason: rejectText.slice(0, splitAt), remarks: rejectText.slice(splitAt + 3) };

  const canProceed = !!callReport.interactionType && !!callReport.identityStatus && !!callReport.callDisposition;

  const handleSubmitForApproval = () => {
    if (!signUpData) return;
    setCallReport({
      callReportApprovalStatus: 'pending-approval',
      callReportSubmittedAt: new Date().toISOString(),
    });
  };

  const handleContinueToRequirementChecklist = () => {
    if (!signUpData) return;
    router.push(paths.admin.requirementChecklist(encodeURIComponent(signUpData.email)));
  };

  const closeReasonDialog = () => {
    setDisapproveDialogOpen(false);
    setReasonCategory('');
    setReasonRemarks('');
  };

  const confirmReasonDialog = () => {
    if (!signUpData || !reasonCategory) return;
    const decisionReason = buildDecisionReason(reasonCategory, reasonRemarks);
    setCallReport({ decisionReason });
    closeReasonDialog();
    router.push(paths.admin.reconsideration(encodeURIComponent(signUpData.email)));
  };

  const handleFillSampleData = () => {
    if (!signUpData) return;
    seedSampleReconsideration();
    // Sample-fill leaves the report NOT submitted — the officer/tester
    // still clicks "Submit for Approval" themselves to see the full
    // approval flow, matching this app's convention of sample data
    // filling fields, not skipping decision steps.
    setCallReport({
      ...buildSampleCallReportFields({
        firstName: signUpData.firstName,
        assignedOfficer: application.assignedOfficer,
        desiredLoanAmount: application.financialInfo?.desiredLoanAmount,
        loanTermMonths: application.financialInfo?.loanTermMonths,
      }),
      callReportApprovalStatus: 'not-submitted',
      callReportSubmittedAt: null,
      callReportApprovedAt: null,
      callReportApprovedBy: null,
    });
  };

  // Auto-fill on open: if this step is still blank when the page loads,
  // seed it with the same sample data the manual "Fill with Sample Data"
  // button fills — so testers/officers don't have to click it themselves
  // before exercising a later step. Fields only: callReportApprovalStatus
  // is deliberately left/reset to 'not-submitted' here too (never
  // 'pending-approval'), matching handleFillSampleData exactly — the
  // officer still clicks "Submit for Approval" themselves. The manual
  // button keeps working unchanged as a re-fill/reset option.
  // Sample Sales Reject + Reconsideration, so the Reconsidered note shows
  // without going through the flow — seeded once when none is recorded.
  const seedSampleReconsideration = () => {
    // A still-Failed application isn't reconsidered yet — nothing to seed.
    if (review.creditChecking.decision === 'rejected') return;
    const officer = adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : 'Credit Officer';
    setDecisionHistory((entries) =>
      entries.some((entry) => entry.kind === 'reconsideration')
        ? entries
        : [...entries.filter((entry) => !isSampleDecision(entry)), ...buildSampleReconsideration(officer)]
    );
    if (!review.creditChecking.decisionReason) setCreditChecking({ decisionReason: SAMPLE_REJECT_REASON });
  };
  const didSeedReconsiderationRef = useRef(false);
  useEffect(() => {
    if (!hydrated || didSeedReconsiderationRef.current || !signUpData) return;
    didSeedReconsiderationRef.current = true;
    if (!review.decisionHistory.some((entry) => entry.kind === 'reconsideration')) seedSampleReconsideration();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, signUpData?.email]);

  const didAutoFillRef = useRef(false);
  useEffect(() => {
    if (didAutoFillRef.current || !signUpData) return;
    if (canProceed) {
      didAutoFillRef.current = true;
      return;
    }
    didAutoFillRef.current = true;
    handleFillSampleData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signUpData?.email]);

  const handleClearSampleData = () => {
    setDecisionHistory((entries) => entries.filter((entry) => !isSampleDecision(entry)));
    if (review.creditChecking.decisionReason === SAMPLE_REJECT_REASON) setCreditChecking({ decisionReason: '' });
    setCallReport({
      interactionType: '',
      callVisitDate: '',
      callTime: '',
      interviewedPerson: '',
      relationshipToBorrower: '',
      identityStatus: '',
      identityBasis: [],
      identityBasisOther: '',
      validation: {
        identityAuthorizedRep: '',
        loanFacility: '',
        loanPurpose: '',
        primaryRepaymentSource: '',
        businessEmploymentInfo: '',
        existingLoansObligations: '',
        residenceBusinessAddress: '',
        collateralSecurityDeclaration: '',
        comakerGuarantee: '',
      },
      materialChangesNotes: '',
      identityAuthorizedRepChangedTo: '',
      identityAuthorizedRepChangeReason: '',
      loanFacilityChangedTo: '',
      loanFacilityChangeReason: '',
      loanPurposeChangedTo: '',
      loanPurposeOtherText: '',
      workingCapitalUse: '',
      workingCapitalUseOtherText: '',
      loanTakeOutInfo: {
        currentLender: '',
        outstandingBalance: '',
        estimatedPayoffAmount: '',
        remainingLoanTerm: '',
        reasonForTakeOut: '',
        status: '',
      },
      primaryRepaymentSourceChangedTo: '',
      repaymentSourceOtherText: '',
      employerBusinessNameChanged: '',
      employmentBusinessAddressChanged: '',
      declaredMonthlyIncomeChanged: '',
      employmentBusinessTenureChanged: '',
      businessEmploymentOtherChange: '',
      existingLoanRows: [],
      residenceBusinessAddressChangedTo: '',
      residenceBusinessAddressChangeReason: '',
      collateralDeclarationChangedTo: [],
      collateralDeclarationOtherText: '',
      comakerChanges: [],
      comakers: [],
      amlIsPep: '',
      amlIsPgfcRelatedParty: '',
      amlHasExistingLoans: '',
      amlPaymentHistory: '',
      amlHasReturnedChecks: '',
      amlHasPastDueObligations: '',
      understandingLevel: '',
      termsUnderstood: [],
      concernsClarifications: '',
      originalRequestedAmount: '',
      proposalInterestRate: '',
      proposalInterestRateBasis: '',
      proposedFacilityProduct: '',
      requiredDocSet: '',
      proposalComputationType: '',
      proposalComputationTypeOther: '',
      proposedLoanAmount: '',
      estimatedMonthlyAmortization: '',
      proposedLoanTermMonths: '',
      otherRequest: '',
      preliminaryRiskLevel: '',
      primaryRiskDrivers: [],
      callDisposition: '',
      reasonKeyCondition: '',
      aiSummary: '',
      aiExceptions: '',
      aiRecommendation: '',
      aoVsSystemVariance: '',
      varianceExplanation: '',
      accountOfficerName: '',
      accountOfficerDateTime: '',
      callReportApprovalStatus: 'not-submitted',
      callReportSubmittedAt: null,
      callReportApprovedAt: null,
      callReportApprovedBy: null,
    });
  };

  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'sample-data',
          label: canProceed ? 'Remove Sample Data' : 'Fill with Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick: canProceed ? handleClearSampleData : handleFillSampleData,
        },
      ],
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [canProceed]
    )
  );

  if (!signUpData || !application.financialInfo || !application.personalInfo) return null;

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <ApplicationReviewHeader step="Step 2 · Call Report" reviewStep="callReport" hideApplicationCard />

      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {reconsidered && (
          <AdminNotice
            tone="neutral"
            title="Reconsidered after Failed Initial Credit Checking"
            action={
              <Button
                size="small"
                variant="outlined"
                startIcon={<Iconify icon="solar:clipboard-check-bold-duotone" width={16} />}
                onClick={() =>
                  window.open(paths.admin.creditCheckingResult(encodeURIComponent(signUpData.email)), '_blank', 'noopener,noreferrer')
                }
                sx={{ ...outlinedNavyButtonSx, whiteSpace: 'nowrap' }}
              >
                View Initial Credit Checking Result
              </Button>
            }
          >
            {/* Why it failed and why it was reconsidered, right here on the page. */}
            <Stack spacing={0.75} sx={{ mt: 0.5 }}>
              <Box>
                <b>Reason:</b> {failedReason.reason || '—'}
              </Box>
              {failedReason.remarks && (
                <Box>
                  <b>Remarks:</b> {failedReason.remarks}
                </Box>
              )}
              <Box>
                <b>Reconsideration remarks:</b> {reconsidered.remarks || '—'}
              </Box>
              {reconsidered.files.length > 0 && (
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
                  <b>Supporting files:</b>
                  {reconsidered.files.map((file) => (
                    <Button
                      key={file.fileName}
                      size="small"
                      onClick={() => openAdminFile(file)}
                      startIcon={<Iconify icon="solar:paperclip-bold" width={14} />}
                      sx={{ p: 0.25, minWidth: 0, fontSize: 12.5, textTransform: 'none', color: '#1C2A6E' }}
                    >
                      {file.fileName}
                    </Button>
                  ))}
                </Stack>
              )}
              {(reconsidered.by || reconsidered.at) && (
                <Box sx={{ color: '#8891A6' }}>
                  Reconsidered{reconsidered.by && ` by ${reconsidered.by}`}
                  {reconsidered.at &&
                    ` · ${new Date(reconsidered.at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}`}
                </Box>
              )}
            </Stack>
          </AdminNotice>
        )}

        <ApplicationDetailsCard
          collapsible
          showCreditCheckingResultAction
          officerNotesProcess="Call Report"
        />

        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2.5}
          alignItems="flex-start"
        >
          <Box
            sx={{
              width: { xs: 1, md: 220 },
              flexShrink: 0,
              position: { md: 'sticky' },
              top: { md: 92 },
              order: { xs: -1, md: 0 },
            }}
          >
            <CallReportSectionNav />
          </Box>

          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            <Box id="call-report-interaction" sx={{ scrollMarginTop: 96 }}>
              <InteractionRecordCard />
            </Box>
            <Box id="call-report-validation" sx={{ scrollMarginTop: 96 }}>
              <ApplicationValidationCard />
            </Box>
            <Box id="call-report-aml-kyc" sx={{ scrollMarginTop: 96 }}>
              <AmlKycCard />
            </Box>
            <Box id="call-report-understanding" sx={{ scrollMarginTop: 96 }}>
              <CustomerUnderstandingCard />
            </Box>
            <Box id="call-report-loan-package" sx={{ scrollMarginTop: 96 }}>
              <ProposedLoanPackageCard />
            </Box>
            <Box id="call-report-risk-disposition" sx={{ scrollMarginTop: 96 }}>
              <RiskDispositionCard />
            </Box>
            <Box id="call-report-system-validation" sx={{ scrollMarginTop: 96 }}>
              <SystemValidationCard />
            </Box>

            {/* Preview & Submit: the formatted report preview and the
                decision, together under one side-nav entry. */}
            <Stack id="call-report-preview-submit" spacing={ADMIN_CARD_STACK_SPACING} sx={{ scrollMarginTop: 96 }}>
              <AdminPreviewCard
                text="View the full call report generated from everything above."
                buttonLabel="Preview Call Report"
                onClick={() => setCallReportResultModalOpen(true)}
              />
              <AdminDecisionCard
                title="Proceed application?"
                subtitle={
                  callReport.callReportApprovalStatus === 'approved'
                    ? `Approved by ${callReport.callReportApprovedBy || 'the approver'}.`
                    : callReport.callReportApprovalStatus === 'pending-approval'
                      ? 'This call report is awaiting a decision from the Call Report Approver.'
                      : callReport.callReportApprovalStatus === 'for-revision'
                        ? 'The Call Report Approver sent this back to Initial Credit Checking for revision.'
                        : canProceed
                          ? 'Submit the call report for approval, or sales reject this application.'
                        : 'Complete Interaction Type, Identity Status, and Call Disposition before submitting.'
                }
                primary={
                  callReport.callReportApprovalStatus === 'approved'
                    ? {
                        label: 'Continue to Requirement Checklist',
                        icon: 'eva:arrow-ios-forward-fill',
                        onClick: handleContinueToRequirementChecklist,
                      }
                    : callReport.callReportApprovalStatus === 'pending-approval' ||
                        callReport.callReportApprovalStatus === 'for-revision'
                      ? undefined
                      : { label: 'Submit for Approval', onClick: () => setDeclarationOpen(true), disabled: !canProceed }
                }
                secondary={
                  callReport.callReportApprovalStatus === 'not-submitted'
                    ? { label: 'Sales Reject', onClick: () => setDisapproveDialogOpen(true) }
                    : undefined
                }
                resolved={
                  callReport.callReportApprovalStatus === 'pending-approval'
                    ? {
                        tone: 'warning',
                        icon: 'solar:clock-circle-bold-duotone',
                        message: 'Submitted for approval — waiting on the Call Report Approver.',
                      }
                    : callReport.callReportApprovalStatus === 'for-revision'
                      ? {
                          tone: 'warning',
                          icon: 'solar:undo-left-round-bold-duotone',
                          message: `For revision — back at Initial Credit Checking: ${callReport.revisionReason}`,
                        }
                      : undefined
                }
              />
            </Stack>
          </Stack>
        </Stack>
      </Stack>

      <EndorsementDeclarationDialog
        open={declarationOpen}
        onClose={() => setDeclarationOpen(false)}
        onAccept={() => {
          setDeclarationOpen(false);
          handleSubmitForApproval();
        }}
      />

      <ConfirmDialog
        open={disapproveDialogOpen}
        onClose={closeReasonDialog}
        title="Reason for sales reject"
        content={
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              autoFocus
              fullWidth
              label="Reason"
              value={reasonCategory}
              onChange={(event) => setReasonCategory(event.target.value)}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
            >
              {SALES_REJECT_REASONS.map((reason) => (
                <MenuItem key={reason} value={reason}>
                  {reason}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              multiline
              minRows={3}
              label="Remarks"
              placeholder="Add any additional details…"
              value={reasonRemarks}
              onChange={(event) => setReasonRemarks(event.target.value)}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
            />
          </Stack>
        }
        action={
          <Button
            variant="contained"
            disabled={!reasonCategory}
            onClick={confirmReasonDialog}
            sx={{ bgcolor: '#F04438', '&:hover': { bgcolor: '#B32C22' } }}
          >
            Confirm
          </Button>
        }
      />

      <CallReportResultModal
        open={callReportResultModalOpen}
        onClose={() => setCallReportResultModalOpen(false)}
      />
    </Container>
  );
}
