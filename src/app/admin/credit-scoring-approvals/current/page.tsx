import type { Metadata } from 'next';

import { CreditScoringApprovalDetailView } from 'src/sections/admin/credit-scoring/credit-scoring-approval-detail-view';

export const metadata: Metadata = { title: 'Credit Scoring Approval | HHC LMS' };

export default function Page() { return <CreditScoringApprovalDetailView />; }
