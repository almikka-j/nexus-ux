'use client';

import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { StatusBadge, adminCardSx, adminFieldSx, AdminFormTable, AdminChoiceTabs } from 'src/components/admin-ui';

import { RED_FLAG_DEFINITIONS } from './credit-scoring-config';
import { CreditScoringCardHeading } from './credit-scoring-card-heading';

import type { CreditScoringRedFlagAnswer, CreditScoringRedFlagResult } from './credit-scoring-types';

type Props = {
  answers: CreditScoringRedFlagAnswer[];
  disabled?: boolean;
  onChange: (id: string, patch: Partial<Omit<CreditScoringRedFlagAnswer, 'id'>>) => void;
};

const RESULT_OPTIONS: { value: CreditScoringRedFlagResult; label: string }[] = [
  { value: 'no', label: 'No' },
  { value: 'yes', label: 'Yes' },
  { value: 'pending', label: 'Pending' },
];

export function HardStopScreeningCard({ answers, disabled, onChange }: Props) {
  const hasYes = answers.some((answer) => answer.result === 'yes');
  const hasPending = answers.some((answer) => answer.result === 'pending');
  const label = hasYes ? 'Hard Stop' : hasPending ? 'Hold / Verify' : 'Clear';
  return (
    <Box id="credit-hard-stop" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <CreditScoringCardHeading
        title="Mandatory Red Flag / Hard-Stop Screening"
        subtitle="Resolve every mandatory check before submission."
        action={<StatusBadge tone={hasYes ? 'error' : hasPending ? 'warning' : 'success'} label={label} />}
      />
      <AdminFormTable
        numbered
        columns={['Red flag / control', 'Result', 'Comments / evidence']}
        template="minmax(0, 1.4fr) auto minmax(0, 1fr)"
        rows={RED_FLAG_DEFINITIONS.map((definition) => {
          const answer = answers.find((item) => item.id === definition.id)!;
          return {
            key: definition.id,
            cells: [
              <Typography key="label" sx={{ fontSize: 12.5, lineHeight: 1.4, color: '#3B4256' }}>
                {definition.label}
              </Typography>,
              <AdminChoiceTabs
                key="result"
                value={answer.result}
                options={RESULT_OPTIONS}
                disabled={disabled}
                onChange={(value) => onChange(definition.id, { result: value })}
              />,
              <TextField
                key="notes"
                fullWidth
                size="small"
                placeholder="Comments / evidence"
                value={answer.comments}
                disabled={disabled}
                onChange={(event) => onChange(definition.id, { comments: event.target.value })}
                sx={adminFieldSx}
              />,
            ],
          };
        })}
      />
    </Box>
  );
}
