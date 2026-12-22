import type { Metadata } from 'next';

import { PnDisclosureListView } from 'src/sections/admin/pn-disclosure/pn-disclosure-list-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'PN & Disclosure | HHC LMS',
};

export default function Page() {
  return <PnDisclosureListView />;
}
