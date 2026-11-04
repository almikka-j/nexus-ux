'use client';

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
  AdminEntryCard,
  AdminFactChipRow,
  adminTypographySx,
  AdminFormGroupLabel,
  AdminAddEntryButton,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { BankLoanReportContent } from './bank-loan-report';
import { fRatio, computeDscr, computeBankLoanTotals } from './financial-summary-calcs';

// ----------------------------------------------------------------------
// Bank Loans form (Financial Summary → Bank Loans → Manage), rebuilt
// 2026-10-28 on the reference layout and revised 2026-11-04: applicant
// facts → Bank Loans card → PGFC Loan Balance card (one entry per loan in
// four numbered groups) → PGFC Proposed Loan → the Bank Loan Report inline.
// Loans are always-editable entry cards (AdminEntryCard) with the
// "Add Bank Loan" / "Add PGFC Loan" button below the list, like the
// system's other repeatable entries; every field saves as you type, and
// the footer's Save and close just closes. See docs/120-financial-evaluation.md.
// ----------------------------------------------------------------------

type LoanValues = Omit<BankLoanRow, 'id'>;

const KIND_COPY: Record<BankLoanKind, { title: string; add: string; fallback: string }> = {
  bank: { title: 'Bank Loans', add: 'Add Bank Loan', fallback: 'Bank Loan' },
  pgfc: { title: 'PGFC Loan Balance', add: 'Add PGFC Loan', fallback: 'PGFC Loan' },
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

/** One loan — an always-editable entry card in the four numbered groups. */
function LoanEntry({
  index,
  row,
  kind,
  onChange,
  onRemove,
}: {
  index: number;
  row: BankLoanRow;
  kind: BankLoanKind;
  onChange: (data: Partial<LoanValues>) => void;
  onRemove: () => void;
}) {
  const input = (spec: FieldSpec) => (
    <InputField
      key={spec.key}
      label={spec.label}
      type={spec.type}
      value={row[spec.key]}
      onChange={(value) => onChange({ [spec.key]: value })}
    />
  );

  return (
    <AdminEntryCard
      label={`${KIND_COPY[kind].fallback} ${index + 1}`}
      title={[row.institution, row.facility].filter(Boolean).join(' — ')}
      onRemove={onRemove}
    >
      <Stack spacing={2}>
        {LOAN_GROUPS.map((group, groupIndex) => (
          <Stack key={group.title} spacing={1.25}>
            <AdminFormGroupLabel index={groupIndex + 1} title={group.title} hint={group.hint} />
            <Box sx={gridSx(group.fields.length > 4 ? 3 : 4)}>{group.fields.map(input)}</Box>
          </Stack>
        ))}
        <Stack spacing={1.25}>
          <AdminFormGroupLabel index={4} title="Payments" hint="principal + interest pairs" />
          <Box sx={gridSx(3)}>
            {PAYMENT_PAIRS.map((pair) => (
              <Box key={pair.label} sx={insetSx}>
                <Typography sx={{ ...adminTypographySx.tableHeader, mb: 1 }}>{pair.label}</Typography>
                <Box sx={pairGridSx}>
                  {input({ key: pair.principal, label: 'Principal', type: 'money' })}
                  {input({ key: pair.interest, label: 'Interest', type: 'money' })}
                </Box>
              </Box>
            ))}
          </Box>
        </Stack>
      </Stack>
    </AdminEntryCard>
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

  const { bankLoans } = review;
  const { proposed } = bankLoans;
  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '—';
  const amountApplied = application.financialInfo?.desiredLoanAmount;
  const dscr = computeDscr(bankLoans, review.financialHighlights, review.financialStatement);
  const existingBalance = computeBankLoanTotals([...bankLoans.bankRows, ...bankLoans.pgfcRows]).amountOutstanding;

  const loanSection = (kind: BankLoanKind) => {
    const rows = kind === 'bank' ? bankLoans.bankRows : bankLoans.pgfcRows;
    const totals = computeBankLoanTotals(rows);
    const copy = KIND_COPY[kind];
    return (
      <SectionCard
        title={copy.title}
        subtitle={`${rows.length} ${rows.length === 1 ? 'loan' : 'loans'}`}
      >
        <Stack spacing={1.5}>
          <AdminFactChipRow>
            <AdminFactChip label="Outstanding" value={money(totals.amountOutstanding)} />
            <AdminFactChip label="Projection" value={money(totals.projectionAmount)} />
            <AdminFactChip label="Approved" value={money(totals.approvedAmount)} />
          </AdminFactChipRow>
          {rows.map((row, index) => (
            <LoanEntry
              key={row.id}
              index={index}
              row={row}
              kind={kind}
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
          <AdminAddEntryButton label={copy.add} onClick={() => addBankLoanRow(kind)} />
        </Stack>
      </SectionCard>
    );
  };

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
        <Stack direction="row" alignItems="center" spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>Bank Loans</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>
              Existing bank and PGFC loans, the proposed PGFC loan, and the DSCR they produce.
            </Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Close Bank Loans">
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
        <Button onClick={onClose} variant="contained" sx={navyButtonSx}>
          Save and close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
