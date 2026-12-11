'use client';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { fCurrency } from 'src/utils/format-number';

import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { paymentStatus, PAYMENT_STATUS_COPY } from 'src/auth/admin-context';

import { Iconify } from 'src/components/iconify';
import {
  StatusBadge,
  adminCardSx,
  AdminDataGrid,
  AdminTableCard,
  formatAdminDate,
  AdminCardHeading,
  adminTypographySx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  primaryNavyButtonSx,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminDataGridInputRow,
  ADMIN_CARD_STACK_SPACING,
  AdminDataGridComputedRow,
  AdminDataGridSectionRow,
} from 'src/components/admin-ui';

import { MultiSelectField } from '../credit-approval/credit-approval-fields';
import {
  computedFees,
  mortgageTypeFor,
  annotationTotal,
  ANNOTATION_INPUTS,
  MORTGAGE_TYPE_OPTIONS,
  SAMPLE_ANNOTATION_INPUTS,
  ANNOTATION_RATES_NOTE,
} from './annotation-fee';

import type { SemanticTone, AdminDataGridColumn } from 'src/components/admin-ui';

import type { ProfileCollateral } from '../application-profile/application-profile';
import type { MortgageType, AnnotationFeeDraft, AnnotationInputKey } from './annotation-fee';

// Annotation Fees on the Legal page (docs/220-legal.md, 2026-12-03) — beside the Legal Documents
// (the two run in parallel). Request Annotation Fee opens the modal (laid out like the Financial
// Statement): one multi-select field picks the titles (one collateral type; titles already annotated
// disabled) and the fee follows it → Submit for Approval → Fee Approvals → payment → Payment Verification. One
// fee per annotation.

export type EncodedAnnotation = Pick<AnnotationFeeDraft, 'propertyOwner' | 'propertyDescription' | 'mortgageType' | 'loanAmount' | 'inputs'>;

const peso = (value: number) => fCurrency(value) || '₱0.00';
const mortgageLabel = (value: MortgageType) => MORTGAGE_TYPE_OPTIONS.find((option) => option.value === value)?.label ?? value;
const AMOUNT_COLUMN: AdminDataGridColumn[] = [{ key: 'amount', label: 'Amount' }];

/** Where a fee stands — before approval its own status, then its payment's. */
export function annotationStatusCopy(draft: AnnotationFeeDraft): { label: string; tone: SemanticTone } {
  if (draft.status === 'approved') return PAYMENT_STATUS_COPY[paymentStatus(draft.payment)];
  return {
    'not-submitted': { label: 'Not Submitted', tone: 'neutral' as const },
    'pending-approval': { label: 'For Approval', tone: 'warning' as const },
    declined: { label: 'Declined', tone: 'error' as const },
  }[draft.status];
}

function SectionCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <Box sx={adminCardSx}>
      <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
      {subtitle ? <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>{subtitle}</Typography> : <Box sx={{ mb: 2 }} />}
      {children}
    </Box>
  );
}

// ----------------------------------------------------------------------
// Request Annotation Fee — one modal, laid out like the Financial Statement (sticky header with Submit,
// section cards). One field picks the collateral (a multi-select, 2026-12-03: several titles of one
// type — the first pick sets it; titles already annotated can't be picked) and the rest follows it:
// the collateral type, the type of mortgage, the titles, the description. View / Re-encode keep the
// annotation's own titles (the field read-only).

type Mode = 'create' | 'resubmit' | 'view';

function EncodeAnnotationDialog({
  mode,
  fee,
  collaterals,
  inAnnotation,
  defaults,
  onClose,
  onSubmit,
}: {
  mode: Mode;
  /** The annotation viewed or re-encoded. */
  fee?: AnnotationFeeDraft;
  /** The Application Profile's Offered Collateral. */
  collaterals: ProfileCollateral[];
  /** Which annotation each title is already in. */
  inAnnotation: Map<string, AnnotationFeeDraft>;
  defaults: { propertyOwner: string; loanAmount: string };
  onClose: () => void;
  onSubmit: (data: EncodedAnnotation & { collateralIds: string[] }) => void;
}) {
  const readOnly = mode === 'view';
  const creating = mode === 'create';
  // A new annotation picks its titles here first; View / Re-encode keep the annotation's own.
  const [selected, setSelected] = useState<string[]>(fee?.collateralIds ?? []);
  const titles = collaterals.filter((item) => selected.includes(item.id));
  // The owner is shown, not typed (2026-12-03): the annotation's own, else the borrower.
  const owner = fee?.propertyOwner ?? defaults.propertyOwner;
  const [inputs, setInputs] = useState<EncodedAnnotation['inputs']>(
    fee?.inputs ?? (Object.fromEntries(ANNOTATION_INPUTS.map(({ key }) => [key, ''])) as EncodedAnnotation['inputs'])
  );
  const loanAmount = fee?.loanAmount ?? defaults.loanAmount;
  const loan = Number(loanAmount) || 0;
  const fixed = computedFees(loan);
  const collateralType = fee?.collateralType ?? titles[0]?.type ?? '';
  const description = fee?.propertyDescription ?? titles.map((item) => item.refNo).filter(Boolean).join(', ');
  const mortgageType = fee?.mortgageType ?? mortgageTypeFor(collateralType);
  const values: EncodedAnnotation = { propertyOwner: owner, propertyDescription: description, mortgageType, loanAmount, inputs };
  // The field's options: every title (a new annotation) or the annotation's own; a title already in
  // another annotation, or of another type than the first picked, can't be picked (the reason under it).
  const typeOfPick = titles[0]?.type ?? '';
  const options = (creating ? collaterals : titles).map((item) => {
    const other = inAnnotation.get(item.id);
    const hint =
      creating && other && other.id !== fee?.id
        ? `Already annotated — ${annotationStatusCopy(other).label}`
        : creating && typeOfPick && item.type !== typeOfPick
          ? `${item.type} — one collateral type per annotation`
          : undefined;
    return { value: item.id, label: `${item.refNo || 'No ref. no.'} · ${item.type}`, chip: item.refNo || item.type, secondary: item.location, disabled: !!hint, hint };
  });
  const missing = !titles.length ? 'Select the collateral first' : loan > 0 ? '' : 'No loan amount yet';
  // Fill with Sample Data — in the floating settings, never a button in the modal (2026-12-04): while
  // the modal is open (not View) it fills this request — a new one with nothing picked takes the
  // titles still free of the first free title's type; every request gets the sample fees.
  useRegisterPageActions(
    useMemo(
      () =>
        readOnly
          ? []
          : [
              {
                key: 'annotation-fee-sample',
                label: 'Fill Annotation Fee with Sample Data',
                icon: 'solar:magic-stick-3-bold-duotone',
                onClick: () => {
                  if (creating && !selected.length) {
                    const free = collaterals.filter((item) => !inAnnotation.has(item.id));
                    setSelected(free.filter((item) => item.type === free[0]?.type).map((item) => item.id));
                  }
                  setInputs({ ...SAMPLE_ANNOTATION_INPUTS });
                },
              },
            ],
      [readOnly, creating, selected, collaterals, inAnnotation]
    )
  );
  const computed = (label: string, value: number, emphasis?: 'total') => (
    <AdminDataGridComputedRow key={label} label={label} columns={AMOUNT_COLUMN} values={{ amount: peso(value) }} emphasis={emphasis} />
  );

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" scroll="paper" PaperProps={{ sx: { borderRadius: '16px', bgcolor: '#F8F9FC' } }}>
      <DialogTitle sx={{ position: 'sticky', top: 0, zIndex: 2, p: { xs: 2, md: 2.5 }, bgcolor: 'common.white', borderBottom: '1px solid #EEF0F5' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>{readOnly ? 'Annotation Fee' : mode === 'resubmit' ? (fee?.status === 'declined' ? 'Re-request Annotation Fee' : 'Edit Annotation Fee') : 'Request Annotation Fee'}</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>
              {titles.length
                ? `${titles.length} ${collateralType} ${titles.length === 1 ? 'title' : 'titles'}`
                : 'Select the collateral, then fill in the fee.'}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <IconButton onClick={onClose} aria-label="Close">
              <Iconify icon="mingcute:close-line" width={22} />
            </IconButton>
          </Stack>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ pt: { xs: 2, md: 2.5 } }}>
          {/* Pick the collateral (2026-12-03): one field; under it, the selected collateral as a
              compact table (title, owner, location, market value). The fee shows once a title is
              picked. */}
          <SectionCard title="Collateral" subtitle={creating ? 'Select the titles to annotate — one collateral type per request.' : undefined}>
            <MultiSelectField
              label="Collateral"
              placeholder="Select the collateral"
              options={options}
              value={selected}
              disabled={!creating}
              onChange={setSelected}
            />
            {titles.length > 0 && (
              <Stack spacing={1} sx={{ mt: 2 }}>
                <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#5A6273' }}>Selected Collateral · {titles.length}</Typography>
                <AdminTableCard compact>
                  <TableHead>
                    <TableRow sx={adminTableHeadRowSx}>
                      <TableCell sx={{ width: '26%' }}>Title / Ref. No.</TableCell>
                      <TableCell sx={{ width: '20%' }}>Owner</TableCell>
                      <TableCell>Location</TableCell>
                      <TableCell align="right" sx={{ width: 140 }}>
                        Market Value
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {titles.map((item) => (
                      <TableRow key={item.id} sx={adminTableBodyRowSx()}>
                        <TableCell>
                          <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }} noWrap title={item.refNo}>
                            {item.refNo || 'No ref. no.'}
                          </Typography>
                          <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{item.type}</Typography>
                        </TableCell>
                        <TableCell sx={{ fontSize: 13, color: '#5A6273' }}>{owner || '—'}</TableCell>
                        <TableCell>
                          <Typography sx={{ fontSize: 13, color: '#5A6273', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }} title={item.location}>
                            {item.location || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ fontSize: 13, fontWeight: 700, color: '#1C2A6E', fontVariantNumeric: 'tabular-nums' }}>
                          {item.marketValue ? peso(Number(item.marketValue) || 0) : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </AdminTableCard>
              </Stack>
            )}
          </SectionCard>

          {titles.length > 0 && (
          <>
          {/* 3 — the fee. */}
          <SectionCard
            title="Annotation Fee of Mortgage"
            subtitle="White rows are inputs; tinted rows are computed from the loan amount."
          >
            <AdminDataGrid columns={AMOUNT_COLUMN} compact>
              {/* What the fees are computed from (not part of the Total). */}
              <AdminDataGridSectionRow label="Basis" colSpan={2} />
              {computed('Loan Amount', loan)}
              <AdminDataGridComputedRow label="Type of Mortgage" columns={AMOUNT_COLUMN} values={{ amount: mortgageLabel(mortgageType) }} />
              <AdminDataGridSectionRow label="Computed" colSpan={2} />
              {computed('Entry Fee', fixed.entryFee)}
              {computed('DST', fixed.dst)}
              {computed('Notarial', fixed.notarial)}
              <AdminDataGridSectionRow label="Other Fees" colSpan={2} />
              {ANNOTATION_INPUTS.map(({ key, label }) =>
                readOnly ? (
                  computed(label, Number(inputs[key]) || 0)
                ) : (
                  <AdminDataGridInputRow
                    key={key}
                    label={label}
                    columns={AMOUNT_COLUMN}
                    values={{ amount: inputs[key] }}
                    onCommit={(_, value) => setInputs((current) => ({ ...current, [key]: value }))}
                  />
                )
              )}
              {computed('Total', annotationTotal(values), 'total')}
            </AdminDataGrid>
            <Typography sx={{ fontSize: 12, color: '#8891A6', mt: 1.5 }}>{ANNOTATION_RATES_NOTE}</Typography>
          </SectionCard>
          </>
          )}
        </Stack>
      </DialogContent>
      {/* The standard modal footer (2026-12-11, like the other modals): Cancel + the primary, fixed at
          the bottom outside the scroll. View has none — the X closes it. */}
      {!readOnly && (
        <DialogActions disableSpacing sx={{ px: 3, py: 2, gap: 1.5, bgcolor: 'common.white', borderTop: '1px solid #EEF0F5' }}>
          <Button variant="outlined" color="inherit" onClick={onClose}>
            Cancel
          </Button>
          <Tooltip title={missing}>
            <span>
              <Button
                onClick={() => onSubmit({ ...values, collateralIds: selected })}
                disabled={!!missing}
                variant="contained"
                startIcon={<Iconify icon="solar:send-square-bold-duotone" width={18} />}
                sx={{ ...primaryNavyButtonSx, px: 2.5, whiteSpace: 'nowrap' }}
              >
                {/* Editing a request still For Approval updates it in place. */}
                {mode === 'resubmit' && fee?.status === 'pending-approval' ? 'Save Changes' : 'Submit for Approval'}
              </Button>
            </span>
          </Tooltip>
        </DialogActions>
      )}
    </Dialog>
  );
}

// ----------------------------------------------------------------------
// The card: Request Annotation Fee (the modal — select the collateral, then encode) and the annotations
// made.

export function LegalAnnotationFeeCard({
  fees,
  collaterals,
  defaults,
  onCreate,
  onResubmit,
}: {
  fees: AnnotationFeeDraft[];
  /** The Application Profile's Offered Collateral. */
  collaterals: ProfileCollateral[];
  /** The borrower and the loan amount, for a new annotation. */
  defaults: { propertyOwner: string; loanAmount: string };
  onCreate: (data: EncodedAnnotation & { collateralIds: string[] }) => void;
  onResubmit: (id: string, data: EncodedAnnotation) => void;
}) {
  const [open, setOpen] = useState<{ mode: Mode; fee?: AnnotationFeeDraft } | null>(null);
  // Memoized (2026-12-11): the modal's floating-settings action depends on it — a new Map every
  // render re-registered the action, re-rendered the page, and froze it once the modal opened.
  const inAnnotation = useMemo(
    () => new Map(fees.flatMap((fee) => fee.collateralIds.map((id) => [id, fee] as const))),
    [fees]
  );
  const free = collaterals.filter((item) => !inAnnotation.has(item.id)).length;
  const rowButtonSx = { px: 1.25, py: 0.25, fontSize: 12.5, minWidth: 0 };
  const cannotAdd = !collaterals.length ? 'Add the collateral in the Application Profile first' : !free ? 'Every title is already annotated' : '';
  // The card's status (2026-12-11 — the count is back): how many of the collateral are annotated,
  // and how many fees are still unpaid. Completed once every title is annotated and every fee Paid.
  const annotated = collaterals.length - free;
  const unpaid = fees.filter((fee) => !(fee.status === 'approved' && fee.payment.paidAt)).length;
  const cardStatus: { label: string; tone: SemanticTone } = !collaterals.length || (!fees.length && !annotated)
    ? { label: 'Not Started', tone: 'neutral' }
    : !free && !unpaid
      ? { label: 'Completed', tone: 'success' }
      : { label: 'In Progress', tone: 'warning' };
  const summary = !collaterals.length
    ? 'No collateral yet'
    : [
        `${annotated} of ${collaterals.length} collateral annotated`,
        unpaid ? `${unpaid} ${unpaid === 1 ? 'fee' : 'fees'} not yet paid` : '',
      ].filter(Boolean).join(' · ');

  return (
    <Box id="legal-annotation-fee" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <AdminCardHeading
        title={
          <Stack direction="row" spacing={1} alignItems="center" component="span">
            <span>Annotation Fee</span>
            <StatusBadge tone={cardStatus.tone} label={cardStatus.label} />
          </Stack>
        }
        subtitle={summary}
        action={
          <Tooltip title={cannotAdd}>
              <span>
                <Button
                  size="small"
                  variant="contained"
                  disabled={!!cannotAdd}
                  onClick={() => setOpen({ mode: 'create' })}
                  startIcon={<Iconify icon="solar:calculator-minimalistic-bold-duotone" width={16} />}
                  sx={{ ...primaryNavyButtonSx, px: 1.75, py: 0.5, fontSize: 12.5 }}
                >
                  Request Annotation Fee
                </Button>
              </span>
            </Tooltip>
        }
      />
      <Stack spacing={2}>
        {/* The annotations made. */}
        <Stack spacing={1}>
          {fees.length ? (
            <AdminTableCard compact>
              <TableHead>
                <TableRow sx={adminTableHeadRowSx}>
                  <TableCell>Titles</TableCell>
                  <TableCell align="right" sx={{ width: 140 }}>Total</TableCell>
                  <TableCell sx={{ width: 170 }}>Status</TableCell>
                  <TableCell align="right" sx={{ width: 170 }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {fees.map((fee) => {
                  const status = annotationStatusCopy(fee);
                  return (
                    <TableRow key={fee.id} sx={adminTableBodyRowSx()}>
                      <TableCell>
                        <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }} noWrap title={fee.propertyDescription}>
                          {fee.propertyDescription || '—'}
                        </Typography>
                        <Typography sx={{ fontSize: 12, color: '#8891A6' }}>
                          {[fee.collateralType, fee.mortgageType, `${fee.collateralIds.length} ${fee.collateralIds.length === 1 ? 'title' : 'titles'}`].filter(Boolean).join(' · ')}
                        </Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ fontSize: 13, fontWeight: 700, color: '#1C2A6E', fontVariantNumeric: 'tabular-nums' }}>
                        {peso(annotationTotal(fee))}
                      </TableCell>
                      <TableCell>
                        <StatusBadge tone={status.tone} label={status.label} />
                        {fee.status === 'declined' && fee.declineReason && (
                          <Typography sx={{ fontSize: 12, color: '#5A6273', mt: 0.25 }} noWrap title={fee.declineReason}>
                            {fee.declineReason}
                          </Typography>
                        )}
                        {fee.submittedAt && fee.status !== 'declined' && (
                          <Typography sx={{ fontSize: 12, color: '#8891A6', mt: 0.25 }}>Submitted {formatAdminDate(fee.submittedAt)}</Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.75} justifyContent="flex-end">
                          <Button size="small" variant="outlined" onClick={() => setOpen({ mode: 'view', fee })} sx={{ ...outlinedNavyButtonSx, ...rowButtonSx }}>
                            View
                          </Button>
                          {/* Editable until approved (2026-12-03): Edit while For Approval / Not Submitted, Re-encode once Declined. */}
                          {fee.status === 'declined' ? (
                            <Button size="small" variant="contained" onClick={() => setOpen({ mode: 'resubmit', fee })} sx={{ ...primaryNavyButtonSx, ...rowButtonSx }}>
                              Re-encode
                            </Button>
                          ) : (
                            fee.status !== 'approved' && (
                              <Button size="small" variant="outlined" onClick={() => setOpen({ mode: 'resubmit', fee })} sx={{ ...outlinedNavyButtonSx, ...rowButtonSx }}>
                                Edit
                              </Button>
                            )
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </AdminTableCard>
          ) : (
            <AdminTableEmptyState
              compact
              icon="solar:calculator-minimalistic-bold-duotone"
              title="No annotation yet"
              description={collaterals.length ? 'Use Request Annotation Fee — select the collateral, then fill in the fee.' : 'Add the collateral in the Application Profile first.'}
            />
          )}
        </Stack>
      </Stack>

      {open && (
        <EncodeAnnotationDialog
          mode={open.mode}
          fee={open.fee}
          collaterals={collaterals}
          inAnnotation={inAnnotation}
          defaults={defaults}
          onClose={() => setOpen(null)}
          onSubmit={({ collateralIds, ...data }) => {
            if (open.mode === 'create') onCreate({ ...data, collateralIds });
            else if (open.mode === 'resubmit' && open.fee) onResubmit(open.fee.id, data);
            setOpen(null);
          }}
        />
      )}
    </Box>
  );
}
