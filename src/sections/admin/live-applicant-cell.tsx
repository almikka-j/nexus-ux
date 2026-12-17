'use client';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { AdminTablePrimaryCell } from 'src/components/admin-ui';

// The live application's first cell in a list / queue table (2026-12-16), like the Application List's:
// the name opens the Applicant Profile, the loan number under it the Application Profile. Both are
// their own click targets — the row's own click still opens the step.

export function LiveApplicantCell({ name, email, subtitle }: { name: string; email: string; subtitle: string }) {
  const router = useRouter();
  const id = encodeURIComponent(email);
  return (
    <AdminTablePrimaryCell
      seed={email}
      title={name}
      subtitle={subtitle}
      onTitleClick={(event) => {
        event.stopPropagation();
        router.push(paths.admin.applicantProfile(id));
      }}
      onSubtitleClick={(event) => {
        event.stopPropagation();
        router.push(paths.admin.applicationProfile(id));
      }}
    />
  );
}
