import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { StatusBadge, adminCardSx } from 'src/components/admin-ui';

import { CREDIT_SCORING_CRITERIA, CREDIT_SCORING_FACTORS, OVERLAY_DEFINITIONS, RED_FLAG_DEFINITIONS } from './credit-scoring-config';
import type { CreditScoringComputedResult, CreditScoringDraft, CreditScoringReportSnapshot } from './credit-scoring-types';

export type LiveCreditScoringReport = { draft: CreditScoringDraft; computed: CreditScoringComputedResult; submittedAt?: string | null };
type Props = { report: CreditScoringReportSnapshot | LiveCreditScoringReport };

const display = (value: unknown) => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'number') return value.toLocaleString();
  if (typeof value === 'object') return 'Calculated from supporting inputs';
  return String(value).replaceAll('-', ' ');
};

function ReportHeading({ number, title, status }: { number: number; title: string; status?: React.ReactNode }) {
  return <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1.5} sx={{ mb: 1.5 }}><Stack direction="row" spacing={1} alignItems="center"><Box sx={{ width: 24, height: 24, borderRadius: '7px', bgcolor: '#1C2A6E', color: 'white', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 800 }}>{number}</Box><Typography sx={{ fontSize: 14, fontWeight: 800, color: '#14172A' }}>{title}</Typography></Stack>{status}</Stack>;
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return <Box><Typography sx={{ fontSize: 10.5, fontWeight: 700, color: '#98A1B3', textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</Typography><Typography sx={{ mt: 0.25, fontSize: 13.5, fontWeight: 700, color: '#14172A' }}>{value}</Typography></Box>;
}

export function CreditScoringReport({ report }: Props) {
  const { draft, computed } = report;
  const submittedAt = 'submittedAt' in report ? report.submittedAt : null;
  const redFlagStatus = computed.hardStop ? 'HARD STOP' : draft.redFlags.some((item) => item.result === 'pending') ? 'HOLD / VERIFY' : 'CLEAR';
  return (
    <Stack spacing={2}>
      <Box sx={{ ...adminCardSx, p: 2.5, borderTop: '4px solid #1C2A6E' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2}>
          <Box><Typography sx={{ fontSize: 20, fontWeight: 900, color: '#14172A' }}>Credit Scoring Report</Typography><Typography sx={{ mt: 0.25, fontSize: 12.5, color: '#8891A6' }}>{draft.profile.borrowerName || 'Borrower'}{submittedAt ? ` • Submitted ${new Date(submittedAt).toLocaleString()}` : ' • Live preview'}</Typography></Box>
          <StatusBadge tone={computed.creditRecommendation === 'Decline' ? 'error' : 'info'} label={computed.creditRecommendation} />
        </Stack>
        <Box sx={{ mt: 2, p: 1.5, borderRadius: '12px', bgcolor: '#F8F9FF', display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 2 }}>
          <Metric label="Total Score" value={`${computed.totalScore.toFixed(2)} / 100`} /><Metric label="Preliminary Risk Grade" value={computed.preliminaryGrade} /><Metric label="Aggregate Exposure" value={`₱${computed.aggregateExposure.toLocaleString()}`} /><Metric label="Actual LTV" value={computed.actualLtv == null ? '—' : `${computed.actualLtv.toFixed(2)}%`} />
        </Box>
      </Box>

      <Box sx={{ ...adminCardSx, p: 2.5 }}><ReportHeading number={1} title="Application Profile" /><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>{Object.entries(draft.profile).map(([key, value]) => { const original = draft.profileOriginal[key as keyof typeof draft.profileOriginal]; const changed = value !== original; return <Box key={key} sx={{ p: 1.25, border: '1px solid #EEF0F5', borderRadius: '9px' }}><Stack direction="row" justifyContent="space-between" gap={1}><Typography sx={{ fontSize: 10.5, color: '#98A1B3', textTransform: 'uppercase' }}>{key.replace(/([A-Z])/g, ' $1')}</Typography>{changed && <StatusBadge tone="warning" label="Changed" />}</Stack><Typography sx={{ mt: 0.35, fontSize: 13, fontWeight: 700, textTransform: 'capitalize' }}>{display(value)}</Typography>{changed && <Typography sx={{ mt: 0.25, fontSize: 10.5, color: '#98A1B3' }}>Original: {display(original)}</Typography>}</Box>; })}</Box></Box>

      <Box sx={{ ...adminCardSx, p: 2.5 }}><ReportHeading number={2} title="Mandatory Red Flag / Hard-Stop Screening" status={<StatusBadge tone={computed.hardStop ? 'error' : redFlagStatus === 'CLEAR' ? 'success' : 'warning'} label={redFlagStatus} />} />{RED_FLAG_DEFINITIONS.map((definition, index) => { const answer = draft.redFlags.find((item) => item.id === definition.id)!; return <Box key={definition.id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 90px minmax(160px, .6fr)' }, gap: 1.5, py: 1, borderTop: index ? '1px solid #EEF0F5' : 0 }}><Typography sx={{ fontSize: 12.5, color: '#344054' }}>{definition.label}</Typography><StatusBadge tone={answer.result === 'yes' ? 'error' : answer.result === 'pending' ? 'warning' : 'success'} label={answer.result.toUpperCase()} /><Typography sx={{ fontSize: 12, color: '#667085' }}>{answer.comments || '—'}</Typography></Box>; })}</Box>

      <Box sx={{ ...adminCardSx, p: 2.5 }}><ReportHeading number={3} title="Objective 100-Point Score Summary" />{CREDIT_SCORING_FACTORS.map((factor) => { const factorResult = computed.factors[factor.id]; return <Box key={factor.id} sx={{ mb: 2, border: '1px solid #E4E7EF', borderRadius: '10px', overflow: 'hidden' }}><Stack direction="row" justifyContent="space-between" sx={{ p: 1.25, bgcolor: '#FAFBFD' }}><Typography sx={{ fontSize: 12.5, fontWeight: 800 }}>{factor.label}</Typography><Typography sx={{ fontSize: 12, fontWeight: 800 }}>{factorResult.score.toFixed(2)} / {factorResult.weight}</Typography></Stack>{factor.criteria.map((id) => { const definition = CREDIT_SCORING_CRITERIA[id]; const entry = draft.criteria[id]; const result = computed.criteria[id]; return <Box key={id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.2fr .7fr 1fr 90px' }, gap: 1.25, px: 1.25, py: 1, borderTop: '1px solid #EEF0F5', opacity: result.applicable ? 1 : .6 }}><Box><Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>{definition.label}</Typography><Typography sx={{ fontSize: 10.5, color: '#98A1B3' }}>{definition.help}</Typography></Box><Typography sx={{ fontSize: 12, color: '#475467', textTransform: 'capitalize' }}>{result.applicable ? display(entry.value) : 'Not applicable'}</Typography><Typography sx={{ fontSize: 12, color: '#667085' }}>{entry.evidenceBasis || definition.evidenceLabel}</Typography><Typography sx={{ fontSize: 12, fontWeight: 800, textAlign: { md: 'right' } }}>{result.score} / {result.max}<br /><Box component="span" sx={{ fontSize: 10, color: '#98A1B3', textTransform: 'uppercase' }}>{result.status}</Box></Typography></Box>; })}</Box>; })}</Box>

      <Box sx={{ ...adminCardSx, p: 2.5 }}><ReportHeading number={4} title="Risk / Policy Overlay" status={<StatusBadge tone={computed.overlayCount ? 'warning' : 'success'} label={`${computed.overlayCount} active`} />}/>{OVERLAY_DEFINITIONS.map((definition, index) => { const answer = draft.overlays.find((item) => item.id === definition.id)!; return <Box key={definition.id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 70px 1fr' }, gap: 1.5, py: 1, borderTop: index ? '1px solid #EEF0F5' : 0 }}><Typography sx={{ fontSize: 12.5 }}>{definition.label}</Typography><Typography sx={{ fontSize: 12, fontWeight: 700 }}>{answer.answer ? 'Yes' : 'No'}</Typography><Typography sx={{ fontSize: 12, color: '#667085' }}>{answer.details || '—'}</Typography></Box>; })}</Box>

      <Box sx={{ ...adminCardSx, p: 2.5 }}><ReportHeading number={5} title="Residual Risk & Final Classification" /><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 1.5 }}>{(['residualRisk', 'finalClassification', 'creditRecommendation'] as const).map((key) => { const value = computed.finalAssessment[key]; return <Box key={key} sx={{ p: 1.25, border: '1px solid #E4E7EF', borderRadius: '10px' }}><Typography sx={{ fontSize: 10.5, color: '#98A1B3', textTransform: 'uppercase' }}>{key.replace(/([A-Z])/g, ' $1')}</Typography><Typography sx={{ mt: .4, fontSize: 13.5, fontWeight: 800 }}>{value.selected}</Typography><Typography sx={{ mt: .25, fontSize: 10.5, color: '#98A1B3' }}>Suggested: {value.suggested}{value.overridden ? ' • Overridden' : ''}</Typography></Box>; })}</Box><Divider sx={{ my: 1.5 }} /><Typography sx={{ fontSize: 12.5, color: '#475467' }}><strong>Conditions / mitigants:</strong> {computed.finalAssessment.keyConditionsMitigants || '—'}</Typography><Typography sx={{ mt: .75, fontSize: 12.5, color: computed.finalAssessment.attested ? '#027A48' : '#B54708', fontWeight: 700 }}>{computed.finalAssessment.attested ? 'Attested by credit officer' : 'Attestation incomplete'}</Typography></Box>
    </Stack>
  );
}
