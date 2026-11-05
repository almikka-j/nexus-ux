'use client';

import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';

import { AdminFieldRow, AdminLabeledField } from 'src/components/admin-ui';

// The text fields of the Credit Approval report: label and 13px input on
// one line (AdminFieldRow, G24), or `outlined` — the normal form field of
// the staging app (label above via AdminLabeledField, G28; 40px tall).
// Choices use AdminChoiceRow (G22).

// The Call Report's field look (call-report-types.tsx fieldSx).
const outlinedSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 },
  '& .MuiOutlinedInput-root:not(.MuiInputBase-multiline)': { height: 40 },
};

const fieldSx = { '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } };

export function TextInput({
  label,
  value,
  multiline,
  placeholder,
  outlined,
  onChange,
}: {
  label: string;
  value: string;
  multiline?: boolean;
  placeholder?: string;
  outlined?: boolean;
  onChange: (value: string) => void;
}) {
  const field = (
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
  );
  if (outlined) {
    return (
      <AdminLabeledField label={label}>
        <TextField
          fullWidth
          multiline={multiline}
          minRows={multiline ? 3 : undefined}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          inputProps={{ 'aria-label': label }}
          sx={outlinedSx}
        />
      </AdminLabeledField>
    );
  }
  return <AdminFieldRow label={label}>{field}</AdminFieldRow>;
}

export type FacilityFieldKind = 'select' | 'currency' | 'percent' | 'months' | 'text';

/** A Credit Facility Summary field, like the Call Report's loan package (label above):
 * ₱ / % / months adornments, or a select with a placeholder. */
export function FacilityField({
  label,
  kind,
  value,
  options = [],
  onChange,
}: {
  label: string;
  kind: FacilityFieldKind;
  value: string;
  options?: string[];
  onChange: (value: string) => void;
}) {
  const common = {
    fullWidth: true,
    value,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value),
    inputProps: { 'aria-label': label },
    sx: outlinedSx,
  };
  if (kind === 'select') {
    // Keep an auto value that is not one of the options selectable.
    const items = value && !options.includes(value) ? [...options, value] : options;
    return (
      <AdminLabeledField label={label}>
        <TextField {...common} select SelectProps={{ displayEmpty: true }}>
          <MenuItem value="" disabled>
            Select {label.toLowerCase()}
          </MenuItem>
          {items.map((option) => (
            <MenuItem key={option} value={option} sx={{ fontSize: 13 }}>
              {option}
            </MenuItem>
          ))}
        </TextField>
      </AdminLabeledField>
    );
  }
  const adornment =
    kind === 'currency'
      ? { startAdornment: <InputAdornment position="start">₱</InputAdornment> }
      : kind === 'percent'
        ? { endAdornment: <InputAdornment position="end">%</InputAdornment> }
        : kind === 'months'
          ? { endAdornment: <InputAdornment position="end">months</InputAdornment> }
          : undefined;
  return (
    <AdminLabeledField label={label}>
      <TextField {...common} InputProps={adornment} />
    </AdminLabeledField>
  );
}
