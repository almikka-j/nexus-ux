import type { Metadata } from 'next';

import { AmortizationListView } from 'src/sections/admin/amortization-schedule/amortization-list-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Amortization Schedule | HHC LMS',
};

export default function Page() {
  return <AmortizationListView />;
}
