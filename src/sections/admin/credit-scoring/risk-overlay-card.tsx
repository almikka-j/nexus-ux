'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import Typography from '@mui/material/Typography';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { StatusBadge, adminCardSx } from 'src/components/admin-ui';

import { OVERLAY_DEFINITIONS } from './credit-scoring-config';
import type { CreditScoringOverlayAnswer } from './credit-scoring-types';

type Props = { answers: CreditScoringOverlayAnswer[]; disabled?: boolean; onChange: (id: string, patch: Partial<Omit<CreditScoringOverlayAnswer, 'id'>>) => void };

export function RiskOverlayCard({ answers, disabled, onChange }: Props) {
  const count = answers.filter((answer) => answer.answer).length;
  return (
    <Box id="credit-risk-overlay" sx={{ ...adminCardSx, p: 0, overflow: 'hidden' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={1.5} sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack direction="row" spacing={1.25} alignItems="center"><Box sx={{ width: 28, height: 28, borderRadius: '8px', bgcolor: '#1C2A6E', color: 'white', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800 }}>4</Box><Box><Typography sx={{ fontSize: 16, fontWeight: 800 }}>Risk / Policy Overlay</Typography><Typography sx={{ fontSize: 12, color: '#8891A6' }}>Overlays can worsen, but never improve, the automatic outcome.</Typography></Box></Stack>
        <StatusBadge tone={count ? 'warning' : 'success'} label={count ? `${count} overlay${count > 1 ? 's' : ''}` : 'Clear'} />
      </Stack>
      {OVERLAY_DEFINITIONS.map((definition, index) => {
        const answer = answers.find((item) => item.id === definition.id)!;
        return <Box key={definition.id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(300px, 1.4fr) auto minmax(220px, 1fr)' }, gap: 1.5, alignItems: 'center', px: { xs: 2, md: 2.5 }, py: 1.15, borderTop: '1px solid #EEF0F5' }}>
          <Stack direction="row" spacing={1}><Typography sx={{ fontSize: 11.5, color: '#98A1B3', minWidth: 20 }}>{index + 1}.</Typography><Typography sx={{ fontSize: 12.5, color: '#344054' }}>{definition.label}</Typography></Stack>
          <ToggleButtonGroup exclusive size="small" value={answer.answer ? 'yes' : 'no'} disabled={disabled} onChange={(_, value) => value && onChange(definition.id, { answer: value === 'yes' })} sx={{ '& .MuiToggleButton-root': { px: 1.5, py: 0.45, fontSize: 11.5, textTransform: 'none' } }}><ToggleButton value="no">No</ToggleButton><ToggleButton value="yes">Yes</ToggleButton></ToggleButtonGroup>
          <TextField size="small" label="Mitigants / evidence" value={answer.details} disabled={disabled} onChange={(event) => onChange(definition.id, { details: event.target.value })} />
        </Box>;
      })}
    </Box>
  );
}
