'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import {
  FieldTable,
  StatusBadge,
  TONE_COLORS,
  AiReviewBox,
  FieldTableRow,
  AdminChecklist,
  aiReviewTextSx,
  aiReviewLabelSx,
  FieldColumnTable,
  formatSignOffDate,
  AdminReportSignOff,
  AiControlStatement,
  AdminFormGroupLabel,
  AI_REVIEW_RISK_STYLES,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';

import { useFinancialOverview } from './use-financial-overview';
import {
  fx,
  peso,
  label,
  FIVE_C,
  thousands,
  CAPITAL_CHECKS,
  CONDITION_CHECKS,
  CHARACTER_CHECKS,
  RISK_FLAG_OPTIONS,
  DISPOSITION_OPTIONS,
  RECOMMENDATION_OPTIONS,
  APPROVAL_ROUTING_OPTIONS,
} from './financial-overview-state';

import type { NexusRead } from './financial-overview-nexus';
import type { RiskFlag, AssessmentKey, CapacityBasis } from './financial-overview-types';

// ----------------------------------------------------------------------
// The Financial Evaluation Overview report, laid out like the NEXUS
// Financial Evaluation form (docs/225 report layout: G21 pill headers,
// G26 FieldColumnTable, FieldTable, G19 group labels, G29 AiReviewBox for
// the system's validation, G27 sign-off once endorsed). Read-only — View and the Report
// Approvals detail. The read-only tables are exported so the Manage form
// (financial-overview-modal.tsx) shows the same auto values.
// docs/120-financial-evaluation.md, "Financial Evaluation Overview".
// ----------------------------------------------------------------------

export const EMPTY = '—';
export const or = (value: string | null | undefined) => (value && value.trim() ? value : EMPTY);

type Data = ReturnType<typeof useFinancialOverview>;

const NEXUS_TONE: Record<NexusRead['status'], string> = {
  clear: TONE_COLORS.success.solid,
  deviation: TONE_COLORS.warning.solid,
  pending: TONE_COLORS.neutral.solid,
};

const richSx = {
  fontSize: 13,
  fontWeight: 500,
  color: '#3B4256',
  lineHeight: 1.6,
  '& p': { m: 0 },
  '& ul, & ol': { my: 0.5, pl: 2.5 },
  '& ul': { listStyleType: 'disc' },
  '& ol': { listStyleType: 'decimal' },
};

const stripTags = (html: string) => html.replace(/<[^>]*>/g, '').trim();

/** The analyst's rich text (RichTextField HTML), or "—". */
export function RichText({ html }: { html: string }) {
  if (!stripTags(html)) return <>{EMPTY}</>;
  // The officer's own rich text, shown like the Memorandum and Presentation reports.
  // eslint-disable-next-line react/no-danger
  return <Box sx={richSx} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** The system's read — a status dot (clear / deviation / pending) and the text. */
export function NexusText({ read }: { read: NexusRead }) {
  return (
    <Stack direction="row" spacing={0.75} alignItems="flex-start">
      <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: NEXUS_TONE[read.status], mt: '6px', flexShrink: 0 }} />
      <Typography component="span" sx={{ ...aiReviewTextSx, fontWeight: 600 }}>
        {read.text}
      </Typography>
    </Stack>
  );
}

function RiskBadge({ flag }: { flag: RiskFlag }) {
  const option = RISK_FLAG_OPTIONS.find((item) => item.value === flag);
  return option ? <StatusBadge tone={option.tone} label={option.label} /> : <>{EMPTY}</>;
}

function Lines({ text = '', items, empty = EMPTY }: { text?: string; items?: string[]; empty?: string }) {
  const lines = items ?? text.split('\n').map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return <>{empty}</>;
  return (
    <Box component="ul" sx={{ m: 0, pl: 2.25, '& li': { fontWeight: 600 } }}>
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </Box>
  );
}

export const BASIS_OPTIONS: { value: keyof CapacityBasis; label: string }[] = [
  { value: 'bankAnalysis', label: 'Bank Analysis' },
  { value: 'constructedCashflow', label: 'Constructed Cashflow' },
  { value: 'fsIncome', label: 'FS Income' },
];

export const basisSelected = (basis: CapacityBasis) => BASIS_OPTIONS.filter((option) => basis[option.value]).map((option) => option.value);

// ----------------------------------------------------------------------
// Read-only tables (report and form)

export function DashboardTable({ data }: { data: Data }) {
  // Said once under the table, not on every row.
  let scoreNote = '';
  if (!data.scores) scoreNote = 'Weighted scores fill in once Credit Scoring has a scorecard.';
  else if (data.scores.preliminary) scoreNote = 'Weighted scores are preliminary — from the Credit Scoring draft, not yet submitted.';
  return (
    <Stack spacing={0.75}>
    <FieldColumnTable
      columns={['5C Dimension', 'Weighted Score', 'Risk Flag', 'NEXUS Assessment', 'Principal Basis']}
      template="0.9fr 0.8fr 1.5fr 2fr 1.5fr"
      rows={FIVE_C.map(({ key, label: name }) => [
        name,
        data.scores ? data.scores.scores[key] : EMPTY,
        <RiskBadge key="flag" flag={data.nexus5c[key].flag} />,
        <NexusText key="nexus" read={data.nexus5c[key]} />,
        <Typography key="basis" component="span" sx={aiReviewTextSx}>
          {data.nexus5c[key].basis}
        </Typography>,
      ])}
    />
    {scoreNote && <Typography sx={{ fontSize: 11.5, color: '#8891A6', px: 0.5 }}>{scoreNote}</Typography>}
    </Stack>
  );
}

export function SnapshotTable({ data }: { data: Data }) {
  return <FieldColumnTable columns={['Field', 'Value', 'Source']} template="1fr 2fr 1fr" rows={data.snapshot} />;
}

export function CharacterTable({ data }: { data: Data }) {
  return (
    <FieldColumnTable
      columns={['Check', 'Result', 'NEXUS Assessment', 'Source']}
      template="1fr 1.5fr 2fr 1fr"
      rows={CHARACTER_CHECKS.map((check) => [
        check.label,
        data.character[check.key] || (check.auto ? 'No report uploaded' : 'Not yet recorded'),
        <NexusText key="nexus" read={data.nexusChecks[check.key]} />,
        check.source,
      ])}
    />
  );
}

const k = (value: number) => thousands(value * 1000);
const money = (value: string) => (value ? peso(Number(value)) : EMPTY);

export function BankTotalsTable({ data }: { data: Data }) {
  return (
    <FieldColumnTable
      columns={['', 'Credits', 'Debits', 'ADB']}
      rows={[
        ['Total', k(data.bankTotals.credits), k(data.bankTotals.debits), k(data.bankTotals.adb)],
        ['Average', k(data.bankTotals.avgCredits), k(data.bankTotals.avgDebits), k(data.bankTotals.avgAdb)],
      ]}
    />
  );
}

export function BankAnalysisTable({ data }: { data: Data }) {
  return (
    <FieldColumnTable
      columns={['Indicator', 'Amount']}
      template="1fr 1.5fr"
      rows={[
        ['Gross Income', money(data.bankAnalysis.grossIncome)],
        ['Total Expenses', money(data.bankAnalysis.totalExpenses)],
        ['Operating Income', peso(data.bank.operatingIncome)],
        ['External Amort', money(data.bankAnalysis.externalAmort)],
        ['Existing PGFC Amort', money(data.bankAnalysis.existingPgfcAmort)],
        ['Proposed PGFC Amort', money(data.bankAnalysis.proposedPgfcAmort)],
        ['Net Income', peso(data.bank.netIncome)],
        ['DSCR', fx(data.bank.dscr)],
      ]}
    />
  );
}

export function CashflowTable({ data }: { data: Data }) {
  return data.cashflow.length ? (
    <FieldColumnTable columns={['Indicator', 'Amount', 'Interpretation']} template="1.3fr 1fr 1.7fr" rows={data.cashflow} />
  ) : (
    <Typography sx={{ fontSize: 13, color: '#8891A6' }}>The Cash Flow Statement has not been saved yet.</Typography>
  );
}

export function HighlightsTable({ data }: { data: Data }) {
  return <FieldColumnTable columns={data.highlights.columns} rows={data.highlights.rows} />;
}

export function CollateralTables({ data, relationship }: { data: Data; relationship: React.ReactNode }) {
  if (!data.collateral.length) return <Typography sx={{ fontSize: 13, color: '#8891A6' }}>No submitted Appraisal Report yet.</Typography>;
  return (
    <Stack spacing={1.25}>
      {data.collateral.map((row, index) => (
        <FieldTable key={`${row.titleNo}-${index}`}>
          <FieldTableRow labelWidth={{ sm: 150 }} pairs={[['Title No.', row.titleNo], ['Tax Dec.', row.taxDec], ['Type', row.type]]} />
          <FieldTableRow
            labelWidth={{ sm: 150 }}
            pairs={[['Registered Owner', row.registeredOwner], ['Relationship', relationship], ['Land / Floor Area', row.area]]}
          />
          <FieldTableRow labelWidth={{ sm: 150 }} pairs={[['Address', row.address]]} />
          <FieldTableRow
            labelWidth={{ sm: 150 }}
            pairs={[['Appraised Value', row.appraisedValue], ['Max Loanable Value', row.maxLoanableValue], ['Existing Annotation / Lien', row.annotation]]}
          />
        </FieldTable>
      ))}
    </Stack>
  );
}

export function DecisionAutoTable({ data }: { data: Data }) {
  return (
    <FieldTable>
      <FieldTableRow
        pairs={[
          ['Primary Repayment Source', or(data.decisionAuto.primaryRepayment)],
          ['Secondary Repayment Source', or(data.decisionAuto.secondaryRepayment)],
        ]}
      />
    </FieldTable>
  );
}

/** NEXUS System Validation — the system's read, in the shared AI review box (G29). */
export function NexusValidation({ data }: { data: Data }) {
  const flags = Object.values(data.nexus5c).map((read) => read.flag);
  let level: keyof typeof AI_REVIEW_RISK_STYLES = 'good';
  if (flags.includes('red-flag')) level = 'high';
  else if (flags.includes('elevated') || data.validation.keyRisks.length) level = 'watch';
  return (
    <Stack spacing={1.25}>
      <AiReviewBox title="NEXUS System Validation" risk={AI_REVIEW_RISK_STYLES[level]}>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
          <Box>
            <Typography sx={{ ...aiReviewLabelSx, mb: 0.75 }}>Key Risks</Typography>
            <Box sx={aiReviewTextSx}>
              <Lines items={data.validation.keyRisks} empty="No deviation found." />
            </Box>
          </Box>
          <Box>
            <Typography sx={{ ...aiReviewLabelSx, mb: 0.75 }}>Mitigating Factors</Typography>
            <Box sx={aiReviewTextSx}>
              <Lines items={data.validation.mitigatingFactors} empty="None yet." />
            </Box>
          </Box>
        </Box>
      </AiReviewBox>
      <AiControlStatement />
    </Stack>
  );
}

export function signOffEntries(data: Data) {
  const { approval, application, review } = data;
  return [
    {
      label: 'Credit Analyst',
      name: application.assignedOfficer ?? EMPTY,
      meta: `Endorsed · ${formatSignOffDate(approval.submittedAt ?? review.stepTimestamps.financialEvaluation)}`,
      pending: !approval.submittedAt,
    },
    {
      label: 'Reviewed by (Head)',
      name: approval.decidedBy ?? EMPTY,
      meta: `Approver · ${formatSignOffDate(approval.decidedAt)}`,
      pending: approval.status !== 'approved',
    },
  ];
}

// ----------------------------------------------------------------------
// The report

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Stack spacing={1.25}>
      <AdminNumberedSectionHeader title={title} />
      {children}
    </Stack>
  );
}

function Assessment({ html, title = 'Credit Assessment' }: { html: string; title?: string }) {
  return (
    <FieldTable>
      <FieldTableRow pairs={[[title, <RichText key="text" html={html} />]]} />
    </FieldTable>
  );
}

export function FinancialOverviewDocument() {
  const data = useFinancialOverview();
  const { overview } = data;
  const assessment = (key: AssessmentKey) => <Assessment html={overview.assessments[key]} />;
  const bankRows = data.bankSummary.filter((row) => row.month || row.credits || row.debits || row.adb);

  return (
    <Stack spacing={3}>
      <Section title="Executive Credit Dashboard">
        <DashboardTable data={data} />
        <FieldTable>
          <FieldTableRow pairs={[['Risk Classification', or(data.riskClassification)]]} />
          <FieldTableRow
            pairs={[
              ['Approval Routing', or(label(APPROVAL_ROUTING_OPTIONS, overview.approvalRouting))],
              ['Overall Disposition', or(label(DISPOSITION_OPTIONS, overview.overallDisposition))],
            ]}
          />
        </FieldTable>
        {assessment('dashboard')}
      </Section>

      <Section title="Application / Facility Snapshot">
        <SnapshotTable data={data} />
      </Section>

      <Section title="Character">
        <CharacterTable data={data} />
        {assessment('character')}
      </Section>

      <Section title="Capacity">
        <AdminChecklist row disabled options={BASIS_OPTIONS} selected={basisSelected(overview.capacityBasis)} onChange={() => {}} />
        <AdminFormGroupLabel title="Bank Summary" hint="P'000" />
        <FieldColumnTable
          columns={['Month', 'Credits', 'Debits', 'ADB']}
          rows={[
            ...bankRows.map((row) => [or(row.month), or(row.credits), or(row.debits), or(row.adb)]),
            ['Total', k(data.bankTotals.credits), k(data.bankTotals.debits), k(data.bankTotals.adb)],
            ['Average', k(data.bankTotals.avgCredits), k(data.bankTotals.avgDebits), k(data.bankTotals.avgAdb)],
          ]}
        />
        <AdminFormGroupLabel title="A. Based in Bank Analysis" hint="monthly" />
        <BankAnalysisTable data={data} />
        <AdminFormGroupLabel title="B. Constructed Cashflow" />
        <CashflowTable data={data} />
        <AdminFormGroupLabel title="C. FS Report & Financial Highlights" />
        <HighlightsTable data={data} />
        {assessment('capacity')}
      </Section>

      <Section title="Collateral">
        <CollateralTables data={data} relationship={or(overview.collateralRelationship)} />
        <FieldTable>
          <FieldTableRow pairs={[['Appraisal Credit Conditions', <Lines key="conditions" text={overview.collateralConditions} />]]} />
        </FieldTable>
        {assessment('collateral')}
      </Section>

      <Section title="Capital / Regulatory Compliance">
        <FieldColumnTable
          columns={['Requirement', 'Standard Requirement', 'Status', 'Remarks']}
          template="1.2fr 1.6fr 0.9fr 1.5fr"
          rows={CAPITAL_CHECKS.map((check) => {
            const auto = data.capitalAuto[check.key];
            const item = overview.capital[check.key];
            const complied = item.checked || !!auto?.verified;
            return [
              check.label,
              check.standard,
              <StatusBadge key="status" tone={complied ? 'success' : 'neutral'} label={complied ? 'Complied' : 'Not complied'} />,
              or(item.remarks || auto?.note),
            ];
          })}
        />
        {assessment('capital')}
      </Section>

      <Section title="Conditions / Credit Controls">
        <FieldColumnTable
          columns={['Control', 'Status', 'Remarks']}
          template="1.6fr 0.9fr 1.6fr"
          rows={CONDITION_CHECKS.map((check) => {
            const item = overview.conditions[check.key];
            return [
              check.label,
              <StatusBadge key="status" tone={item.checked ? 'success' : 'neutral'} label={item.checked ? 'In place' : 'Not in place'} />,
              or(item.remarks),
            ];
          })}
        />
        {assessment('conditions')}
      </Section>

      <Section title="Credit Analyst Assessment & Decision">
        <FieldTable>
          <FieldTableRow
            pairs={[
              ['Recommendation', or(label(RECOMMENDATION_OPTIONS, overview.decision.recommendation))],
              ['Recommended Amount', data.recommended],
            ]}
          />
          <FieldTableRow pairs={[['Tenor / Structure', or(data.tenorStructure)], ['Interest Rate', or(data.interestRate)]]} />
        </FieldTable>
        <DecisionAutoTable data={data} />
        <Assessment title="Analyst Rationale" html={overview.decision.rationale} />
        <NexusValidation data={data} />
      </Section>

      {data.approval.submittedAt && <AdminReportSignOff entries={signOffEntries(data)} />}
    </Stack>
  );
}
