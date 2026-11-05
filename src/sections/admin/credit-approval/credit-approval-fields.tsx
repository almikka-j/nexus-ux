'use client';

import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

// The text fields of the Credit Approval report (form-field pattern,
// docs/225 §6): label above, 13px input. Choices use AdminChoiceRow (G22).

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

export function SelectInput<T extends string>({
  label,
  value,
  options,
  placeholder,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  placeholder: string;
  onChange: (value: T) => void;
}) {
  return (
    <Box>
      <FieldLabel>{label}</FieldLabel>
      <TextField
        select
        fullWidth
        size="small"
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        SelectProps={{ displayEmpty: true }}
        inputProps={{ 'aria-label': label }}
        sx={fieldSx}
      >
        <MenuItem value="" disabled>
          {placeholder}
        </MenuItem>
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value} sx={{ fontSize: 13 }}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
    </Box>
  );
}
