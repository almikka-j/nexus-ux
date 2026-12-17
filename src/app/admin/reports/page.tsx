import type { Metadata } from 'next';

import { ReportsView } from 'src/sections/admin/reports/reports-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Reports | HHC LMS',
};

export default function Page() {
  return <ReportsView />;
}
