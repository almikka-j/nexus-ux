'use client';

import type { SxProps, Theme } from '@mui/material/styles';

import { NumericFormat } from 'react-number-format';

import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';

import { TONE_COLORS } from './admin-tokens';

// ----------------------------------------------------------------------
// The one ₱ amount input (2026-11-14): NumericFormat with thousands
// separators, 2 decimals, no negatives, and the bold info-blue ₱ — the same
// as the Application Profile's money fields. Lifted from the CI Report's
// commercial CurrencyField; every admin amount input uses it instead of a
// plain type="number" field.
// ----------------------------------------------------------------------

export function AdminCurrencyField({
  label,
  value,
  onChange,
  sx,
  InputLabelProps,
}: {
  label: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  sx?: SxProps<Theme>;
  /** Passed to the TextField — AdminLabeledField sets `shrink` (2026-12-11). */
  InputLabelProps?: object;
}) {
  return (
    <NumericFormat
      label={label}
      customInput={TextField}
      size="small"
      value={value}
      onValueChange={({ value: nextValue }) => onChange(nextValue)}
      thousandSeparator=","
      decimalScale={2}
      allowNegative={false}
      valueIsNumericString
      placeholder="0.00"
      InputLabelProps={InputLabelProps}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <Typography sx={{ fontSize: 14, fontWeight: 700, color: TONE_COLORS.info.solid }}>₱</Typography>
          </InputAdornment>
        ),
      }}
      sx={sx}
    />
  );
}

// Inside AdminLabeledField it carries its name on the border, like a TextField (2026-12-11).
AdminCurrencyField.outlinedLabel = true;
