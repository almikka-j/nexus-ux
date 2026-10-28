"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import DialogTitle from "@mui/material/DialogTitle";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";

import { useAdmin } from "src/auth/admin-context";
import { useRegistration } from "src/auth/registration-context";
import type { BankLoanRow } from "src/auth/admin-context";

import { fCurrency } from "src/utils/format-number";

import { Iconify } from "src/components/iconify";
import {
  AdminFactChip,
  AdminFactChipRow,
  adminTypographySx,
} from "src/components/admin-ui";

import {
  parseNum,
  fRatio,
  computeDscr,
  computeBankLoanTotals,
} from "./financial-summary-calcs";

// ----------------------------------------------------------------------
// Bank Loan Report — a DSCR computation table (as-of Date vs Projection) and
// a wide Bank Loan table with per-section totals and grand totals. DSCR is
// an interest-only debt-service proxy (see financial-summary-calcs.ts) —
// the legacy engine isn't fully documented. On-screen only.
// `BankLoanReportContent` renders inline at the foot of the Bank Loans form;
// `BankLoanReport` wraps it in the dialog opened by the Financial Summary
// card's "View" on the Bank Loans row.
// ----------------------------------------------------------------------

const cellSx = { fontSize: 11, px: 1, py: 0.55, whiteSpace: "nowrap" as const };
const numCellSx = { ...cellSx, textAlign: "right" as const, color: "#3B4256" };

const LOAN_COLUMNS: {
  key: keyof BankLoanRow;
  label: string;
  money?: boolean;
}[] = [
  { key: "institution", label: "Bank / Financial Institution" },
  { key: "facility", label: "Facilities" },
  { key: "approvedAmount", label: "Approved Amount", money: true },
  { key: "amountPreviousYear", label: "Amount Previous Year", money: true },
  { key: "amountOutstanding", label: "Amount", money: true },
  { key: "balanceAsOfDate", label: "Balance Date as of" },
  { key: "projectionAmount", label: "Projection Amount", money: true },
  { key: "security", label: "Security" },
  { key: "dateGranted", label: "Date Granted" },
  { key: "expiry", label: "Expiry" },
  { key: "term", label: "Term" },
  { key: "interestRate", label: "Interest Rate" },
  { key: "principalPaid", label: "Principal Paid", money: true },
  { key: "paymentHandling", label: "Payment Handling" },
  {
    key: "principalAmortizationPerMonth",
    label: "Principal Amortization/Mo.",
    money: true,
  },
  {
    key: "interestAmortizationPerMonth",
    label: "Interest Amortization/Mo.",
    money: true,
  },
  {
    key: "principalPaymentAsOf",
    label: "Payment as of Date — Principal",
    money: true,
  },
  {
    key: "interestPaymentAsOf",
    label: "Payment as of Date — Interest",
    money: true,
  },
  {
    key: "projectedPrincipalPaymentDec",
    label: "Payment Projected — Principal",
    money: true,
  },
  {
    key: "projectedInterestDec",
    label: "Payment Projected — Interest Dec.",
    money: true,
  },
];

const DSCR_ROWS = [
  { key: "pct100", label: "DSCR 100%" },
  { key: "pct50", label: "DSCR 50%" },
  { key: "pct20", label: "DSCR 20%" },
  { key: "amortization", label: "DSCR Based on Amortization" },
] as const;

const subheadSx = { fontSize: 14, fontWeight: 800, color: "#1C2A6E", mb: 1.5 };

function DscrPanel({
  title,
  values,
}: {
  title: string;
  values: Record<(typeof DSCR_ROWS)[number]["key"], number | null>;
}) {
  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        p: 1.5,
        borderRadius: "12px",
        border: "1px solid #EEF0F5",
      }}
    >
      <Typography sx={{ ...adminTypographySx.tableHeader, mb: 1 }}>
        {title}
      </Typography>
      <Stack spacing={0.5}>
        {DSCR_ROWS.map((row, index) => (
          <Stack
            key={row.key}
            direction="row"
            justifyContent="space-between"
            sx={{
              px: 1.25,
              py: 0.9,
              borderRadius: "8px",
              bgcolor: index === 0 ? "#EEF1FE" : "#FAFBFD",
              fontSize: 12.5,
            }}
          >
            <Box
              component="span"
              sx={{
                fontWeight: index === 0 ? 800 : 600,
                color: index === 0 ? "#1C2A6E" : "#3B4256",
              }}
            >
              {row.label}
            </Box>
            <Box
              component="span"
              sx={{
                fontWeight: 800,
                color: "#14172A",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {fRatio(values[row.key])}
            </Box>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}

export function BankLoanReportContent() {
  const { review } = useAdmin();
  const { bankLoans, financialHighlights, financialStatement } = review;

  const money = (n: number) => fCurrency(n) || "₱0.00";
  const dscr = computeDscr(bankLoans, financialHighlights, financialStatement);
  const bankTotals = computeBankLoanTotals(bankLoans.bankRows);
  const pgfcTotals = computeBankLoanTotals(bankLoans.pgfcRows);
  const grandBalance =
    bankTotals.amountOutstanding + pgfcTotals.amountOutstanding;
  const proposedProjection = parseNum(bankLoans.proposed.projectionAmount);

  const cellValue = (row: BankLoanRow, col: (typeof LOAN_COLUMNS)[number]) => {
    const raw = row[col.key];
    if (col.money) return money(parseNum(raw));
    return raw || "—";
  };

  const totalRow = (
    label: string,
    totals: ReturnType<typeof computeBankLoanTotals>,
  ) => (
    <Box component="tr" sx={{ bgcolor: "#F1F3F8", fontWeight: 700 }}>
      <Box component="td" sx={{ ...cellSx, fontWeight: 700 }}>
        {label}
      </Box>
      <Box component="td" sx={cellSx} />
      <Box component="td" sx={numCellSx}>
        {money(totals.approvedAmount)}
      </Box>
      <Box component="td" sx={numCellSx}>
        {money(totals.amountPreviousYear)}
      </Box>
      <Box component="td" sx={numCellSx}>
        {money(totals.amountOutstanding)}
      </Box>
      <Box component="td" sx={cellSx} />
      <Box component="td" sx={numCellSx}>
        {money(totals.projectionAmount)}
      </Box>
      <Box component="td" colSpan={13} sx={cellSx} />
    </Box>
  );

  return (
    <Box>
      <Typography sx={subheadSx}>Computation of DSCR</Typography>
      <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
        <DscrPanel title="As of Date" values={dscr.asOf} />
        <DscrPanel title="Projection" values={dscr.projection} />
      </Stack>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={{ xs: 0.5, sm: 2.5 }}
        alignItems={{ sm: "center" }}
        sx={{
          mt: 1.5,
          mb: 3,
          px: 1.75,
          py: 1.1,
          borderRadius: "12px",
          bgcolor: "#FAFBFD",
          border: "1px solid #EEF0F5",
        }}
      >
        <Typography sx={{ ...adminTypographySx.tableHeader, color: "#5A6273" }}>
          Serviceable income{" "}
          <Box component="span" sx={{ color: "#14172A", fontWeight: 800 }}>
            {money(dscr.serviceableIncome)}
          </Box>
        </Typography>
        <Typography sx={{ ...adminTypographySx.tableHeader, color: "#5A6273" }}>
          Depreciation{" "}
          <Box component="span" sx={{ color: "#14172A", fontWeight: 800 }}>
            {money(dscr.depreciation)}
          </Box>
        </Typography>
        <Typography sx={adminTypographySx.meta}>
          Latest EBITDA (Financial Highlights, or the 2025 Financial Statement).
          Debt service is an interest-only proxy.
        </Typography>
      </Stack>

      <Typography sx={subheadSx}>Bank Loan</Typography>
      <Box sx={{ mb: 1.5 }}>
        <AdminFactChipRow>
          <AdminFactChip
            label="Bank Loans (Balance)"
            value={money(bankTotals.amountOutstanding)}
          />
          <AdminFactChip
            label="PGFC Loans (Balance)"
            value={money(pgfcTotals.amountOutstanding)}
          />
          <AdminFactChip
            label="Grand Total (Balance)"
            value={money(grandBalance)}
          />
          <AdminFactChip
            label="PGFC Proposed (Projection)"
            value={money(proposedProjection)}
          />
          <AdminFactChip
            label="Grand Total incl. Proposed"
            value={money(grandBalance + proposedProjection)}
          />
        </AdminFactChipRow>
      </Box>
      <Box
        sx={{
          overflowX: "auto",
          borderRadius: "12px",
          border: "1px solid #EEF0F5",
        }}
      >
        <Box
          component="table"
          sx={{ borderCollapse: "collapse", width: "100%", minWidth: 1100 }}
        >
          <Box component="thead">
            <Box component="tr" sx={{ bgcolor: "#EEF1FE" }}>
              {LOAN_COLUMNS.map((col) => (
                <Box
                  component="th"
                  key={col.key}
                  sx={{
                    ...cellSx,
                    fontWeight: 800,
                    color: "#14172A",
                    textAlign: col.money ? "right" : "left",
                  }}
                >
                  {col.label}
                </Box>
              ))}
            </Box>
          </Box>
          <Box component="tbody">
            {bankLoans.bankRows.map((row) => (
              <Box
                component="tr"
                key={row.id}
                sx={{ "&:nth-of-type(even)": { bgcolor: "#FAFBFD" } }}
              >
                {LOAN_COLUMNS.map((col) => (
                  <Box
                    component="td"
                    key={col.key}
                    sx={col.money ? numCellSx : cellSx}
                  >
                    {cellValue(row, col)}
                  </Box>
                ))}
              </Box>
            ))}
            {totalRow("Total (Bank Loans)", bankTotals)}
            {bankLoans.pgfcRows.map((row) => (
              <Box
                component="tr"
                key={row.id}
                sx={{ "&:nth-of-type(even)": { bgcolor: "#FAFBFD" } }}
              >
                {LOAN_COLUMNS.map((col) => (
                  <Box
                    component="td"
                    key={col.key}
                    sx={col.money ? numCellSx : cellSx}
                  >
                    {cellValue(row, col)}
                  </Box>
                ))}
              </Box>
            ))}
            {totalRow("Total (PGFC Loans)", pgfcTotals)}
            <Box component="tr" sx={{ bgcolor: "#F1F3F8", fontWeight: 700 }}>
              <Box component="td" sx={{ ...cellSx, fontWeight: 700 }}>
                Grand Total (balance)
              </Box>
              <Box component="td" colSpan={3} sx={cellSx} />
              <Box component="td" sx={numCellSx}>
                {money(grandBalance)}
              </Box>
              <Box component="td" colSpan={15} sx={cellSx} />
            </Box>
            <Box component="tr">
              <Box
                component="td"
                sx={{ ...cellSx, fontWeight: 700, color: "#14172A" }}
              >
                PGFC (proposed)
              </Box>
              <Box component="td" colSpan={5} sx={cellSx} />
              <Box component="td" sx={numCellSx}>
                {money(proposedProjection)}
              </Box>
              <Box component="td" colSpan={4} sx={cellSx} />
              <Box component="td" sx={numCellSx}>
                {bankLoans.proposed.interestRate
                  ? `${bankLoans.proposed.interestRate}%`
                  : "—"}
              </Box>
              <Box component="td" colSpan={8} sx={cellSx} />
            </Box>
            <Box component="tr" sx={{ bgcolor: "#F1F3F8", fontWeight: 700 }}>
              <Box component="td" sx={{ ...cellSx, fontWeight: 700 }}>
                Grand Total
              </Box>
              <Box component="td" colSpan={3} sx={cellSx} />
              <Box component="td" sx={numCellSx}>
                {money(grandBalance + proposedProjection)}
              </Box>
              <Box component="td" colSpan={15} sx={cellSx} />
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export function BankLoanReport({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { signUpData } = useRegistration();
  const applicantName = signUpData
    ? `${signUpData.firstName} ${signUpData.lastName}`
    : "—";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      scroll="paper"
    >
      <DialogTitle sx={{ p: 3, pb: 2 }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={2}
        >
          <Box>
            <Typography sx={adminTypographySx.cardTitle}>
              Bank Loan Report
            </Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>
              {applicantName}
            </Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Close Bank Loan Report">
            <Iconify icon="mingcute:close-line" width={22} />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ p: 3 }}>
        <BankLoanReportContent />
      </DialogContent>

      <Divider />

      <DialogActions sx={{ p: 2.5 }}>
        <Button
          onClick={onClose}
          variant="contained"
          sx={{
            bgcolor: "#1C2A6E",
            borderRadius: "10px",
            px: 3,
            fontWeight: 700,
            boxShadow: "none",
            "&:hover": { bgcolor: "#14205A", boxShadow: "none" },
          }}
        >
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
