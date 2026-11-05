import type { Metadata } from 'next';

import { FinancialEvaluationResultView } from 'src/sections/admin/financial-evaluation-result-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Financial Evaluation Report | HHC LMS Admin',
};

export default function Page() {
  return <FinancialEvaluationResultView />;
}
