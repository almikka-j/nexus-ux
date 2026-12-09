import type { Metadata } from 'next';

import { AppraisalApproverBundleView } from 'src/sections/admin/appraisal-approver-bundle-view';
import { CallReportApprovalBundleView } from 'src/sections/admin/call-report-approval-bundle-view';
import { CreditApprovalApprovalDetailView } from 'src/sections/admin/credit-approval/credit-approval-approval-detail-view';
import { CreditScoringApprovalDetailView } from 'src/sections/admin/credit-scoring/credit-scoring-approval-detail-view';
import { FinancialReportApprovalView } from 'src/sections/admin/financial-report-approval-view';
import { PresentationApprovalDetailView } from 'src/sections/admin/presentation/presentation-approval-detail-view';
import { MemorandumApprovalDetailView } from 'src/sections/admin/reviews-approval/memorandum-approval-detail-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Report Approvals | HHC LMS',
};

export default function Page({ params }: { params: { kind: string } }) {
  // `kind` is a real discriminator (see paths.ts's reportApprovalsDetail()),
  // not an opaque ID — an unrecognized value (a stray URL, not something
  // the UI itself ever produces) falls back to 'call-report'.
  if (params.kind === 'appraisal') return <AppraisalApproverBundleView />;
  if (params.kind === 'credit-scoring') return <CreditScoringApprovalDetailView />;
  if (params.kind === 'credit-approval') return <CreditApprovalApprovalDetailView />;
  if (params.kind === 'financial-report') return <FinancialReportApprovalView />;
  if (params.kind === 'presentation') return <PresentationApprovalDetailView />;
  // Reviews and Approval's Memorandum Approval (docs/218, 2026-12-10).
  if (params.kind === 'memorandum') return <MemorandumApprovalDetailView />;
  return <CallReportApprovalBundleView />;
}
