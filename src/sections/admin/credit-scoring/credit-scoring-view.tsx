'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { Iconify } from 'src/components/iconify';
import {
  adminPageSx,
  AdminPreviewCard,
  AdminDecisionCard,
  AdminNotice,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { calculateCreditScoring, buildCreditScoringSnapshot } from './credit-scoring-calculations';
import { isCreditScoringLocked } from './credit-scoring-state';
import { buildCreditScoringPrefill } from './credit-scoring-prefill';
import { ApplicationProfileCard } from './application-profile-card';
import { HardStopScreeningCard } from './hard-stop-screening-card';
import { ObjectiveScoreCard } from './objective-score-card';
import { RiskOverlayCard } from './risk-overlay-card';
import { FinalClassificationCard } from './final-classification-card';
import { CreditScoringPreviewDialog } from './credit-scoring-preview-dialog';
import { CreditScoringSectionNav } from './credit-scoring-section-nav';
import { useApplicationProfileStatus } from '../application-profile/use-application-profile-status';

export function CreditScoringView() {
  const { signUpData, application } = useRegistration();
  const {
    review,
    bureauResultRows,
    hydrated,
    setCreditScoringProfile,
    setCreditScoringRedFlag,
    setCreditScoringCriterion,
    setCreditScoringOverlay,
    setCreditScoringFinalAssessment,
    reloadCreditScoringFromSource,
    fillCreditScoringSample,
    clearCreditScoringSample,
    submitCreditScoringForApproval,
  } = useAdmin();
  const [savedOpen, setSavedOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [validationMessage, setValidationMessage] = useState('');
  const didSeed = useRef(false);
  const draft = review.creditScoring;
  const computed = useMemo(() => calculateCreditScoring(draft), [draft]);
  const readOnly = isCreditScoringLocked(draft);
  const profileStatus = useApplicationProfileStatus();

  const buildSourceDraft = () => buildCreditScoringPrefill({
    borrowerName: signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '',
    product: application.loanType === 'business' || application.financialInfo?.employmentStatus === 'Business Owner' ? 'business' : 'personal',
    employmentStatus: application.financialInfo?.employmentStatus,
    hasCollateral: application.financialInfo?.hasCollateral,
    desiredLoanAmount: Number(application.financialInfo?.desiredLoanAmount || 0) || undefined,
    proposedLoanAmount: Number(review.callReport.proposedLoanAmount || 0) || null,
    evaluationDate: new Date().toISOString().slice(0, 10),
    bureau: {
      allReportsUploaded: [
        review.cibiForm.reportFiles,
        review.loandexFiles,
        review.cicFiles,
        review.cmapFiles,
        review.nfisBapFiles,
      ].every((files) => files.length > 0),
      hasAdverseFinding: review.creditChecking.bureauFindingStatus === 'negative',
      cmapUploaded: review.cmapFiles.length > 0,
      cmapStatuses: bureauResultRows.cmapCases.map((row) => row.status),
      pgfcPaymentStatuses: bureauResultRows.pgfcExposureRecords.map((row) => row.paymentStatus),
      pgfcExposure: bureauResultRows.pgfcExposureRecords.reduce(
        (total, row) => total + (Number(String(row.principalBalance).replace(/[^0-9.-]/g, '')) || 0),
        0
      ),
    },
    bankStatements: review.bankStatements.map((statement) => ({
      statementFileName: statement.statementFileName,
      monthFrom: statement.monthFrom,
      monthTo: statement.monthTo,
    })),
  });

  useEffect(() => {
    if (!hydrated || didSeed.current || !signUpData || draft.profile.product) return;
    didSeed.current = true;
    reloadCreditScoringFromSource(buildSourceDraft());
    // One-time seed; later upstream changes require the explicit Reload action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, signUpData]);

  const sampleFilled = Object.values(draft.criteria).some((entry) => entry.value !== null) || draft.redFlags.some((flag) => flag.result !== 'pending');
  // Always in floating settings; Remove also clears a submitted scorecard.
  useRegisterPageActions(useMemo(() => [{
    key: 'credit-scoring-sample',
    label: sampleFilled || readOnly ? 'Remove Sample Data' : 'Fill with Sample Data',
    icon: 'solar:magic-stick-3-bold-duotone',
    onClick: sampleFilled || readOnly ? clearCreditScoringSample : fillCreditScoringSample,
  }], [clearCreditScoringSample, fillCreditScoringSample, readOnly, sampleFilled]));

  if (!signUpData) return null;

  // Where each Application Profile value comes from (shown under the field).
  const fin = application.financialInfo;
  const profileHints = {
    product: `Loan facility: ${application.loanType === 'business' ? 'Business Loan' : 'Personal Loan'}`,
    accountType: 'Based on the client’s application history',
    incomeSource: fin?.employmentStatus ? `Employment status: ${fin.employmentStatus}` : 'No source of income recorded yet',
    collateralType: fin?.hasCollateral === 'yes' ? 'Collateral declared on the application' : 'No active collateral on the application',
    dscrBasis: 'Select bank-based or reconstructed per the financial evaluation',
    requestedAmount: review.callReport.proposedLoanAmount ? 'Call report proposed loan package' : 'Application desired loan amount',
    existingPgfcExposure: 'PGFC Existing Exposure bureau report',
    relationshipMonths: 'Months as a PGFC client',
    evaluationDate: 'Today',
    borrowerName: 'Application',
  };

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const handleReload = () => {
    if (!window.confirm('Reload values from the application? Current scorecard edits will be replaced.')) return;
    reloadCreditScoringFromSource(buildSourceDraft());
  };
  const handleSubmit = () => {
    // The Application Profile must be complete before scoring is set for approval.
    if (profileStatus.missing.length) {
      setValidationMessage(
        `Complete the Application Profile first: ${profileStatus.missing.map((item) => item.label).join(', ')}.`
      );
      return;
    }
    if (!draft.profile.product) { setValidationMessage('Select a Product before submission.'); scrollTo('credit-profile'); return; }
    if (draft.redFlags.some((flag) => flag.result === 'pending')) { setValidationMessage('Resolve all pending mandatory screening items.'); scrollTo('credit-hard-stop'); return; }
    if (!computed.finalAssessment.attested) { setValidationMessage('Complete the credit officer attestation.'); scrollTo('credit-final-classification'); return; }
    const submittedAt = new Date().toISOString();
    submitCreditScoringForApproval(buildCreditScoringSnapshot(draft, computed, submittedAt));
    setValidationMessage('');
  };

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      <ApplicationReviewHeader
        step={draft.approvalStatus === 'approved' ? 'Approved' : readOnly ? 'Submitted for approval' : 'Credit Scoring'}
        reviewStep="creditScoring"
        hideApplicationCard
      />
      <Stack spacing={2}>
        {draft.approvalStatus === 'pending-approval' && <Alert severity="info" icon={<Iconify icon="solar:lock-keyhole-bold-duotone" />}>Submitted for approval{draft.submittedAt ? ` on ${new Date(draft.submittedAt).toLocaleString()}` : ''}. The submitted scorecard is locked.</Alert>}
        {draft.approvalStatus === 'approved' && <Alert severity="success" icon={<Iconify icon="solar:check-circle-bold" />}>Approved{draft.decidedBy ? ` by ${draft.decidedBy}` : ''}{draft.decidedAt ? ` on ${new Date(draft.decidedAt).toLocaleString()}` : ''}. The scorecard is locked.</Alert>}
        {draft.approvalStatus === 'declined' && <Alert severity="error" icon={<Iconify icon="solar:danger-triangle-bold" />}>Declined: {draft.declineReason || 'no reason given'}. Revise the scorecard and set it for approval again.</Alert>}
        <ApplicationDetailsCard collapsible showCreditCheckingResultAction showCallReportAction profileStage="creditScoring" />
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box sx={{ width: { xs: 1, md: 220 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
            <CreditScoringSectionNav />
          </Box>
          <Stack spacing={2} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            <ApplicationProfileCard profile={draft.profile} original={draft.profileOriginal} hints={profileHints} disabled={readOnly} onChange={setCreditScoringProfile} />
            <HardStopScreeningCard answers={draft.redFlags} disabled={readOnly} onChange={setCreditScoringRedFlag} />
            <ObjectiveScoreCard draft={draft} computed={computed} disabled={readOnly} onChange={setCreditScoringCriterion} />
            <RiskOverlayCard answers={draft.overlays} disabled={readOnly} onChange={setCreditScoringOverlay} />
            <FinalClassificationCard assessment={computed.finalAssessment} computed={computed} disabled={readOnly} onChange={setCreditScoringFinalAssessment} />

            {/* Preview & Submit: the formatted report preview and the draft
                actions, together under one side-nav entry. */}
            <Stack id="credit-scoring-preview" spacing={ADMIN_CARD_STACK_SPACING} sx={{ scrollMarginTop: 96 }}>
              <AdminPreviewCard
                text="View the full formatted report generated from everything above."
                buttonLabel="Preview Credit Scoring"
                onClick={() => setPreviewOpen(true)}
              />
              {!readOnly && (
                <AdminDecisionCard
                  title="Draft actions"
                  subtitle="Edits are tracked locally. Save All persists the current draft; Set for Approval locks the scorecard for review."
                  notice={
                    profileStatus.missing.length > 0 ? (
                      <AdminNotice tone="warning" title="Complete the Application Profile before scoring">
                        Missing: {profileStatus.missing.map((item) => item.label).join(', ')}.
                      </AdminNotice>
                    ) : validationMessage ? (
                      <AdminNotice tone="warning">{validationMessage}</AdminNotice>
                    ) : undefined
                  }
                  primary={{ label: 'Set for Approval', onClick: handleSubmit, disabled: profileStatus.missing.length > 0 }}
                  more={[
                    { label: 'Reload from Source', onClick: handleReload },
                    { label: 'Save All', onClick: () => setSavedOpen(true) },
                  ]}
                />
              )}
            </Stack>
          </Stack>
        </Stack>
      </Stack>
      <CreditScoringPreviewDialog open={previewOpen} onClose={() => setPreviewOpen(false)} report={{ draft, computed }} />
      <Snackbar open={savedOpen} autoHideDuration={2500} onClose={() => setSavedOpen(false)} message="Credit scoring draft saved" />
    </Container>
  );
}
