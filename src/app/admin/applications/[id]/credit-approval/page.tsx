// src/app/admin/applications/[id]/credit-approval/page.tsx
import type { Metadata } from 'next';

import { CreditApprovalView } from 'src/sections/admin/credit-approval/credit-approval-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Credit Approval | HHC LMS Admin',
};

export default function Page() {
  return <CreditApprovalView />;
}
