import type { Metadata } from 'next';

import { CreditScoringApprovalsView } from 'src/sections/admin/credit-scoring/credit-scoring-approvals-view';

export const metadata: Metadata = { title: 'Credit Scoring Approvals | HHC LMS' };

export default function Page() { return <CreditScoringApprovalsView />; }
