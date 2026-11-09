'use client';

import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { adminCardSx, adminFieldSx, AdminFormTable, AdminChoiceTabs } from 'src/components/admin-ui';

import { OVERLAY_DEFINITIONS } from './credit-scoring-config';
import { CreditScoringCardHeading } from './credit-scoring-card-heading';

import type { CreditScoringOverlayAnswer } from './credit-scoring-types';

type Props = { answers: CreditScoringOverlayAnswer[]; disabled?: boolean; onChange: (id: string, patch: Partial<Omit<CreditScoringOverlayAnswer, 'id'>>) => void };

const YES_NO = [
  { value: 'no', label: 'No' },
  { value: 'yes', label: 'Yes' },
] as const;

export function RiskOverlayCard({ answers, disabled, onChange }: Props) {
  const count = answers.filter((answer) => answer.answer).length;
  return (
    <Box id="credit-risk-overlay" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <CreditScoringCardHeading
        title="Risk / Policy Overlay"
        subtitle="Overlays can worsen, but never improve, the automatic outcome."
        action={
          <Typography sx={{ fontSize: 11.5, color: '#8891A6', textAlign: { sm: 'right' }, maxWidth: 260 }}>
            Overlay flags: <b>{count}</b> — any material overlay may move the account to Elevated / High-Risk
            regardless of score
          </Typography>
        }
      />
      <AdminFormTable
        numbered
        columns={['Overlay question', 'Yes / No', 'Details / mitigants']}
        template="minmax(0, 1.4fr) auto minmax(0, 1fr)"
        rows={OVERLAY_DEFINITIONS.map((definition) => {
          const answer = answers.find((item) => item.id === definition.id)!;
          return {
            key: definition.id,
            cells: [
              <Typography key="label" sx={{ fontSize: 12.5, lineHeight: 1.4, color: '#344054' }}>
                {definition.label}
              </Typography>,
              <AdminChoiceTabs
                key="result"
                value={answer.answer ? 'yes' : 'no'}
                options={[...YES_NO]}
                disabled={disabled}
                onChange={(value) => onChange(definition.id, { answer: value === 'yes' })}
              />,
              <TextField
                key="notes"
                fullWidth
                size="small"
                placeholder="Mitigants / evidence"
                value={answer.details}
                disabled={disabled}
                onChange={(event) => onChange(definition.id, { details: event.target.value })}
                sx={adminFieldSx}
              />,
            ],
          };
        })}
      />
    </Box>
  );
}
