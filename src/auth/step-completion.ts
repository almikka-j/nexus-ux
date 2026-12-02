import type { ReviewStep, ApplicationReview, StepTimestamps } from './admin-context';

// ----------------------------------------------------------------------
// When each step was completed (review.stepCompletedAt) — the counterpart
// of review.stepTimestamps (when it was first opened). A step counts as
// completed by its own outcome; the stamp is set the first time that holds
// and cleared if the step is reopened (e.g. Revise, Reconsideration).
// ----------------------------------------------------------------------

export const STEP_COMPLETED: Record<ReviewStep, (review: ApplicationReview) => boolean> = {
  creditChecking: (review) => review.creditChecking.decision !== 'pending',
  reconsideration: (review) => review.reconsideration.decision !== 'pending',
  callReport: (review) => review.callReport.callReportApprovalStatus === 'approved',
  requirementChecklist: (review) => review.requirementChecklist.endorsed,
  creditInvestigation: (review) => review.creditInvestigation.decision !== 'pending',
  appraisal: (review) => review.appraisal.passed !== null,
  financialEvaluation: (review) => review.cashFlowStatement.decision !== 'pending',
  creditScoring: (review) => review.creditScoring.approvalStatus === 'approved',
  creditApproval: (review) => review.creditApproval.decision !== '' && review.creditApproval.decision !== 'returned',
  // No outcome rule yet and no "presented" step: never stamped completed (2026-11-26).
  presentation: () => false,
  // Legal is done once the legal team decides Docs in Order (docs/220-legal.md).
  // Reviews and Approval is done once it proceeds to Legal (docs/218-reviews-and-approval.md).
  reviewsApproval: (review) => review.reviewsApproval?.decision === 'proceed-legal',
  legal: (review) => review.legal.decision === 'docs-in-order',
};

/** The completion stamps for `review` — the same object when nothing changed. */
export function syncStepCompletion(review: ApplicationReview, now: string): StepTimestamps {
  const current = review.stepCompletedAt;
  let next: StepTimestamps | null = null;
  (Object.keys(STEP_COMPLETED) as ReviewStep[]).forEach((step) => {
    const done = STEP_COMPLETED[step](review);
    if (done && !current[step]) next = { ...(next ?? current), [step]: now };
    if (!done && current[step]) {
      const { [step]: _removed, ...rest } = next ?? current;
      next = rest;
    }
  });
  return next ?? current;
}
