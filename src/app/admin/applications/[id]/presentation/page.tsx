// src/app/admin/applications/[id]/presentation/page.tsx
import type { Metadata } from 'next';

import { PresentationView } from 'src/sections/admin/presentation/presentation-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Presentation | HHC LMS Admin',
};

export default function Page() {
  return <PresentationView />;
}
