import type { ReactNode } from 'react';

import { AdminCardHeading } from 'src/components/admin-ui';

// The heading every Credit Scoring card opens with — the shared AdminCardHeading (G44).
export function CreditScoringCardHeading({ title, subtitle, action }: { title: string; subtitle: ReactNode; action?: ReactNode }) {
  return <AdminCardHeading title={title} subtitle={subtitle} action={action} />;
}
