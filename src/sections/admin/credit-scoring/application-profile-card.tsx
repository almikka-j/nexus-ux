'use client';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { StatusBadge, adminCardSx, adminFieldSx, AdminLabeledField } from 'src/components/admin-ui';

import { CreditScoringCardHeading } from './credit-scoring-card-heading';

import type { CreditScoringProfile } from './credit-scoring-types';

// Application Profile — label-above fields (AdminLabeledField) in three
// columns, each with a grey note on where its value came from, and a
// "Changed" badge when it differs from the prefilled value.

type Props = {
  profile: CreditScoringProfile;
  original: CreditScoringProfile;
  /** Per-field source notes shown under the fields. */
  hints?: Partial<Record<keyof CreditScoringProfile, string>>;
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

const fields: Array<{ key: keyof CreditScoringProfile; label: string; type?: string }> = [
  { key: 'product', label: 'Product' },
  { key: 'accountType', label: 'Account Type' },
  { key: 'incomeSource', label: 'Income Source' },
  { key: 'collateralType', label: 'Collateral Type' },
  { key: 'dscrBasis', label: 'DSCR Basis' },
  { key: 'requestedAmount', label: 'Requested Amount (₱)', type: 'number' },
  { key: 'existingPgfcExposure', label: 'Existing PGFC Exposure (₱)', type: 'number' },
  { key: 'relationshipMonths', label: 'Relationship Months', type: 'number' },
  { key: 'evaluationDate', label: 'Evaluation Date', type: 'date' },
  { key: 'borrowerName', label: 'Borrower / Account Name' },
];

export function ApplicationProfileCard({ profile, original, hints = {}, disabled, onChange }: Props) {
  return (
    <Box id="credit-profile" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <CreditScoringCardHeading
        title="Application Profile"
        subtitle={
          <>
            Editable scoring inputs; source changes are clearly marked.
            <Typography component="span" sx={{ display: 'block', fontSize: 11, color: '#98A1B3', mt: 0.25 }}>
              CHANGED = differs from the prefilled value
            </Typography>
          </>
        }
      />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, columnGap: 2, rowGap: 2 }}>
        {fields.map(({ key, label, type }) => {
          const changed = profile[key] !== original[key];
          const selectOptions = options[key as keyof typeof options];
          const current = profile[key] ?? '';
          return (
            <AdminLabeledField
              key={key}
              label={label}
              helper={hints[key]}
              badge={changed ? <StatusBadge tone="warning" label="Changed" /> : undefined}
            >
              {selectOptions ? (
                <TextField
                  select
                  fullWidth
                  size="small"
                  value={current}
                  disabled={disabled}
                  onChange={(event) => onChange({ [key]: event.target.value })}
                  SelectProps={{ displayEmpty: true }}
                  sx={adminFieldSx}
                >
                  <MenuItem value="">
                    <em>Select…</em>
                  </MenuItem>
                  {selectOptions.map(([value, optionLabel]) => (
                    <MenuItem key={value} value={value}>
                      {optionLabel}
                    </MenuItem>
                  ))}
                </TextField>
              ) : (
                <TextField
                  fullWidth
                  size="small"
                  type={type}
                  value={current}
                  disabled={disabled}
                  onChange={(event) =>
                    onChange({
                      [key]: type === 'number' ? (event.target.value === '' ? null : Number(event.target.value)) : event.target.value,
                    })
                  }
                  sx={adminFieldSx}
                />
              )}
            </AdminLabeledField>
          );
        })}
      </Box>
    </Box>
  );
}
