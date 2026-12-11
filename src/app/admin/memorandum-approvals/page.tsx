import type { Metadata } from 'next';

import { MemorandumApprovalsView } from 'src/sections/admin/reviews-approval/memorandum-approvals-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Memorandum Approval | HHC LMS',
};

export default function Page() {
  return <MemorandumApprovalsView />;
}
