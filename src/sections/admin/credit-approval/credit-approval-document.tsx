'use client';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { isCreditApprovalLocked } from './credit-approval-state';
import { buildCreditApprovalReport } from './credit-approval-report';
import { collectCreditApprovalSource } from './credit-approval-source';
import { CreditApprovalReportContent } from './credit-approval-report-content';

// The read-only Credit Approval report shared by the preview dialog and the
// result page: the frozen submission once locked, the live report otherwise.
export function CreditApprovalDocument() {
  const { review } = useAdmin();
  const { signUpData, application } = useRegistration();

  if (!signUpData) return null;

  const draft = review.creditApproval;
  const snapshot = isCreditApprovalLocked(draft) ? draft.submittedSnapshot : null;
  const source = snapshot?.source ?? collectCreditApprovalSource(signUpData, application, review);
  const report = snapshot?.report ?? buildCreditApprovalReport(source);

  return (
    <CreditApprovalReportContent
      source={source}
      report={report}
      draft={draft}
      applicantId={encodeURIComponent(signUpData.email)}
      assignedOfficer={application.assignedOfficer}
      editable={false}
      onChange={() => {}}
    />
  );
}
