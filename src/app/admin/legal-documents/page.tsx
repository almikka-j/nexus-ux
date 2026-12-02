import type { Metadata } from 'next';

import { LegalDocumentsView } from 'src/sections/admin/legal-documents-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Legal Document Management | HHC LMS',
};

export default function Page() {
  return <LegalDocumentsView />;
}
