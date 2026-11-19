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
  PROPOSAL_COMPUTATION_TYPE_OPTIONS,
} from '../call-report/call-report-types';

import type { CreditApprovalSource, CreditApprovalCollateral, CreditApprovalStepStatus } from './credit-approval-types';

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

const COLLATERAL_TYPE: Record<string, string> = { 'real-estate': 'Real Estate', chattel: 'Chattel', machineries: 'Machineries' };
const refKey = (value: string) => value.replace(/\s+/g, '').toUpperCase();

/** The application's collaterals (Application Profile + Requirement Checklist TCTs), each with its appraised value. */
function collectCollaterals(review: ApplicationReview): CreditApprovalCollateral[] {
  const groups = review.requirementChecklist?.appraisalGroups ?? [];
  const bundles = review.appraisal?.reportBundles ?? [];
  const appraisalOf = (refNo: string) => {
    const group = groups.find((item) => item.tctNumber && refKey(item.tctNumber) === refKey(refNo));
    const bundle = group?.reportId ? bundles.find((item) => item.id === group.reportId) : undefined;
    if (!group || !bundle) return { group, value: null, shared: false, location: '' };
    const raw =
      group.collateralType === 'chattel'
        ? bundle.chattelReport?.appraisedValue
        : group.collateralType === 'machineries'
          ? bundle.machineriesReport?.totalAppraisedValueRoundOff
          : bundle.realEstateReport?.appraisedValue;
    return { group, value: amount(raw), shared: bundle.tctGroupIds.length > 1, location: bundle.realEstateReport?.locationOfProperty ?? '' };
  };
  const rows: CreditApprovalCollateral[] = [];
  (review.applicationProfile?.collaterals ?? []).forEach((item) => {
    if (!item.refNo.trim() && !item.type.trim()) return;
    const appraisal = appraisalOf(item.refNo);
    rows.push({
      id: `profile:${item.id}`,
      type: item.type,
      refNo: item.refNo,
      appraisedValue: appraisal.value,
      sharedReport: appraisal.shared,
      location: item.location || appraisal.location,
    });
  });
  groups.forEach((group) => {
    if (!group.tctNumber.trim() || rows.some((row) => row.refNo && refKey(row.refNo) === refKey(group.tctNumber))) return;
    const appraisal = appraisalOf(group.tctNumber);
    rows.push({
      id: `tct:${group.id}`,
      type: COLLATERAL_TYPE[group.collateralType] ?? '',
      refNo: group.tctNumber,
      appraisedValue: appraisal.value,
      sharedReport: appraisal.shared,
      location: appraisal.location,
    });
  });
  return rows;
}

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
  const ci = creditInvestigation.report;
  const accountName = [signUpData.firstName, signUpData.middleName, signUpData.lastName].filter(Boolean).join(' ');
  const loanPurpose = labelOf(LOAN_PURPOSE_OPTIONS, callReport.loanPurposeChangedTo) || info?.loanPurpose || '';
  const repaymentSource =
    labelOf(REPAYMENT_SOURCE_TYPE_OPTIONS, callReport.primaryRepaymentSourceChangedTo) || info?.employmentStatus || '';
  const paymentHistory = labelOf(PAYMENT_HISTORY_DESCRIPTOR_OPTIONS, callReport.amlPaymentHistory);
  const riskDrivers = callReport.primaryRiskDrivers.map((driver) => labelOf(RISK_DRIVER_OPTIONS, driver)).filter(Boolean);
  // Appraised values as written on each bundle's real estate report.
  const bundleValues = appraisal.reportBundles
    .map((bundle) => amount(bundle.realEstateReport?.appraisedValue))
    .filter((value): value is number => value != null);
  const bundleTotal = bundleValues.length ? bundleValues.reduce((sum, value) => sum + value, 0) : null;
  const appraisers = appraisal.reportBundles.map((bundle) => bundle.appraiserName).filter(Boolean);

  return {
    applicationNo: getLoanNumber(signUpData.email),
    appraisalReportId: appraisal.reportBundles[0]?.id ?? null,
    date: new Date().toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }),
    accountName,
    address: personal ? [personal.address, personal.barangay, personal.city, personal.province].filter(Boolean).join(', ') : '',
    contactNo: signUpData.mobile,
    natureOfWork: join(info?.employmentStatus, info?.businessType),
    loanProduct: application.loanType === 'business' ? 'Business Loan' : application.loanType === 'personal' ? 'Personal Loan' : '',
    subLoanFacility: labelOf(LOAN_FACILITY_OPTIONS, callReport.loanFacilityChangedTo),
    facilityType: labelOf(LOAN_FACILITY_OPTIONS, callReport.proposedFacilityProduct),
    pep: labelOf(YES_NO_VERIFY_OPTIONS, callReport.amlIsPep),
    loanType: application.loanType === 'business' ? 'Business' : application.loanType === 'personal' ? 'Personal' : '',
    loanPurpose,
    repaymentSource,
    requestedAmount: amount(info?.desiredLoanAmount),
    proposedAmount: amount(callReport.proposedLoanAmount),
    interestRate: callReport.proposalInterestRate
      ? `${callReport.proposalInterestRate}%${callReport.proposalInterestRateBasis ? ` ${callReport.proposalInterestRateBasis}` : ''}`
      : '',
    interestType: labelOf(PROPOSAL_COMPUTATION_TYPE_OPTIONS, callReport.proposalComputationType),
    loanTermMonths: amount(callReport.proposedLoanTermMonths) ?? amount(info?.loanTermMonths),
    steps: {
      initialChecking: {
        status: doneOr(
          creditChecking.decision !== 'pending',
          creditChecking.bureauFindingStatus !== 'pending',
          creditChecking.decision === 'rejected'
        ),
        summary: join(
          decisionLabel[creditChecking.decision] || 'Pending decision',
          creditChecking.bureauFindingStatus === 'clean' && 'Bureau: Clean',
          creditChecking.bureauFindingStatus === 'negative' &&
            `Bureau: Negative findings${creditChecking.bureauFindingReason ? ` (${creditChecking.bureauFindingReason})` : ''}`,
          creditChecking.justificationText && `Justification: ${creditChecking.justificationText}`
        ),
      },
      callReport: {
        status: doneOr(
          callReport.callReportApprovalStatus === 'approved',
          callReport.callReportApprovalStatus === 'pending-approval'
        ),
        summary: join(
          callReport.callReportApprovalStatus === 'approved' && 'Approved',
          callReport.callReportApprovalStatus === 'pending-approval' && 'For approval',
          accountName && `Identity: ${accountName}`,
          loanPurpose && `Purpose: ${loanPurpose}`,
          repaymentSource && `Repayment: ${repaymentSource}`,
          labelOf(YES_NO_VERIFY_OPTIONS, callReport.amlIsPep) && `PEP: ${labelOf(YES_NO_VERIFY_OPTIONS, callReport.amlIsPep)}`,
          paymentHistory && `Payment history: ${paymentHistory}`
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
          ci.recommendation && `Recommendation: ${ci.recommendation.replace(/-/g, ' ')}`,
          (ci.employerName || ci.businessLineOfBusiness) &&
            `Income: ${join(ci.employerName || ci.businessLineOfBusiness, ci.position)}`,
          amount(ci.salary) != null && `Salary ${peso(amount(ci.salary)!)}`,
          ci.negativeRecordFinding === 'no-negative-findings-both-cmap-nfis' && 'No adverse findings (CMAP / NFIS)',
          ci.negativeRecordFinding === 'negative-findings-found' && 'Adverse findings found'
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
          appraisal.reportBundles.length > 0 &&
            `${appraisal.reportBundles.length} appraisal report${appraisal.reportBundles.length > 1 ? 's' : ''}`,
          appraisers.length > 0 && `Appraiser: ${appraisers.join(', ')}`,
          typeof appraisedValue === 'number'
            ? `Appraised value ${peso(appraisedValue)}`
            : bundleTotal != null && `Appraised value ${peso(bundleTotal)}`,
          scoring?.actualLtv != null && `LTV ${scoring.actualLtv.toFixed(2)}%`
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
              scoring.finalAssessment.creditRecommendation.selected,
              riskDrivers.length > 0 && `Risk drivers: ${riskDrivers.join(', ')}`
            )
          : '',
      },
    },
    dscr,
    collaterals: collectCollaterals(review),
    appraisalTotal: bundleTotal,
    creditScoring: scoringSnapshot,
    paymentHistory,
    riskDrivers,
    keyCondition: callReport.reasonKeyCondition,
  };
}
