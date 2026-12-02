import type { Metadata } from 'next';

import { PresentationResultView } from 'src/sections/admin/presentation/presentation-result-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Presentation Report | HHC LMS Admin',
};

export default function Page() {
  return <PresentationResultView />;
}
