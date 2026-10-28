"use client";

import { useState } from "react";
import { NumericFormat } from "react-number-format";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import TextField from "@mui/material/TextField";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import InputAdornment from "@mui/material/InputAdornment";

import { useAdmin } from "src/auth/admin-context";
import { useRegistration } from "src/auth/registration-context";
import type { BankLoanKind, BankLoanRow } from "src/auth/admin-context";

import { fCurrency } from "src/utils/format-number";

import { Iconify } from "src/components/iconify";
import {
  TONE_COLORS,
  adminCardSx,
  AdminFactChip,
  AdminTypePill,
  AdminFactChipRow,
  adminTypographySx,
  AdminFormGroupLabel,
  outlinedNavyButtonSx,
  AdminSegmentedControl,
  ADMIN_CARD_STACK_SPACING,
} from "src/components/admin-ui";

import { BankLoanReportContent } from "./bank-loan-report";
import {
  fRatio,
  parseNum,
  computeDscr,
  computeBankLoanTotals,
} from "./financial-summary-calcs";

// ----------------------------------------------------------------------
// Bank Loans form (Financial Summary → Bank Loans → Manage), rebuilt
// 2026-10-28 on the reference layout: applicant facts → Loans card (filter
// All / Bank Loans / PGFC Loan Balance, totals, one card per loan in four
// numbered groups) → PGFC Proposed Loan → the Bank Loan Report inline.
// New and edited loans are drafted in an editor and saved with Add loan /
// Save; the proposed loan saves on change. See docs/120-financial-evaluation.md.
// ----------------------------------------------------------------------

type LoanValues = Omit<BankLoanRow, "id">;
type LoanFilter = "all" | BankLoanKind;
type LoanEditorState = {
  id: string | null;
  kind: BankLoanKind;
  values: LoanValues;
};

const KIND_PILL: Record<BankLoanKind, string> = { bank: "BANK", pgfc: "PGFC" };

const BLANK_LOAN: LoanValues = {
  institution: "",
  facility: "",
  approvedAmount: "",
  amountPreviousYear: "",
  amountOutstanding: "",
  balanceAsOfDate: "",
  projectionAmount: "",
  security: "",
  dateGranted: "",
  expiry: "",
  term: "",
  interestRate: "",
  principalPaid: "",
  paymentHandling: "",
  principalAmortizationPerMonth: "",
  interestAmortizationPerMonth: "",
  principalPaymentAsOf: "",
  interestPaymentAsOf: "",
  projectedPrincipalPaymentDec: "",
  projectedInterestDec: "",
};

type FieldSpec = {
  key: keyof LoanValues;
  label: string;
  type: "text" | "date" | "money" | "percent";
};

const LOAN_GROUPS: { title: string; hint: string; fields: FieldSpec[] }[] = [
  {
    title: "Loan",
    hint: "who & what",
    fields: [
      {
        key: "institution",
        label: "Bank / Financial Institution",
        type: "text",
      },
      { key: "facility", label: "Facility", type: "text" },
      { key: "dateGranted", label: "Date Granted", type: "date" },
      { key: "expiry", label: "Expiry", type: "date" },
    ],
  },
  {
    title: "Terms",
    hint: "cost & conditions",
    fields: [
      { key: "term", label: "Term (months)", type: "text" },
      { key: "interestRate", label: "Interest Rate (%)", type: "percent" },
      { key: "security", label: "Security", type: "text" },
      { key: "paymentHandling", label: "Payment Handling", type: "text" },
    ],
  },
  {
    title: "Balances",
    hint: "approved · outstanding · projection",
    fields: [
      { key: "approvedAmount", label: "Approved Amount", type: "money" },
      { key: "amountPreviousYear", label: "Prev. Year Amount", type: "money" },
      { key: "amountOutstanding", label: "Outstanding", type: "money" },
      { key: "balanceAsOfDate", label: "Balance As Of", type: "date" },
      { key: "projectionAmount", label: "Projection Amount", type: "money" },
      { key: "principalPaid", label: "Principal Paid", type: "money" },
    ],
  },
];

// Group 4 — principal + interest pairs.
const PAYMENT_PAIRS: {
  label: string;
  principal: keyof LoanValues;
  interest: keyof LoanValues;
}[] = [
  {
    label: "Amortization / Mo.",
    principal: "principalAmortizationPerMonth",
    interest: "interestAmortizationPerMonth",
  },
  {
    label: "Payment As Of Date",
    principal: "principalPaymentAsOf",
    interest: "interestPaymentAsOf",
  },
  {
    label: "Projected (Dec)",
    principal: "projectedPrincipalPaymentDec",
    interest: "projectedInterestDec",
  },
];

const money = (value: number) => fCurrency(value) || "₱0";

function displayValue(raw: string, type: FieldSpec["type"]) {
  if (!raw) return "—";
  if (type === "money") return money(parseNum(raw));
  return type === "percent" ? `${raw}%` : raw;
}

function loanTitle(row: LoanValues, kind: BankLoanKind) {
  const name = [row.institution, row.facility].filter(Boolean).join(" — ");
  return name || (kind === "pgfc" ? "PGFC Loan" : "Bank Loan");
}

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "10px",
    fontSize: 13,
    bgcolor: "common.white",
  },
};

const gridSx = (columns: number) => ({
  display: "grid",
  gap: 1.5,
  gridTemplateColumns: {
    xs: "1fr",
    sm: "repeat(2, minmax(0, 1fr))",
    md: `repeat(${columns}, minmax(0, 1fr))`,
  },
});

const insetSx = {
  p: 1.5,
  borderRadius: "12px",
  bgcolor: "#F9FAFC",
  border: "1px solid #EEF0F5",
};

function InputField({
  label,
  value,
  type,
  onChange,
}: {
  label: string;
  value: string;
  type: FieldSpec["type"];
  onChange: (value: string) => void;
}) {
  const isNumber = type === "money" || type === "percent";
  return (
    <Stack spacing={0.5} sx={{ minWidth: 0 }}>
      <Typography sx={adminTypographySx.fieldLabel}>{label}</Typography>
      {isNumber ? (
        <NumericFormat
          fullWidth
          size="small"
          customInput={TextField}
          placeholder={type === "percent" ? "0" : "0.00"}
          value={value}
          onValueChange={({ value: next }) => onChange(next)}
          thousandSeparator={type === "percent" ? undefined : ","}
          decimalScale={2}
          allowNegative={false}
          valueIsNumericString
          inputProps={{ "aria-label": label }}
          InputProps={
            type === "percent"
              ? {
                  endAdornment: (
                    <InputAdornment position="end">%</InputAdornment>
                  ),
                }
              : {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Typography
                        sx={{
                          fontSize: 14,
                          fontWeight: 700,
                          color: TONE_COLORS.info.solid,
                        }}
                      >
                        ₱
                      </Typography>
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
          type={type === "date" ? "date" : "text"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          inputProps={{ "aria-label": label }}
          sx={fieldSx}
        />
      )}
    </Stack>
  );
}

/** The add / edit form for one loan, in the four numbered groups. */
function LoanEditor({
  editor,
  onChange,
  onCancel,
  onSave,
}: {
  editor: LoanEditorState;
  onChange: (next: LoanEditorState) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const isNew = editor.id === null;
  const set = (key: keyof LoanValues) => (value: string) =>
    onChange({ ...editor, values: { ...editor.values, [key]: value } });
  const isBlank = Object.values(editor.values).every((value) => !value.trim());

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: "14px",
        border: "1.5px solid #1C2A6E",
        bgcolor: "common.white",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1.5}
        sx={{ mb: 2 }}
      >
        <Typography sx={{ fontSize: 14, fontWeight: 800, color: "#14172A" }}>
          {isNew
            ? "New loan"
            : `Edit — ${loanTitle(editor.values, editor.kind)}`}
        </Typography>
        {isNew && (
          <AdminSegmentedControl
            value={editor.kind}
            onChange={(kind) => onChange({ ...editor, kind })}
            options={[
              { value: "bank", label: "Bank Loan" },
              { value: "pgfc", label: "PGFC Loan Balance" },
            ]}
          />
        )}
      </Stack>

      <Stack spacing={2}>
        {LOAN_GROUPS.map((group, index) => (
          <Stack key={group.title} spacing={1.25}>
            <AdminFormGroupLabel
              index={index + 1}
              title={group.title}
              hint={group.hint}
            />
            <Box sx={gridSx(group.fields.length > 4 ? 3 : 4)}>
              {group.fields.map((field) => (
                <InputField
                  key={field.key}
                  label={field.label}
                  type={field.type}
                  value={editor.values[field.key]}
                  onChange={set(field.key)}
                />
              ))}
            </Box>
          </Stack>
        ))}
        <Stack spacing={1.25}>
          <AdminFormGroupLabel
            index={4}
            title="Payments"
            hint="principal + interest pairs"
          />
          <Box sx={gridSx(3)}>
            {PAYMENT_PAIRS.map((pair) => (
              <Box key={pair.label} sx={insetSx}>
                <Typography sx={{ ...adminTypographySx.tableHeader, mb: 1 }}>
                  {pair.label}
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gap: 1,
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  }}
                >
                  <InputField
                    label="Principal"
                    type="money"
                    value={editor.values[pair.principal]}
                    onChange={set(pair.principal)}
                  />
                  <InputField
                    label="Interest"
                    type="money"
                    value={editor.values[pair.interest]}
                    onChange={set(pair.interest)}
                  />
                </Box>
              </Box>
            ))}
          </Box>
        </Stack>
      </Stack>

      <Stack
        direction="row"
        justifyContent="flex-end"
        spacing={1}
        sx={{ mt: 2, pt: 2, borderTop: "1px solid #EEF0F5" }}
      >
        <Button onClick={onCancel} variant="outlined" sx={outlinedNavyButtonSx}>
          Cancel
        </Button>
        <Button
          onClick={onSave}
          disabled={isBlank}
          variant="contained"
          sx={{
            bgcolor: "#1C2A6E",
            borderRadius: "10px",
            px: 2.5,
            boxShadow: "none",
            "&:hover": { bgcolor: "#14205A", boxShadow: "none" },
          }}
        >
          {isNew ? "Add loan" : "Save"}
        </Button>
      </Stack>
    </Box>
  );
}

/** A saved loan, read-only, in the same four groups. */
function LoanCard({
  row,
  kind,
  onEdit,
  onRemove,
}: {
  row: BankLoanRow;
  kind: BankLoanKind;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <Box
      sx={{
        borderRadius: "14px",
        border: "1px solid #EEF0F5",
        overflow: "hidden",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.25}
        sx={{
          px: 2,
          py: 1.25,
          bgcolor: "#FAFBFD",
          borderBottom: "1px solid #EEF0F5",
        }}
      >
        <AdminTypePill
          label={KIND_PILL[kind]}
          tone={kind === "bank" ? "info" : "warning"}
        />
        <Typography
          sx={{
            flex: 1,
            minWidth: 0,
            fontSize: 13.5,
            fontWeight: 800,
            color: "#14172A",
          }}
          noWrap
        >
          {loanTitle(row, kind)}
        </Typography>
        <Typography
          sx={{ fontSize: 12.5, color: "#8891A6", whiteSpace: "nowrap" }}
        >
          <Box component="span" sx={{ fontWeight: 800, color: "#14172A" }}>
            {money(parseNum(row.amountOutstanding))}
          </Box>{" "}
          outstanding
        </Typography>
        <Button
          size="small"
          variant="outlined"
          onClick={onEdit}
          sx={outlinedNavyButtonSx}
        >
          Edit
        </Button>
        <Button
          size="small"
          variant="outlined"
          color="error"
          onClick={onRemove}
          sx={{ borderRadius: "10px", fontWeight: 700 }}
        >
          Remove
        </Button>
      </Stack>
      <Stack spacing={1.75} sx={{ p: 2 }}>
        {LOAN_GROUPS.map((group, index) => (
          <Stack key={group.title} spacing={1}>
            <AdminFormGroupLabel index={index + 1} title={group.title} />
            <AdminFactChipRow>
              {group.fields.map((field) => (
                <AdminFactChip
                  key={field.key}
                  label={field.label}
                  value={displayValue(row[field.key], field.type)}
                />
              ))}
            </AdminFactChipRow>
          </Stack>
        ))}
        <Stack spacing={1}>
          <AdminFormGroupLabel index={4} title="Payments" />
          <Box sx={gridSx(3)}>
            {PAYMENT_PAIRS.map((pair) => (
              <Stack key={pair.label} spacing={0.75}>
                <Typography sx={adminTypographySx.tableHeader}>
                  {pair.label}
                </Typography>
                <AdminFactChipRow>
                  <AdminFactChip
                    label="Principal"
                    value={displayValue(row[pair.principal], "money")}
                  />
                  <AdminFactChip
                    label="Interest"
                    value={displayValue(row[pair.interest], "money")}
                  />
                </AdminFactChipRow>
              </Stack>
            ))}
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
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.5}
        flexWrap="wrap"
        useFlexGap
        sx={{ mb: 2 }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
          {subtitle && (
            <Typography sx={adminTypographySx.denseSubtitle}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {action}
      </Stack>
      {children}
    </Box>
  );
}

export function BankLoansModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    review,
    addBankLoanRow,
    updateBankLoanRow,
    removeBankLoanRow,
    setPgfcProposedLoan,
  } = useAdmin();
  const { signUpData, application } = useRegistration();
  const [filter, setFilter] = useState<LoanFilter>("all");
  const [editor, setEditor] = useState<LoanEditorState | null>(null);

  const { bankLoans } = review;
  const { proposed } = bankLoans;
  const applicantName = signUpData
    ? `${signUpData.firstName} ${signUpData.lastName}`
    : "—";
  const amountApplied = application.financialInfo?.desiredLoanAmount;
  const dscr = computeDscr(
    bankLoans,
    review.financialHighlights,
    review.financialStatement,
  );

  const loans = [
    ...bankLoans.bankRows.map((row) => ({ row, kind: "bank" as const })),
    ...bankLoans.pgfcRows.map((row) => ({ row, kind: "pgfc" as const })),
  ];
  const visible = loans.filter(
    (loan) => filter === "all" || loan.kind === filter,
  );
  const totals = computeBankLoanTotals(visible.map((loan) => loan.row));
  const existingBalance = computeBankLoanTotals(
    loans.map((loan) => loan.row),
  ).amountOutstanding;

  const saveEditor = () => {
    if (!editor) return;
    if (editor.id === null) addBankLoanRow(editor.kind, editor.values);
    else updateBankLoanRow(editor.kind, editor.id, editor.values);
    setEditor(null);
  };

  const editorView = editor && (
    <LoanEditor
      editor={editor}
      onChange={setEditor}
      onCancel={() => setEditor(null)}
      onSave={saveEditor}
    />
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xl"
      scroll="paper"
      PaperProps={{ sx: { borderRadius: "16px", bgcolor: "#F8F9FC" } }}
    >
      <DialogTitle
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 2,
          p: { xs: 2, md: 2.5 },
          bgcolor: "common.white",
          borderBottom: "1px solid #EEF0F5",
        }}
      >
        <Stack direction="row" alignItems="center" spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>Bank Loans</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>
              Existing bank and PGFC loans, the proposed PGFC loan, and the DSCR
              they produce.
            </Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Close Bank Loans">
            <Iconify icon="mingcute:close-line" width={22} />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack
          spacing={ADMIN_CARD_STACK_SPACING}
          sx={{ pt: { xs: 2, md: 2.5 } }}
        >
          <AdminFactChipRow>
            <AdminFactChip label="Applicant" value={applicantName} />
            <AdminFactChip
              label="Amount Applied"
              value={amountApplied == null ? "—" : money(amountApplied)}
            />
            <AdminFactChip
              label="Existing Loan Balance"
              value={money(existingBalance)}
            />
            <AdminFactChip
              label="DSCR (100%, as of date)"
              value={fRatio(dscr.asOf.pct100)}
            />
          </AdminFactChipRow>

          <SectionCard
            title="Loans"
            action={
              <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
                flexWrap="wrap"
                useFlexGap
              >
                <AdminSegmentedControl
                  value={filter}
                  onChange={setFilter}
                  options={[
                    { value: "all", label: "All", count: loans.length },
                    {
                      value: "bank",
                      label: "Bank Loans",
                      count: bankLoans.bankRows.length,
                    },
                    {
                      value: "pgfc",
                      label: "PGFC Loan Balance",
                      count: bankLoans.pgfcRows.length,
                    },
                  ]}
                />
                <Button
                  onClick={() =>
                    setEditor({
                      id: null,
                      kind: filter === "pgfc" ? "pgfc" : "bank",
                      values: { ...BLANK_LOAN },
                    })
                  }
                  disabled={editor !== null}
                  variant="contained"
                  startIcon={<Iconify icon="mingcute:add-line" width={16} />}
                  sx={{
                    bgcolor: "#1C2A6E",
                    borderRadius: "10px",
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#14205A", boxShadow: "none" },
                  }}
                >
                  Add loan
                </Button>
              </Stack>
            }
          >
            <Stack spacing={1.5}>
              <AdminFactChipRow>
                <AdminFactChip
                  label="Outstanding"
                  value={money(totals.amountOutstanding)}
                />
                <AdminFactChip
                  label="Projection"
                  value={money(totals.projectionAmount)}
                />
                <AdminFactChip
                  label="Approved"
                  value={money(totals.approvedAmount)}
                />
              </AdminFactChipRow>

              {editor?.id === null && editorView}

              {visible.map(({ row, kind }) =>
                editor?.id === row.id ? (
                  <Box key={row.id}>{editorView}</Box>
                ) : (
                  <LoanCard
                    key={row.id}
                    row={row}
                    kind={kind}
                    onEdit={() => {
                      const { id, ...values } = row;
                      setEditor({ id, kind, values });
                    }}
                    onRemove={() => removeBankLoanRow(kind, row.id)}
                  />
                ),
              )}

              {visible.length === 0 && !editor && (
                <Box
                  sx={{
                    py: 3,
                    textAlign: "center",
                    borderRadius: "12px",
                    border: "1px dashed #DDE1EA",
                    fontSize: 13,
                    color: "#8891A6",
                  }}
                >
                  No loans recorded yet.
                </Box>
              )}
            </Stack>
          </SectionCard>

          <SectionCard
            title="PGFC Proposed Loan"
            subtitle="Saved as you type. Feeds the DSCR projection."
          >
            <Stack spacing={2}>
              <Stack spacing={1.25}>
                <AdminFormGroupLabel index={1} title="Loan" />
                <Box sx={gridSx(2)}>
                  <InputField
                    label="Projection Amount"
                    type="money"
                    value={proposed.projectionAmount}
                    onChange={(value) =>
                      setPgfcProposedLoan({ projectionAmount: value })
                    }
                  />
                  <InputField
                    label="Interest Rate (%)"
                    type="percent"
                    value={proposed.interestRate}
                    onChange={(value) =>
                      setPgfcProposedLoan({ interestRate: value })
                    }
                  />
                </Box>
              </Stack>
              <Stack spacing={1.25}>
                <AdminFormGroupLabel index={2} title="Payments" />
                <Box sx={{ ...insetSx, maxWidth: { md: "50%" } }}>
                  <Typography sx={{ ...adminTypographySx.tableHeader, mb: 1 }}>
                    Projected (Dec)
                  </Typography>
                  <Box
                    sx={{
                      display: "grid",
                      gap: 1,
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    }}
                  >
                    <InputField
                      label="Principal"
                      type="money"
                      value={proposed.projectedPrincipalPaymentDec}
                      onChange={(value) =>
                        setPgfcProposedLoan({
                          projectedPrincipalPaymentDec: value,
                        })
                      }
                    />
                    <InputField
                      label="Interest"
                      type="money"
                      value={proposed.projectedInterestDec}
                      onChange={(value) =>
                        setPgfcProposedLoan({ projectedInterestDec: value })
                      }
                    />
                  </Box>
                </Box>
              </Stack>
            </Stack>
          </SectionCard>

          <SectionCard
            title="Bank Loan Report"
            subtitle="Computed from the loans above."
          >
            <BankLoanReportContent />
          </SectionCard>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
