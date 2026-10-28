'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';

import { StatusBadge, adminCardSx } from 'src/components/admin-ui';

import {
  CREDIT_RECOMMENDATION_OPTIONS,
  FINAL_CLASSIFICATION_OPTIONS,
  POLICY_RAC_EXCEPTION_OPTIONS,
  RESIDUAL_RISK_OPTIONS,
  RISK_ADJUSTED_PROFITABILITY_OPTIONS,
} from './credit-scoring-config';
import type { CreditScoringComputedResult, CreditScoringFinalAssessment } from './credit-scoring-types';

type Props = { assessment: CreditScoringFinalAssessment; computed: CreditScoringComputedResult; disabled?: boolean; onChange: (patch: Partial<CreditScoringFinalAssessment>) => void };

type OutcomeKey = 'residualRisk' | 'finalClassification' | 'creditRecommendation';
const outcomeConfig = [
  { key: 'residualRisk', label: 'Residual Risk Rating', options: RESIDUAL_RISK_OPTIONS },
  { key: 'finalClassification', label: 'Final Credit Classification', options: FINAL_CLASSIFICATION_OPTIONS },
  { key: 'creditRecommendation', label: 'Credit Recommendation', options: CREDIT_RECOMMENDATION_OPTIONS },
] as const;

export function FinalClassificationCard({ assessment, computed, disabled, onChange }: Props) {
  const updateOutcome = (key: OutcomeKey, selected: string) => {
    const current = assessment[key];
    onChange({ [key]: { ...current, selected, overridden: selected !== current.suggested } } as Partial<CreditScoringFinalAssessment>);
  };
  const resetOutcome = (key: OutcomeKey) => {
    const current = assessment[key];
    onChange({ [key]: { ...current, selected: current.suggested, overridden: false } } as Partial<CreditScoringFinalAssessment>);
  };
  return (
    <Box id="credit-final-classification" sx={{ ...adminCardSx, p: { xs: 2, md: 2.5 } }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={1.5}>
        <Box>
          <Typography sx={{ fontSize: 16, fontWeight: 800 }}>Residual Risk & Final Classification</Typography>
          <Typography sx={{ fontSize: 12, color: '#8891A6' }}>Suggested automatically; authorized fields remain editable.</Typography>
          {/* The lane is a sentence, so it reads as text; the pill carries the short recommendation. */}
          <Typography sx={{ fontSize: 12, color: '#5A6273', mt: 0.5 }}>Approval lane: {computed.approvalLane}</Typography>
        </Box>
        <Box sx={{ flexShrink: 0 }}>
          <StatusBadge tone={computed.creditRecommendation === 'Decline' ? 'error' : 'info'} label={computed.creditRecommendation} />
        </Box>
      </Stack>

      <Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
        {outcomeConfig.map(({ key, label, options }) => {
          const value = assessment[key];
          return <Box key={key} sx={{ p: 1.5, border: '1px solid #E4E7EF', borderRadius: '12px', bgcolor: value.overridden ? '#FFFAEB' : '#FBFCFE' }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}><Typography sx={{ fontSize: 12, fontWeight: 700, color: '#5A6273' }}>{label}</Typography>{value.overridden && <StatusBadge tone="warning" label="Override" />}</Stack>
            <TextField select fullWidth size="small" value={value.selected} disabled={disabled} onChange={(event) => updateOutcome(key, event.target.value)}>{options.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}</TextField>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 0.75 }}><Typography sx={{ fontSize: 10.5, color: '#98A1B3' }}>Suggested: {value.suggested}</Typography>{value.overridden && <Button size="small" disabled={disabled} onClick={() => resetOutcome(key)} sx={{ minWidth: 0, p: 0, fontSize: 10.5, textTransform: 'none' }}>Use suggested value</Button>}</Stack>
          </Box>;
        })}
      </Box>

      <Box sx={{ mt: 1.5, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 1.5 }}>
        <TextField size="small" type="number" label="Risk-based pricing (%)" value={assessment.riskBasedPricing ?? ''} disabled={disabled} onChange={(event) => onChange({ riskBasedPricing: event.target.value === '' ? null : Number(event.target.value) })} />
        <TextField select size="small" label="Risk-adjusted profitability" value={assessment.riskAdjustedProfitability} disabled={disabled} onChange={(event) => onChange({ riskAdjustedProfitability: event.target.value as CreditScoringFinalAssessment['riskAdjustedProfitability'] })}><MenuItem value=""><em>Select</em></MenuItem>{RISK_ADJUSTED_PROFITABILITY_OPTIONS.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}</TextField>
        <TextField select size="small" label="Policy / RAC exception" value={assessment.policyRacException} disabled={disabled} onChange={(event) => onChange({ policyRacException: event.target.value as CreditScoringFinalAssessment['policyRacException'] })}><MenuItem value=""><em>Select</em></MenuItem>{POLICY_RAC_EXCEPTION_OPTIONS.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}</TextField>
        <TextField select size="small" label="High-risk watchlist required" value={assessment.highRiskWatchlistRequired} disabled={disabled} onChange={(event) => onChange({ highRiskWatchlistRequired: event.target.value as CreditScoringFinalAssessment['highRiskWatchlistRequired'] })}><MenuItem value=""><em>Select</em></MenuItem><MenuItem value="No">No</MenuItem><MenuItem value="Yes">Yes</MenuItem></TextField>
      </Box>
      <TextField fullWidth multiline minRows={2} size="small" label="Key approval conditions / mitigants" value={assessment.keyConditionsMitigants} disabled={disabled} onChange={(event) => onChange({ keyConditionsMitigants: event.target.value })} sx={{ mt: 1.5 }} />
      <FormControlLabel sx={{ mt: 1 }} control={<Checkbox checked={assessment.attested} disabled={disabled} onChange={(event) => onChange({ attested: event.target.checked })} />} label={<Typography sx={{ fontSize: 12.5, color: '#475467' }}>I attest that the scorecard was independently evaluated, supporting evidence was verified, and any conflict of interest was disclosed.</Typography>} />
    </Box>
  );
}
