import type { ApplicationReview } from 'src/auth/admin-context';
import type { ApplicationData, SignUpData } from 'src/auth/registration-context';

import { getLoanNumber } from 'src/utils/get-loan-number';

import { computeDscr } from '../financial-summary-calcs';
import {
  RISK_DRIVER_OPTIONS,
  LOAN_PURPOSE_OPTIONS,
  YES_NO_VERIFY_OPTIONS,
  LOAN_FACILITY_OPTIONS,
  REPAYMENT_SOURCE_TYPE_OPTIONS,
  PAYMENT_HISTORY_DESCRIPTOR_OPTIONS,
} from '../call-report/call-report-types';

import { buildSampleCreditApprovalSource } from './sample-credit-approval';

import type { CreditApprovalSource, CreditApprovalStepStatus } from './credit-approval-types';

// Collects the plain values the Credit Approval report shows from the
// application, the Call Report (our KYC report) and the later steps.

const labelOf = (options: { value: string; label: string }[], value: string) =>
  options.find((option) => option.value === value)?.label ?? '';

const amount = (raw: string | number | null | undefined) => {
  const value = Number(String(raw ?? '').replace(/,/g, ''));
  return Number.isFinite(value) && value > 0 ? value : null;
};

const join = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' · ');

const peso = (value: number) => `₱${value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function collectCreditApprovalSource(
  signUpData: SignUpData,
  application: ApplicationData,
  review: ApplicationReview
): CreditApprovalSource {
  const { callReport, creditChecking, creditInvestigation, appraisal, creditScoring } = review;
  const info = application.financialInfo;
  const personal = application.personalInfo;
  // A declined scorecard's figures never reach the report.
  const scoringSnapshot =
    creditScoring.approvalStatus === 'pending-approval' || creditScoring.approvalStatus === 'approved'
      ? creditScoring.submittedSnapshot
      : null;

  const decisionLabel = { pending: '', approved: 'Approved', rejected: 'Not approved' } as const;
  const doneOr = (done: boolean, started: boolean, declined = false): CreditApprovalStepStatus =>
    declined ? 'declined' : done ? 'complete' : started ? 'in-progress' : 'not-started';

  const reportStatuses = Object.values(review.financialReportApprovals).map((approval) => approval.status);
  const approvedReports = reportStatuses.filter((status) => status === 'approved').length;
  const dscr = computeDscr(review.bankLoans, review.financialHighlights, review.financialStatement).asOf.pct100;
  const appraisedValue = scoringSnapshot?.draft.criteria['appraised-collateral-value']?.value;
  const scoring = scoringSnapshot?.computed;

  return {
    applicationNo: getLoanNumber(signUpData.email),
    date: new Date().toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }),
    accountName: [signUpData.firstName, signUpData.middleName, signUpData.lastName].filter(Boolean).join(' '),
    address: personal ? [personal.address, personal.barangay, personal.city, personal.province].filter(Boolean).join(', ') : '',
    contactNo: signUpData.mobile,
    natureOfWork: join(info?.employmentStatus, info?.businessType),
    loanProduct: application.loanType === 'business' ? 'Business Loan' : application.loanType === 'personal' ? 'Personal Loan' : '',
    subLoanFacility: labelOf(LOAN_FACILITY_OPTIONS, callReport.loanFacilityChangedTo),
    facilityType: labelOf(LOAN_FACILITY_OPTIONS, callReport.proposedFacilityProduct),
    pep: labelOf(YES_NO_VERIFY_OPTIONS, callReport.amlIsPep),
    loanType: application.loanType === 'business' ? 'Business' : application.loanType === 'personal' ? 'Personal' : '',
    loanPurpose: labelOf(LOAN_PURPOSE_OPTIONS, callReport.loanPurposeChangedTo) || info?.loanPurpose || '',
    repaymentSource:
      labelOf(REPAYMENT_SOURCE_TYPE_OPTIONS, callReport.primaryRepaymentSourceChangedTo) || info?.employmentStatus || '',
    requestedAmount: amount(info?.desiredLoanAmount),
    proposedAmount: amount(callReport.proposedLoanAmount),
    interestRate: callReport.proposalInterestRate
      ? `${callReport.proposalInterestRate}%${callReport.proposalInterestRateBasis ? ` ${callReport.proposalInterestRateBasis}` : ''}`
      : '',
    loanTermMonths: amount(callReport.proposedLoanTermMonths) ?? amount(info?.loanTermMonths),
    steps: {
      initialChecking: {
        status: doneOr(
          creditChecking.decision !== 'pending',
          creditChecking.bureauFindingStatus !== 'pending',
          creditChecking.decision === 'rejected'
        ),
        summary: join(
          decisionLabel[creditChecking.decision],
          creditChecking.bureauFindingStatus !== 'pending' &&
            `Bureau: ${creditChecking.bureauFindingStatus === 'clean' ? 'Clean' : 'Negative findings'}`
        ),
      },
      callReport: {
        status: doneOr(
          callReport.callReportApprovalStatus === 'approved',
          callReport.callReportApprovalStatus === 'pending-approval'
        ),
        summary: join(
          callReport.callReportApprovalStatus === 'pending-approval' && 'For approval',
          labelOf(LOAN_PURPOSE_OPTIONS, callReport.loanPurposeChangedTo) && `Purpose: ${labelOf(LOAN_PURPOSE_OPTIONS, callReport.loanPurposeChangedTo)}`,
          labelOf(YES_NO_VERIFY_OPTIONS, callReport.amlIsPep) && `PEP: ${labelOf(YES_NO_VERIFY_OPTIONS, callReport.amlIsPep)}`
        ),
      },
      creditInvestigation: {
        status: doneOr(
          creditInvestigation.decision !== 'pending',
          !!creditInvestigation.report.recommendation,
          creditInvestigation.decision === 'rejected'
        ),
        summary: join(
          decisionLabel[creditInvestigation.decision],
          creditInvestigation.report.recommendation &&
            `Recommendation: ${creditInvestigation.report.recommendation.replace(/-/g, ' ')}`
        ),
      },
      appraisal: {
        status: doneOr(
          appraisal.headApprovalStatus !== 'pending',
          appraisal.reportBundles.length > 0,
          appraisal.headApprovalStatus === 'declined'
        ),
        summary: join(
          appraisal.headApprovalStatus === 'approved' && 'Head approved',
          appraisal.headApprovalStatus === 'declined' && 'Head declined',
          typeof appraisedValue === 'number' && `Appraised value ${peso(appraisedValue)}`
        ),
      },
      financialEvaluation: {
        status: doneOr(
          approvedReports === reportStatuses.length,
          reportStatuses.some((status) => status !== 'not-submitted')
        ),
        summary: join(
          dscr != null && `DSCR ${dscr.toFixed(2)}x`,
          `${approvedReports}/${reportStatuses.length} reports approved`
        ),
      },
      creditScoring: {
        status: doneOr(
          creditScoring.approvalStatus === 'approved',
          creditScoring.approvalStatus !== 'not-submitted',
          creditScoring.approvalStatus === 'declined'
        ),
        summary: creditScoring.approvalStatus === 'declined'
          ? 'Declined in Report Approvals — scorecard under revision'
          : scoring
          ? join(
              `Score ${scoring.totalScore.toFixed(2)}`,
              scoring.preliminaryGrade,
              scoring.finalAssessment.creditRecommendation.selected
            )
          : '',
      },
    },
    dscr,
    scoring: scoring
      ? {
          riskBasedPricing: scoring.finalAssessment.riskBasedPricing,
          appraisedValue: typeof appraisedValue === 'number' ? appraisedValue : null,
          aggregateExposure: scoring.aggregateExposure,
          ltv: scoring.actualLtv,
          residualRisk: scoring.finalAssessment.residualRisk.selected,
          mitigants: scoring.finalAssessment.keyConditionsMitigants,
        }
      : null,
    paymentHistory: labelOf(PAYMENT_HISTORY_DESCRIPTOR_OPTIONS, callReport.amlPaymentHistory),
    riskDrivers: callReport.primaryRiskDrivers.map((driver) => labelOf(RISK_DRIVER_OPTIONS, driver)).filter(Boolean),
    keyCondition: callReport.reasonKeyCondition,
  };
}

/** The source the report shows: the floating-settings sample when one is filled, the live data otherwise. */
export function resolveCreditApprovalSource(
  signUpData: SignUpData,
  application: ApplicationData,
  review: ApplicationReview
): CreditApprovalSource {
  const live = collectCreditApprovalSource(signUpData, application, review);
  const profile = review.creditApproval.sampleProfile;
  return profile ? buildSampleCreditApprovalSource(profile, live) : live;
}
