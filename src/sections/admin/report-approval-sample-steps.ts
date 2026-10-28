// src/sections/admin/report-approval-sample-steps.ts
//
// Report Approvals is a demo surface: every approval request should open
// already filled in and waiting on a decision, so the Approve / Decline
// buttons are there to try. This picks the ONE next sample step to apply
// (the hook in report-approval-samples.ts runs it, re-renders, and asks
// again) — in pipeline order — and returns null once every request is
// actionable.
//
// It never overrides a real decision: a declined call report, a declined
// appraisal fee, or an approved/declined financial report is left alone.

export type ReportApprovalSampleStep =
  | 'load-application'
  | 'submit-call-report'
  | 'create-appraisal-bundles'
  | 'submit-appraisal-fee'
  | 'approve-appraisal-fee'
  | 'receive-appraisal-payment'
  | 'submit-appraisal-report'
  | 'fill-credit-scoring'
  | 'submit-credit-scoring'
  | 'fill-financial-reports'
  | 'submit-financial-report';

export type ReportApprovalSampleInput = {
  hasApplication: boolean;
  callReport: { status: 'not-submitted' | 'pending-approval' | 'approved'; declined: boolean };
  appraisal: {
    bundleCount: number;
    hasEligibleGroups: boolean;
    bundles: {
      feeNeeded: string | null;
      feeStatus: string;
      reportSubmitted: boolean;
    }[];
    paymentReceived: boolean;
  };
  creditScoring: { status: 'not-submitted' | 'pending-approval'; filled: boolean };
  financial: { anyFilled: boolean; unsubmittedFilledParts: string[] };
};

export function nextReportApprovalSampleStep(input: ReportApprovalSampleInput): ReportApprovalSampleStep | null {
  if (!input.hasApplication) return 'load-application';

  if (input.callReport.status === 'not-submitted' && !input.callReport.declined) return 'submit-call-report';

  const { appraisal } = input;
  if (appraisal.bundleCount === 0) {
    if (appraisal.hasEligibleGroups) return 'create-appraisal-bundles';
  } else {
    const needsFee = appraisal.bundles.filter((bundle) => bundle.feeNeeded === 'yes');
    if (needsFee.some((bundle) => bundle.feeStatus === 'not-submitted')) return 'submit-appraisal-fee';
    if (needsFee.some((bundle) => bundle.feeStatus === 'pending-approval')) return 'approve-appraisal-fee';
    // A declined fee is a real decision — its bundle stays as it is.
    const reportable = appraisal.bundles.filter(
      (bundle) => !bundle.reportSubmitted && (bundle.feeNeeded !== 'yes' || bundle.feeStatus === 'approved')
    );
    if (reportable.length > 0) {
      const waitsOnPayment = reportable.some((bundle) => bundle.feeNeeded === 'yes');
      if (waitsOnPayment && !appraisal.paymentReceived) return 'receive-appraisal-payment';
      return 'submit-appraisal-report';
    }
  }

  if (input.creditScoring.status === 'not-submitted') {
    return input.creditScoring.filled ? 'submit-credit-scoring' : 'fill-credit-scoring';
  }

  if (!input.financial.anyFilled) return 'fill-financial-reports';
  if (input.financial.unsubmittedFilledParts.length > 0) return 'submit-financial-report';

  return null;
}
