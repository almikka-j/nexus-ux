'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import Checkbox from '@mui/material/Checkbox';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { useAdmin } from 'src/auth/admin-context';

import { Iconify } from 'src/components/iconify';
import { RichTextField } from 'src/components/rich-text-field';
import {
  adminCardSx,
  StatusBadge,
  adminFieldSx,
  AdminSignOff,
  AdminFactChip,
  AdminDataGrid,
  AdminFormTable,
  AdminChecklist,
  adminTypographySx,
  AdminFactChipRow,
  AdminCurrencyField,
  primaryNavyButtonSx,
  AdminFormGroupLabel,
  AdminDataGridInputRow,
  ADMIN_CARD_STACK_SPACING,
  AdminDataGridComputedRow,
} from 'src/components/admin-ui';

import { useFinancialOverview } from './use-financial-overview';
import { isFinancialReportPartFilled } from '../financial-report-approvals';
import {
  CAPITAL_CHECKS,
  CONDITION_CHECKS,
  DISPOSITION_OPTIONS,
  RECOMMENDATION_OPTIONS,
  APPROVAL_ROUTING_OPTIONS,
} from './financial-overview-state';
import {
  BASIS_OPTIONS,
  SnapshotTable,
  basisSelected,
  CashflowTable,
  CharacterTable,
  DashboardTable,
  NexusValidation,
  signOffEntries,
  BankTotalsTable,
  HighlightsTable,
  CollateralTables,
  BankAnalysisTable,
} from './financial-overview-document';

import type { AssessmentKey, ChecklistItem, CapacityBasis, FinancialEvaluationOverview } from './financial-overview-types';

// ----------------------------------------------------------------------
// Financial Evaluation Overview form (Financial Summary → 4th row → Manage),
// built like the Financial Statement form on the same page (docs/225):
//   sticky header (G17) → section cards
//   (adminCardSx, cardTitle + denseSubtitle) → read-only system tables
//   (the report's FieldColumnTables) above the analyst's inputs (outlined
//   fields, 3 per row; AdminDataGrid for the Bank Summary debits;
//   AdminFormTable for the checklists; RichTextField for each Credit
//   Assessment) → NEXUS in the AI review box (G29) → the sign-off, once
//   endorsed → Close / Submit for Approval at the bottom.
// Only the analyst's fields are inputs. Fields save as typed; editing an
// overview that is For Approval or Approved returns it to Not Submitted.
// docs/120-financial-evaluation.md, "Financial Evaluation Overview".
// ----------------------------------------------------------------------

const PART = 'overview';

const grid3 = { display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' } } as const;

function SectionCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <Box sx={adminCardSx}>
      <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
      {subtitle && <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>{subtitle}</Typography>}
      {!subtitle && <Box sx={{ mb: 2 }} />}
      <Stack spacing={2}>{children}</Stack>
    </Box>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | '';
  options: { value: T; label: string }[];
  onChange: (value: T | '') => void;
}) {
  return (
    <TextField select size="small" fullWidth label={label} value={value} onChange={(event) => onChange(event.target.value as T | '')} sx={adminFieldSx}>
      <MenuItem value="">Select…</MenuItem>
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

/** A note under a field naming where its starting value came from (like AdminLabeledField's helper). */
function AutoHelper({ show, source }: { show: boolean; source: string }) {
  if (!show) return null;
  return <Typography sx={{ fontSize: 11.5, color: '#8891A6', mt: 0.5, px: 0.25 }}>Auto — from {source}</Typography>;
}

export function FinancialOverviewModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { review, setFinancialEvaluationOverview, submitFinancialReportForApproval, resetFinancialReportApproval } = useAdmin();
  const data = useFinancialOverview();
  const { overview } = data;
  const approval = review.financialReportApprovals[PART];
  const filled = isFinancialReportPartFilled(PART, review);
  const isLocked = approval.status === 'pending-approval' || approval.status === 'approved';

  const update = (change: (current: FinancialEvaluationOverview) => FinancialEvaluationOverview) => {
    setFinancialEvaluationOverview(change);
    if (isLocked) resetFinancialReportApproval(PART);
  };
  const assessment = (key: AssessmentKey) => (
    <RichTextField
      label="Credit Assessment"
      value={overview.assessments[key]}
      onChange={(value) => update((current) => ({ ...current, assessments: { ...current.assessments, [key]: value } }))}
      placeholder="The analyst's assessment…"
    />
  );
  const setDecision = (key: keyof FinancialEvaluationOverview['decision']) => (value: string) =>
    update((current) => ({ ...current, decision: { ...current.decision, [key]: value } }));
  const checklistRows = <K extends string>(
    checks: { key: K; label: string; standard?: string }[],
    items: Record<K, ChecklistItem>,
    field: 'capital' | 'conditions',
    auto: Partial<Record<K, { verified: boolean; note: string }>> = {}
  ) =>
    checks.map((check) => {
      const item = items[check.key];
      const verified = auto[check.key]?.verified;
      const setItem = (next: ChecklistItem) =>
        update((current) => ({ ...current, [field]: { ...current[field], [check.key]: next } }));
      return {
        key: check.key,
        cells: [
          <Typography key="label" sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>
            {check.label}
          </Typography>,
          ...(check.standard !== undefined
            ? [
                <Typography key="standard" sx={{ fontSize: 12.5, color: '#5A6273' }}>
                  {check.standard}
                </Typography>,
              ]
            : []),
          verified ? (
            <StatusBadge key="status" tone="success" label="Verified" />
          ) : (
            <Checkbox key="status" size="small" sx={{ p: 0.5 }} checked={item.checked} onChange={(event) => setItem({ ...item, checked: event.target.checked })} />
          ),
          <TextField
            key="remarks"
            size="small"
            fullWidth
            value={item.remarks}
            placeholder={auto[check.key]?.note ?? 'Remarks'}
            onChange={(event) => setItem({ ...item, remarks: event.target.value })}
            sx={adminFieldSx}
          />,
        ],
      };
    });

  const months = data.bankSummary.map((row, index) => ({ key: String(index), label: row.month || `Month ${index + 1}` }));
  const perMonth = (pick: (row: (typeof data.bankSummary)[number]) => string) =>
    Object.fromEntries(data.bankSummary.map((row, index) => [String(index), pick(row) || '—']));

  let submitLabel = 'Submit for Approval';
  if (approval.status === 'pending-approval') submitLabel = 'For Approval';
  if (approval.status === 'approved') submitLabel = 'Approved';

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xl" scroll="paper" PaperProps={{ sx: { borderRadius: '16px', bgcolor: '#F8F9FC' } }}>
      <DialogTitle
        sx={{ position: 'sticky', top: 0, zIndex: 2, p: { xs: 2, md: 2.5 }, bgcolor: 'common.white', borderBottom: '1px solid #EEF0F5' }}
      >
        <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>Financial Evaluation Overview</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>
              Tables come from the earlier steps and NEXUS; the fields under them are the credit analyst&apos;s.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <IconButton onClick={onClose} aria-label="Close Financial Evaluation Overview">
              <Iconify icon="mingcute:close-line" width={22} />
            </IconButton>
          </Stack>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, md: 2.5 } }}>
        {open && (
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ pt: { xs: 2, md: 2.5 } }}>
            <SectionCard title="Overview Details">
              <AdminFactChipRow>
                <AdminFactChip label="Borrower" value={data.applicantName} />
                <AdminFactChip label="Facility" value={data.facility} />
                <AdminFactChip label="Applied Amount" value={data.applied} />
                <AdminFactChip label="Purpose" value={data.purpose} />
              </AdminFactChipRow>
            </SectionCard>

            <SectionCard
              title="Executive Credit Dashboard"
              subtitle="Weighted score, risk flag, NEXUS assessment and principal basis are the system's. Set the routing and disposition."
            >
              <DashboardTable data={data} />
              <Box sx={grid3}>
                <SelectField
                  label="Approval Routing"
                  value={overview.approvalRouting}
                  options={APPROVAL_ROUTING_OPTIONS}
                  onChange={(approvalRouting) => update((current) => ({ ...current, approvalRouting }))}
                />
                <SelectField
                  label="Overall Disposition"
                  value={overview.overallDisposition}
                  options={DISPOSITION_OPTIONS}
                  onChange={(overallDisposition) => update((current) => ({ ...current, overallDisposition }))}
                />
                <TextField size="small" fullWidth label="Risk Classification" value={data.riskClassification || '—'} disabled sx={adminFieldSx} />
              </Box>
              {assessment('dashboard')}
            </SectionCard>

            <SectionCard title="Application / Facility Snapshot" subtitle="From the application, the Call Report and the decision below. Read-only.">
              <SnapshotTable data={data} />
            </SectionCard>

            <SectionCard title="Character" subtitle="Results from the bureau reports and the Credit Scoring verification; NEXUS reads each one.">
              <CharacterTable data={data} />
              {assessment('character')}
            </SectionCard>

            <SectionCard
              title="Capacity"
              subtitle="Credits and ADB come from the Bank Statement; enter the monthly debits (P'000). The analysis below is computed."
            >
              <Box>
                <AdminFormGroupLabel title="Basis Used" />
                <Box sx={{ mt: 1 }}>
                  <AdminChecklist
                    row
                    options={BASIS_OPTIONS}
                    selected={basisSelected(overview.capacityBasis)}
                    onChange={(selected) =>
                      update((current) => ({
                        ...current,
                        capacityBasis: Object.fromEntries(BASIS_OPTIONS.map((option) => [option.value, selected.includes(option.value)])) as CapacityBasis,
                      }))
                    }
                  />
                </Box>
              </Box>
              <AdminFormGroupLabel title="Bank Summary" hint="P'000" />
              <AdminDataGrid columns={months} compact>
                <AdminDataGridComputedRow label="Credits" columns={months} values={perMonth((row) => row.credits)} />
                <AdminDataGridInputRow
                  label="Debits"
                  columns={months}
                  values={Object.fromEntries(overview.bankDebits.map((debit, index) => [String(index), debit]))}
                  onCommit={(column, value) =>
                    update((current) => ({
                      ...current,
                      bankDebits: current.bankDebits.map((debit, index) => (String(index) === column ? value : debit)),
                    }))
                  }
                />
                <AdminDataGridComputedRow label="ADB" columns={months} values={perMonth((row) => row.adb)} />
              </AdminDataGrid>
              <BankTotalsTable data={data} />
              <AdminFormGroupLabel title="A. Based in Bank Analysis" hint="monthly" />
              <BankAnalysisTable data={data} />
              <AdminFormGroupLabel title="B. Constructed Cashflow" />
              <CashflowTable data={data} />
              <AdminFormGroupLabel title="C. FS Report & Financial Highlights" />
              <HighlightsTable data={data} />
              {assessment('capacity')}
            </SectionCard>

            <SectionCard title="Collateral" subtitle="Property details from the submitted Appraisal Reports.">
              <CollateralTables data={data} relationship={overview.collateralRelationship || '—'} />
              <Box sx={grid3}>
                <TextField
                  size="small"
                  fullWidth
                  label="Relationship to Borrower"
                  value={overview.collateralRelationship}
                  onChange={(event) => update((current) => ({ ...current, collateralRelationship: event.target.value }))}
                  sx={adminFieldSx}
                />
                <TextField
                  size="small"
                  fullWidth
                  multiline
                  minRows={2}
                  label="Appraisal Credit Conditions"
                  placeholder="One condition per line"
                  value={overview.collateralConditions}
                  onChange={(event) => update((current) => ({ ...current, collateralConditions: event.target.value }))}
                  sx={{ ...adminFieldSx, gridColumn: { md: 'span 2' } }}
                />
              </Box>
              {assessment('collateral')}
            </SectionCard>

            <SectionCard
              title="Capital / Regulatory Compliance"
              subtitle="Documents verified in Requirement Checklist are marked Verified; tick the rest as complied."
            >
              <AdminFormTable
                columns={['Requirement', 'Standard Requirement', 'Complied', 'Remarks']}
                template="1.2fr 1.6fr 0.7fr 1.6fr"
                rows={checklistRows(CAPITAL_CHECKS, overview.capital, 'capital', data.capitalAuto)}
              />
              {assessment('capital')}
            </SectionCard>

            <SectionCard title="Conditions / Credit Controls" subtitle="Tick each control in place.">
              <AdminFormTable
                columns={['Control', 'In Place', 'Remarks']}
                template="1.6fr 0.6fr 1.6fr"
                rows={checklistRows(CONDITION_CHECKS, overview.conditions, 'conditions')}
              />
              {assessment('conditions')}
            </SectionCard>

            <SectionCard
              title="Credit Analyst Assessment & Decision"
              subtitle="Amount, tenor and rate start from the Cash Flow Statement; type over them to change."
            >
              <Box sx={grid3}>
                <SelectField
                  label="Recommendation"
                  value={overview.decision.recommendation}
                  options={RECOMMENDATION_OPTIONS}
                  onChange={(recommendation) => update((current) => ({ ...current, decision: { ...current.decision, recommendation } }))}
                />
                <Box>
                  <AdminCurrencyField label="Recommended Amount" value={data.recommendedAmount} onChange={setDecision('recommendedAmount')} />
                  <AutoHelper show={!overview.decision.recommendedAmount.trim() && !!data.recommendedAmount} source="Cash Flow / application" />
                </Box>
                <Box>
                  <TextField
                    size="small"
                    fullWidth
                    label="Tenor / Structure"
                    value={data.tenorStructure}
                    onChange={(event) => setDecision('tenorStructure')(event.target.value)}
                    sx={adminFieldSx}
                  />
                  <AutoHelper show={!overview.decision.tenorStructure.trim() && !!data.tenorStructure} source="Cash Flow Statement" />
                </Box>
                <Box>
                  <TextField
                    size="small"
                    fullWidth
                    label="Interest Rate"
                    value={data.interestRate}
                    onChange={(event) => setDecision('interestRate')(event.target.value)}
                    sx={adminFieldSx}
                  />
                  <AutoHelper show={!overview.decision.interestRate.trim() && !!data.interestRate} source="Cash Flow Statement" />
                </Box>
                <TextField size="small" fullWidth label="Primary Repayment Source" value={data.decisionAuto.primaryRepayment || '—'} disabled sx={adminFieldSx} />
                <TextField size="small" fullWidth label="Secondary Repayment Source" value={data.decisionAuto.secondaryRepayment || '—'} disabled sx={adminFieldSx} />
              </Box>
              <RichTextField
                label="Analyst Rationale"
                value={overview.decision.rationale}
                onChange={setDecision('rationale')}
                placeholder="Why this recommendation…"
              />
              <NexusValidation data={data} />
            </SectionCard>

            {approval.submittedAt && (
              <SectionCard title="Credit Analyst Endorsement Declaration">
                <AdminSignOff entries={signOffEntries(data)} />
              </SectionCard>
            )}
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2.5, bgcolor: 'common.white', borderTop: '1px solid #EEF0F5' }}>
        <Button onClick={onClose} sx={{ color: '#5A6273', fontWeight: 700 }}>
          Close
        </Button>
        <Tooltip title={!filled ? 'Fill in at least one field first' : ''}>
          <span>
            <Button
              onClick={() => submitFinancialReportForApproval(PART)}
              disabled={!filled || isLocked}
              variant="contained"
              startIcon={
                <Iconify icon={approval.status === 'approved' ? 'solar:check-circle-bold-duotone' : 'solar:send-square-bold-duotone'} width={18} />
              }
              sx={{ ...primaryNavyButtonSx, px: 2.5, fontWeight: 700, whiteSpace: 'nowrap' }}
            >
              {submitLabel}
            </Button>
          </span>
        </Tooltip>
      </DialogActions>
    </Dialog>
  );
}
