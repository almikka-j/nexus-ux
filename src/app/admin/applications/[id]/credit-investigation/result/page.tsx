import type { Metadata } from 'next';

import { CreditInvestigationResultView } from 'src/sections/admin/credit-investigation/ci-report-result-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'CI Report | HHC LMS Admin',
};

export default function Page() {
  return <CreditInvestigationResultView />;
}
