import type { CiComakerEntry, CallReportComaker, CallReportComakerChange } from 'src/auth/admin-context';

import { hydrateComaker, createComakerEntry } from '../comakers/comaker';

// The Call Report's Co-maker / Guarantor list (Application Validation,
// item 9): any number of co-makers, each a CallReportComakerChange with an id.

export function createComaker(): CallReportComaker {
  return createComakerEntry();
}

/** The CiComakerEntry list CI's pre-fill reads: every named co-maker, keeping
 * the monthly income CI already has for it (no Call Report equivalent). */
export function toCiComakers(list: CallReportComaker[], previous: CiComakerEntry[]): CiComakerEntry[] {
  return list
    .filter((comaker) => comaker.completeName.trim())
    .map((comaker) => ({
      id: comaker.id,
      name: comaker.completeName,
      relationshipToBorrower: comaker.relationshipToBorrower,
      address: comaker.completeAddress,
      contactNumber: comaker.contactNumber,
      occupation: comaker.occupationEmployerName,
      monthlyIncome: comaker.monthlyIncome || (previous.find((entry) => entry.id === comaker.id)?.monthlyIncome ?? ''),
    }));
}

/** Stored call reports from before the list kept a single `comakerChange`. */
export function hydrateComakers(
  stored:
    | {
        comakerChanges?: CallReportComaker[];
        comakerChange?: Partial<CallReportComakerChange>;
        comakers?: CiComakerEntry[];
      }
    | undefined
): CallReportComaker[] {
  // Every stored co-maker as the universal one (2026-12-28) — older ones gain the new fields.
  if (Array.isArray(stored?.comakerChanges)) return stored.comakerChanges.map(hydrateComaker);
  const legacy = stored?.comakerChange;
  if (!legacy?.completeName?.trim()) return [];
  // Reuse CI's entry id so its monthly income stays linked.
  const id = stored?.comakers?.[0]?.id;
  return [hydrateComaker({ ...legacy, ...(id ? { id } : {}) })];
}
