'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';

import { useRouter } from 'src/routes/hooks';
import { paths } from 'src/routes/paths';

import { useAdmin, paymentStatus, PAYMENT_STATUS_COPY } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { fCurrency } from 'src/utils/format-number';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  StatusBadge,
  adminPageSx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  AdminTableCard,
  AdminTypePill,
  adminTableToolbarSx,
  AdminTableEmptyState,
  outlinedNavyButtonSx,
  AdminTablePrimaryCell,
  type SemanticTone,
} from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';

import type { PaymentDetails } from 'src/auth/admin-context';

import { SAMPLE_FEES } from './sample-fees';
import { annotationTotal } from './legal/annotation-fee';
import { feeNoun, feeTypeTone, feeTypeLabel, type FeeKind } from './fee-kinds';
import { SAMPLE_APPLICATIONS } from './sample-applications';
import { VerifyPaymentDialog } from './submit-payment-dialog';

// ----------------------------------------------------------------------
// A single unified queue of every *approved* fee request — CI Fee and
// Appraisal Fee alike — so an officer sees what still needs to be paid
// out without checking two different screens. See docs/210-request-payments.md.
//
// Row source: a CI Fee row exists whenever ciFeeStatus === 'approved'
// (still one flat row — CI Fee has no bundle concept). An Appraisal Fee
// row exists PER BUNDLE whose own feeApprovalStatus === 'approved' —
// since fee approval moved from one whole-application batch status down
// onto each bundle (see
// docs/superpowers/specs/2026-09-14-per-bundle-appraisal-fee-approval-design.md),
// Payment follows the same per-bundle shape: two bundles on the same
// application can each be paid independently, on their own schedule. A
// `feeNeeded !== 'yes'` bundle never gets a row (nothing to pay).
//
// Rows are never hidden once paid — sorted unpaid-first, paid rows sink
// to the bottom of the same table (an explicit design decision, not the
// "settled rows disappear" pattern some other pages use), so there's
// always a visible record of what was already paid.
//
// Clicking a row navigates to a real detail page
// (paths.admin.paymentDetail(kind, bundleId), payment-detail-view.tsx) —
// same list -> detail split every other fee flow in this app uses. An
// earlier version opened a Dialog here instead; that was replaced with a
// full page so the full CI Fee / Appraisal Fee request details render
// alongside the payment form, matching how every other approval flow in
// this app shows its request.
// ----------------------------------------------------------------------

type PaymentRow = {
  key: string;
  kind: FeeKind;
  bundleId?: string;
  /** The Annotation Fee's id. */
  feeId?: string;
  /** A sample row (2026-11-26) — not the live application; verified on this page only. */
  sampleKey?: string;
  name: string;
  email: string;
  loanNo: string;
  amount: number;
  approvedAt: string | null;
  payment: PaymentDetails;
};

const filterSelectSx = {
  height: 36,
  borderRadius: '10px',
  fontSize: 13.5,
  bgcolor: 'common.white',
  minWidth: 160,
  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#E1E4ED' },
};

export function PaymentView() {
  const router = useRouter();
  const { signUpData } = useRegistration();
  const { review, markCiFeeAsPaid, markAppraisalBundleFeeAsPaid, markAnnotationFeeAsPaid } = useAdmin();
  const annotations = review.legal.annotationFees;
  const { ciFeeStatus, ciFeeAmount, ciFeeApprovedAt, ciFeePayment } = review.creditInvestigation;
  const { reportBundles } = review.appraisal;

  // The sample rows' payments (For Verification, Paid) — verified on this page only.
  const [samplePayments, setSamplePayments] = useState<Record<string, PaymentDetails>>(() =>
    Object.fromEntries(SAMPLE_FEES.filter((fee) => fee.list === 'payment-verification').map((fee) => [`sample-${fee.sample}`, fee.payment]))
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | FeeKind>('all');
  const [verifying, setVerifying] = useState<PaymentRow | null>(null);

  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '';
  const live = signUpData ? { name: applicantName, email: signUpData.email, loanNo: getLoanNumber(signUpData.email) } : null;

  const liveRows: PaymentRow[] = live
    ? [
        ...(ciFeeStatus === 'approved'
          ? [{ key: 'ci-fee', kind: 'ci-fee' as const, ...live, amount: Number(ciFeeAmount) || 0, approvedAt: ciFeeApprovedAt, payment: ciFeePayment }]
          : []),
        ...reportBundles
          .filter((bundle) => bundle.feeNeeded === 'yes' && bundle.feeApprovalStatus === 'approved')
          .map((bundle) => ({
            key: bundle.id,
            kind: 'appraisal-fee' as const,
            bundleId: bundle.id,
            ...live,
            amount: Number(bundle.feeAmount) || 0,
            approvedAt: bundle.feeApprovedAt,
            payment: bundle.feePayment,
          })),
        // The Annotation Fees (2026-12-03) — from the Legal page, once approved; one row each.
        ...annotations
          .filter((fee) => fee.status === 'approved')
          .map((fee) => ({ key: fee.id, kind: 'annotation-fee' as const, feeId: fee.id, ...live, amount: annotationTotal(fee), approvedAt: fee.approvedAt, payment: fee.payment })),
      ]
    : [];
  const sampleRows: PaymentRow[] = SAMPLE_FEES.filter((fee) => fee.list === 'payment-verification').flatMap((fee) => {
    const person = SAMPLE_APPLICATIONS[fee.sample]?.registration.signUpData;
    if (!person) return [];
    const sampleKey = `sample-${fee.sample}`;
    return [
      {
        key: sampleKey,
        sampleKey,
        kind: fee.kind,
        name: `${person.firstName} ${person.lastName}`,
        email: person.email,
        loanNo: getLoanNumber(person.email),
        amount: Number(fee.amount) || 0,
        approvedAt: fee.approvedAt,
        payment: samplePayments[sampleKey] ?? fee.payment,
      },
    ];
  });
  // Only payments submitted from Fee Approvals (For Verification) and verified ones (Paid);
  // the live application first, then For Verification before Paid.
  const rows = [...liveRows, ...sampleRows]
    .filter((row) => paymentStatus(row.payment) !== 'for-payment')
    .sort((a, b) => Number(!!a.sampleKey) - Number(!!b.sampleKey) || Number(!!a.payment.paidAt) - Number(!!b.payment.paidAt));
  const typeLabel = (kind: PaymentRow['kind']) => feeTypeLabel(kind);
  const needle = search.trim().toLocaleLowerCase();
  const shownRows = rows
    .filter((row) => statusFilter === 'all' || paymentStatus(row.payment) === statusFilter)
    .filter((row) => typeFilter === 'all' || row.kind === typeFilter)
    .filter((row) => !needle || [row.name, row.loanNo, typeLabel(row.kind), PAYMENT_STATUS_COPY[paymentStatus(row.payment)].label, row.payment.orNumber].join(' ').toLocaleLowerCase().includes(needle));

  const verify = () => {
    if (!verifying) return;
    const { sampleKey } = verifying;
    if (sampleKey) setSamplePayments((current) => ({ ...current, [sampleKey]: { ...current[sampleKey], paidAt: new Date().toISOString() } }));
    else if (verifying.kind === 'ci-fee') markCiFeeAsPaid();
    else if (verifying.kind === 'annotation-fee' && verifying.feeId) markAnnotationFeeAsPaid(verifying.feeId);
    else if (verifying.bundleId) markAppraisalBundleFeeAsPaid(verifying.bundleId);
    setVerifying(null);
  };

  return (
    <Container disableGutters maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <VerifyPaymentDialog
        open={!!verifying}
        subtitle={verifying ? `${verifying.name} · ${feeNoun(verifying.kind)} · ${fCurrency(verifying.amount)}` : ''}
        payment={verifying?.payment ?? null}
        onClose={() => setVerifying(null)}
        onVerify={verifying && paymentStatus(verifying.payment) === 'for-verification' ? verify : undefined}
      />
      <Stack spacing={3}>
        <Box sx={{ px: 1 }}>
          <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>
            Payment Verification
          </Typography>
          <Typography sx={{ fontSize: 14, color: '#5A6273', mt: 0.5 }}>
            Credit Investigation and Appraisal fee payments submitted from Fee Approvals — verify each one against its proof.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" rowGap={1} sx={adminTableToolbarSx}>
          <TextField
            size="small"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search borrower, fee, reference no.…"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="solar:magnifer-bold-duotone" width={17} sx={{ color: '#8891A6' }} />
                </InputAdornment>
              ),
            }}
            sx={{
              flex: { xs: 1, sm: 'initial' },
              minWidth: { sm: 260 },
              '& .MuiOutlinedInput-root': { height: 36, borderRadius: '10px', fontSize: 13.5, bgcolor: 'common.white', '& fieldset': { borderColor: '#E1E4ED' } },
            }}
          />
          <Box sx={{ width: '1px', height: 20, bgcolor: '#E1E4ED', mx: 0.25, display: { xs: 'none', sm: 'block' } }} />
          <Select size="small" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} sx={filterSelectSx}>
            <MenuItem value="all">Status: All</MenuItem>
            <MenuItem value="for-verification">{PAYMENT_STATUS_COPY['for-verification'].label}</MenuItem>
            <MenuItem value="paid">{PAYMENT_STATUS_COPY.paid.label}</MenuItem>
          </Select>
          <Select size="small" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)} sx={filterSelectSx}>
            <MenuItem value="all">Type: All fees</MenuItem>
            <MenuItem value="ci-fee">Credit Investigation Fee</MenuItem>
            <MenuItem value="appraisal-fee">Appraisal Fee</MenuItem>
            <MenuItem value="annotation-fee">Annotation Fee</MenuItem>
          </Select>
        </Stack>

        {shownRows.length ? (
          <AdminTableCard>
            <TableHead>
              <TableRow sx={adminTableHeadRowSx}>
                {/* Fits the card — no horizontal scroll (no minWidth; fixed layout). */}
                <TableCell sx={{ width: '24%' }}>Borrower</TableCell>
                <TableCell sx={{ width: '17%' }}>Type</TableCell>
                {/* Reference No. takes the rest. */}
                <TableCell>Reference No.</TableCell>
                <TableCell align="right" sx={{ width: '11%' }}>Amount</TableCell>
                <TableCell sx={{ width: '11%' }}>Submitted</TableCell>
                <TableCell sx={{ width: '13%' }}>Status</TableCell>
                {/* Room for the Verify Payment button plus the cell's 16px padding each side. */}
                <TableCell align="right" sx={{ width: 184 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {shownRows.map((row) => {
                const status = paymentStatus(row.payment);
                const statusCopy = PAYMENT_STATUS_COPY[status];
                return (
                  <TableRow
                    key={row.key}
                    hover
                    // No payment page (2026-11-26): the row opens the payment modal — Verify, or just the details once Paid.
                    onClick={() => setVerifying(row)}
                    sx={adminTableBodyRowSx({ clickable: true })}
                  >
                    <TableCell>
                      <AdminTablePrimaryCell
                        seed={row.email}
                        title={row.name}
                        subtitle={row.loanNo}
                        onTitleClick={(event) => {
                          event.stopPropagation();
                          router.push(paths.admin.applicantProfile(encodeURIComponent(row.email)));
                        }}
                        onSubtitleClick={
                          row.sampleKey
                            ? undefined
                            : (event) => {
                                event.stopPropagation();
                                router.push(paths.admin.applicationProfile(encodeURIComponent(row.email)));
                              }
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <AdminTypePill label={typeLabel(row.kind)} tone={feeTypeTone(row.kind)} />
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap>
                        {row.payment.orNumber || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: '#1C2A6E', fontVariantNumeric: 'tabular-nums' }}>{fCurrency(row.amount)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
                        {row.payment.submittedAt ? new Date(row.payment.submittedAt).toLocaleDateString() : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={statusCopy.tone as SemanticTone} label={statusCopy.label} />
                    </TableCell>
                    <TableCell align="right">
                      {status === 'for-verification' ? (
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={(event) => {
                            event.stopPropagation();
                            setVerifying(row);
                          }}
                          startIcon={<Iconify icon="solar:check-circle-bold-duotone" width={16} />}
                          sx={{ ...outlinedNavyButtonSx, width: 148, px: 1.25, py: 0.25, fontSize: 12.5, whiteSpace: 'nowrap' }}
                        >
                          Verify Payment
                        </Button>
                      ) : (
                        <IconButton size="small" sx={{ color: '#8891A6' }}>
                          <Iconify icon="eva:arrow-ios-forward-fill" width={18} />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </AdminTableCard>
        ) : (
          <AdminTableEmptyState
            icon="solar:wallet-money-bold-duotone"
            title={rows.length ? 'No payments match' : 'No payments submitted for verification yet'}
            description={rows.length ? 'Try a different search or filter.' : 'Payments submitted from Fee Approvals show here.'}
          />
        )}
      </Stack>
    </Container>
  );
}
