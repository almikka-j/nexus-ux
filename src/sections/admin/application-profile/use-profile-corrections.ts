'use client';

import { useAdmin } from 'src/auth/admin-context';

// ----------------------------------------------------------------------
// Corrections made on the Application Profile to values from the
// application (docs/250-application-profile.md) — so the application itself
// can flag them: field key → the latest correction (new value, who, when).
// ----------------------------------------------------------------------

export type ProfileCorrection = { to: string; by: string; at: string; from: string };

export function useProfileCorrections(): Record<string, ProfileCorrection> {
  const { review } = useAdmin();
  const { overrides, audit } = review.applicationProfile;
  const corrections: Record<string, ProfileCorrection> = {};
  Object.keys(overrides).forEach((field) => {
    const last = [...audit].reverse().find((entry) => entry.field === field);
    if (last) corrections[field] = { to: overrides[field], by: last.by, at: last.at, from: last.from };
  });
  return corrections;
}
