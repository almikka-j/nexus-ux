'use client';

import { useRef, useEffect } from 'react';

import {
  useAdmin,
  APPRAISER_ROSTER,
  getBundleUploadedAt,
  getBundleCollateralType,
} from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { SAMPLE_APPLICATION } from './sample-application';
import { APPRAISAL_DOC_META } from './requirement-checklist-docs';
import { buildSampleCallReportFields } from './call-report/sample-call-report';
import { nextReportApprovalSampleStep } from './report-approval-sample-steps';
import { calculateCreditScoring, buildCreditScoringSnapshot } from './credit-scoring/credit-scoring-calculations';
import { FINANCIAL_REPORT_PARTS, isFinancialReportPartFilled } from './financial-report-approvals';
import {
  buildSampleChattelReport,
  buildSampleAppraisalReport,
  buildSampleMachineriesReport,
} from './appraisal/sample-appraisal-report';

import type { ReportApprovalSampleInput } from './report-approval-sample-steps';

// ----------------------------------------------------------------------
// Report Approvals sample data: every approval request (Call Report,
// Appraisal Report, Credit Scoring, the three Financial Reports) opens
// filled in and waiting on a decision, so Approve / Decline are there to
// try. Used by the Report Approvals list and every approval detail page.
// One step per render (see report-approval-sample-steps.ts); real
// decisions — declines — are never overridden.
// ----------------------------------------------------------------------

export function useReportApprovalSamples() {
  const { signUpData, application, hydrated, loadSample } = useRegistration();
  const {
    review,
    setCallReport,
    setAppraisal,
    createAppraisalReportBundle,
    submitAppraisalBundleFeeForApproval,
    approveAppraisalBundleFee,
    setAppraisalBundleReport,
    setAppraisalBundleChattelReport,
    setAppraisalBundleMachineriesReport,
    fillCreditScoringSample,
    submitCreditScoringForApproval,
    fillFinancialEvaluationSample,
    submitFinancialReportForApproval,
  } = useAdmin();

  const hasApplication = !!signUpData && !!application.personalInfo;
  const { appraisalGroups } = review.requirementChecklist;
  const { reportBundles } = review.appraisal;
  const draft = review.creditScoring;

  const eligibleGroups = appraisalGroups.filter(
    (group) =>
      group.reportId === null &&
      APPRAISAL_DOC_META.every((meta) => group.documents.find((doc) => doc.key === meta.key)?.status === 'verified')
  );
  const unsubmittedFilledParts = FINANCIAL_REPORT_PARTS.map((part) => part.key).filter(
    (part) =>
      isFinancialReportPartFilled(part, review) && review.financialReportApprovals[part].status === 'not-submitted'
  );

  const input: ReportApprovalSampleInput = {
    hasApplication,
    callReport: {
      status: review.callReport.callReportApprovalStatus,
      declined: !!review.callReport.decisionReason,
    },
    appraisal: {
      bundleCount: reportBundles.length,
      hasEligibleGroups: eligibleGroups.length > 0,
      bundles: reportBundles.map((bundle) => ({
        feeNeeded: bundle.feeNeeded,
        feeStatus: bundle.feeApprovalStatus,
        reportSubmitted: !!getBundleUploadedAt(bundle),
      })),
      paymentReceived: !!review.appraisal.paymentReceivedAt,
    },
    creditScoring: {
      status: draft.approvalStatus,
      filled:
        !!draft.profile.product &&
        !draft.redFlags.some((flag) => flag.result === 'pending') &&
        draft.finalAssessment.attested,
    },
    financial: {
      anyFilled: FINANCIAL_REPORT_PARTS.some((part) => isFinancialReportPartFilled(part.key, review)),
      unsubmittedFilledParts,
    },
  };
  const step = hydrated ? nextReportApprovalSampleStep(input) : null;
  // Re-run whenever the step or the state behind it changes — the same
  // step can repeat (one bundle / one report part at a time).
  const stepKey = step ? `${step}:${JSON.stringify(input)}` : null;

  const didLoadApplication = useRef(false);

  useEffect(() => {
    if (!step || !signUpData) {
      if (step === 'load-application' && !didLoadApplication.current) {
        didLoadApplication.current = true;
        loadSample(SAMPLE_APPLICATION);
      }
      return;
    }
    const now = new Date().toISOString();
    const applicantName = `${signUpData.firstName} ${signUpData.lastName}`;

    switch (step) {
      case 'submit-call-report': {
        const isEmpty =
          !review.callReport.interactionType && !review.callReport.identityStatus && !review.callReport.callDisposition;
        setCallReport({
          ...(isEmpty
            ? buildSampleCallReportFields({
                firstName: signUpData.firstName ?? '',
                assignedOfficer: application.assignedOfficer,
                desiredLoanAmount: application.financialInfo?.desiredLoanAmount,
                loanTermMonths: application.financialInfo?.loanTermMonths,
              })
            : {}),
          callReportApprovalStatus: 'pending-approval',
          callReportSubmittedAt: now,
          callReportApprovedAt: null,
          callReportApprovedBy: null,
        });
        break;
      }
      case 'create-appraisal-bundles':
        // One bundle per collateral kind — a bundle covers exactly one kind,
        // same rule as the Collateral table's Assign Appraiser modal.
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
        break;
      case 'submit-appraisal-fee': {
        const bundle = reportBundles.find((item) => item.feeNeeded === 'yes' && item.feeApprovalStatus === 'not-submitted');
        if (bundle) submitAppraisalBundleFeeForApproval(bundle.id);
        break;
      }
      case 'approve-appraisal-fee': {
        const bundle = reportBundles.find((item) => item.feeNeeded === 'yes' && item.feeApprovalStatus === 'pending-approval');
        if (bundle) approveAppraisalBundleFee(bundle.id);
        break;
      }
      case 'receive-appraisal-payment':
        setAppraisal({
          clientNotifiedAt: review.appraisal.clientNotifiedAt ?? now,
          sentToOdooAt: review.appraisal.sentToOdooAt ?? now,
          paymentReceivedAt: now,
        });
        break;
      case 'submit-appraisal-report': {
        const bundle = reportBundles.find(
          (item) => !getBundleUploadedAt(item) && (item.feeNeeded !== 'yes' || item.feeApprovalStatus === 'approved')
        );
        if (!bundle) break;
        const tctNumbers = appraisalGroups
          .filter((group) => bundle.tctGroupIds.includes(group.id))
          .map((group) => group.tctNumber);
        const kind = getBundleCollateralType(bundle, appraisalGroups);
        if (bundle.appraiserType === 'inhouse' && kind === 'chattel') {
          setAppraisalBundleChattelReport(bundle.id, buildSampleChattelReport(bundle, tctNumbers, applicantName, true));
        } else if (bundle.appraiserType === 'inhouse' && kind === 'machineries') {
          setAppraisalBundleMachineriesReport(bundle.id, buildSampleMachineriesReport(bundle, tctNumbers, applicantName, true));
        } else {
          setAppraisalBundleReport(bundle.id, buildSampleAppraisalReport(bundle, tctNumbers, applicantName, true));
        }
        break;
      }
      case 'fill-credit-scoring':
        fillCreditScoringSample();
        break;
      case 'submit-credit-scoring':
        submitCreditScoringForApproval(buildCreditScoringSnapshot(draft, calculateCreditScoring(draft), now));
        break;
      case 'fill-financial-reports':
        fillFinancialEvaluationSample();
        break;
      case 'submit-financial-report':
        submitFinancialReportForApproval(unsubmittedFilledParts[0]);
        break;
      default:
        break;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepKey]);
}
