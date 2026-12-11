import type { Metadata } from 'next';

import { MemorandumApprovalDetailView } from 'src/sections/admin/reviews-approval/memorandum-approval-detail-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Memorandum Approval | HHC LMS',
};

export default function Page() {
  return <MemorandumApprovalDetailView mode="admin" />;
}
