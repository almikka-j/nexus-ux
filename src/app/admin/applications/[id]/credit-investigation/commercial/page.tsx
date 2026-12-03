import type { Metadata } from 'next';

import { CiReportFormView } from 'src/sections/admin/credit-investigation/ci-report-form-view';

// ----------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'Commercial CI Report | HHC LMS Admin',
};

export default function Page() {
  return <CiReportFormView type="commercial" />;
}
