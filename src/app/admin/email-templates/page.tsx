import type { Metadata } from 'next';

import { EmailTemplatesView } from 'src/sections/admin/email-templates/email-templates-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Email Templates | HHC LMS',
};

export default function Page() {
  return <EmailTemplatesView />;
}
