'use client';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { StatusBadge } from 'src/components/admin-ui';

import type {
  CreditCriterionResult,
  CreditScoringCriterionDefinition,
  CreditScoringCriterionEntry,
  CreditScoringCriterionValue,
} from './credit-scoring-types';

type Props = {
  definition: CreditScoringCriterionDefinition;
  entry: CreditScoringCriterionEntry;
  result: CreditCriterionResult;
  disabled?: boolean;
  onChange: (patch: Partial<CreditScoringCriterionEntry>) => void;
};

const statusLabel = {
  clear: 'Clear',
  missing: 'Missing',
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
        gridTemplateColumns: { xs: '1fr', md: 'minmax(240px, 1.5fr) 90px minmax(180px, 1fr) minmax(170px, 1fr) 86px' },
        gap: { xs: 1, md: 1.5 },
        alignItems: 'center',
        px: { xs: 1.5, md: 2 },
        py: 1.25,
        borderTop: '1px solid #EEF0F5',
        opacity: result.applicable ? 1 : 0.62,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>{definition.label}</Typography>
        <Typography sx={{ mt: 0.25, fontSize: 11.5, lineHeight: 1.35, color: '#8891A6' }}>{definition.help}</Typography>
      </Box>

      <Box>
        <Typography sx={{ display: { xs: 'inline', md: 'block' }, fontSize: 10.5, color: '#98A1B3' }}>WEIGHT / MAX</Typography>
        <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#5A6273' }}>{definition.max || '—'}</Typography>
      </Box>

      {result.applicable ? (
        definition.kind === 'select' ? (
          <TextField select size="small" value={primitiveValue} disabled={disabled} onChange={(event) => updateValue(event.target.value)} label="Assessment">
            <MenuItem value=""><em>Select</em></MenuItem>
            {definition.options?.map((option) => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
          </TextField>
        ) : (
          <TextField
            size="small"
            type={isNumeric && !isComputed ? 'number' : 'text'}
            value={isComputed ? (result.id === 'actual-ltv' && typeof result.score === 'number' ? 'Auto-calculated' : 'Auto-calculated') : primitiveValue}
            disabled={disabled || isComputed}
            onChange={(event) => updateValue(event.target.value)}
            label={isComputed ? 'Calculated' : 'Actual / input'}
            inputProps={isNumeric ? { step: 'any' } : undefined}
          />
        )
      ) : (
        <TextField size="small" value="Not applicable" disabled label="Assessment" />
      )}

      <TextField
        size="small"
        value={entry.evidenceBasis}
        disabled={disabled || !result.applicable}
        onChange={(event) => onChange({ evidenceBasis: event.target.value })}
        label="Evidence basis"
        placeholder={definition.evidenceLabel}
      />

      <Box sx={{ textAlign: { md: 'right' } }}>
        <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: '#14172A' }}>{result.score} / {result.max}</Typography>
        <StatusBadge
          tone={result.status === 'clear' ? 'success' : result.status === 'hold' ? 'warning' : 'neutral'}
          label={statusLabel[result.status]}
        />
      </Box>
    </Box>
  );
}
