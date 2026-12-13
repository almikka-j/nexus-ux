import type { Metadata } from 'next';

import { AmortizationDetailView } from 'src/sections/admin/amortization-schedule/amortization-detail-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Amortization Schedule | HHC LMS',
};

export default function Page() {
  return <AmortizationDetailView />;
}
