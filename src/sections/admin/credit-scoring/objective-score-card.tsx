'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Collapse from '@mui/material/Collapse';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import { StatusBadge, adminCardSx } from 'src/components/admin-ui';

import { CREDIT_SCORING_CRITERIA, CREDIT_SCORING_FACTORS } from './credit-scoring-config';
import { CreditScoringCardHeading } from './credit-scoring-card-heading';
import { SCORE_TABLE_COLUMNS, CreditScoringFieldRow } from './credit-scoring-field-row';

import type {
  CreditScoringDraft,
  CreditScoringFactorId,
  CreditScoringCriterionId,
  CreditScoringComputedResult,
  CreditScoringCriterionEntry,
} from './credit-scoring-types';

// Objective 100-Point Score Summary as one table: a row per factor (click to
// expand its criteria), the total row, then the summary figures.

type Props = {
  draft: CreditScoringDraft;
  computed: CreditScoringComputedResult;
  disabled?: boolean;
  onChange: (id: CreditScoringCriterionId, patch: Partial<CreditScoringCriterionEntry>) => void;
};

const FACTOR_STATUS = {
  clear: { tone: 'success', label: 'Clear' },
  incomplete: { tone: 'neutral', label: 'Incomplete' },
  hold: { tone: 'warning', label: 'Hold' },
  na: { tone: 'neutral', label: 'N/A' },
} as const;

const headerSx = {
  fontSize: 10.5,
  fontWeight: 700,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: '#98A1B3',
} as const;

// "Credit Bureau: Pending; CMAP: not entered" — what each criterion holds now.
function criteriaSummary(draft: CreditScoringDraft, ids: readonly CreditScoringCriterionId[]) {
  return ids
    .map((id) => {
      const definition = CREDIT_SCORING_CRITERIA[id];
      if (definition.kind === 'computed') return null;
      const { value } = draft.criteria[id];
      const shown =
        value === null || value === ''
          ? 'not entered'
          : definition.options?.find((option) => option.value === value)?.label ?? String(value);
      return `${definition.label}: ${shown}`;
    })
    .filter(Boolean)
    .join('; ');
}

function SummaryMetric({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={headerSx}>{label}</Typography>
      <Typography sx={{ mt: 0.25, fontSize: 15, fontWeight: 800, color: '#14172A' }}>{value}</Typography>
    </Box>
  );
}

export function ObjectiveScoreCard({ draft, computed, disabled, onChange }: Props) {
  const [activeFactor, setActiveFactor] = useState<CreditScoringFactorId | null>(null);
  return (
    <Box id="credit-objective-score" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <CreditScoringCardHeading
        title="Objective 100-Point Score Summary"
        subtitle="Scores update instantly from the selected criteria."
        action={<Typography sx={{ fontSize: 11.5, color: '#8891A6' }}>Click a factor to see and edit its criteria</Typography>}
      />

      <Box sx={{ display: { xs: 'none', md: 'grid' }, gridTemplateColumns: SCORE_TABLE_COLUMNS, columnGap: 1.5, py: 1, borderBottom: '1px solid #EEF0F5' }}>
        {['Factor / criterion', 'Weight / max', 'Account input / actual', 'Evidence / basis', 'Score', 'Status / flag'].map((column) => (
          <Typography key={column} sx={{ ...headerSx, pl: column === 'Factor / criterion' ? 3.5 : 0 }}>
            {column}
          </Typography>
        ))}
      </Box>

      {CREDIT_SCORING_FACTORS.map((factor, index) => {
        const result = computed.factors[factor.id];
        const expanded = activeFactor === factor.id;
        const status = FACTOR_STATUS[result.status];
        return (
          <Box key={factor.id} sx={{ borderBottom: '1px solid #EEF0F5' }}>
            <ButtonBase
              onClick={() => setActiveFactor(expanded ? null : factor.id)}
              sx={{
                width: 1,
                textAlign: 'left',
                display: 'grid',
                gridTemplateColumns: SCORE_TABLE_COLUMNS,
                columnGap: 1.5,
                rowGap: 0.5,
                alignItems: 'center',
                py: 1.25,
                borderRadius: '8px',
                '&:hover': { bgcolor: '#FAFBFD' },
              }}
            >
              <Box sx={{ display: 'flex', gap: 1, minWidth: 0 }}>
                <Iconify
                  icon={expanded ? 'eva:arrow-ios-downward-fill' : 'eva:arrow-ios-forward-fill'}
                  width={16}
                  sx={{ color: '#8891A6', mt: 0.25, flexShrink: 0 }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>
                    {index + 1}. {factor.label}
                  </Typography>
                  <Typography sx={{ mt: 0.25, fontSize: 11, lineHeight: 1.35, color: '#8891A6' }}>
                    {result.applicable ? criteriaSummary(draft, factor.criteria) : 'Not applicable to this product'}
                  </Typography>
                </Box>
              </Box>
              <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#5A6273' }}>{factor.weight}</Typography>
              <Typography sx={{ fontSize: 12.5, color: '#3B4256' }}>
                {result.applicable
                  ? `${result.weight ? Math.round((result.score / result.weight) * 100) : 0}% of factor`
                  : 'Not applicable to this product'}
              </Typography>
              <Typography sx={{ fontSize: 12.5, color: '#98A1B3' }}>{expanded ? '' : '—'}</Typography>
              <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: '#14172A' }}>{result.score.toFixed(2)}</Typography>
              <Box>
                <StatusBadge tone={status.tone} label={status.label} />
              </Box>
            </ButtonBase>
            <Collapse in={expanded} unmountOnExit>
              <Box sx={{ pb: 1 }}>
                {factor.criteria.map((id) => (
                  <CreditScoringFieldRow
                    key={id}
                    definition={CREDIT_SCORING_CRITERIA[id]}
                    entry={draft.criteria[id]}
                    result={computed.criteria[id]}
                    disabled={disabled}
                    onChange={(patch) => onChange(id, patch)}
                  />
                ))}
              </Box>
            </Collapse>
          </Box>
        );
      })}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: SCORE_TABLE_COLUMNS,
          columnGap: 1.5,
          alignItems: 'center',
          py: 1.25,
          px: 1,
          mt: 0.5,
          borderRadius: '8px',
          bgcolor: '#F5F6FA',
        }}
      >
        <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#14172A', pl: 2.5 }}>Total credit score</Typography>
        <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: '#14172A' }}>100</Typography>
        <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: '#14172A', gridColumn: { md: 'span 2' } }}>
          {computed.preliminaryGrade}
        </Typography>
        <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#14172A' }}>{computed.totalScore.toFixed(2)}</Typography>
      </Box>

      <Box
        sx={{
          mt: 2,
          p: 1.5,
          border: '1px solid #EEF0F5',
          borderRadius: '12px',
          bgcolor: '#FAFBFD',
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 1.5,
        }}
      >
        <SummaryMetric label="Total credit score" value={`${computed.totalScore.toFixed(2)} / 100`} />
        <SummaryMetric label="Preliminary risk grade" value={computed.preliminaryGrade} />
        <SummaryMetric label="Aggregate exposure" value={`₱${computed.aggregateExposure.toLocaleString()}`} />
        <SummaryMetric label="Actual LTV" value={computed.actualLtv == null ? '—' : `${computed.actualLtv.toFixed(2)}%`} />
      </Box>
      <Typography sx={{ mt: 1, fontSize: 11.5, color: '#98A1B3' }}>
        Preliminary only. Product RAC, policy deviations, legal/compliance findings and residual risk may require a
        higher classification.
      </Typography>
    </Box>
  );
}
