import Box from '@mui/material/Box';

import { CIVIL_STATUSES, PREFIXES } from 'src/utils/borrower-options';

import { AdminInlineEdit } from 'src/components/admin-ui';

import { FacilityField } from '../credit-approval/credit-approval-fields';
import { COMAKER_NAME_KEYS, comakerFullName } from './comaker';

import type { Comaker } from './comaker';

// The one Co-maker form (2026-12-28) — every Add / Edit Co-maker (and the PN's Add Signatory) uses it,
// so the fields never differ between pages. Three per row, no empty slot (docs/225 § Co-maker form):
//   First Name * · Middle Name · Last Name *
//   Prefix · Suffix · Relationship to Borrower
//   Birthdate · Birthplace · Citizenship
//   Civil Status · Contact Number · Monthly Income
//   Complete Address (the row)
//   Occupation: Employer / Business Name · Years in Employment / Business · Primary ID
//   Secondary ID · Remarks / Others (two columns)

const grid = {
  display: 'grid',
  columnGap: 2,
  rowGap: 3,
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
} as const;

/** First and Last Name are required. */
export const comakerComplete = (comaker: Pick<Comaker, 'firstName' | 'lastName'>) => !!comaker.firstName.trim() && !!comaker.lastName.trim();

/** The fields alone — for a list edited in place (the Call Report's item 9). A name change also
 * rebuilds `completeName`. */
export function ComakerFields({ value, onChange }: { value: Comaker; onChange: (fields: Partial<Comaker>) => void }) {
  const set = (key: keyof Comaker) => (next: string) => {
    const fields: Partial<Comaker> = { [key]: key === 'contactNumber' ? next.replace(/[^\d+]/g, '') : next };
    if ((COMAKER_NAME_KEYS as readonly string[]).includes(key)) fields.completeName = comakerFullName({ ...value, ...fields });
    onChange(fields);
  };
  return (
    <Box sx={grid}>
      <FacilityField label="First Name *" kind="text" value={value.firstName} onChange={set('firstName')} />
      <FacilityField label="Middle Name" kind="text" value={value.middleName} onChange={set('middleName')} />
      <FacilityField label="Last Name *" kind="text" value={value.lastName} onChange={set('lastName')} />
      <FacilityField label="Prefix" kind="select" options={PREFIXES} value={value.prefix} onChange={set('prefix')} />
      <FacilityField label="Suffix" kind="text" value={value.suffix} onChange={set('suffix')} />
      <FacilityField label="Relationship to Borrower" kind="text" value={value.relationshipToBorrower} onChange={set('relationshipToBorrower')} />
      <FacilityField label="Birthdate" kind="date" value={value.birthday} onChange={set('birthday')} />
      <FacilityField label="Birthplace" kind="text" value={value.birthplace} onChange={set('birthplace')} />
      <FacilityField label="Citizenship" kind="text" value={value.citizenship} onChange={set('citizenship')} />
      <FacilityField label="Civil Status" kind="select" options={CIVIL_STATUSES} value={value.civilStatus} onChange={set('civilStatus')} />
      <FacilityField label="Contact Number" kind="text" value={value.contactNumber} onChange={set('contactNumber')} />
      <FacilityField label="Monthly Income" kind="currency" value={value.monthlyIncome} onChange={set('monthlyIncome')} />
      <Box sx={{ gridColumn: '1 / -1' }}>
        <FacilityField label="Complete Address" kind="text" value={value.completeAddress} onChange={set('completeAddress')} />
      </Box>
      <FacilityField label="Occupation: Employer / Business Name" kind="text" value={value.occupationEmployerName} onChange={set('occupationEmployerName')} />
      <FacilityField label="Years in Employment / Business" kind="text" value={value.yearsInEmploymentBusiness} onChange={set('yearsInEmploymentBusiness')} />
      <FacilityField label="Primary ID – Type & ID No." kind="text" value={value.primaryIdTypeAndNumber} onChange={set('primaryIdTypeAndNumber')} />
      <FacilityField label="Secondary ID – Type & ID No." kind="text" value={value.secondaryIdTypeAndNumber} onChange={set('secondaryIdTypeAndNumber')} />
      <Box sx={{ gridColumn: { sm: 'span 1', md: 'span 2' } }}>
        <FacilityField label="Remarks / Others" kind="text" value={value.remarks} onChange={set('remarks')} />
      </Box>
    </Box>
  );
}

/** The fields in an inline edit (Cancel + Save), open only while adding or editing one entry. */
export function ComakerForm({
  value,
  onChange,
  onCancel,
  onSave,
  saveLabel = 'Save Co-maker',
}: {
  value: Comaker;
  onChange: (fields: Partial<Comaker>) => void;
  onCancel: () => void;
  onSave: () => void;
  saveLabel?: string;
}) {
  return (
    <AdminInlineEdit saveLabel={saveLabel} onCancel={onCancel} onSave={onSave} saveDisabled={!comakerComplete(value)}>
      <ComakerFields value={value} onChange={onChange} />
    </AdminInlineEdit>
  );
}
