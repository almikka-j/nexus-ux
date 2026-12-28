// One co-maker, the same everywhere (2026-12-28): the Call Report (item 9), the Application Profile's
// Co-Maker, the Amortization Schedule, and the PN's Signatories and Co-makers all add / edit these
// fields with the one ComakerForm (./comaker-form.tsx). `completeName` is built from the name parts —
// kept so the reports and older readers have the whole name.

export type Comaker = {
  id: string;
  prefix: string;
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  relationshipToBorrower: string;
  birthday: string;
  birthplace: string;
  citizenship: string;
  civilStatus: string;
  contactNumber: string;
  monthlyIncome: string;
  completeAddress: string;
  occupationEmployerName: string;
  yearsInEmploymentBusiness: string;
  primaryIdTypeAndNumber: string;
  secondaryIdTypeAndNumber: string;
  remarks: string;
  completeName: string;
};

export const COMAKER_NAME_KEYS = ['prefix', 'firstName', 'middleName', 'lastName', 'suffix'] as const;

export function createComakerEntry(): Comaker {
  return {
    id: crypto.randomUUID(),
    prefix: '',
    firstName: '',
    middleName: '',
    lastName: '',
    suffix: '',
    relationshipToBorrower: '',
    birthday: '',
    birthplace: '',
    citizenship: '',
    civilStatus: '',
    contactNumber: '',
    monthlyIncome: '',
    completeAddress: '',
    occupationEmployerName: '',
    yearsInEmploymentBusiness: '',
    primaryIdTypeAndNumber: '',
    secondaryIdTypeAndNumber: '',
    remarks: '',
    completeName: '',
  };
}

/** "Mr. Jose Reyes Santos Jr." */
export function comakerFullName(parts: Partial<Pick<Comaker, (typeof COMAKER_NAME_KEYS)[number]>>): string {
  return COMAKER_NAME_KEYS.map((key) => (parts[key] ?? '').trim())
    .filter(Boolean)
    .join(' ');
}

/** The co-maker with `completeName` rebuilt from its name parts. */
export function withComakerName<T extends Comaker>(comaker: T): T {
  return { ...comaker, completeName: comakerFullName(comaker) };
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** Any stored co-maker — the old shapes too (Amortization / PN: name · relationship · address; the
 * profile: relation; CI: occupation) — as a full Comaker. A whole name kept on its own goes into First
 * Name until it is edited, so nothing is lost. */
export function hydrateComaker(stored: unknown): Comaker {
  const value = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  const base = createComakerEntry();
  const merged: Comaker = { ...base };
  (Object.keys(base) as (keyof Comaker)[]).forEach((key) => {
    if (typeof value[key] === 'string') merged[key] = value[key] as string;
  });
  if (!merged.id) merged.id = base.id;
  merged.relationshipToBorrower ||= text(value.relationship) || text(value.relation);
  merged.completeAddress ||= text(value.address);
  merged.occupationEmployerName ||= text(value.occupation);
  const wholeName = merged.completeName.trim() || text(value.name).trim();
  if (!comakerFullName(merged) && wholeName) merged.firstName = wholeName;
  return withComakerName(merged);
}

/** Named co-makers only (the reports and the PN sign these). */
export const namedComakers = <T extends Comaker>(list: T[]) => list.filter((comaker) => comaker.completeName.trim());
