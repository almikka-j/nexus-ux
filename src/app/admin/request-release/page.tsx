import type { Metadata } from 'next';

import { ReleaseRequestListView } from 'src/sections/admin/release-request/release-request-list-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Request Release | HHC LMS',
};

export default function Page() {
  return <ReleaseRequestListView />;
}
