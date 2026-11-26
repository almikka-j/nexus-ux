// src/app/admin/applications/[id]/legal/page.tsx
import type { Metadata } from 'next';

import { LegalView } from 'src/sections/admin/legal/legal-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Legal | HHC LMS Admin',
};

export default function Page() {
  return <LegalView />;
}
