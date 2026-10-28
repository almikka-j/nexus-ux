'use client';

import { useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';

import { useAdmin, FINANCIAL_PERIODS, FINANCIAL_PERIOD_LABELS } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { submitFinancialStatementDetails } from 'src/auth/financial-statement-details';
import type { FinancialPeriod, FinancialStatementField, FinancialStatementPeriod } from 'src/auth/admin-context';

import { fCurrency } from 'src/utils/format-number';

import { Iconify } from 'src/components/iconify';
import { RichTextField } from 'src/components/rich-text-field';
import {
  adminCardSx,
  AdminSignOff,
  AdminFactChip,
  AdminDataGrid,
  AdminFactChipRow,
  adminTypographySx,
  AdminDataGridInputRow,
  AdminDataGridStatusRow,
  ADMIN_CARD_STACK_SPACING,
  AdminDataGridSectionRow,
  AdminDataGridComputedRow,
} from 'src/components/admin-ui';
import type { AdminDataGridColumn } from 'src/components/admin-ui';

import { FinancialStatementComputedReport } from './financial-statement-report';
import { isFinancialReportPartFilled } from './financial-report-approvals';
import {
  BALANCE_SHEET_ROWS,
  BALANCE_SHEET_CATEGORIES,
  sumBalanceSheetCategory,
  BALANCE_SHEET_CATEGORY_LABEL,
} from './financial-statement-model';
import {
  fPct,
  fDays,
  fRatio,
  computeRatios,
  computeGrowth,
  computeBalanceSheet,
  computeIncomeStatement,
} from './financial-summary-calcs';

import type { FinancialRatios, IncomeStatementTotals } from './financial-summary-calcs';

// ----------------------------------------------------------------------
// Financial Statement form (Financial Summary → Financial Statement →
// Manage), rebuilt 2026-10-28 on the reference layout:
//   sticky header (Applicant · Amount Applied · Submit for Approval)
//   → Statement Details → Income Statement grid → fixed-row Balance Sheet
//   grid with totals and Tally → Financial Ratios with growth → Computed
//   Report → Remarks → Prepared By / Noted By.
// Figures save on blur; editing a statement that is For Approval or
// Approved returns it to Not Submitted (it needs a fresh approval in
// Report Approvals). See docs/120-financial-evaluation.md.
// ----------------------------------------------------------------------

const PART = 'financial-statement';

const PERIOD_COLUMNS: AdminDataGridColumn[] = FINANCIAL_PERIODS.map((period) => ({
  key: period,
  label: FINANCIAL_PERIOD_LABELS[period],
  sublabel: '12 Mos.',
}));

type IncomeRow =
  | { kind: 'input'; field: FinancialStatementField; label: string; allowNegative?: boolean }
  | { kind: 'computed'; total: keyof IncomeStatementTotals; label: string; emphasis?: 'total' };

// Statement order, verbatim from the reference form.
const INCOME_ROWS: IncomeRow[] = [
  { kind: 'input', field: 'grossSales', label: 'Gross Sales / Net Sales' },
  { kind: 'input', field: 'costOfGoodsSold', label: 'Less: Cost of Goods Sold' },
  { kind: 'computed', total: 'grossProfit', label: 'Gross Profit' },
  { kind: 'input', field: 'operatingExpenses', label: 'Less: Operating Expenses' },
  { kind: 'computed', total: 'operatingIncomeBeforeOther', label: 'Operating Income Before Other Income (Expenses)' },
  { kind: 'input', field: 'otherIncomeExpense', label: 'Other Income / (Expense)', allowNegative: true },
  { kind: 'computed', total: 'operatingIncome', label: 'Operating Income' },
  { kind: 'input', field: 'interestExpense', label: 'Less: Interest Expense' },
  { kind: 'computed', total: 'netIncomeBeforeTax', label: 'Net Income Before Tax' },
  { kind: 'input', field: 'provisionForTaxes', label: 'Less: Provision for Taxes' },
  { kind: 'computed', total: 'netIncomeAfterTax', label: 'Net Income After Tax' },
  { kind: 'input', field: 'depreciation', label: 'Add back: Depreciation' },
  { kind: 'computed', total: 'ebitda', label: 'EBITDA', emphasis: 'total' },
];

type RatioFormat = 'money' | 'ratio' | 'pct' | 'days';

const RATIO_GROUPS: { label: string; rows: { key: keyof FinancialRatios; label: string; format: RatioFormat }[] }[] = [
  {
    label: 'Liquidity Ratios',
    rows: [
      { key: 'netWorkingCapital', label: 'Net Working Capital', format: 'money' },
      { key: 'netWorth', label: 'Net Worth', format: 'money' },
      { key: 'currentRatio', label: 'Current Ratio', format: 'ratio' },
      { key: 'quickRatio', label: 'Quick Ratio (Acid Test Ratio)', format: 'ratio' },
    ],
  },
  {
    label: 'Activity Ratios',
    rows: [
      { key: 'daysReceivable', label: "Days' Receivable", format: 'days' },
      { key: 'daysInventory', label: "Days' Inventory", format: 'days' },
      { key: 'daysPayable', label: "Days' Payable", format: 'days' },
    ],
  },
  {
    label: 'Profitability Ratios',
    rows: [
      { key: 'returnOnEquity', label: 'Return on Equity (ROE)', format: 'pct' },
      { key: 'returnOnAssets', label: 'Return on Assets (ROA)', format: 'pct' },
      { key: 'grossProfitMargin', label: 'Gross Profit Margin', format: 'pct' },
      { key: 'operatingMargin', label: 'Operating Margin', format: 'pct' },
      { key: 'returnOnSales', label: 'Return on Sales', format: 'pct' },
    ],
  },
  {
    label: 'Leverage Ratios',
    rows: [
      { key: 'totalAssetsToEquity', label: 'Total Assets/Equity', format: 'ratio' },
      { key: 'debtToEquity', label: 'Total debt/ Equity (Debt to Equity Ratio)', format: 'ratio' },
      { key: 'debtToAsset', label: 'Debt to Asset Ratio', format: 'ratio' },
    ],
  },
  {
    label: 'Solvency Ratios',
    rows: [
      { key: 'interestCoverage', label: 'Interest Coverage', format: 'ratio' },
      { key: 'debtServiceCoverage', label: 'Debt Service Coverage', format: 'ratio' },
    ],
  },
];

// Ratio columns: each period, then a Growth % column after every period but the first.
const RATIO_COLUMNS: AdminDataGridColumn[] = FINANCIAL_PERIODS.flatMap((period, index) => [
  { key: period, label: FINANCIAL_PERIOD_LABELS[period] },
  ...(index > 0 ? [{ key: `${period}-growth`, label: 'Growth %' }] : []),
]);

const money = (value: number) => fCurrency(value) || '₱0';

function formatRatio(value: number | null, format: RatioFormat) {
  if (format === 'days') return fDays(value ?? 0);
  if (value === null) return '—';
  if (format === 'money') return money(value);
  return format === 'pct' ? fPct(value) : fRatio(value);
}

function formatDateTime(iso: string | null) {
  return iso
    ? new Date(iso).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : undefined;
}

function SectionCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <Box sx={adminCardSx}>
      <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
      {subtitle && <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>{subtitle}</Typography>}
      {!subtitle && <Box sx={{ mb: 2 }} />}
      {children}
    </Box>
  );
}

type FinancialStatementModalProps = { open: boolean; onClose: () => void };

export function FinancialStatementModal({ open, onClose }: FinancialStatementModalProps) {
  const { signUpData, application } = useRegistration();
  const {
    review,
    adminUser,
    setFinancialStatementField,
    setBalanceSheetValue,
    setFinancialStatementDetails,
    submitFinancialReportForApproval,
    resetFinancialReportApproval,
  } = useAdmin();
  const [productLineError, setProductLineError] = useState(false);
  const productLineRef = useRef<HTMLInputElement | null>(null);

  const statement = review.financialStatement;
  const details = review.financialStatementDetails;
  const approval = review.financialReportApprovals[PART];
  const filled = isFinancialReportPartFilled(PART, review);
  const isLocked = approval.status === 'pending-approval' || approval.status === 'approved';
  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '—';
  const amountApplied = application.financialInfo?.desiredLoanAmount;
  const officerName = adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : 'Credit Officer';

  const income = Object.fromEntries(
    FINANCIAL_PERIODS.map((period) => [period, computeIncomeStatement(statement[period])])
  ) as Record<FinancialPeriod, IncomeStatementTotals>;
  const balance = Object.fromEntries(FINANCIAL_PERIODS.map((period) => [period, computeBalanceSheet(statement[period])]));
  const ratios = Object.fromEntries(FINANCIAL_PERIODS.map((period) => [period, computeRatios(statement[period])])) as Record<
    FinancialPeriod,
    FinancialRatios
  >;

  // A figure edited after submission needs a fresh approval.
  const afterEdit = () => {
    if (isLocked) resetFinancialReportApproval(PART);
  };

  const perPeriod = (pick: (period: FinancialPeriod) => string) =>
    Object.fromEntries(FINANCIAL_PERIODS.map((period) => [period, pick(period)]));

  const handleSubmit = () => {
    if (!details.productLine.trim()) {
      setProductLineError(true);
      productLineRef.current?.focus();
      productLineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setFinancialStatementDetails(submitFinancialStatementDetails(details, new Date().toISOString()));
    submitFinancialReportForApproval(PART);
  };

  let submitLabel = 'Submit for Approval';
  if (approval.status === 'pending-approval') submitLabel = 'For Approval';
  if (approval.status === 'approved') submitLabel = 'Approved';
  const submitDisabled = !filled || isLocked;

  let notedBy: { name: string; meta?: string; pending: boolean } = { name: '', pending: true };
  if (approval.status === 'approved') {
    notedBy = { name: approval.decidedBy ?? 'Approver', meta: formatDateTime(approval.decidedAt), pending: false };
  } else if (approval.status === 'declined') {
    notedBy = { name: `Declined — ${approval.declineReason ?? 'no reason given'}`, meta: formatDateTime(approval.decidedAt), pending: false };
  }

  const balanceTotalRow = (label: string, pick: (period: FinancialPeriod) => number, emphasis?: 'total') => (
    <AdminDataGridComputedRow
      key={label}
      label={label}
      columns={PERIOD_COLUMNS}
      values={perPeriod((period) => money(pick(period)))}
      emphasis={emphasis}
    />
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xl"
      scroll="paper"
      PaperProps={{ sx: { borderRadius: '16px', bgcolor: '#F8F9FC' } }}
    >
      <DialogTitle
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 2,
          p: { xs: 2, md: 2.5 },
          bgcolor: 'common.white',
          borderBottom: '1px solid #EEF0F5',
        }}
      >
        <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>Financial Statement</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>
              Income statement, balance sheet and ratios for every period.
            </Typography>
          </Box>
          <Box sx={{ minWidth: { md: 360 } }}>
            <AdminFactChipRow>
              <AdminFactChip label="Applicant" value={applicantName} />
              <AdminFactChip label="Amount Applied" value={amountApplied == null ? '—' : money(amountApplied)} />
            </AdminFactChipRow>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Tooltip title={!filled ? 'Enter at least one figure first' : ''}>
              <span>
                <Button
                  onClick={handleSubmit}
                  disabled={submitDisabled}
                  variant="contained"
                  startIcon={
                    <Iconify
                      icon={approval.status === 'approved' ? 'solar:check-circle-bold' : 'solar:send-square-bold'}
                      width={18}
                    />
                  }
                  sx={{
                    bgcolor: approval.status === 'approved' ? '#12B76A' : '#1C2A6E',
                    borderRadius: '10px',
                    px: 2.5,
                    whiteSpace: 'nowrap',
                    boxShadow: 'none',
                    '&:hover': { bgcolor: '#14205A', boxShadow: 'none' },
                  }}
                >
                  {submitLabel}
                </Button>
              </span>
            </Tooltip>
            <IconButton onClick={onClose} aria-label="Close Financial Statement">
              <Iconify icon="mingcute:close-line" width={22} />
            </IconButton>
          </Stack>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ pt: { xs: 2, md: 2.5 } }}>
          <SectionCard title="Statement Details">
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                inputRef={productLineRef}
                label="Product Line"
                required
                size="small"
                fullWidth
                value={details.productLine}
                error={productLineError && !details.productLine.trim()}
                helperText={productLineError && !details.productLine.trim() ? 'Product Line is required to submit.' : undefined}
                onChange={(event) => setFinancialStatementDetails({ productLine: event.target.value })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } }}
              />
              <TextField
                label="AMD"
                size="small"
                fullWidth
                value={details.amd}
                onChange={(event) => setFinancialStatementDetails({ amd: event.target.value })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' } }}
              />
            </Stack>
          </SectionCard>

          <SectionCard
            title="Income Statement"
            subtitle="White rows are inputs; tinted rows are the figures they produce, in statement order. Values auto-save on blur."
          >
            <AdminDataGrid columns={PERIOD_COLUMNS}>
              {INCOME_ROWS.map((row) =>
                row.kind === 'input' ? (
                  <AdminDataGridInputRow
                    key={row.label}
                    label={row.label}
                    columns={PERIOD_COLUMNS}
                    allowNegative={row.allowNegative}
                    values={perPeriod((period) => statement[period][row.field])}
                    onCommit={(period, value) => {
                      setFinancialStatementField(period as FinancialPeriod, row.field, value);
                      afterEdit();
                    }}
                  />
                ) : (
                  <AdminDataGridComputedRow
                    key={row.label}
                    label={row.label}
                    columns={PERIOD_COLUMNS}
                    emphasis={row.emphasis}
                    values={perPeriod((period) => money(income[period][row.total]))}
                  />
                )
              )}
            </AdminDataGrid>
          </SectionCard>

          <SectionCard
            title="Balance Sheet"
            subtitle="Rows are predefined parameters — enter a value and tab away to save; clearing a saved value removes it."
          >
            <AdminDataGrid columns={PERIOD_COLUMNS}>
              {BALANCE_SHEET_CATEGORIES.map((category) => [
                <AdminDataGridSectionRow
                  key={`${category}-band`}
                  label={BALANCE_SHEET_CATEGORY_LABEL[category]}
                  colSpan={PERIOD_COLUMNS.length + 1}
                />,
                ...BALANCE_SHEET_ROWS.filter((row) => row.category === category).map((row) => (
                  <AdminDataGridInputRow
                    key={row.key}
                    label={row.label}
                    columns={PERIOD_COLUMNS}
                    values={perPeriod((period) => statement[period].balanceSheet[row.key])}
                    onCommit={(period, value) => {
                      setBalanceSheetValue(period as FinancialPeriod, row.key, value);
                      afterEdit();
                    }}
                  />
                )),
                balanceTotalRow(`Total ${BALANCE_SHEET_CATEGORY_LABEL[category]}`, (period) =>
                  sumBalanceSheetCategory(statement[period].balanceSheet, category)
                ),
              ])}
              {balanceTotalRow('Total Assets', (period) => balance[period].totalAssets, 'total')}
              {balanceTotalRow('Total Liabilities & Equity', (period) => balance[period].totalLiabEquity, 'total')}
              <AdminDataGridStatusRow
                label="Tally"
                columns={PERIOD_COLUMNS}
                values={Object.fromEntries(
                  FINANCIAL_PERIODS.map((period) => [
                    period,
                    balance[period].tallyMatched
                      ? { tone: 'success' as const, label: 'Matched' }
                      : { tone: 'error' as const, label: `Off by ${money(Math.abs(balance[period].tallyDelta))}` },
                  ])
                )}
              />
            </AdminDataGrid>
          </SectionCard>

          <SectionCard
            title="Financial Ratios"
            subtitle="Computed from the saved income statement and balance sheet. Read-only."
          >
            <AdminDataGrid columns={RATIO_COLUMNS}>
              {RATIO_GROUPS.map((group) => [
                <AdminDataGridSectionRow key={group.label} label={group.label} colSpan={RATIO_COLUMNS.length + 1} />,
                ...group.rows.map((row) => (
                  <AdminDataGridComputedRow
                    key={row.key}
                    label={row.label}
                    columns={RATIO_COLUMNS}
                    values={Object.fromEntries(
                      FINANCIAL_PERIODS.flatMap((period, index) => {
                        const value = ratios[period][row.key];
                        const cells: [string, string][] = [[period, formatRatio(value, row.format)]];
                        if (index > 0) {
                          const prior = ratios[FINANCIAL_PERIODS[index - 1]][row.key];
                          const growth = value === null || prior === null ? null : computeGrowth(value, prior);
                          cells.push([`${period}-growth`, growth === null ? '—' : fPct(growth)]);
                        }
                        return cells;
                      })
                    )}
                  />
                )),
              ])}
            </AdminDataGrid>
          </SectionCard>

          <SectionCard title="Computed Report" subtitle="Computed from the saved income statement and balance sheet values.">
            <FinancialStatementComputedReport />
          </SectionCard>

          <SectionCard title="Remarks">
            <RichTextField
              label="Remarks"
              value={details.remarks}
              onChange={(remarks) => setFinancialStatementDetails({ remarks })}
              placeholder="Overall notes on the financial statements…"
            />
            <Box sx={{ mt: 2 }}>
              <AdminSignOff
                entries={[
                  {
                    label: 'Prepared By',
                    name: officerName,
                    meta: formatDateTime(details.submittedAt),
                    pending: !details.submittedAt,
                  },
                  { label: 'Noted By', ...notedBy },
                ]}
              />
            </Box>
          </SectionCard>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

// Kept for callers that type a statement period's numeric fields.
export type { FinancialStatementPeriod };
