'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import Typography from '@mui/material/Typography';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { StatusBadge, adminCardSx } from 'src/components/admin-ui';

import { RED_FLAG_DEFINITIONS } from './credit-scoring-config';
import type { CreditScoringRedFlagAnswer, CreditScoringRedFlagResult } from './credit-scoring-types';

type Props = {
  answers: CreditScoringRedFlagAnswer[];
  disabled?: boolean;
  onChange: (id: string, patch: Partial<Omit<CreditScoringRedFlagAnswer, 'id'>>) => void;
};

export function HardStopScreeningCard({ answers, disabled, onChange }: Props) {
  const hasYes = answers.some((answer) => answer.result === 'yes');
  const hasPending = answers.some((answer) => answer.result === 'pending');
  const label = hasYes ? 'HARD STOP' : hasPending ? 'HOLD / VERIFY' : 'CLEAR';
  return (
    <Box id="credit-hard-stop" sx={{ ...adminCardSx, p: 0, overflow: 'hidden' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={1.5} sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack direction="row" spacing={1.25} alignItems="center"><Box sx={{ width: 28, height: 28, borderRadius: '8px', bgcolor: '#1C2A6E', color: 'white', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800 }}>2</Box><Box><Typography sx={{ fontSize: 16, fontWeight: 800 }}>Mandatory Red Flag / Hard-Stop Screening</Typography><Typography sx={{ fontSize: 12, color: '#8891A6' }}>Resolve every mandatory check before submission.</Typography></Box></Stack>
        <StatusBadge tone={hasYes ? 'error' : hasPending ? 'warning' : 'success'} label={label} />
      </Stack>
      {RED_FLAG_DEFINITIONS.map((definition, index) => {
        const answer = answers.find((item) => item.id === definition.id)!;
        return (
          <Box key={definition.id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(320px, 1.5fr) auto minmax(200px, 1fr)' }, gap: 1.5, alignItems: 'center', px: { xs: 2, md: 2.5 }, py: 1.15, borderTop: '1px solid #EEF0F5' }}>
            <Stack direction="row" spacing={1}><Typography sx={{ fontSize: 11.5, color: '#98A1B3', minWidth: 20 }}>{index + 1}.</Typography><Typography sx={{ fontSize: 12.5, lineHeight: 1.4, color: '#344054' }}>{definition.label}</Typography></Stack>
            <ToggleButtonGroup exclusive size="small" value={answer.result} disabled={disabled} onChange={(_, value: CreditScoringRedFlagResult | null) => value && onChange(definition.id, { result: value })} sx={{ '& .MuiToggleButton-root': { px: 1.2, py: 0.45, fontSize: 11.5, textTransform: 'none' } }}>
              <ToggleButton value="no">No</ToggleButton><ToggleButton value="yes">Yes</ToggleButton><ToggleButton value="pending">Pending</ToggleButton>
            </ToggleButtonGroup>
            <TextField size="small" label="Comments / evidence" value={answer.comments} disabled={disabled} onChange={(event) => onChange(definition.id, { comments: event.target.value })} />
          </Box>
        );
      })}
    </Box>
  );
}
