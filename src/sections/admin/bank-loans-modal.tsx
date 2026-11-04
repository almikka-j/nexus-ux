'use client';

import { useState } from 'react';
import { NumericFormat } from 'react-number-format';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import InputAdornment from '@mui/material/InputAdornment';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import type { BankLoanKind, BankLoanRow } from 'src/auth/admin-context';

import { fCurrency } from 'src/utils/format-number';

import { Iconify } from 'src/components/iconify';
import {
  TONE_COLORS,
  adminCardSx,
  AdminFactChip,
  AdminTypePill,
  AdminFactChipRow,
  adminTypographySx,
  AdminFormGroupLabel,
  outlinedNavyButtonSx,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { BankLoanReportContent } from './bank-loan-report';
import { fRatio, parseNum, computeDscr, computeBankLoanTotals } from './financial-summary-calcs';

// ----------------------------------------------------------------------
// Bank Loans form (Financial Summary → Bank Loans → Manage), rebuilt
// 2026-10-28 on the reference layout and revised 2026-11-04: applicant
// facts → Bank Loans card → PGFC Loan Balance card (one card per loan in
// four numbered groups) → PGFC Proposed Loan → the Bank Loan Report inline.
// "Add Bank Loan" / "Add PGFC Loan" appends a loan card already in edit
// mode; every field saves as you type, and the footer's Save and close
// just closes. See docs/120-financial-evaluation.md.
// ----------------------------------------------------------------------

type LoanValues = Omit<BankLoanRow, 'id'>;

const KIND_COPY: Record<BankLoanKind, { title: string; add: string; pill: string; fallback: string }> = {
  bank: { title: 'Bank Loans', add: 'Add Bank Loan', pill: 'BANK', fallback: 'Bank Loan' },
  pgfc: { title: 'PGFC Loan Balance', add: 'Add PGFC Loan', pill: 'PGFC', fallback: 'PGFC Loan' },
};

type FieldSpec = { key: keyof LoanValues; label: string; type: 'text' | 'date' | 'money' | 'percent' };

const LOAN_GROUPS: { title: string; hint: string; fields: FieldSpec[] }[] = [
  {
    title: 'Loan',
    hint: 'who & what',
    fields: [
      { key: 'institution', label: 'Bank / Financial Institution', type: 'text' },
      { key: 'facility', label: 'Facility', type: 'text' },
      { key: 'dateGranted', label: 'Date Granted', type: 'date' },
      { key: 'expiry', label: 'Expiry', type: 'date' },
    ],
  },
  {
    title: 'Terms',
    hint: 'cost & conditions',
    fields: [
      { key: 'term', label: 'Term (months)', type: 'text' },
      { key: 'interestRate', label: 'Interest Rate (%)', type: 'percent' },
      { key: 'security', label: 'Security', type: 'text' },
      { key: 'paymentHandling', label: 'Payment Handling', type: 'text' },
    ],
  },
  {
    title: 'Balances',
    hint: 'approved · outstanding · projection',
    fields: [
      { key: 'approvedAmount', label: 'Approved Amount', type: 'money' },
      { key: 'amountPreviousYear', label: 'Prev. Year Amount', type: 'money' },
      { key: 'amountOutstanding', label: 'Outstanding', type: 'money' },
      { key: 'balanceAsOfDate', label: 'Balance As Of', type: 'date' },
      { key: 'projectionAmount', label: 'Projection Amount', type: 'money' },
      { key: 'principalPaid', label: 'Principal Paid', type: 'money' },
    ],
  },
];

// Group 4 — principal + interest pairs.
const PAYMENT_PAIRS: { label: string; principal: keyof LoanValues; interest: keyof LoanValues }[] = [
  { label: 'Amortization / Mo.', principal: 'principalAmortizationPerMonth', interest: 'interestAmortizationPerMonth' },
  { label: 'Payment As Of Date', principal: 'principalPaymentAsOf', interest: 'interestPaymentAsOf' },
  { label: 'Projected (Dec)', principal: 'projectedPrincipalPaymentDec', interest: 'projectedInterestDec' },
];

const money = (value: number) => fCurrency(value) || '₱0';

function displayValue(raw: string, type: FieldSpec['type']) {
  if (!raw) return '—';
  if (type === 'money') return money(parseNum(raw));
  return type === 'percent' ? `${raw}%` : raw;
}

function loanTitle(row: LoanValues, kind: BankLoanKind) {
  return [row.institution, row.facility].filter(Boolean).join(' — ') || KIND_COPY[kind].fallback;
}

const fieldSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13, bgcolor: 'common.white' },
};

const gridSx = (columns: number) => ({
  display: 'grid',
  gap: 1.5,
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: `repeat(${columns}, minmax(0, 1fr))` },
});

const pairGridSx = { display: 'grid', gap: 1, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' };

const insetSx = { p: 1.5, borderRadius: '12px', bgcolor: '#F9FAFC', border: '1px solid #EEF0F5' };

const navyButtonSx = {
  bgcolor: '#1C2A6E',
  borderRadius: '10px',
  px: 2.5,
  boxShadow: 'none',
  '&:hover': { bgcolor: '#14205A', boxShadow: 'none' },
};

function InputField({
  label,
  value,
  type,
  onChange,
}: {
  label: string;
  value: string;
  type: FieldSpec['type'];
  onChange: (value: string) => void;
}) {
  const isNumber = type === 'money' || type === 'percent';
  return (
    <Stack spacing={0.5} sx={{ minWidth: 0 }}>
      <Typography sx={adminTypographySx.fieldLabel}>{label}</Typography>
      {isNumber ? (
        <NumericFormat
          fullWidth
          size="small"
          customInput={TextField}
          placeholder={type === 'percent' ? '0' : '0.00'}
          value={value}
          onValueChange={({ value: next }) => onChange(next)}
          thousandSeparator={type === 'percent' ? undefined : ','}
          decimalScale={2}
          allowNegative={false}
          valueIsNumericString
          inputProps={{ 'aria-label': label }}
          InputProps={
            type === 'percent'
              ? { endAdornment: <InputAdornment position="end">%</InputAdornment> }
              : {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Typography sx={{ fontSize: 14, fontWeight: 700, color: TONE_COLORS.info.solid }}>₱</Typography>
                    </InputAdornment>
                  ),
                }
          }
          sx={fieldSx}
        />
      ) : (
        <TextField
          fullWidth
          size="small"
          type={type === 'date' ? 'date' : 'text'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          inputProps={{ 'aria-label': label }}
          sx={fieldSx}
        />
      )}
    </Stack>
  );
}

/** One loan as a card: read-only groups, or the same groups as inputs while editing. */
function LoanCard({
  row,
  kind,
  editing,
  onEdit,
  onDone,
  onChange,
  onRemove,
}: {
  row: BankLoanRow;
  kind: BankLoanKind;
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
  onChange: (data: Partial<LoanValues>) => void;
  onRemove: () => void;
}) {
  const field = (spec: FieldSpec) =>
    editing ? (
      <InputField
        key={spec.key}
        label={spec.label}
        type={spec.type}
        value={row[spec.key]}
        onChange={(value) => onChange({ [spec.key]: value })}
      />
    ) : (
      <AdminFactChip key={spec.key} label={spec.label} value={displayValue(row[spec.key], spec.type)} />
    );

  return (
    <Box
      sx={{
        borderRadius: '14px',
        border: editing ? '1.5px solid #1C2A6E' : '1px solid #EEF0F5',
        overflow: 'hidden',
        bgcolor: 'common.white',
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.25}
        sx={{ px: 2, py: 1.25, bgcolor: '#FAFBFD', borderBottom: '1px solid #EEF0F5' }}
      >
        <AdminTypePill label={KIND_COPY[kind].pill} tone={kind === 'bank' ? 'info' : 'warning'} />
        <Typography sx={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 800, color: '#14172A' }} noWrap>
          {loanTitle(row, kind)}
        </Typography>
        <Typography sx={{ fontSize: 12.5, color: '#8891A6', whiteSpace: 'nowrap' }}>
          <Box component="span" sx={{ fontWeight: 800, color: '#14172A' }}>
            {money(parseNum(row.amountOutstanding))}
          </Box>{' '}
          outstanding
        </Typography>
        <Button size="small" variant="outlined" onClick={editing ? onDone : onEdit} sx={outlinedNavyButtonSx}>
          {editing ? 'Done' : 'Edit'}
        </Button>
        <Button size="small" variant="outlined" color="error" onClick={onRemove} sx={{ borderRadius: '10px', fontWeight: 700 }}>
          Remove
        </Button>
      </Stack>

      <Stack spacing={editing ? 2 : 1.75} sx={{ p: 2 }}>
        {LOAN_GROUPS.map((group, index) => (
          <Stack key={group.title} spacing={editing ? 1.25 : 1}>
            <AdminFormGroupLabel index={index + 1} title={group.title} hint={editing ? group.hint : undefined} />
            {editing ? (
              <Box sx={gridSx(group.fields.length > 4 ? 3 : 4)}>{group.fields.map(field)}</Box>
            ) : (
              <AdminFactChipRow>{group.fields.map(field)}</AdminFactChipRow>
            )}
          </Stack>
        ))}
        <Stack spacing={editing ? 1.25 : 1}>
          <AdminFormGroupLabel index={4} title="Payments" hint={editing ? 'principal + interest pairs' : undefined} />
          <Box sx={gridSx(3)}>
            {PAYMENT_PAIRS.map((pair) =>
              editing ? (
                <Box key={pair.label} sx={insetSx}>
                  <Typography sx={{ ...adminTypographySx.tableHeader, mb: 1 }}>{pair.label}</Typography>
                  <Box sx={pairGridSx}>
                    {field({ key: pair.principal, label: 'Principal', type: 'money' })}
                    {field({ key: pair.interest, label: 'Interest', type: 'money' })}
                  </Box>
                </Box>
              ) : (
                <Stack key={pair.label} spacing={0.75}>
                  <Typography sx={adminTypographySx.tableHeader}>{pair.label}</Typography>
                  <AdminFactChipRow>
                    {field({ key: pair.principal, label: 'Principal', type: 'money' })}
                    {field({ key: pair.interest, label: 'Interest', type: 'money' })}
                  </AdminFactChipRow>
                </Stack>
              )
            )}
          </Box>
        </Stack>
      </Stack>
    </Box>
  );
}

function SectionCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Box sx={adminCardSx}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
          {subtitle && <Typography sx={adminTypographySx.denseSubtitle}>{subtitle}</Typography>}
        </Box>
        {action}
      </Stack>
      {children}
    </Box>
  );
}

export function BankLoansModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { review, addBankLoanRow, updateBankLoanRow, removeBankLoanRow, setPgfcProposedLoan } = useAdmin();
  const { signUpData, application } = useRegistration();
  const [editingId, setEditingId] = useState<string | null>(null);

  const { bankLoans } = review;
  const { proposed } = bankLoans;
  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '—';
  const amountApplied = application.financialInfo?.desiredLoanAmount;
  const dscr = computeDscr(bankLoans, review.financialHighlights, review.financialStatement);
  const existingBalance = computeBankLoanTotals([...bankLoans.bankRows, ...bankLoans.pgfcRows]).amountOutstanding;

  const handleClose = () => {
    setEditingId(null);
    onClose();
  };

  const loanSection = (kind: BankLoanKind) => {
    const rows = kind === 'bank' ? bankLoans.bankRows : bankLoans.pgfcRows;
    const totals = computeBankLoanTotals(rows);
    const copy = KIND_COPY[kind];
    return (
      <SectionCard
        title={copy.title}
        subtitle={`${rows.length} ${rows.length === 1 ? 'loan' : 'loans'}`}
        action={
          <Button
            variant="outlined"
            onClick={() => {
              const id = crypto.randomUUID();
              addBankLoanRow(kind, { id });
              setEditingId(id);
            }}
            startIcon={<Iconify icon="mingcute:add-line" width={16} />}
            sx={outlinedNavyButtonSx}
          >
            {copy.add}
          </Button>
        }
      >
        <Stack spacing={1.5}>
          <AdminFactChipRow>
            <AdminFactChip label="Outstanding" value={money(totals.amountOutstanding)} />
            <AdminFactChip label="Projection" value={money(totals.projectionAmount)} />
            <AdminFactChip label="Approved" value={money(totals.approvedAmount)} />
          </AdminFactChipRow>
          {rows.map((row) => (
            <LoanCard
              key={row.id}
              row={row}
              kind={kind}
              editing={editingId === row.id}
              onEdit={() => setEditingId(row.id)}
              onDone={() => setEditingId(null)}
              onChange={(data) => updateBankLoanRow(kind, row.id, data)}
              onRemove={() => removeBankLoanRow(kind, row.id)}
            />
          ))}
          {rows.length === 0 && (
            <Box
              sx={{
                py: 3,
                textAlign: 'center',
                borderRadius: '12px',
                border: '1px dashed #DDE1EA',
                fontSize: 13,
                color: '#8891A6',
              }}
            >
              No {copy.title.toLowerCase()} recorded yet.
            </Box>
          )}
        </Stack>
      </SectionCard>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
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
        <Stack direction="row" alignItems="center" spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>Bank Loans</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>
              Existing bank and PGFC loans, the proposed PGFC loan, and the DSCR they produce.
            </Typography>
          </Box>
          <IconButton onClick={handleClose} aria-label="Close Bank Loans">
            <Iconify icon="mingcute:close-line" width={22} />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ pt: { xs: 2, md: 2.5 } }}>
          <AdminFactChipRow>
            <AdminFactChip label="Applicant" value={applicantName} />
            <AdminFactChip label="Amount Applied" value={amountApplied == null ? '—' : money(amountApplied)} />
            <AdminFactChip label="Existing Loan Balance" value={money(existingBalance)} />
            <AdminFactChip label="DSCR (100%, as of date)" value={fRatio(dscr.asOf.pct100)} />
          </AdminFactChipRow>

          {loanSection('bank')}
          {loanSection('pgfc')}

          <SectionCard title="PGFC Proposed Loan" subtitle="Feeds the DSCR projection.">
            <Stack spacing={2}>
              <Stack spacing={1.25}>
                <AdminFormGroupLabel index={1} title="Loan" />
                <Box sx={gridSx(2)}>
                  <InputField
                    label="Projection Amount"
                    type="money"
                    value={proposed.projectionAmount}
                    onChange={(value) => setPgfcProposedLoan({ projectionAmount: value })}
                  />
                  <InputField
                    label="Interest Rate (%)"
                    type="percent"
                    value={proposed.interestRate}
                    onChange={(value) => setPgfcProposedLoan({ interestRate: value })}
                  />
                </Box>
              </Stack>
              <Stack spacing={1.25}>
                <AdminFormGroupLabel index={2} title="Payments" />
                <Box sx={insetSx}>
                  <Typography sx={{ ...adminTypographySx.tableHeader, mb: 1 }}>Projected (Dec)</Typography>
                  <Box sx={pairGridSx}>
                    <InputField
                      label="Principal"
                      type="money"
                      value={proposed.projectedPrincipalPaymentDec}
                      onChange={(value) => setPgfcProposedLoan({ projectedPrincipalPaymentDec: value })}
                    />
                    <InputField
                      label="Interest"
                      type="money"
                      value={proposed.projectedInterestDec}
                      onChange={(value) => setPgfcProposedLoan({ projectedInterestDec: value })}
                    />
                  </Box>
                </Box>
              </Stack>
            </Stack>
          </SectionCard>

          <SectionCard title="Bank Loan Report" subtitle="Computed from the loans above.">
            <BankLoanReportContent />
          </SectionCard>
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{ px: { xs: 2, md: 2.5 }, py: 1.5, bgcolor: 'common.white', borderTop: '1px solid #EEF0F5' }}
      >
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ flex: 1, color: TONE_COLORS.success.text }}>
          <Iconify icon="solar:check-circle-bold" width={16} />
          <Typography sx={{ fontSize: 12.5, fontWeight: 600 }}>Auto-saved — changes save as you type.</Typography>
        </Stack>
        <Button onClick={handleClose} variant="contained" sx={navyButtonSx}>
          Save and close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
