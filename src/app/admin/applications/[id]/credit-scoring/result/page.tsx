import type { Metadata } from 'next';

import { CreditScoringResultView } from 'src/sections/admin/credit-scoring/credit-scoring-result-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Credit Scoring Report | HHC LMS Admin',
};

export default function Page() {
  return <CreditScoringResultView />;
}
