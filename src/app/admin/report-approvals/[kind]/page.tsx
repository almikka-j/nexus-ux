import type { Metadata } from 'next';

import { MemorandumApprovalDetailView } from 'src/sections/admin/reviews-approval/memorandum-approval-detail-view';

import { AppraisalApproverBundleView } from 'src/sections/admin/appraisal-approver-bundle-view';
import { CallReportApprovalBundleView } from 'src/sections/admin/call-report-approval-bundle-view';
import { CreditApprovalApprovalDetailView } from 'src/sections/admin/credit-approval/credit-approval-approval-detail-view';
import { CreditScoringApprovalDetailView } from 'src/sections/admin/credit-scoring/credit-scoring-approval-detail-view';
import { FinancialReportApprovalView } from 'src/sections/admin/financial-report-approval-view';
import { PresentationApprovalDetailView } from 'src/sections/admin/presentation/presentation-approval-detail-view';
import { LoanProcessingApprovalDetailView } from 'src/sections/admin/loan-processing/loan-processing-approval-detail-view';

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
  // Memorandum Approval's vote (2026-12-10) — the committees vote here; the admin's result and
  // decision are on the Memorandum Approval nav's page.
  if (params.kind === 'memorandum') return <MemorandumApprovalDetailView mode="vote" />;
  // Loan Processing's Check → Approve (2026-12-14).
  if (params.kind === 'processing-slip') return <LoanProcessingApprovalDetailView doc="loanAvailment" />;
  if (params.kind === 'amortization-schedule') return <LoanProcessingApprovalDetailView doc="amortization" />;
  // PN & Disclosure (2026-12-16) — both documents, one Check → Approve.
  if (params.kind === 'pn-disclosure') return <LoanProcessingApprovalDetailView doc="pnDisclosure" />;
  // Request Release (2026-12-29) — Check → Note → Approve.
  if (params.kind === 'release-request') return <LoanProcessingApprovalDetailView doc="releaseRequest" />;
  return <CallReportApprovalBundleView />;
}
