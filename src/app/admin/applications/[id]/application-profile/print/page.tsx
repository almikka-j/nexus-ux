import type { Metadata } from 'next';

import { ApplicationProfilePrintView } from 'src/sections/admin/application-profile/application-profile-print-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Application Profile (PDF) | HHC LMS Admin',
};

export default function Page() {
  return <ApplicationProfilePrintView />;
}
