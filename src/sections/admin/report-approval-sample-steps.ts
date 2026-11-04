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
// It never approves an appraisal fee or records its payment either — those
// are the officer's own clicks on Fee Approvals and Payment. A bundle's
// sample report is only filled once its fee is approved and paid (or no
// fee is needed).
//
// `scope` limits a page to its own process: an approval detail page fills
// in only its own request; the Report Approvals list fills in all of them.

export type ReportApprovalSampleStep =
  | 'load-application'
  | 'submit-call-report'
  | 'create-appraisal-bundles'
  | 'submit-appraisal-fee'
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
  creditScoring: { status: 'not-submitted' | 'pending-approval' | 'approved' | 'declined'; filled: boolean };
  financial: { anyFilled: boolean; unsubmittedFilledParts: string[] };
};

export type ReportApprovalSampleScope = 'all' | 'call-report' | 'appraisal' | 'credit-scoring' | 'financial-report';

export function nextReportApprovalSampleStep(
  input: ReportApprovalSampleInput,
  scope: ReportApprovalSampleScope = 'all'
): ReportApprovalSampleStep | null {
  if (!input.hasApplication) return 'load-application';
  const includes = (kind: Exclude<ReportApprovalSampleScope, 'all'>) => scope === 'all' || scope === kind;

  if (includes('call-report') && input.callReport.status === 'not-submitted' && !input.callReport.declined) {
    return 'submit-call-report';
  }

  const { appraisal } = input;
  if (includes('appraisal')) {
    if (appraisal.bundleCount === 0) {
      if (appraisal.hasEligibleGroups) return 'create-appraisal-bundles';
    } else {
      if (appraisal.bundles.some((bundle) => bundle.feeNeeded === 'yes' && bundle.feeStatus === 'not-submitted')) {
        return 'submit-appraisal-fee';
      }
      // Fee approval and payment stay manual; a declined fee stays declined.
      const reportable = appraisal.bundles.some(
        (bundle) =>
          !bundle.reportSubmitted &&
          (bundle.feeNeeded !== 'yes' || (bundle.feeStatus === 'approved' && appraisal.paymentReceived))
      );
      if (reportable) return 'submit-appraisal-report';
    }
  }

  if (includes('credit-scoring') && input.creditScoring.status === 'not-submitted') {
    return input.creditScoring.filled ? 'submit-credit-scoring' : 'fill-credit-scoring';
  }

  if (includes('financial-report')) {
    if (!input.financial.anyFilled) return 'fill-financial-reports';
    if (input.financial.unsubmittedFilledParts.length > 0) return 'submit-financial-report';
  }

  return null;
}
