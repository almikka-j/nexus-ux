'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';
import {
  FieldTable,
  adminCardSx,
  FieldTableRow,
  formatAdminDate,
  FieldColumnTable,
  formatSignOffDate,
  AdminReportSignOff,
  AdminFormGroupLabel,
  AdminAddEntryButton,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';

import { longDate } from '../loan-availment/loan-availment-source';
import { money, pesoAmount } from '../amortization-schedule/amortization-figures';
import { approvalSignOff } from '../loan-processing/loan-processing-progress';
import { ResultPageHeader } from '../result-page-header';
import { useReleaseRequestSource } from './release-request-source';
import { TextInput, FacilityField } from '../credit-approval/credit-approval-fields';
import { REMARKS_OPTIONS, REQUEST_TYPE_OPTIONS, type ReleaseRemarks, type ReleaseRequestDraft } from './release-request-state';
import { ReportPreviewDialog } from '../report-preview-dialog';

// The Request for Loan Release / Booking / Interest Repricing (docs/260-loan-availment.md § Request
// Release, 2026-12-29). The business's screenshot gives the content; the look is the design system's
// report — roman-numbered pill headers over FieldTables, the Sign-off at the end (Processed, Checked,
// Noted, Approved By).

export const RELEASE_REQUEST_TITLE = 'Request for Loan Release';

const blank = (value: number) => (value ? pesoAmount(value) : '—');
const paragraphSx = { fontSize: 13, color: '#14172A', lineHeight: 1.7, whiteSpace: 'pre-line' } as const;

const grid = {
  display: 'grid',
  columnGap: 2,
  rowGap: 3,
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
} as const;

/** On the officer's form, a plain group label (no blue pill header, like the other forms); on the
 * report, the roman-numbered pill header. */
function SectionTitle({ index, title, form }: { index: string; title: string; form: boolean }) {
  return form ? <AdminFormGroupLabel title={title} /> : <AdminNumberedSectionHeader index={index} title={title} />;
}

export type ReleaseRequestEditFields = Pick<ReleaseRequestDraft, 'requestType' | 'checkPayees' | 'instructions' | 'remarks' | 'exceptions'>;

/** The whole form. With `onEdit` (the officer's page, not yet submitted) the officer's parts are fields,
 * filled in right on it and saved as they type (2026-12-29 — one document, so no preview card / modal);
 * without it, the read-only report (preview, Report Approvals, Reports). */
export function ReleaseRequestContent({ onEdit }: { onEdit?: (fields: Partial<ReleaseRequestEditFields>) => void } = {}) {
  const source = useReleaseRequestSource();
  const { draft, figures, account, inputs, disclosure, facility } = source;
  const remarks = REMARKS_OPTIONS.find((option) => option.value === draft.remarks)?.label;
  const exception = draft.remarks === 'with-exception';
  const payees = source.payees.map((payee) => payee.trim()).filter(Boolean);
  const editPayees = (next: string[]) => onEdit?.({ checkPayees: next });
  const rate = inputs.interestRate ? `${disclosure.annualRate.toFixed(2)}% p.a. · Effective ${disclosure.annualRate.toFixed(2)}%` : '—';
  return (
    <Stack spacing={2.5}>
      <Stack spacing={1.25}>
        <SectionTitle index="I" title="Borrower Details" form={!!onEdit} />
        <FieldTable>
          <FieldTableRow pairs={[['Borrower Name', account.borrower], ['PN No.', account.promissoryNote]]} />
          <FieldTableRow pairs={[['Doing Business As', source.businessName], ['Date Processed', longDate(draft.submittedAt ?? draft.startedAt)]]} />
          <FieldTableRow pairs={[['Address', account.address]]} />
          <FieldTableRow pairs={[['Borrower Type', source.borrowerType], ['Loan Facility', account.loanFacility]]} />
          <FieldTableRow pairs={[['Industry', source.industry], ['Request Type', draft.requestType || '—']]} />
          <FieldTableRow pairs={[['Collateral', source.collateral]]} />
        </FieldTable>
      </Stack>

      <Stack spacing={1.25}>
        <SectionTitle index="II" title="Facility for Release" form={!!onEdit} />
        <FieldTable>
          <FieldTableRow pairs={[['Type', source.facilityType || '—'], ['Amount', blank(figures.principal)]]} />
          <FieldTableRow pairs={[['Term', inputs.term ? `${inputs.term} ${inputs.termUnit.toLowerCase()}` : '—'], ['Interest Rate', rate]]} />
          <FieldTableRow pairs={[['Release Date', longDate(inputs.releaseDate)], ['Maturity Date', longDate(figures.maturityDate)]]} />
          <FieldTableRow pairs={[['First Amortization', longDate(source.firstAmortization)], ['Monthly Amortization', blank(figures.amortization)]]} />
        </FieldTable>
      </Stack>

      <Stack spacing={1.25}>
        <SectionTitle index="III" title="Manner of Release" form={!!onEdit} />
        <FieldTable>
          <FieldTableRow pairs={[['Principal', <b key="p">{blank(figures.principal)}</b>]]} />
          <FieldTableRow pairs={[['Less: Processing Fee', blank(figures.processingFee)], ['Documentary Stamp', blank(figures.documentaryStamp)]]} />
          <FieldTableRow pairs={[[`Insurance Premium${inputs.insuranceType ? ` (${inputs.insuranceType})` : ''}`, blank(figures.insurancePremium)], ['Loan Balance', blank(figures.loanBalance)]]} />
          <FieldTableRow pairs={[['Other Charges', blank(figures.otherCharges)], ['Total Outright Charges', blank(figures.totalOutright)]]} />
          <FieldTableRow pairs={[['Net Proceeds', <b key="n">{figures.principal ? pesoAmount(figures.netProceeds) : '—'}</b>]]} />
        </FieldTable>
      </Stack>

      {/* The current form's order (2026-12-29): Instructions, Approved Credit Facilities, Remarks /
          Requirements with Check Payable To, then Exception / Deficiencies. */}
      <Stack spacing={onEdit ? 2 : 1.25}>
        <SectionTitle index="IV" title="Instructions" form={!!onEdit} />
        {onEdit ? (
          <TextInput outlined multiline label="Instructions" value={draft.instructions} onChange={(instructions) => onEdit({ instructions })} />
        ) : (
          <Box sx={{ p: 2, borderRadius: '12px', border: '1px solid #EEF0F5' }}>
            <Typography sx={{ ...paragraphSx, color: draft.instructions ? '#14172A' : '#8891A6' }}>{draft.instructions || 'No instructions.'}</Typography>
          </Box>
        )}
      </Stack>

      <Stack spacing={1.25}>
        <SectionTitle index="V" title="Approved Credit Facilities" form={!!onEdit} />
        <FieldColumnTable
          template="1.1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr"
          columns={['Type', 'Credit Line', 'Date Approved', 'Date Expired', 'Outstanding', 'Available', 'Availment', 'Line Available']}
          rows={[
            [
              source.creditType,
              blank(facility.creditLine),
              longDate(source.approvedAt),
              longDate(source.expiresAt),
              money(facility.outstanding),
              money(facility.available),
              money(facility.availment),
              money(facility.lineAvailable),
            ],
          ]}
        />
        <Typography sx={{ fontSize: 12, color: '#8891A6' }}>
          Outstanding is the unpaid loan the schedule pays off; Availment is this release. The basis of each column is to confirm with Finance.
        </Typography>
      </Stack>

      {/* VI Check Payable To — Request Type with the first payee beside it, each added payee on its own line,
          Add Payable at the group's right. VII Remarks / Requirements — Remarks, and Exception / Deficiencies
          under it only when With Exception. */}
      {onEdit ? (
        <>
          <Stack spacing={2}>
            <AdminFormGroupLabel title="Check Payable To" action={<AdminAddEntryButton label="Add Payable" onClick={() => editPayees([...source.payees, ''])} />} />
            <Box sx={grid}>
              <FacilityField label="Request Type *" kind="select" options={REQUEST_TYPE_OPTIONS} value={draft.requestType} onChange={(requestType) => onEdit({ requestType })} />
              {source.payees.map((payee, index) => (
                <Box key={index} sx={{ gridColumn: index === 0 ? { sm: 'span 1', md: 'span 2' } : '1 / -1' }}>
                  <FacilityField
                    label={source.payees.length > 1 ? `Check Payable To ${index + 1} *` : 'Check Payable To *'}
                    kind="text"
                    value={payee}
                    onChange={(value) => editPayees(source.payees.map((current, at) => (at === index ? value : current)))}
                    endAction={
                      source.payees.length > 1 ? (
                        <Tooltip title="Remove payee">
                          <IconButton size="small" edge="end" aria-label={`Remove Check Payable To ${index + 1}`} onClick={() => editPayees(source.payees.filter((_, at) => at !== index))}>
                            <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
                          </IconButton>
                        </Tooltip>
                      ) : undefined
                    }
                  />
                </Box>
              ))}
            </Box>
          </Stack>
          <Stack spacing={2}>
            <AdminFormGroupLabel title="Remarks / Requirements" />
            <FacilityField
              label="Remarks *"
              kind="select"
              options={REMARKS_OPTIONS.map((option) => option.label)}
              value={remarks ?? ''}
              onChange={(label) => onEdit({ remarks: (REMARKS_OPTIONS.find((option) => option.label === label)?.value ?? '') as ReleaseRemarks })}
            />
            {exception && <TextInput outlined multiline label="Exception / Deficiencies *" value={draft.exceptions} onChange={(exceptions) => onEdit({ exceptions })} />}
          </Stack>
        </>
      ) : (
        <>
          <Stack spacing={1.25}>
            <SectionTitle index="VI" title="Check Payable To" form={false} />
            <FieldTable>
              {payees.length ? (
                payees.map((payee, index) => <FieldTableRow key={index} pairs={[[payees.length > 1 ? `Payee ${index + 1}` : 'Payee', payee]]} />)
              ) : (
                <FieldTableRow pairs={[['Payee', '—']]} />
              )}
            </FieldTable>
          </Stack>
          <Stack spacing={1.25}>
            <SectionTitle index="VII" title="Remarks / Requirements" form={false} />
            <FieldTable>
              <FieldTableRow
                pairs={[
                  [
                    'Requirements',
                  <Stack key="r" direction="row" flexWrap="wrap" sx={{ columnGap: 3, rowGap: 0.75 }}>
                    {REMARKS_OPTIONS.map((option) => {
                      const on = draft.remarks === option.value;
                      return (
                        <Stack key={option.value} direction="row" alignItems="center" spacing={0.75}>
                          <Iconify icon={on ? 'solar:check-square-bold-duotone' : 'solar:stop-bold-duotone'} width={18} sx={{ color: on ? '#1C2A6E' : '#C7CCDA' }} />
                          <Typography sx={{ fontSize: 13, color: on ? '#14172A' : '#8891A6', fontWeight: on ? 700 : 500 }}>{option.label}</Typography>
                        </Stack>
                      );
                    })}
                  </Stack>,
                  ],
                ]}
              />
              {exception && <FieldTableRow pairs={[['Exception / Deficiencies', <Box key="e" component="span" sx={{ whiteSpace: 'pre-line' }}>{draft.exceptions || '—'}</Box>]]} />}
            </FieldTable>
            {!remarks && <Typography sx={{ fontSize: 12, color: '#8891A6' }}>Not marked yet.</Typography>}
          </Stack>
        </>
      )}

      {!onEdit && (
      <AdminReportSignOff
        entries={[
          { label: 'Processed By', name: draft.preparedBy || '—', meta: draft.startedAt ? formatSignOffDate(draft.startedAt) : undefined, pending: !draft.startedAt },
          ...approvalSignOff(draft, { withSubmitted: false, withNoting: true }),
        ]}
      />
      )}
    </Stack>
  );
}

export function ReleaseRequestReportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { draft } = useReleaseRequestSource();
  return (
    <ReportPreviewDialog open={open} onClose={onClose} title={RELEASE_REQUEST_TITLE} submittedAt={draft.submittedAt}>
      <ReleaseRequestContent />
    </ReportPreviewDialog>
  );
}
