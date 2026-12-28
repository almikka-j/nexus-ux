'use client';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Checkbox from '@mui/material/Checkbox';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ListItemText from '@mui/material/ListItemText';
import InputAdornment from '@mui/material/InputAdornment';

import { TONE_COLORS, AdminFieldRow, AdminLabeledField } from 'src/components/admin-ui';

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

export type FacilityFieldKind = 'select' | 'currency' | 'percent' | 'months' | 'text' | 'date';

/** A Credit Facility Summary field, like the Call Report's loan package (label above):
 * ₱ / % / months adornments, or a select with a placeholder. */
export function FacilityField({
  label,
  kind,
  value,
  options = [],
  onChange,
  endAction,
}: {
  label: string;
  kind: FacilityFieldKind;
  value: string;
  options?: string[];
  onChange: (value: string) => void;
  /** A small icon button inside the text field's right end (e.g. Remove on a list entry). */
  endAction?: React.ReactNode;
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
            {/* Without a required mark (2026-12-11). */}
            {/* Acronyms keep their capitals (2026-12-29): "Select GSL company". */}
            Select {label.replace(/\s*\*$/, '').split(' ').map((word) => (/^[A-Z]{2,}$/.test(word) ? word : word.toLowerCase())).join(' ')}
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
  if (kind === 'date')
    return (
      <AdminLabeledField label={label}>
        <TextField {...common} type="date" />
      </AdminLabeledField>
    );
  const adornment =
    kind === 'currency'
      ? { startAdornment: <InputAdornment position="start">₱</InputAdornment> }
      : kind === 'percent'
        ? { endAdornment: <InputAdornment position="end">%</InputAdornment> }
        : kind === 'months'
          ? { endAdornment: <InputAdornment position="end">months</InputAdornment> }
          : endAction
            ? { endAdornment: <InputAdornment position="end">{endAction}</InputAdornment> }
            : undefined;
  return (
    <AdminLabeledField label={label}>
      <TextField {...common} InputProps={adornment} />
    </AdminLabeledField>
  );
}

/** A dropdown that picks several options — the app's multi-select (as the Appraisal
 * request's Documents): chips in the field, a checkbox on each option. Grows with the chips. */
export function MultiSelectField<T extends string>({
  label,
  options,
  value,
  placeholder,
  disabled,
  onChange,
}: {
  label: string;
  /** `secondary` — a second line under the option; `disabled` + `hint` — why it can't be picked
   * (2026-12-03, the Annotation Fee's collateral). */
  options: { value: T; label: string; secondary?: string; disabled?: boolean; hint?: string; chip?: string }[];
  value: T[];
  placeholder?: string;
  disabled?: boolean;
  onChange: (value: T[]) => void;
}) {
  const labelOf = (key: T) => {
    const option = options.find((item) => item.value === key);
    return option?.chip ?? option?.label ?? key;
  };
  return (
    <AdminLabeledField label={label}>
      <TextField
        fullWidth
        select
        value={value}
        disabled={disabled}
        inputProps={{ 'aria-label': label }}
        SelectProps={{
          multiple: true,
          displayEmpty: true,
          renderValue: (selected) => {
            const keys = selected as T[];
            return keys.length === 0 ? (
              <Typography component="span" sx={{ fontSize: 13, color: '#8891A6' }}>
                {placeholder ?? `Select ${label.toLowerCase()}`}
              </Typography>
            ) : (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {keys.map((key) => (
                  // Light navy tint (the info tone), not the theme's dark filled chip.
                  <Chip
                    key={key}
                    size="small"
                    label={labelOf(key)}
                    sx={{ fontSize: 11.5, fontWeight: 600, height: 22, bgcolor: TONE_COLORS.info.bg, color: TONE_COLORS.info.text }}
                  />
                ))}
              </Box>
            );
          },
        }}
        onChange={(event) => {
          const next = event.target.value as unknown as T[] | string;
          // Keep the options' order, whatever order they were picked in.
          const picked = typeof next === 'string' ? (next.split(',') as T[]) : next;
          onChange(options.map((option) => option.value).filter((key) => picked.includes(key)));
        }}
        sx={{
          '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, minHeight: 40 },
          '& .MuiSelect-select': { py: 0.875, whiteSpace: 'normal' },
        }}
      >
        {options.map((option) => (
          // The checkbox shows what is picked — no grey selected-row fill.
          <MenuItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            sx={{ fontSize: 13, py: 0.25, '&.Mui-selected, &.Mui-selected.Mui-focusVisible': { bgcolor: 'transparent' }, '&.Mui-selected:hover': { bgcolor: 'action.hover' } }}
          >
            <Checkbox size="small" checked={value.includes(option.value)} />
            <ListItemText
              primary={option.label}
              secondary={option.hint ?? option.secondary}
              primaryTypographyProps={{ fontSize: 13 }}
              secondaryTypographyProps={{ fontSize: 12, noWrap: true }}
            />
          </MenuItem>
        ))}
      </TextField>
    </AdminLabeledField>
  );
}
