import type { Metadata } from 'next';

import { ApplicationProfileView } from 'src/sections/admin/application-profile/application-profile-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Application Profile | HHC LMS Admin',
};

export default function Page() {
  return <ApplicationProfileView />;
}
