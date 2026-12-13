import type { Metadata } from 'next';

import { LoanAvailmentDetailView } from 'src/sections/admin/loan-availment/loan-availment-detail-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Processing Slip | HHC LMS',
};

export default function Page() {
  return <LoanAvailmentDetailView />;
}
