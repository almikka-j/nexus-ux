import type { CiComakerEntry, CallReportComaker, CallReportComakerChange } from 'src/auth/admin-context';

// The Call Report's Co-maker / Guarantor list (Application Validation,
// item 9): any number of co-makers, each a CallReportComakerChange with an id.

export function createComaker(): CallReportComaker {
  return {
    id: crypto.randomUUID(),
    completeName: '',
    completeAddress: '',
    contactNumber: '',
    relationshipToBorrower: '',
    occupationEmployerName: '',
    yearsInEmploymentBusiness: '',
    primaryIdTypeAndNumber: '',
    secondaryIdTypeAndNumber: '',
    remarks: '',
  };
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
      monthlyIncome: previous.find((entry) => entry.id === comaker.id)?.monthlyIncome ?? '',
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
  if (Array.isArray(stored?.comakerChanges)) return stored.comakerChanges;
  const legacy = stored?.comakerChange;
  if (!legacy?.completeName?.trim()) return [];
  // Reuse CI's entry id so its monthly income stays linked.
  const id = stored?.comakers?.[0]?.id;
  return [{ ...createComaker(), ...legacy, ...(id ? { id } : {}) }];
}
