'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { CollapsibleSection } from 'src/components/collapsible-section';
import { StatusBadge, adminCardSx } from 'src/components/admin-ui';

import { CREDIT_SCORING_CRITERIA, CREDIT_SCORING_FACTORS } from './credit-scoring-config';
import { CreditScoringFieldRow } from './credit-scoring-field-row';
import type { CreditScoringComputedResult, CreditScoringCriterionEntry, CreditScoringCriterionId, CreditScoringDraft, CreditScoringFactorId } from './credit-scoring-types';

type Props = {
  draft: CreditScoringDraft;
  computed: CreditScoringComputedResult;
  disabled?: boolean;
  onChange: (id: CreditScoringCriterionId, patch: Partial<CreditScoringCriterionEntry>) => void;
};

function SummaryMetric({ label, value }: { label: string; value: string }) {
  return <Box sx={{ minWidth: 0 }}><Typography sx={{ fontSize: 10.5, fontWeight: 700, color: '#98A1B3', textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</Typography><Typography sx={{ mt: 0.25, fontSize: 16, fontWeight: 800, color: '#14172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</Typography></Box>;
}

export function ObjectiveScoreCard({ draft, computed, disabled, onChange }: Props) {
  const firstIncomplete = CREDIT_SCORING_FACTORS.find((factor) => computed.factors[factor.id].status !== 'clear')?.id ?? 'character';
  const [activeFactor, setActiveFactor] = useState<CreditScoringFactorId>(firstIncomplete);
  return (
    <Box id="credit-objective-score" sx={{ ...adminCardSx, p: 0, overflow: 'visible' }}>
      <Stack direction="row" spacing={1.25} alignItems="center" sx={{ p: { xs: 2, md: 2.5 }, pb: 2 }}><Box sx={{ width: 28, height: 28, borderRadius: '8px', bgcolor: '#1C2A6E', color: 'white', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 800 }}>3</Box><Box><Typography sx={{ fontSize: 16, fontWeight: 800 }}>Objective 100-Point Score Summary</Typography><Typography sx={{ fontSize: 12, color: '#8891A6' }}>Scores update instantly from the selected criteria.</Typography></Box></Stack>
      <Box sx={{ position: { xs: 'static', md: 'sticky' }, top: { md: 12 }, zIndex: 3, mx: { xs: 1.5, md: 2.5 }, mb: 2, p: 1.5, border: '1px solid #DCE2F5', borderRadius: '12px', bgcolor: '#F8F9FF', boxShadow: { md: '0 8px 20px rgba(28,42,110,0.08)' }, display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 1.5 }}>
        <SummaryMetric label="Total credit score" value={`${computed.totalScore.toFixed(2)} / 100`} />
        <SummaryMetric label="Preliminary risk grade" value={computed.preliminaryGrade} />
        <SummaryMetric label="Aggregate exposure" value={`₱${computed.aggregateExposure.toLocaleString()}`} />
        <SummaryMetric label="Actual LTV" value={computed.actualLtv == null ? '—' : `${computed.actualLtv.toFixed(2)}%`} />
      </Box>
      <Stack spacing={1.25} sx={{ px: { xs: 1.5, md: 2.5 }, pb: 2.5 }}>
        {CREDIT_SCORING_FACTORS.map((factor) => {
          const result = computed.factors[factor.id];
          const expanded = activeFactor === factor.id;
          return (
            <Box key={factor.id} sx={{ border: '1px solid #E4E7EF', borderRadius: '12px', p: 1.5, bgcolor: '#fff' }}>
              <CollapsibleSection
                title={factor.label}
                titleFontSize={13.5}
                expanded={expanded}
                onToggle={() => setActiveFactor(expanded ? ('' as CreditScoringFactorId) : factor.id)}
                subtitle={`Weight ${factor.weight} • ${result.score.toFixed(2)} / ${result.weight}`}
                badge={<StatusBadge tone={result.status === 'clear' ? 'success' : result.status === 'hold' ? 'warning' : 'neutral'} label={result.status === 'na' ? 'N/A' : result.status.toUpperCase()} />}
              >
                <Box sx={{ mx: -1.5, mb: -1.5 }}>
                  {factor.criteria.map((id) => <CreditScoringFieldRow key={id} definition={CREDIT_SCORING_CRITERIA[id]} entry={draft.criteria[id]} result={computed.criteria[id]} disabled={disabled} onChange={(patch) => onChange(id, patch)} />)}
                </Box>
              </CollapsibleSection>
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}
