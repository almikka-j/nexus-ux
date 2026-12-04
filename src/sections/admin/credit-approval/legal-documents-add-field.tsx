'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Autocomplete from '@mui/material/Autocomplete';

import { Iconify } from 'src/components/iconify';
import { TONE_COLORS, adminFieldSx, outlinedNavyButtonSx } from 'src/components/admin-ui';

/** The Credit Approval's Legal Documents (2026-12-04): added by name, not picked — the type-ahead
 * text field (docs/225, MUI Autocomplete freeSolo + adminFieldSx, like the Application Profile's
 * Add Document) suggests the standard documents as you type and still takes a new name. Add (or
 * Enter) puts it in the list; each chip has an X. A name matching a standard document is stored as
 * that document (so the Legal page generates it); any other name in `others`. */
export function LegalDocumentsAddField<T extends string>({
  options,
  value,
  others,
  disabled,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T[];
  others: string[];
  disabled?: boolean;
  onChange: (value: T[], others: string[]) => void;
}) {
  const [name, setName] = useState('');
  const added = [...options.filter((option) => value.includes(option.value)).map((option) => option.label), ...others];
  const suggestions = options.map((option) => option.label).filter((label) => !added.includes(label));
  const add = () => {
    const typed = name.trim();
    if (!typed) return;
    const known = options.find((option) => option.label.toLowerCase() === typed.toLowerCase());
    if (known) {
      if (!value.includes(known.value)) onChange(options.map((option) => option.value).filter((key) => key === known.value || value.includes(key)), others);
    } else if (!others.some((other) => other.toLowerCase() === typed.toLowerCase())) {
      onChange(value, [...others, typed]);
    }
    setName('');
  };
  const remove = (label: string) => {
    const known = options.find((option) => option.label === label);
    if (known) onChange(value.filter((key) => key !== known.value), others);
    else onChange(value, others.filter((other) => other !== label));
  };

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="flex-start">
        {/* Type to see the standard legal documents; any new name works too. */}
        <Autocomplete
          freeSolo
          size="small"
          disabled={disabled}
          options={suggestions}
          inputValue={name}
          onInputChange={(_, next) => setName(next)}
          onChange={(_, picked) => {
            if (typeof picked === 'string') setName(picked);
          }}
          sx={{ flex: 1, minWidth: 0 }}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Legal Documents"
              placeholder="Type a document name, e.g. Real Estate Mortgage"
              InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && name.trim()) {
                  event.preventDefault();
                  add();
                }
              }}
              sx={adminFieldSx}
            />
          )}
          ListboxProps={{ style: { fontSize: 13 } }}
        />
        <Button
          variant="outlined"
          disabled={disabled || !name.trim()}
          onClick={add}
          startIcon={<Iconify icon="solar:add-circle-bold-duotone" width={18} />}
          sx={{ ...outlinedNavyButtonSx, px: 2, height: 40, flexShrink: 0 }}
        >
          Add
        </Button>
      </Stack>
      {added.length > 0 ? (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 1.25 }}>
          {added.map((label) => (
            // Light navy tint (the info tone), like the multi-select's chips.
            <Chip
              key={label}
              size="small"
              label={label}
              onDelete={disabled ? undefined : () => remove(label)}
              sx={{ fontSize: 11.5, fontWeight: 600, height: 24, bgcolor: TONE_COLORS.info.bg, color: TONE_COLORS.info.text, '& .MuiChip-deleteIcon': { color: TONE_COLORS.info.text, opacity: 0.6 } }}
            />
          ))}
        </Box>
      ) : (
        <Typography sx={{ mt: 1, fontSize: 12, color: '#8891A6' }}>No legal documents added yet.</Typography>
      )}
    </Box>
  );
}
