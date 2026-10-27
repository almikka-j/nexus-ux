'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { Iconify } from 'src/components/iconify';
import { adminCardSx, outlinedNavyButtonSx } from 'src/components/admin-ui';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { calculateCreditScoring, buildCreditScoringSnapshot } from './credit-scoring-calculations';
import { buildCreditScoringPrefill } from './credit-scoring-prefill';
import { ApplicationProfileCard } from './application-profile-card';
import { HardStopScreeningCard } from './hard-stop-screening-card';
import { ObjectiveScoreCard } from './objective-score-card';
import { RiskOverlayCard } from './risk-overlay-card';
import { FinalClassificationCard } from './final-classification-card';
import { CreditScoringPreviewDialog } from './credit-scoring-preview-dialog';
import { CreditScoringSectionNav } from './credit-scoring-section-nav';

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
  const readOnly = draft.approvalStatus === 'pending-approval';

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
  useRegisterPageActions(useMemo(() => readOnly ? [] : [{
    key: 'credit-scoring-sample',
    label: sampleFilled ? 'Remove Sample Data' : 'Fill with Sample Data',
    icon: 'solar:magic-stick-3-bold-duotone',
    onClick: sampleFilled ? clearCreditScoringSample : fillCreditScoringSample,
  }], [clearCreditScoringSample, fillCreditScoringSample, readOnly, sampleFilled]));

  if (!signUpData) return null;

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const handleReload = () => {
    if (!window.confirm('Reload values from the application? Current scorecard edits will be replaced.')) return;
    reloadCreditScoringFromSource(buildSourceDraft());
  };
  const handleSubmit = () => {
    if (!draft.profile.product) { setValidationMessage('Select a Product before submission.'); scrollTo('credit-profile'); return; }
    if (draft.redFlags.some((flag) => flag.result === 'pending')) { setValidationMessage('Resolve all pending mandatory screening items.'); scrollTo('credit-hard-stop'); return; }
    if (!computed.finalAssessment.attested) { setValidationMessage('Complete the credit officer attestation.'); scrollTo('credit-final-classification'); return; }
    const submittedAt = new Date().toISOString();
    submitCreditScoringForApproval(buildCreditScoringSnapshot(draft, computed, submittedAt));
    setValidationMessage('');
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <ApplicationReviewHeader
        step={readOnly ? 'Submitted for approval' : 'Credit Scoring'}
        reviewStep="creditScoring"
        hideApplicationCard
      />
      <Stack spacing={2}>
        {readOnly && <Alert severity="info" icon={<Iconify icon="solar:lock-keyhole-bold-duotone" />}>Submitted for approval{draft.submittedAt ? ` on ${new Date(draft.submittedAt).toLocaleString()}` : ''}. The submitted scorecard is locked.</Alert>}
        <ApplicationDetailsCard collapsible showCreditCheckingResultAction showCallReportAction />
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box sx={{ width: { xs: 1, md: 220 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
            <CreditScoringSectionNav />
          </Box>
          <Stack spacing={2} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            <ApplicationProfileCard profile={draft.profile} original={draft.profileOriginal} disabled={readOnly} onChange={setCreditScoringProfile} />
            <HardStopScreeningCard answers={draft.redFlags} disabled={readOnly} onChange={setCreditScoringRedFlag} />
            <ObjectiveScoreCard draft={draft} computed={computed} disabled={readOnly} onChange={setCreditScoringCriterion} />
            <RiskOverlayCard answers={draft.overlays} disabled={readOnly} onChange={setCreditScoringOverlay} />
            <FinalClassificationCard assessment={computed.finalAssessment} computed={computed} disabled={readOnly} onChange={setCreditScoringFinalAssessment} />

            <Box id="credit-scoring-preview" sx={{ ...adminCardSx, p: { xs: 2, md: 2.5 } }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" gap={1.5}>
                <Box><Typography sx={{ fontSize: 13.5, fontWeight: 700, color: '#14172A' }}>Credit Scoring Preview</Typography><Typography sx={{ fontSize: 12, color: '#8891A6' }}>Review the complete read-only scorecard before sending it for approval.</Typography></Box>
                <Button variant="outlined" onClick={() => setPreviewOpen(true)} startIcon={<Iconify icon="solar:eye-bold-duotone" />} sx={outlinedNavyButtonSx}>Preview Credit Scoring</Button>
              </Stack>
            </Box>

            {!readOnly && <Box sx={{ ...adminCardSx, p: { xs: 2, md: 2.5 } }}>
              {validationMessage && <Alert severity="warning" sx={{ mb: 1.5 }}>{validationMessage}</Alert>}
              <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" gap={1.5}>
                <Box><Typography sx={{ fontSize: 13.5, fontWeight: 700, color: '#14172A' }}>Draft actions</Typography><Typography sx={{ fontSize: 12, color: '#8891A6' }}>Edits persist automatically in this prototype. Save All confirms the current draft.</Typography></Box>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                  <Button variant="outlined" onClick={handleReload} sx={outlinedNavyButtonSx}>Reload from Source</Button>
                  <Button variant="outlined" onClick={() => setSavedOpen(true)} sx={outlinedNavyButtonSx}>Save All</Button>
                  <Button variant="contained" onClick={handleSubmit} startIcon={<Iconify icon="solar:send-square-bold" />} sx={{ bgcolor: '#1C2A6E', borderRadius: '10px', textTransform: 'none', '&:hover': { bgcolor: '#16225D' } }}>Set for Approval</Button>
                </Stack>
              </Stack>
            </Box>}
          </Stack>
        </Stack>
      </Stack>
      <CreditScoringPreviewDialog open={previewOpen} onClose={() => setPreviewOpen(false)} report={{ draft, computed }} />
      <Snackbar open={savedOpen} autoHideDuration={2500} onClose={() => setSavedOpen(false)} message="Credit scoring draft saved" />
    </Container>
  );
}
