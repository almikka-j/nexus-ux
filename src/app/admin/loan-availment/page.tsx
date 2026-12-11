import type { Metadata } from 'next';

import { LoanAvailmentListView } from 'src/sections/admin/loan-availment/loan-availment-list-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Loan Availment | HHC LMS',
};

export default function Page() {
  return <LoanAvailmentListView />;
}
