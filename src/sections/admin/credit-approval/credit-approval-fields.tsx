'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { adminTypographySx, AdminSegmentedControl } from 'src/components/admin-ui';

// The fill-in fields of the Credit Approval report (form-field pattern,
// docs/225 §6): label above, 13px input, segmented control for choices.

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } };

export const twoColumnSx = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } };

function FieldLabel({ children }: { children: ReactNode }) {
  return <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#3B4256', mb: 0.75 }}>{children}</Typography>;
}

export function TextInput({
  label,
  value,
  multiline,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  multiline?: boolean;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <Box>
      <FieldLabel>{label}</FieldLabel>
      <TextField
        fullWidth
        size="small"
        multiline={multiline}
        minRows={multiline ? 3 : undefined}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        inputProps={{ 'aria-label': label }}
        sx={fieldSx}
      />
    </Box>
  );
}

export function ChoiceInput<T extends string>({
  label,
  value,
  options,
  hint,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  hint?: string;
  onChange: (value: T) => void;
}) {
  return (
    <Box>
      <FieldLabel>{label}</FieldLabel>
      <Box sx={{ overflowX: 'auto' }}>
        <AdminSegmentedControl value={value} options={options} onChange={onChange} />
      </Box>
      {hint && <Typography sx={{ ...adminTypographySx.meta, mt: 0.75 }}>{hint}</Typography>}
    </Box>
  );
}
