'use client';

import { useAdmin } from 'src/auth/admin-context';

// ----------------------------------------------------------------------
// Corrections to values from the application (docs/250-application-profile.md)
// — kept on the Borrower Profile (older sessions kept them on the
// application) — so the application itself can flag them: field key → the
// latest correction (new value, who, when, what it was).
// ----------------------------------------------------------------------

export type ProfileCorrection = { to: string; by: string; at: string; from: string };

export function useProfileCorrections(): Record<string, ProfileCorrection> {
  const { review } = useAdmin();
  const { applicationProfile, borrowerProfile } = review;
  const overrides = { ...applicationProfile.overrides, ...borrowerProfile.overrides };
  const audit = [...applicationProfile.audit, ...borrowerProfile.audit].sort((a, b) => a.at.localeCompare(b.at));
  const corrections: Record<string, ProfileCorrection> = {};
  Object.keys(overrides).forEach((field) => {
    const last = [...audit].reverse().find((entry) => entry.field === field);
    if (last) corrections[field] = { to: overrides[field], by: last.by, at: last.at, from: last.from };
  });
  return corrections;
}
