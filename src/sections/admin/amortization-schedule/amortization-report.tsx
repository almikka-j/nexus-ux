'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';

import { Iconify } from 'src/components/iconify';
import {
  FieldTable,
  FieldTableRow,
  formatAdminDate,
  FieldColumnTable,
  formatSignOffDate,
  AdminReportSignOff,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';

import { longDate } from '../loan-availment/loan-availment-source';
import { useAmortizationSource } from './amortization-source';
import { approvalSignOff } from '../loan-processing/loan-processing-progress';
import { DST_NOTE, RATE_FIELDS, balancesOf, unpaidLoanTotal, unpaidLoanEdited, UNPAID_LOAN_AMOUNTS } from './amortization-state';
import { money, pesoAmount, scheduleDate, ComputedFigures } from './amortization-figures';

// The Amortization Schedule as a report (docs/260-loan-availment.md § Amortization Schedule,
// 2026-12-14) — the report preview like the Processing Slip's and the Call Report's: numbered pill
// headers over FieldTables, the schedule table, and the sign-off.

const pct = (value: string) => (value ? `${value}%` : '—');

export function AmortizationReportContent() {
  const { draft, inputs, figures, account } = useAmortizationSource();
  const rows = draft.schedule?.rows ?? [];
  const balances = balancesOf(figures.principal, rows);
  const paidOff = inputs.unpaidLoans.filter((loan) => loan.selected);
  const rates = RATE_FIELDS.map((field) => [field.label, pct(draft.rates[field.key])] as [string, string]);
  return (
    <Stack spacing={2.5}>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="I" title="Account Details" />
        <FieldTable>
          <FieldTableRow pairs={[['Borrower’s Name', account.borrower], ['Promissory Note No.', account.promissoryNote]]} />
          <FieldTableRow pairs={[['Contact Number', account.contact], ['Email', account.email]]} />
          <FieldTableRow pairs={[['Address', account.address], ['Loan Facility', account.loanFacility]]} />
          <FieldTableRow pairs={[['Sub-facility', inputs.subFacility || '—'], ['Loan Cycle', inputs.loanCycle || '—']]} />
        </FieldTable>
      </Stack>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="II" title="Loan Details" />
        <FieldTable>
          <FieldTableRow pairs={[['Principal Amount', figures.principal ? pesoAmount(figures.principal) : '—'], ['Computation Type', inputs.computationType || '—']]} />
          <FieldTableRow pairs={[['Interest Rate', inputs.interestRate ? `${inputs.interestRate}% per month` : '—'], ['Term', inputs.term ? `${inputs.term} ${inputs.termUnit.toLowerCase()}` : '—']]} />
          <FieldTableRow pairs={[['No. of Amortization', inputs.numberOfAmortization || '—'], ['Payment Interval', inputs.paymentInterval]]} />
          <FieldTableRow pairs={[['Payment Method', inputs.paymentMethod || '—'], ['Release Date', longDate(inputs.releaseDate)]]} />
          <FieldTableRow pairs={[['Start of Payment', longDate(inputs.startOfPayment)], ['Maturity Date', longDate(figures.maturityDate)]]} />
        </FieldTable>
      </Stack>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="III" title="Rates" />
        <FieldTable>
          <FieldTableRow pairs={rates.slice(0, 2)} />
          <FieldTableRow pairs={rates.slice(2, 4)} />
          <FieldTableRow pairs={rates.slice(4, 6)} />
        </FieldTable>
      </Stack>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="IV" title="Outright Charges" />
        <FieldTable>
          <FieldTableRow pairs={[['Processing Fee Rate', pct(inputs.processingFeeRate)], ['Interest Discounted', pesoAmount(figures.interestDiscounted)]]} />
          <FieldTableRow pairs={[['Insurance Type', inputs.insuranceType || '—'], ['Insurance Premium', pesoAmount(figures.insurancePremium)]]} />
          <FieldTableRow pairs={[['Other Charges', pesoAmount(figures.otherCharges)]]} />
          <FieldTableRow pairs={[['Insurance Description', draft.insuranceDescription || '—']]} />
          <FieldTableRow pairs={[['Other Charges Remarks', draft.otherChargesRemarks || '—']]} />
        </FieldTable>
        {/* The unpaid loans paid off (2026-12-15): changed amounts read "new (was old)" for the checker. */}
        {paidOff.length > 0 && (
          <Stack spacing={0.75}>
            <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#5A6273' }}>Unpaid Loans Paid Off · {paidOff.length}</Typography>
            <FieldColumnTable
              labelColumn={false}
              template="1.3fr repeat(7, 1fr)"
              columns={['PN No.', 'OS Balance', ...UNPAID_LOAN_AMOUNTS.map((amount) => amount.short), 'Total']}
              rows={paidOff.map((loan) => [
                loan.pnNo,
                money(loan.osBalance),
                ...UNPAID_LOAN_AMOUNTS.map(({ key }) =>
                  unpaidLoanEdited(loan, key) ? `${money(loan.amounts[key])} (was ${money(loan.original[key])})` : money(loan.amounts[key])
                ),
                money(unpaidLoanTotal(loan)),
              ])}
            />
          </Stack>
        )}
        <ComputedFigures figures={figures} />
        <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{DST_NOTE}</Typography>
      </Stack>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="V" title="Co-makers" />
        {inputs.comakers.length ? (
          <FieldColumnTable
            labelColumn={false}
            template="1.2fr 1fr 1fr 2fr"
            columns={['Complete Name', 'Relationship', 'Contact Number', 'Complete Address']}
            rows={inputs.comakers.map((comaker) => [comaker.name || '—', comaker.relationship || '—', comaker.contactNumber || '—', comaker.address || '—'])}
          />
        ) : (
          <FieldTable>
            <FieldTableRow pairs={[['Co-makers', 'None']]} />
          </FieldTable>
        )}
      </Stack>
      <Stack spacing={1.25}>
        <AdminNumberedSectionHeader index="VI" title="Amortization Schedule" />
        {rows.length ? (
          <FieldColumnTable
            labelColumn={false}
            template="48px 1.6fr repeat(4, 1fr)"
            columns={['No.', 'Date', 'Balance', 'Principal', 'Interest', 'Total']}
            rows={[
              ['—', `${scheduleDate(inputs.releaseDate)} · Release`, money(figures.principal), '', '', ''],
              ...rows.map((row, index) => [
                String(index + 1),
                scheduleDate(row.date),
                money(balances[index] ?? 0),
                money(row.principal),
                money(row.interest),
                money(row.principal + row.interest),
              ]),
              ['', 'Total', '', money(rows.reduce((s, r) => s + r.principal, 0)), money(figures.totalInterest), money(figures.maturityValue)],
            ]}
          />
        ) : (
          <FieldTable>
            <FieldTableRow pairs={[['Schedule', 'Not generated yet']]} />
          </FieldTable>
        )}
      </Stack>
      <AdminReportSignOff
        entries={[
          { label: 'Prepared By', name: draft.preparedBy || '—', meta: draft.startedAt ? formatSignOffDate(draft.startedAt) : undefined, pending: !draft.startedAt },
          ...approvalSignOff(draft),
        ]}
      />
    </Stack>
  );
}

export function AmortizationReportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { draft } = useAmortizationSource();
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', p: 3, pb: 2 }}>
        <Box>
          <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#14172A' }}>Amortization Schedule</Typography>
          <Typography sx={{ fontSize: 12.5, color: '#8891A6', mt: 0.25 }}>
            {draft.submittedAt ? `Submitted ${formatAdminDate(draft.submittedAt, { time: true })}` : 'Preview — not submitted yet'}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Tooltip title="PDF export coming soon">
            <span>
              <IconButton disabled sx={{ border: '1px solid #E1E4ED', borderRadius: '10px', px: 1.5 }}>
                <Iconify icon="solar:file-download-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
              </IconButton>
            </span>
          </Tooltip>
          <IconButton onClick={onClose} aria-label="Close" sx={{ border: '1px solid #E1E4ED', borderRadius: '10px' }}>
            <Iconify icon="solar:close-circle-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
          </IconButton>
        </Stack>
      </Box>
      <DialogContent sx={{ px: 3, pb: 3 }}>
        <AmortizationReportContent />
      </DialogContent>
    </Dialog>
  );
}
