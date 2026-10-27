'use client';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { StatusBadge, adminCardSx } from 'src/components/admin-ui';

import type { CreditScoringProfile } from './credit-scoring-types';

type Props = {
  profile: CreditScoringProfile;
  original: CreditScoringProfile;
  disabled?: boolean;
  onChange: (patch: Partial<CreditScoringProfile>) => void;
};

const options = {
  product: [['personal', 'Personal'], ['business', 'Business']],
  accountType: [['new', 'New'], ['existing', 'Existing']],
  incomeSource: [['employment-salary', 'Employment / Salary'], ['business', 'Business'], ['professional-self-employed', 'Professional / Self-employed'], ['rental', 'Rental'], ['remittance', 'Remittance'], ['pension', 'Pension'], ['other', 'Other']],
  collateralType: [['none-unsecured', 'None / Unsecured'], ['real-estate', 'Real Estate'], ['chattel-vehicle', 'Chattel / Vehicle'], ['machineries-equipment', 'Machineries / Equipment'], ['mixed', 'Mixed']],
  dscrBasis: [['bank-based', 'Bank-based'], ['reconstructed', 'Reconstructed']],
} as const;

function SectionTitle() {
  return <Stack direction="row" spacing={1.25} alignItems="center"><Box sx={{ width: 28, height: 28, borderRadius: '8px', bgcolor: '#1C2A6E', color: 'white', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800 }}>1</Box><Box><Typography sx={{ fontSize: 16, fontWeight: 800 }}>Application Profile</Typography><Typography sx={{ fontSize: 12, color: '#8891A6' }}>Editable scoring inputs; source changes are clearly marked.</Typography></Box></Stack>;
}

export function ApplicationProfileCard({ profile, original, disabled, onChange }: Props) {
  const fields: Array<{ key: keyof CreditScoringProfile; label: string; type?: string }> = [
    { key: 'product', label: 'Product' }, { key: 'accountType', label: 'Account type' }, { key: 'incomeSource', label: 'Income source' },
    { key: 'collateralType', label: 'Collateral type' }, { key: 'dscrBasis', label: 'DSCR basis' }, { key: 'requestedAmount', label: 'Requested amount (PHP)', type: 'number' },
    { key: 'existingPgfcExposure', label: 'Existing PGFC exposure (PHP)', type: 'number' }, { key: 'relationshipMonths', label: 'Relationship months', type: 'number' },
    { key: 'evaluationDate', label: 'Evaluation date', type: 'date' }, { key: 'borrowerName', label: 'Borrower / account name' },
  ];
  return (
    <Box id="credit-profile" sx={{ ...adminCardSx, p: { xs: 2, md: 2.5 } }}>
      <SectionTitle />
      <Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 1.5 }}>
        {fields.map(({ key, label, type }) => {
          const changed = profile[key] !== original[key];
          const selectOptions = options[key as keyof typeof options];
          const current = profile[key] ?? '';
          return (
            <Box key={key} sx={{ position: 'relative' }}>
              {selectOptions ? (
                <TextField select fullWidth size="small" label={label} value={current} disabled={disabled} onChange={(event) => onChange({ [key]: event.target.value })}>
                  <MenuItem value=""><em>Select</em></MenuItem>
                  {selectOptions.map(([value, optionLabel]) => <MenuItem key={value} value={value}>{optionLabel}</MenuItem>)}
                </TextField>
              ) : (
                <TextField fullWidth size="small" label={label} type={type} value={current} disabled={disabled} InputLabelProps={type === 'date' ? { shrink: true } : undefined} onChange={(event) => onChange({ [key]: type === 'number' ? (event.target.value === '' ? null : Number(event.target.value)) : event.target.value })} />
              )}
              {changed && <Box sx={{ position: 'absolute', top: -9, right: 8 }}><StatusBadge tone="warning" label="Changed" /></Box>}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
