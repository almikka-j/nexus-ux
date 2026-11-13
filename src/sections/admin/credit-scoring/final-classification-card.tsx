'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { StatusBadge, adminCardSx, adminFieldSx, AdminLabeledField } from 'src/components/admin-ui';

import { CreditScoringCardHeading } from './credit-scoring-card-heading';
import {
  RESIDUAL_RISK_OPTIONS,
  FINAL_CLASSIFICATION_OPTIONS,
  POLICY_RAC_EXCEPTION_OPTIONS,
  CREDIT_RECOMMENDATION_OPTIONS,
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

function SelectField({
  label,
  InputLabelProps,
  value,
  options,
  disabled,
  onChange,
}: {
  value: string;
  options: readonly string[];
  disabled?: boolean;
  onChange: (value: string) => void;
  /** Set by AdminLabeledField: the name on the border. */
  label?: React.ReactNode;
  InputLabelProps?: object;
}) {
  return (
    <TextField
      select
      label={label}
      InputLabelProps={InputLabelProps}
      fullWidth
      size="small"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      SelectProps={{ displayEmpty: true }}
      sx={adminFieldSx}
    >
      <MenuItem value="">
        <em>Select…</em>
      </MenuItem>
      {options.map((option) => (
        <MenuItem key={option} value={option}>
          {option}
        </MenuItem>
      ))}
    </TextField>
  );
}
// AdminLabeledField puts the label on this field's border.
SelectField.outlinedLabel = true;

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
    <Box id="credit-final-classification" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <CreditScoringCardHeading
        title="Residual Risk & Final Classification"
        subtitle={
          <>
            Suggested automatically; authorized fields remain editable.
            {/* The lane is a sentence, so it reads as text; the pill carries the short recommendation. */}
            <Typography component="span" sx={{ display: 'block', fontSize: 12, color: '#5A6273', mt: 0.25 }}>
              Approval lane: <b>{computed.approvalLane}</b>
            </Typography>
          </>
        }
        action={<StatusBadge tone={computed.creditRecommendation === 'Decline' ? 'error' : 'warning'} label={computed.creditRecommendation} />}
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>
        {outcomeConfig.map(({ key, label, options }) => {
          const value = assessment[key];
          return (
            <Box
              key={key}
              sx={{
                p: 1.5,
                borderRadius: '12px',
                border: '1px solid',
                borderColor: value.overridden ? '#F5D9A8' : '#EEF0F5',
                bgcolor: value.overridden ? '#FFFAEB' : '#FAFBFD',
              }}
            >
              <AdminLabeledField
                label={label}
                badge={value.overridden ? <StatusBadge tone="warning" label="Override" /> : undefined}
                helper={
                  <>
                    Suggested: {value.suggested}
                    {value.overridden && (
                      <>
                        {' — '}
                        <Box component="span" sx={{ color: '#B36A05', fontWeight: 700 }}>
                          OVERRIDE: justify it in the Credit Evaluation Memorandum
                        </Box>
                        {' · '}
                        <Button
                          size="small"
                          disabled={disabled}
                          onClick={() => resetOutcome(key)}
                          sx={{ minWidth: 0, p: 0, fontSize: 11.5, textTransform: 'none', verticalAlign: 'baseline' }}
                        >
                          Use suggested value
                        </Button>
                      </>
                    )}
                  </>
                }
              >
                <SelectField value={value.selected} options={options} disabled={disabled} onChange={(selected) => updateOutcome(key, selected)} />
              </AdminLabeledField>
            </Box>
          );
        })}
      </Box>

      <Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 2 }}>
        <AdminLabeledField label="Risk-Based Pricing (% p.a.)">
          <TextField
            fullWidth
            size="small"
            type="number"
            value={assessment.riskBasedPricing ?? ''}
            disabled={disabled}
            onChange={(event) => onChange({ riskBasedPricing: event.target.value === '' ? null : Number(event.target.value) })}
            sx={adminFieldSx}
          />
        </AdminLabeledField>
        <AdminLabeledField label="Risk-Adjusted Profitability">
          <SelectField
            value={assessment.riskAdjustedProfitability}
            options={RISK_ADJUSTED_PROFITABILITY_OPTIONS}
            disabled={disabled}
            onChange={(value) => onChange({ riskAdjustedProfitability: value as CreditScoringFinalAssessment['riskAdjustedProfitability'] })}
          />
        </AdminLabeledField>
        <AdminLabeledField label="Policy / RAC Exception">
          <SelectField
            value={assessment.policyRacException}
            options={POLICY_RAC_EXCEPTION_OPTIONS}
            disabled={disabled}
            onChange={(value) => onChange({ policyRacException: value as CreditScoringFinalAssessment['policyRacException'] })}
          />
        </AdminLabeledField>
        <AdminLabeledField label="High-Risk Watchlist Required?">
          <SelectField
            value={assessment.highRiskWatchlistRequired}
            options={['No', 'Yes']}
            disabled={disabled}
            onChange={(value) => onChange({ highRiskWatchlistRequired: value as CreditScoringFinalAssessment['highRiskWatchlistRequired'] })}
          />
        </AdminLabeledField>
      </Box>

      <Box sx={{ mt: 2 }}>
        <AdminLabeledField label="Key Approval Conditions / Mitigants">
          <TextField
            fullWidth
            multiline
            minRows={2}
            size="small"
            placeholder="Conditions attached to the recommendation"
            value={assessment.keyConditionsMitigants}
            disabled={disabled}
            onChange={(event) => onChange({ keyConditionsMitigants: event.target.value })}
            sx={adminFieldSx}
          />
        </AdminLabeledField>
      </Box>

      <Stack
        direction="row"
        spacing={1}
        alignItems="flex-start"
        sx={{ mt: 2, p: 1.5, borderRadius: '12px', border: '1px solid #EEF0F5', bgcolor: '#FAFBFD' }}
      >
        <Checkbox
          size="small"
          checked={assessment.attested}
          disabled={disabled}
          onChange={(event) => onChange({ attested: event.target.checked })}
          sx={{ p: 0.25 }}
        />
        <Typography sx={{ fontSize: 12.5, color: '#475467', lineHeight: 1.5 }}>
          <b>Credit officer attestation.</b> I independently evaluated the application under the applicable RAC and
          credit policies, verified the evidence supporting the score, disclosed any actual/potential conflict of
          interest, and documented any score/risk-grade override.
        </Typography>
      </Stack>
    </Box>
  );
}
