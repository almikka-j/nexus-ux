import type { Metadata } from 'next';

import { PnDisclosureDetailView } from 'src/sections/admin/pn-disclosure/pn-disclosure-detail-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'PN & Disclosure | HHC LMS',
};

export default function Page() {
  return <PnDisclosureDetailView />;
}
