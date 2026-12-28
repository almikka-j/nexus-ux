import type { Metadata } from 'next';

import { ReleaseRequestDetailView } from 'src/sections/admin/release-request/release-request-detail-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Request Release | HHC LMS',
};

export default function Page() {
  return <ReleaseRequestDetailView />;
}
