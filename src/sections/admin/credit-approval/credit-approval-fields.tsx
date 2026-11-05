'use client';

import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';

import { AdminFieldRow } from 'src/components/admin-ui';

// The text fields of the Credit Approval report: label and 13px input on
// one line (AdminFieldRow, G24), or `outlined` — the normal form field used
// across the Call Report / CI forms (MUI label in the outline, 40px tall).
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
      <TextField
        fullWidth
        label={label}
        multiline={multiline}
        minRows={multiline ? 3 : undefined}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        InputLabelProps={{ shrink: true }}
        sx={outlinedSx}
      />
    );
  }
  return <AdminFieldRow label={label}>{field}</AdminFieldRow>;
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
    <AdminFieldRow label={label}>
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
    </AdminFieldRow>
  );
}

export type FacilityFieldKind = 'select' | 'currency' | 'percent' | 'months' | 'text';

/** A Credit Facility Summary field, like the Call Report's loan package:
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
    label,
    value,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value),
    InputLabelProps: { shrink: true },
    sx: outlinedSx,
  };
  if (kind === 'select') {
    // Keep an auto value that is not one of the options selectable.
    const items = value && !options.includes(value) ? [...options, value] : options;
    return (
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
  return <TextField {...common} InputProps={adornment} />;
}
