'use client';

import { useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import InputBase from '@mui/material/InputBase';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { Iconify } from 'src/components/iconify';
import {
  FieldTable,
  adminCardSx,
  adminPageSx,
  AdminNotice,
  adminFieldSx,
  FieldTableRow,
  useAdminToast,
  AdminCellInput,
  AdminTableCard,
  formatAdminDate,
  AdminCardHeading,
  AdminPreviewCard,
  AdminDecisionCard,
  AdminLabeledField,
  AdminCurrencyField,
  primaryNavyButtonSx,
  AdminFormGroupLabel,
  adminTableHeadRowSx,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { FacilityField } from '../credit-approval/credit-approval-fields';
import { useAmortizationSource } from './amortization-source';
import { money, pesoAmount, scheduleDate, ComputedFigures } from './amortization-figures';
import { AmortizationReportModal } from './amortization-report';
import { ReturnedNotice, approvalResolved } from '../loan-processing/loan-processing-progress';
import { MODE_OF_PAYMENT_OPTIONS, LOAN_CYCLE_OPTIONS } from '../credit-approval/credit-approval-options';
import { TERM_UNIT_OPTIONS, INSURANCE_TYPE_OPTIONS, COMPUTATION_TYPE_OPTIONS } from '../loan-availment/loan-availment-state';
import {
  DST_NOTE,
  RATE_FIELDS,
  balancesOf,
  generateSchedule,
  editScheduleCell,
  generateMissing,
  scheduleSignature,
  amortizationStatus,
  amortizationMissing,
  SUB_FACILITY_OPTIONS,
  PAYMENT_INTERVAL_OPTIONS,
  type RateKey,
  type ScheduleCell,
  type PaymentInterval,
  type AmortizationDraft,
} from './amortization-state';

// ----------------------------------------------------------------------
// Amortization Schedule (docs/260-loan-availment.md § Amortization Schedule, 2026-12-14). The
// business's screenshot gives the content; the look is the design system's: the header card, one form
// card — Account Details (values), Others, Loan Details, Rates and Outright Charges (three fields per
// row, saved as you type) and the computed figures (values, never fields) — then the schedule card:
// Generate Amortization Schedule builds the rows, every Date / Principal / Interest / Total cell can be
// edited (the rows below follow), Reset to Generated undoes the edits. Then the report preview card
// and the Submit decision card, like the Processing Slip.
// ----------------------------------------------------------------------

const rateGrid = {
  display: 'grid',
  columnGap: 2,
  rowGap: 3,
  gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))', md: 'repeat(6, minmax(0, 1fr))' },
};

const grid = {
  display: 'grid',
  columnGap: 2,
  rowGap: 3,
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
};

/** A money cell: plain until hovered, typed freely, committed on blur. No icons (2026-12-14) — an
 * edited row shows only its tint. */
function MoneyCell({ value, label, onCommit }: { value: number; label: string; onCommit: (raw: string) => void }) {
  const [text, setText] = useState(money(value));
  useEffect(() => setText(money(value)), [value]);
  return (
    <Box sx={{ '& input': { textAlign: 'right' } }}>
      <AdminCellInput value={text} ariaLabel={label} onChange={(next) => setText(next.replace(/[^\d.,]/g, ''))} onCommit={(_, to) => onCommit(to)} />
    </Box>
  );
}

/** A date cell: the date as text ("Thu, Jan 21, 2027"); a click opens the date picker. No calendar
 * icon on every row (2026-12-14). */
function DateCell({ value, label, onChange }: { value: string; label: string; onChange: (value: string) => void }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <InputBase
        autoFocus
        type="date"
        value={value}
        inputProps={{ 'aria-label': label }}
        onFocus={(event) => (event.target as HTMLInputElement).showPicker?.()}
        onChange={(event) => event.target.value && onChange(event.target.value)}
        onBlur={() => setEditing(false)}
        sx={{ ...cellBoxSx, borderColor: '#3448B0', '& input::-webkit-calendar-picker-indicator': { display: 'none' } }}
      />
    );
  }
  return (
    <Box component="button" type="button" aria-label={`${label}: ${scheduleDate(value)} (edit)`} onClick={() => setEditing(true)} sx={{ ...cellBoxSx, font: 'inherit', bgcolor: 'transparent', cursor: 'pointer', textAlign: 'left' }}>
      {scheduleDate(value)}
    </Box>
  );
}

const cellBoxSx = {
  fontSize: 13,
  fontWeight: 500,
  color: '#14172A',
  borderRadius: '8px',
  border: '1px solid transparent',
  px: 1,
  py: 0.25,
  '&:hover': { borderColor: '#EEF0F5' },
} as const;

export function AmortizationDetailView() {
  const { hydrated, adminUser, setAmortization, submitAmortization, fillAmortizationSample, clearAmortizationSample } = useAdmin();
  const { signUpData, application } = useRegistration();
  const { draft, defaults, inputs, figures, account } = useAmortizationSource();
  const { showToast, toastElement } = useAdminToast();
  const [previewOpen, setPreviewOpen] = useState(false);
  const officer = application?.assignedOfficer ?? (adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : null);
  const submitted = !!draft.submittedAt;
  const missing = amortizationMissing(draft, inputs);
  const canGenerate = !generateMissing(inputs);
  const stale = !!draft.schedule && draft.schedule.signature !== scheduleSignature(inputs);

  useRegisterPageActions(
    useMemo(
      () => [
        ...(submitted
          ? []
          : [{ key: 'amortization-sample', label: 'Fill with Sample Data', icon: 'solar:magic-stick-3-bold-duotone', onClick: () => fillAmortizationSample(defaults, officer) }]),
        ...(draft.sampleData
          ? [{ key: 'amortization-sample-clear', label: 'Remove Sample Data', icon: 'solar:eraser-bold-duotone', onClick: clearAmortizationSample }]
          : []),
      ],
      [submitted, fillAmortizationSample, clearAmortizationSample, defaults, officer, draft.sampleData]
    )
  );

  const backLink = (
    <Box>
      <Button
        component={RouterLink}
        href={paths.admin.amortizationSchedule}
        startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={18} />}
        sx={{ color: '#5A6273', fontWeight: 600, fontSize: 13, px: 0.5 }}
      >
        Back to Amortization Schedule
      </Button>
    </Box>
  );

  if (!hydrated) return null;

  if (!signUpData) {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <Stack spacing={ADMIN_CARD_STACK_SPACING}>
          {backLink}
          <AdminTableEmptyState
            icon="solar:calendar-mark-bold-duotone"
            title="No application"
            description="There’s no live application in this session yet. Start one from the Application List."
            action={
              <Button component={RouterLink} href={paths.admin.accountSolicitation} variant="outlined" sx={outlinedNavyButtonSx}>
                Go to Application List
              </Button>
            }
          />
        </Stack>
      </Container>
    );
  }

  const set = (fields: Partial<AmortizationDraft>) => setAmortization(fields, officer);
  const setRate = (key: RateKey, value: string) => set({ rates: { ...draft.rates, [key]: value } });

  const generate = () => {
    const rows = generateSchedule(inputs);
    set({ schedule: { rows, generated: rows, edited: [], generatedAt: new Date().toISOString(), signature: scheduleSignature(inputs) } });
    showToast('Amortization schedule generated');
  };
  const editCell = (index: number, cell: ScheduleCell, raw: string) => {
    if (!draft.schedule) return;
    set({ schedule: editScheduleCell(draft.schedule, index, cell, raw, inputs) });
  };

  const rows = draft.schedule?.rows ?? [];
  const balances = balancesOf(figures.principal, rows);
  const isEdited = (index: number) => !!draft.schedule?.edited.includes(index);
  const totals = rows.reduce((sum, row) => ({ principal: sum.principal + row.principal, interest: sum.interest + row.interest }), { principal: 0, interest: 0 });

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      {toastElement}
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {backLink}
        <AdminApprovalHeaderCard
          title={account.borrower}
          // Who and how to reach them in the subtitle; the address is in the report.
          subtitle={[`PN No. ${account.promissoryNote}`, account.email, account.contact].filter((part) => part && part !== '—').join(' · ')}
          status={amortizationStatus(draft)}
          // The approved loan at a glance (2026-12-14) — the same chips as the Processing Slip's header;
          // values, never fields.
          chips={[
            { label: 'Approved Loan Amount', value: account.approvedAmount },
            { label: 'Credit Type', value: account.creditType },
            { label: 'Loan Facility', value: account.loanFacility },
            { label: 'Approved Rate · Term', value: account.approvedTerms },
          ]}
        />

        {/* Returned by the checker / approver (2026-12-14): why, above the reopened form. */}
        {!submitted && <ReturnedNotice approval={draft.approval} label="Amortization Schedule" />}

        {!submitted && (
          <Box sx={adminCardSx}>
            <AdminCardHeading
              title="Loan Details"
              subtitle="The loan terms, rates and charges for the schedule. Saved as you type."
            />
            <Stack spacing={3}>

              <Stack spacing={2}>
                {/* Others folded in as the first row (2026-12-14, space saving); no group label — the card's
                    title already reads "Loan Details". */}
                <Box sx={{ ...grid, pt: 1 }}>
                  <AdminLabeledField label="Release Date *">
                    <TextField fullWidth type="date" size="small" value={inputs.releaseDate} onChange={(event) => set({ releaseDate: event.target.value })} inputProps={{ 'aria-label': 'Release Date' }} sx={adminFieldSx} />
                  </AdminLabeledField>
                  <FieldTableSelect label="Sub-facility *" options={SUB_FACILITY_OPTIONS} value={inputs.subFacility} onChange={(subFacility) => set({ subFacility })} />
                  <FieldTableSelect label="Loan Cycle *" options={LOAN_CYCLE_OPTIONS.map((option) => option.label)} value={inputs.loanCycle} onChange={(loanCycle) => set({ loanCycle })} />
                  <AdminLabeledField label="Principal Amount *">
                    <AdminCurrencyField label="Principal Amount *" value={inputs.principal} onChange={(principal) => set({ principal })} sx={{ ...adminFieldSx, width: '100%' }} />
                  </AdminLabeledField>
                  <FieldTableSelect label="Computation Type *" options={COMPUTATION_TYPE_OPTIONS} value={inputs.computationType} onChange={(computationType) => set({ computationType })} />
                  <FacilityField label="Interest Rate (per month) *" kind="percent" value={inputs.interestRate} onChange={(interestRate) => set({ interestRate })} />
                  <FacilityField label="Term *" kind="text" value={inputs.term} onChange={(term) => set({ term: term.replace(/[^\d]/g, '') })} />
                  <FieldTableSelect label="Term Unit" options={TERM_UNIT_OPTIONS} value={inputs.termUnit} onChange={(termUnit) => set({ termUnit: termUnit as AmortizationDraft['termUnit'] })} />
                  <FacilityField label="No. of Amortization *" kind="text" value={inputs.numberOfAmortization} onChange={(value) => set({ numberOfAmortization: value.replace(/[^\d]/g, '') })} />
                  <FieldTableSelect label="Payment Interval" options={PAYMENT_INTERVAL_OPTIONS} value={inputs.paymentInterval} onChange={(paymentInterval) => set({ paymentInterval: paymentInterval as PaymentInterval, numberOfAmortization: '', startOfPayment: '' })} />
                  <FieldTableSelect label="Payment Method *" options={MODE_OF_PAYMENT_OPTIONS} value={inputs.paymentMethod} onChange={(paymentMethod) => set({ paymentMethod })} />
                  <AdminLabeledField label="Start of Payment *">
                    <TextField fullWidth type="date" size="small" value={inputs.startOfPayment} onChange={(event) => set({ startOfPayment: event.target.value })} inputProps={{ 'aria-label': 'Start of Payment' }} sx={adminFieldSx} />
                  </AdminLabeledField>
                </Box>
              </Stack>

              <Stack spacing={2}>
                {/* One row on desktop (2026-12-14, space saving): six short % fields, short labels. */}
                <AdminFormGroupLabel title="Rates" hint="Penalty and past-due rates, in %" />
                <Box sx={rateGrid}>
                  {RATE_FIELDS.map((field) => (
                    <FacilityField key={field.key} label={field.short} kind="percent" value={draft.rates[field.key]} onChange={(value) => setRate(field.key, value)} />
                  ))}
                </Box>
              </Stack>

              <Stack spacing={2}>
                <AdminFormGroupLabel title="Outright Charges" />
                <Box sx={grid}>
                  <FacilityField label="Processing Fee Rate" kind="percent" value={inputs.processingFeeRate} onChange={(processingFeeRate) => set({ processingFeeRate })} />
                  <FieldTableSelect label="Insurance Type" options={INSURANCE_TYPE_OPTIONS} value={inputs.insuranceType} onChange={(insuranceType) => set({ insuranceType })} />
                  <AdminLabeledField label="Insurance Premium">
                    <AdminCurrencyField label="Insurance Premium" value={draft.insurancePremium} onChange={(insurancePremium) => set({ insurancePremium })} sx={{ ...adminFieldSx, width: '100%' }} />
                  </AdminLabeledField>
                  <AdminLabeledField label="Other Charges">
                    <AdminCurrencyField label="Other Charges" value={draft.otherCharges} onChange={(otherCharges) => set({ otherCharges })} sx={{ ...adminFieldSx, width: '100%' }} />
                  </AdminLabeledField>
                  {/* The leftover field spans the rest of the row — no empty slot. */}
                  <Box sx={{ gridColumn: { md: 'span 2' } }}>
                    <FacilityField label="Other Charges Remarks" kind="text" value={draft.otherChargesRemarks} onChange={(otherChargesRemarks) => set({ otherChargesRemarks })} />
                  </Box>
                </Box>
              </Stack>

              <Stack spacing={1.5}>
                <AdminFormGroupLabel title="Computed" hint="From the details above" />
                <ComputedFigures figures={figures} computationType={inputs.computationType} />
              </Stack>
            </Stack>
          </Box>
        )}

        <Box sx={adminCardSx}>
          <AdminCardHeading
            title="Amortization Schedule"
            subtitle={
              draft.schedule
                ? `Generated ${formatAdminDate(draft.schedule.generatedAt, { time: true })}. ${submitted ? '' : 'Click a date or amount to edit it — the rows below follow.'}`
                : canGenerate
                  ? 'Generate the schedule from the loan details above.'
                  : `${generateMissing(inputs)} to generate the schedule.`
            }
            action={
              submitted ? undefined : (
                <Stack direction="row" spacing={1}>
                  {!!draft.schedule?.edited.length && (
                    <Button
                      variant="outlined"
                      startIcon={<Iconify icon="solar:restart-bold-duotone" width={18} />}
                      onClick={() => draft.schedule && set({ schedule: { ...draft.schedule, rows: draft.schedule.generated, edited: [] } })}
                      sx={outlinedNavyButtonSx}
                    >
                      Reset to Generated
                    </Button>
                  )}
                  <Button
                    variant="contained"
                    disabled={!canGenerate}
                    startIcon={<Iconify icon="solar:calendar-add-bold-duotone" width={18} />}
                    onClick={generate}
                    sx={primaryNavyButtonSx}
                  >
                    {draft.schedule ? 'Regenerate' : 'Generate Amortization Schedule'}
                  </Button>
                </Stack>
              )
            }
          />
          {stale && !submitted && (
            <Box sx={{ mb: 2 }}>
              {/* Never regenerated on its own (2026-12-14) — that would wipe the officer's cell edits. One
                  Regenerate button only: the card's (no second one in this notice). Submit waits for it. */}
              <AdminNotice tone="warning" title="The loan details changed">
                The schedule below still follows the earlier details. Click Regenerate to apply the change{draft.schedule?.edited.length ? ' — your cell edits will be replaced' : ''}.
              </AdminNotice>
            </Box>
          )}
          {draft.schedule ? (
            <AdminTableCard
              compact
              minWidth={720}
              // Dense rows (2026-12-14, space saving): one line per payment, the inputs no taller than the text.
              // Uniform data (2026-12-14): 13px, one weight, the same figures as the other tables; the Total column bold.
              sx={{
                // `&&` outweighs the compact table's own cell size, so every figure is the same 13px.
                '&& .MuiTableCell-root': { py: '2px', fontSize: 13 },
                '&& .MuiInputBase-root': { height: 26, fontSize: 13, fontWeight: 500 },
                '&& .MuiInputBase-input': { py: 0, fontSize: 13 },
                '& tbody td:last-of-type .MuiInputBase-root': { fontWeight: 700 },
              }}
            >
              <TableHead>
                <TableRow sx={adminTableHeadRowSx}>
                  <TableCell sx={{ width: 48 }}>No.</TableCell>
                  <TableCell sx={{ width: '24%' }}>Date</TableCell>
                  <TableCell align="right">Balance</TableCell>
                  <TableCell align="right">Principal</TableCell>
                  <TableCell align="right">Interest</TableCell>
                  <TableCell align="right">Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {/* The release: the full principal outstanding. */}
                <TableRow>
                  <TableCell sx={{ color: '#8891A6' }}>—</TableCell>
                  <TableCell>
                    <Typography sx={{ fontSize: 13, fontWeight: 500, py: 0.5, px: 1 }}>
                      {scheduleDate(inputs.releaseDate)}{' '}
                      <Box component="span" sx={{ fontSize: 11.5, fontWeight: 500, color: '#8891A6' }}>· Release</Box>
                    </Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ color: '#5A6273' }}>{money(figures.principal)}</TableCell>
                  <TableCell colSpan={3} />
                </TableRow>
                {rows.map((row, index) => {
                  const edited = isEdited(index);
                  return (
                    <TableRow key={index} sx={edited ? { bgcolor: '#FFFBF2' } : undefined}>
                      <TableCell sx={{ color: '#5A6273' }}>{index + 1}</TableCell>
                      <TableCell>
                        {submitted ? (
                          <Typography sx={{ fontSize: 13, fontWeight: 500, px: 1 }}>{scheduleDate(row.date)}</Typography>
                        ) : (
                          <DateCell value={row.date} label={`Date of payment ${index + 1}`} onChange={(date) => editCell(index, 'date', date)} />
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ color: '#5A6273' }}>{money(balances[index] ?? 0)}</TableCell>
                      {(['principal', 'interest', 'total'] as const).map((cell) => {
                        const value = cell === 'total' ? row.principal + row.interest : row[cell];
                        return (
                          <TableCell key={cell} align="right" sx={{ width: '16%' }}>
                            {submitted ? (
                              <Typography sx={{ fontSize: 13, fontWeight: cell === 'total' ? 700 : 500, px: 1 }}>{money(value)}</Typography>
                            ) : (
                              <MoneyCell value={value} label={`${cell} of payment ${index + 1}`} onCommit={(raw) => editCell(index, cell, raw)} />
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  );
                })}
                <TableRow sx={{ '& td': { fontWeight: 700, borderTop: '1px solid #EEF0F5', bgcolor: '#F8F9FC' } }}>
                  <TableCell colSpan={3}>Total</TableCell>
                  <TableCell align="right">{money(totals.principal)}</TableCell>
                  <TableCell align="right">{money(totals.interest)}</TableCell>
                  <TableCell align="right">{money(totals.principal + totals.interest)}</TableCell>
                </TableRow>
              </TableBody>
            </AdminTableCard>
          ) : (
            <Box sx={{ border: '1px dashed #E1E4ED', borderRadius: '12px', py: 5, textAlign: 'center' }}>
              <Iconify icon="solar:calendar-mark-bold-duotone" width={40} sx={{ color: '#C7CCDA', mb: 1 }} />
              <Typography sx={{ fontSize: 13.5, color: '#8891A6' }}>No schedule yet.</Typography>
            </Box>
          )}
        </Box>

        <AdminPreviewCard
          text="View the full amortization schedule generated from everything above."
          buttonLabel="Preview Amortization Schedule"
          onClick={() => setPreviewOpen(true)}
        />
        <AdminDecisionCard
          title="Submit Amortization Schedule"
          subtitle={submitted ? 'Submitted — the schedule is locked while it is checked and approved in Report Approvals.' : missing ? `${missing} before submitting.` : 'Everything is in. Submit the schedule; it is then locked.'}
          primary={
            submitted
              ? undefined
              : {
                  label: 'Submit',
                  tone: 'primary',
                  icon: 'solar:send-square-bold-duotone',
                  disabled: !!missing,
                  onClick: () => {
                    submitAmortization(officer);
                    showToast('Amortization Schedule submitted');
                  },
                }
          }
          // Where it is in Check → Approve (2026-12-14).
          resolved={approvalResolved(draft)}
        />
      </Stack>

      <AmortizationReportModal open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </Container>
  );
}

/** A dropdown, the same as the Processing Slip's (FacilityField). */
function FieldTableSelect({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string; onChange: (value: string) => void }) {
  return <FacilityField label={label} kind="select" options={[...options]} value={value} onChange={onChange} />;
}
