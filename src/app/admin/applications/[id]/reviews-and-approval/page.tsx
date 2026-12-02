// src/app/admin/applications/[id]/reviews-and-approval/page.tsx
import type { Metadata } from 'next';

import { ReviewsApprovalView } from 'src/sections/admin/reviews-approval/reviews-approval-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Reviews and Approval | HHC LMS Admin',
};

export default function Page() {
  return <ReviewsApprovalView />;
}
