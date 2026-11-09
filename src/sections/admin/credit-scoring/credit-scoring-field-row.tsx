'use client';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { StatusBadge, adminFieldSx } from 'src/components/admin-ui';

import type {
  CreditCriterionResult,
  CreditScoringCriterionDefinition,
  CreditScoringCriterionEntry,
  CreditScoringCriterionValue,
} from './credit-scoring-types';

// One criterion row inside an expanded factor of the Objective Score table —
// the same six columns as the factor rows (SCORE_TABLE_COLUMNS).

export const SCORE_TABLE_COLUMNS = {
  xs: '1fr',
  md: 'minmax(0, 1.9fr) 64px minmax(0, 1.25fr) minmax(0, 1.15fr) 64px 118px',
} as const;

type Props = {
  definition: CreditScoringCriterionDefinition;
  entry: CreditScoringCriterionEntry;
  result: CreditCriterionResult;
  disabled?: boolean;
  onChange: (patch: Partial<CreditScoringCriterionEntry>) => void;
};

const statusLabel = {
  clear: 'Clear',
  missing: 'Incomplete',
  hold: 'Hold',
  na: 'Not applicable',
  'input-only': 'Input only',
} as const;

export function CreditScoringFieldRow({ definition, entry, result, disabled, onChange }: Props) {
  const isComputed = definition.kind === 'computed';
  const isNumeric = definition.kind === 'number' || definition.kind === 'supporting';
  const primitiveValue = typeof entry.value === 'string' || typeof entry.value === 'number' ? entry.value : '';

  const updateValue = (raw: string) => {
    let value: CreditScoringCriterionValue = raw;
    if (isNumeric) value = raw === '' ? null : Number(raw);
    onChange({ value });
  };

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: SCORE_TABLE_COLUMNS,
        columnGap: 1.5,
        rowGap: 1,
        alignItems: 'center',
        py: 1.25,
        pl: { md: 3.5 },
        borderTop: '1px dashed #EEF0F5',
        opacity: result.applicable ? 1 : 0.62,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#14172A' }}>{definition.label}</Typography>
        <Typography sx={{ mt: 0.25, fontSize: 11, lineHeight: 1.35, color: '#8891A6' }}>{definition.help}</Typography>
      </Box>

      <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#5A6273' }}>{definition.max || '—'}</Typography>

      {result.applicable ? (
        definition.kind === 'select' ? (
          <TextField
            select
            size="small"
            value={primitiveValue}
            disabled={disabled}
            onChange={(event) => updateValue(event.target.value)}
            SelectProps={{ displayEmpty: true }}
            sx={adminFieldSx}
          >
            <MenuItem value="">
              <em>Select…</em>
            </MenuItem>
            {definition.options?.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        ) : (
          <TextField
            size="small"
            type={isNumeric && !isComputed ? 'number' : 'text'}
            value={isComputed ? 'Auto-calculated' : primitiveValue}
            placeholder="Actual / input"
            disabled={disabled || isComputed}
            onChange={(event) => updateValue(event.target.value)}
            inputProps={isNumeric ? { step: 'any' } : undefined}
            sx={adminFieldSx}
          />
        )
      ) : (
        <TextField size="small" value="Not applicable" disabled sx={adminFieldSx} />
      )}

      <TextField
        size="small"
        value={entry.evidenceBasis}
        disabled={disabled || !result.applicable}
        onChange={(event) => onChange({ evidenceBasis: event.target.value })}
        placeholder={definition.evidenceLabel || 'Evidence basis'}
        sx={adminFieldSx}
      />

      <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: '#14172A' }}>
        {result.score} / {result.max}
      </Typography>

      <Box>
        <StatusBadge
          tone={result.status === 'clear' ? 'success' : result.status === 'hold' ? 'warning' : 'neutral'}
          label={statusLabel[result.status]}
        />
      </Box>
    </Box>
  );
}
