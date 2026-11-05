import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { FieldTable, StatusBadge, FieldTableRow, formatSignOffDate, AdminReportSignOff } from 'src/components/admin-ui';

import {
  CREDIT_SCORING_CRITERIA,
  CREDIT_SCORING_FACTORS,
  OVERLAY_DEFINITIONS,
  RED_FLAG_DEFINITIONS,
} from './credit-scoring-config';
import type {
  CreditScoringComputedResult,
  CreditScoringDraft,
  CreditScoringProfile,
  CreditScoringReportSnapshot,
} from './credit-scoring-types';

export type LiveCreditScoringReport = {
  draft: CreditScoringDraft;
  computed: CreditScoringComputedResult;
  submittedAt?: string | null;
};
type Props = { report: CreditScoringReportSnapshot | LiveCreditScoringReport };

const PROFILE_FIELDS: Array<[keyof CreditScoringProfile, string]> = [
  ['product', 'Product'], ['accountType', 'Account type'], ['incomeSource', 'Income source'],
  ['collateralType', 'Collateral type'], ['dscrBasis', 'DSCR basis'], ['requestedAmount', 'Requested amount (PHP)'],
  ['existingPgfcExposure', 'Existing PGFC exposure (PHP)'], ['relationshipMonths', 'Relationship months'],
  ['evaluationDate', 'Evaluation date'], ['borrowerName', 'Borrower / account name'],
];

const OUTCOME_FIELDS = [
  ['residualRisk', 'Residual Risk Rating'],
  ['finalClassification', 'Final Credit Classification'],
  ['creditRecommendation', 'Credit Recommendation'],
] as const;

function display(value: unknown) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'number') return value.toLocaleString('en-PH');
  if (typeof value === 'object') return 'Calculated from supporting inputs';
  return String(value).replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function SectionHeader({ children, status }: { children: React.ReactNode; status?: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={1.25} alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1.25, borderRadius: '10px', bgcolor: '#EEF1FE' }}>
      <Typography sx={{ fontSize: 12.5, fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#1C2A6E' }}>
        {children}
      </Typography>
      {status}
    </Stack>
  );
}

function Section({ title, status, children }: { title: string; status?: React.ReactNode; children: React.ReactNode }) {
  return <Stack spacing={1.25}><SectionHeader status={status}>{title}</SectionHeader>{children}</Stack>;
}

function SupportingText({ children }: { children: React.ReactNode }) {
  return <Typography sx={{ mt: 0.3, fontSize: 11.5, fontWeight: 400, color: '#8891A6', lineHeight: 1.4 }}>{children}</Typography>;
}

function ChangedValue({ current, original }: { current: unknown; original: unknown }) {
  const changed = current !== original;
  return (
    <Box>
      <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
        <Box component="span">{display(current)}</Box>
        {changed && <StatusBadge tone="warning" label="Changed" />}
      </Stack>
      {changed && <SupportingText>Original: {display(original)}</SupportingText>}
    </Box>
  );
}

function rowsOfTwo<T>(items: T[]) {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += 2) rows.push(items.slice(index, index + 2));
  return rows;
}

export function CreditScoringReport({ report }: Props) {
  const { draft, computed } = report;
  const submittedAt = 'submittedAt' in report ? report.submittedAt : null;
  // The approval lives on the live scorecard (the snapshot is frozen at submit).
  const { review } = useAdmin();
  const { application } = useRegistration();
  const approval = review.creditScoring;
  const redFlagStatus = computed.hardStop ? 'Hard Stop' : draft.redFlags.some((item) => item.result === 'pending') ? 'Hold / Verify' : 'Clear';
  const profilePairs = PROFILE_FIELDS.map(([key, label]) => [label, <ChangedValue key={key} current={draft.profile[key]} original={draft.profileOriginal[key]} />] as [string, React.ReactNode]);

  return (
    <Stack spacing={2.5}>
      <Section title="Credit Score Summary" status={<StatusBadge tone={computed.creditRecommendation === 'Decline' ? 'error' : 'info'} label={computed.creditRecommendation} />}>
        <FieldTable>
          <FieldTableRow pairs={[["Total Score", `${computed.totalScore.toFixed(2)} / 100`], ["Preliminary Risk Grade", computed.preliminaryGrade]]} />
          <FieldTableRow pairs={[["Aggregate Exposure", `₱${computed.aggregateExposure.toLocaleString('en-PH')}`], ["Actual LTV", computed.actualLtv == null ? '—' : `${computed.actualLtv.toFixed(2)}%`]]} />
          <FieldTableRow pairs={[["Report status", submittedAt ? 'Submitted for approval' : 'Live preview'], ["Submitted on", submittedAt ? new Date(submittedAt).toLocaleString('en-PH') : '—']]} />
        </FieldTable>
      </Section>

      <Section title="Application Profile">
        <FieldTable>{rowsOfTwo(profilePairs).map((pairs, index) => <FieldTableRow key={index} pairs={pairs} />)}</FieldTable>
      </Section>

      <Section title="Mandatory Red Flag / Hard-Stop Screening" status={<StatusBadge tone={computed.hardStop ? 'error' : redFlagStatus === 'Clear' ? 'success' : 'warning'} label={redFlagStatus} />}>
        <FieldTable>
          {RED_FLAG_DEFINITIONS.map((definition, index) => {
            const answer = draft.redFlags.find((item) => item.id === definition.id)!;
            return <FieldTableRow key={definition.id} labelWidth={{ sm: '68%', md: '76%' }} pairs={[[`${index + 1}. ${definition.label}`, <Box key={definition.id}><StatusBadge tone={answer.result === 'yes' ? 'error' : answer.result === 'pending' ? 'warning' : 'success'} label={answer.result.toUpperCase()} /><SupportingText>{answer.comments || 'No comments / evidence provided'}</SupportingText></Box>]]} />;
          })}
        </FieldTable>
      </Section>

      <Section title="Objective 100-Point Score Summary">
        <Stack spacing={1.75}>
          {CREDIT_SCORING_FACTORS.map((factor) => {
            const factorResult = computed.factors[factor.id];
            return (
              <Stack key={factor.id} spacing={1}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1.5}>
                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>{factor.label}</Typography>
                  <StatusBadge tone={factorResult.status === 'clear' ? 'success' : factorResult.status === 'hold' ? 'warning' : 'neutral'} label={`${factorResult.score.toFixed(2)} / ${factorResult.weight}`} />
                </Stack>
                <FieldTable>
                  {factor.criteria.map((id) => {
                    const definition = CREDIT_SCORING_CRITERIA[id];
                    const entry = draft.criteria[id];
                    const result = computed.criteria[id];
                    return (
                      <FieldTableRow key={id} pairs={[[definition.label, <Box key={id} sx={{ opacity: result.applicable ? 1 : 0.62 }}><Stack direction={{ xs: 'column', sm: 'row' }} gap={{ xs: 0.3, sm: 1.25 }} alignItems={{ sm: 'center' }}><Box component="span">{result.applicable ? display(entry.value) : 'Not applicable'}</Box><Box component="span" sx={{ color: '#1C2A6E', whiteSpace: 'nowrap' }}>{result.score} / {result.max}</Box><StatusBadge tone={result.status === 'clear' ? 'success' : result.status === 'hold' ? 'warning' : 'neutral'} label={result.status === 'na' ? 'N/A' : result.status} /></Stack><SupportingText>{definition.help} · Evidence: {entry.evidenceBasis || definition.evidenceLabel}</SupportingText></Box>]]} />
                    );
                  })}
                </FieldTable>
              </Stack>
            );
          })}
        </Stack>
      </Section>

      <Section title="Risk / Policy Overlay" status={<StatusBadge tone={computed.overlayCount ? 'warning' : 'success'} label={computed.overlayCount ? `${computed.overlayCount} active` : 'Clear'} />}>
        <FieldTable>
          {OVERLAY_DEFINITIONS.map((definition, index) => {
            const answer = draft.overlays.find((item) => item.id === definition.id)!;
            return <FieldTableRow key={definition.id} pairs={[[`${index + 1}. ${definition.label}`, <Box key={definition.id}><Typography component="span" sx={{ fontSize: 13.5, fontWeight: 700 }}>{answer.answer ? 'Yes' : 'No'}</Typography><SupportingText>{answer.details || 'No mitigants / evidence provided'}</SupportingText></Box>]]} />;
          })}
        </FieldTable>
      </Section>

      <Section title="Residual Risk & Final Classification">
        <FieldTable>
          {OUTCOME_FIELDS.map(([key, label]) => {
            const value = computed.finalAssessment[key];
            return <FieldTableRow key={key} pairs={[[label, <Box key={key}><Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap"><Box component="span">{value.selected}</Box>{value.overridden && <StatusBadge tone="warning" label="Override" />}</Stack><SupportingText>Suggested: {value.suggested}</SupportingText></Box>]]} />;
          })}
          <FieldTableRow pairs={[["Risk-based pricing", computed.finalAssessment.riskBasedPricing == null ? '—' : `${computed.finalAssessment.riskBasedPricing}%`], ["Risk-adjusted profitability", display(computed.finalAssessment.riskAdjustedProfitability)]]} />
          <FieldTableRow pairs={[["Policy / RAC exception", display(computed.finalAssessment.policyRacException)], ["High-risk watchlist required", display(computed.finalAssessment.highRiskWatchlistRequired)]]} />
        </FieldTable>
        <Box sx={{ p: 2, borderRadius: '12px', border: '1px solid #EEF0F5' }}>
          <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: '#8891A6', mb: 0.75 }}>Key approval conditions / mitigants</Typography>
          <Typography sx={{ fontSize: 13.5, color: '#3B4256', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{computed.finalAssessment.keyConditionsMitigants || '—'}</Typography>
        </Box>
        <Box sx={{ p: 1.5, borderRadius: '10px', bgcolor: computed.finalAssessment.attested ? '#ECFDF3' : '#FFFAEB' }}>
          <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: computed.finalAssessment.attested ? '#027A48' : '#B54708' }}>{computed.finalAssessment.attested ? 'Attested by credit officer' : 'Attestation incomplete'}</Typography>
        </Box>
      </Section>

      <AdminReportSignOff
        entries={[
          {
            label: 'Prepared by',
            name: application.assignedOfficer ?? '—',
            meta: `Account Officer · ${formatSignOffDate(submittedAt)}`,
            pending: !application.assignedOfficer,
          },
          {
            label: 'Approved by',
            name: approval.decidedBy ?? '—',
            meta: `Credit Scoring approver · ${formatSignOffDate(approval.decidedAt)}`,
            pending: approval.approvalStatus !== 'approved',
          },
        ]}
      />
    </Stack>
  );
}
