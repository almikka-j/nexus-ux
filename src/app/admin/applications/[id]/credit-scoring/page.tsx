// src/app/admin/applications/[id]/credit-scoring/page.tsx
import type { Metadata } from 'next';

import { CreditScoringView } from 'src/sections/admin/credit-scoring/credit-scoring-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Credit Scoring | HHC LMS Admin',
};

export default function Page() {
  return <CreditScoringView />;
}
