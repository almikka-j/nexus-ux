import type { Metadata } from 'next';

import { CreditApprovalResultView } from 'src/sections/admin/credit-approval/credit-approval-result-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Credit Approval Report | HHC LMS Admin',
};

export default function Page() {
  return <CreditApprovalResultView />;
}
