'use client';

import { useRef, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import Container from '@mui/material/Container';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';

import { useRouter } from 'src/routes/hooks';
import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin, paymentStatus, APPRAISER_ROSTER, PAYMENT_STATUS_COPY } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { fCurrency } from 'src/utils/format-number';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  StatusBadge,
  outlinedNavyButtonSx,
  primaryNavyButtonSx,
  type SemanticTone,
  adminTypographySx,
  adminPageSx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  AdminTableCard,
  AdminTypePill,
  AdminTablePrimaryCell,
  AdminTableEmptyState,
  adminTableToolbarSx,
  AdminNotice,
  formatAdminDate,
} from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';
import { getAppraisalNumber } from 'src/utils/get-appraisal-number';

import { APPRAISAL_DOC_META } from './requirement-checklist-docs';
import { SAMPLE_APPLICATION } from './sample-application';
import { SAMPLE_APPLICATIONS } from './sample-applications';
import { SAMPLE_FEES } from './sample-fees';
import { annotationTotal, type AnnotationEdit } from './legal/annotation-fee';
import { feeNoun, feeTypeTone, feeTypeLabel, type FeeKind } from './fee-kinds';
import { ReviewFeeDialog } from './review-fee-dialog';
import { SubmitPaymentDialog, type SubmittedPayment } from './submit-payment-dialog';

import type { CiFeeStatus, PaymentDetails, FeeApprovalStatus } from 'src/auth/admin-context';
import { createEmptyPaymentDetails } from 'src/auth/admin-context';

// ----------------------------------------------------------------------
// Merged "Fee Approvals" list — replaces the two former separate list
// pages ci-fee-approval-view.tsx and appraisal-fee-approval-view.tsx
// (both deleted), which each already carried the page title "Fee
// Approvals" on their own. One nav entry ("Fee Approvals," replacing the
// old "Credit Investigation - Fee Approval" / "Appraisal - Fee Approval"
// pair — see config-nav-admin.tsx).
//
// CI Fee is still one flat row (no bundle concept) — its row renders
// UNCONDITIONALLY whenever a live application exists (`hasApplication`),
// same convention application-list-view.tsx uses.
//
// Appraisal Fee is now ONE ROW PER BUNDLE (per appraiser assignment), not
// one combined row — fee approval moved from a single whole-application
// batch status down onto each AppraisalReportBundle itself, so two
// bundles on the same application can be at different approval states
// and are approved/declined independently. See
// docs/170-request-appraiser.md (Appraisal Fee → Data model)
// and docs/155-request-fee-approvals.md. A bundle only gets a row once
// its own fee has actually been proposed and submitted
// (`feeNeeded === 'yes' && feeApprovalStatus !== 'not-submitted'`) — a
// bundle with no fee, or whose fee hasn't been submitted yet, has
// nothing to approve.
//
// Both former screens' auto-seed-on-hydrate effects are preserved in
// spirit (not merged into one generic effect — the two seeding rules are
// genuinely different: CI Fee has no bundle concept, Appraisal Fee
// does), just running together in this one component instead of two.
// `loadSample` only needs to fire once if `!hasApplication` — guarded by
// the same `didSeedApplication` ref both former effects used individually.
//
// Since there's no real multi-application backend in this prototype,
// this list only ever has at most one CI Fee row and a small handful of
// Appraisal Fee rows (one per bundle actually assigned) — same
// "one live application" ceiling every other list page here has.
//
// See docs/155-request-fee-approvals.md.
// ----------------------------------------------------------------------

const CI_FEE_ROW_STATUS_COPY: Record<CiFeeStatus, { label: string; tone: SemanticTone }> = {
  'not-requested': { label: 'Not Requested', tone: 'neutral' },
  'pending-approval': { label: 'For Approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  'not-applicable': { label: 'Not Applicable', tone: 'info' },
};

const APPRAISAL_FEE_ROW_STATUS_COPY: Record<FeeApprovalStatus, { label: string; tone: SemanticTone }> = {
  'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
  'pending-approval': { label: 'For Approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  declined: { label: 'Declined', tone: 'error' },
};

// Sample fee rows (2026-11-26) — the Application List's sample applicants: one For Approval, one
// Pending Payment — a sample row opens its own fee page (sample-fee-detail-view.tsx). The
// For Verification / Paid samples are in Payment Verification (sample-fees.ts).
export function FeeApprovalsView() {
  const router = useRouter();
  const { signUpData, application, hydrated, loadSample } = useRegistration();
  const {
    review,
    setCreditInvestigation,
    createAppraisalReportBundle,
    submitAppraisalBundleFeeForApproval,
    setCiFeePayment,
    setAppraisalBundleFeePayment,
    approveAppraisalBundleFee,
    declineAppraisalBundleFee,
    approveAnnotationFee,
    declineAnnotationFee,
    setAnnotationFeePayment,
  } = useAdmin();
  // The row's buttons (2026-11-26): For Approval → Review (Approve / Decline modal); Pending
  // Payment → Submit Payment (the Submit payment modal). Sample rows act in page state.
  const [sampleState, setSampleState] = useState<Record<string, { decision: 'for-approval' | 'approved' | 'declined'; payment: PaymentDetails }>>(() =>
    Object.fromEntries(
      SAMPLE_FEES.filter((fee) => fee.list === 'fee-approvals').map((fee) => [`sample-${fee.sample}`, { decision: fee.status, payment: fee.payment }])
    )
  );
  type RowTarget = {
    kind: FeeKind;
    bundleId?: string;
    feeId?: string;
    /** The Annotation Fee revision the approver is looking at (the conflict guard, 2026-12-03). */
    revision?: number;
    sampleKey?: string;
    subtitle: string;
    details: [string, React.ReactNode][];
  };
  const [reviewing, setReviewing] = useState<RowTarget | null>(null);
  // Set when the request changed while it was open (edited on the Legal page): the dialog then shows
  // the latest version with a notice, and the approver decides again.
  const [conflict, setConflict] = useState(false);
  // An Annotation Fee edited since the dialog opened — reload it in the dialog instead of acting on it.
  const staleAnnotation = (target: RowTarget) => {
    if (target.kind !== 'annotation-fee' || !target.feeId) return false;
    const fresh = review.legal.annotationFees.find((fee) => fee.id === target.feeId);
    if (fresh && fresh.status === 'pending-approval' && fresh.revision === target.revision) return false;
    const row = fresh && fresh.status === 'pending-approval' ? rows.find((item) => item.feeId === fresh.id) : undefined;
    setConflict(true);
    if (row) setReviewing(targetFor(row));
    else setReviewing(null);
    return true;
  };
  const [paying, setPaying] = useState<RowTarget | null>(null);
  const approve = () => {
    if (!reviewing || staleAnnotation(reviewing)) return;
    const { sampleKey } = reviewing;
    if (sampleKey) setSampleState((current) => ({ ...current, [sampleKey]: { ...current[sampleKey], decision: 'approved' } }));
    else if (reviewing.kind === 'ci-fee') setCreditInvestigation({ ciFeeStatus: 'approved', ciFeeApprovedAt: new Date().toISOString() });
    else if (reviewing.kind === 'annotation-fee' && reviewing.feeId) approveAnnotationFee(reviewing.feeId, reviewing.revision);
    else if (reviewing.bundleId) approveAppraisalBundleFee(reviewing.bundleId);
    setReviewing(null);
    setConflict(false);
  };
  const decline = (reason: string) => {
    if (!reviewing || staleAnnotation(reviewing)) return;
    const { sampleKey } = reviewing;
    if (sampleKey) setSampleState((current) => ({ ...current, [sampleKey]: { ...current[sampleKey], decision: 'declined' } }));
    // Declined — back to the Legal page to fix and resubmit.
    else if (reviewing.kind === 'annotation-fee' && reviewing.feeId) declineAnnotationFee(reviewing.feeId, reason, reviewing.revision);
    // Same as the CI Fee page's decline: a fresh request is re-seeded (the prototype always has one).
    else if (reviewing.kind === 'ci-fee')
      setCreditInvestigation({
        ciFeeStatus: 'pending-approval',
        ciFeeAmount: '3500',
        ciFeeAmountDescription: 'Field verification + report preparation fee',
        ciFeeRemarks: '',
        ciFeeDeclineReason: reason,
        ciFeeSubmittedAt: new Date().toISOString(),
        ciFeeApprovedAt: null,
        ciFeePayment: createEmptyPaymentDetails(),
      });
    else if (reviewing.bundleId) declineAppraisalBundleFee(reviewing.bundleId, reason);
    setReviewing(null);
    setConflict(false);
  };
  const submitPayment = (payment: SubmittedPayment) => {
    if (!paying) return;
    const data = { ...payment, submittedAt: new Date().toISOString(), submittedBy: application.assignedOfficer ?? null };
    const { sampleKey } = paying;
    if (sampleKey) setSampleState((current) => ({ ...current, [sampleKey]: { ...current[sampleKey], payment: { ...current[sampleKey].payment, ...data } } }));
    else if (paying.kind === 'ci-fee') setCiFeePayment(data);
    else if (paying.kind === 'annotation-fee' && paying.feeId) setAnnotationFeePayment(paying.feeId, data);
    else if (paying.bundleId) setAppraisalBundleFeePayment(paying.bundleId, data);
    setPaying(null);
  };
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | FeeKind>('all');
  const { ciFeeStatus, ciFeeAmount, ciFeeAmountDescription } = review.creditInvestigation;
  const annotations = review.legal.annotationFees;
  const { appraisalGroups } = review.requirementChecklist;
  const { reportBundles } = review.appraisal;

  const hasApplication = !!signUpData && !!application.personalInfo;

  // CI Fee's auto-seed rule, unchanged from ci-fee-approval-view.tsx: load
  // the sample application once if there's no live application yet; then,
  // whenever ciFeeStatus is 'not-requested' or 'not-applicable', re-seed a
  // fresh 'pending-approval' request. Deliberately excludes 'approved' —
  // that's a real terminal decision.
  const didSeedApplication = useRef(false);
  useEffect(() => {
    if (!hydrated) return;
    if (!hasApplication) {
      if (didSeedApplication.current) return;
      didSeedApplication.current = true;
      loadSample(SAMPLE_APPLICATION);
      return;
    }
    if (ciFeeStatus === 'not-requested' || ciFeeStatus === 'not-applicable') {
      setCreditInvestigation({
        ciFeeStatus: 'pending-approval',
        ciFeeAmount: '3500',
        ciFeeAmountDescription: 'Field verification + report preparation fee',
        ciFeeDeclineReason: '',
        ciFeeSubmittedAt: new Date().toISOString(),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, hasApplication, ciFeeStatus]);

  // Appraisal Fee's auto-seed rule: seed one sample bundle with a fee
  // decision, then submit that bundle's own fee for approval — so this
  // list always has at least one genuinely reviewable Appraisal Fee row
  // on a fresh session. Unlike the old batch-level version, this never
  // needs to loop over every bundle re-submitting them — each bundle
  // submits independently, once, the first time it has a fee decision
  // and hasn't been submitted yet.
  const hasBundleNeedingSubmit = reportBundles.some(
    (bundle) => bundle.feeNeeded === 'yes' && bundle.feeApprovalStatus === 'not-submitted'
  );
  useEffect(() => {
    if (!hydrated) return;
    if (!hasApplication) return;
    if (reportBundles.length === 0) {
      const eligibleGroups = appraisalGroups.filter(
        (group) =>
          group.reportId === null &&
          APPRAISAL_DOC_META.every((meta) => group.documents.find((doc) => doc.key === meta.key)?.status === 'verified')
      );
      // One bundle per collateral kind — a bundle can only ever cover ONE
      // kind (Real Estate, Chattel, or Machineries), same rule the
      // Collateral table's own "Assign Appraiser" modal enforces. Lumping
      // every eligible group together regardless of kind would create a
      // single bundle spanning multiple kinds, which nothing downstream
      // (report forms, previews) is built to handle.
      (['real-estate', 'chattel', 'machineries'] as const).forEach((kind) => {
        const groupIds = eligibleGroups.filter((group) => group.collateralType === kind).map((group) => group.id);
        if (groupIds.length > 0) {
          createAppraisalReportBundle(groupIds, 'inhouse', APPRAISER_ROSTER[0], null, {
            feeNeeded: 'yes',
            feeAmount: '5000',
            feeDescription: 'Site visit + valuation fee',
            feeRemarks: '',
          });
        }
      });
      return;
    }
    const bundleNeedingSubmit = reportBundles.find(
      (bundle) => bundle.feeNeeded === 'yes' && bundle.feeApprovalStatus === 'not-submitted'
    );
    if (bundleNeedingSubmit) {
      submitAppraisalBundleFeeForApproval(bundleNeedingSubmit.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, hasApplication, reportBundles.length, hasBundleNeedingSubmit]);

  const applicantName = signUpData ? `${signUpData.firstName} ${signUpData.lastName}` : '';
  const appNo = signUpData ? getLoanNumber(signUpData.email) : '';

  // For Approval → Approve / Decline → once approved the row follows the payment (2026-11-26):
  // Pending Payment (Submit Payment) → For Verification (Verify Payment) → Paid.
  const rowStatus = (approved: boolean, payment: PaymentDetails, fallback: { label: string; tone: SemanticTone }) => {
    if (!approved) return fallback;
    const status = paymentStatus(payment);
    return PAYMENT_STATUS_COPY[status];
  };

  // Same "Requested By" source payment-detail-view.tsx already uses
  // (`application.assignedOfficer`) — the officer who owns this
  // application, not a separate per-fee-request field (neither
  // CreditInvestigation nor Appraisal track who submitted the request).
  const requestedByDisplay = application.assignedOfficer ?? '—';

  // One list of rows (2026-11-26) — the CI Fee row, then one per Appraisal Fee bundle that
  // has been submitted (feeNeeded 'yes', past 'not-submitted') — so the search and the
  // filters work over both alike.
  type FeeRow = {
    key: string;
    name: string;
    email: string;
    loanNo: string;
    officer: string;
    /** A sample row (not the live application). */
    sampleKey?: string;
    kind: FeeKind;
    bundleId?: string;
    /** The Annotation Fee's id, its revision and its last edit while For Approval. */
    feeId?: string;
    revision?: number;
    edited?: AnnotationEdit | null;
    details: string;
    amount: string;
    approved: boolean;
    payment: PaymentDetails;
    status: { label: string; tone: SemanticTone };
  };
  const rows: FeeRow[] = [
    {
      key: 'ci-fee',
      name: applicantName,
      email: signUpData?.email ?? '',
      loanNo: appNo,
      officer: requestedByDisplay,
      kind: 'ci-fee',
      details: ciFeeAmountDescription || '—',
      amount: ciFeeAmount,
      approved: ciFeeStatus === 'approved',
      payment: review.creditInvestigation.ciFeePayment,
      status: rowStatus(ciFeeStatus === 'approved', review.creditInvestigation.ciFeePayment, CI_FEE_ROW_STATUS_COPY[ciFeeStatus]),
    },
    ...reportBundles
      .filter((bundle) => bundle.feeNeeded === 'yes' && bundle.feeApprovalStatus !== 'not-submitted')
      .map((bundle) => {
        const count = bundle.tctGroupIds.length;
        return {
          key: bundle.id,
          name: applicantName,
          email: signUpData?.email ?? '',
          loanNo: appNo,
          officer: requestedByDisplay,
          kind: 'appraisal-fee' as const,
          bundleId: bundle.id,
          details: `${getAppraisalNumber(bundle.tctGroupIds)} · ${count} ${count === 1 ? 'property' : 'properties'} · ${bundle.appraiserName ?? 'No appraiser assigned'}`,
          amount: bundle.feeAmount,
          approved: bundle.feeApprovalStatus === 'approved',
          payment: bundle.feePayment,
          status: rowStatus(bundle.feeApprovalStatus === 'approved', bundle.feePayment, APPRAISAL_FEE_ROW_STATUS_COPY[bundle.feeApprovalStatus]),
        };
      }),
    // The Annotation Fees (2026-12-03) — one row per annotation, from the Legal page once
    // submitted (not while declined).
    ...annotations
      .filter((fee) => fee.status === 'pending-approval' || fee.status === 'approved')
      .map((fee) => ({
        key: fee.id,
        name: applicantName,
        email: signUpData?.email ?? '',
        loanNo: appNo,
        officer: requestedByDisplay,
        kind: 'annotation-fee' as const,
        feeId: fee.id,
        revision: fee.revision,
        edited: fee.status === 'pending-approval' ? fee.lastEdit : null,
        details: `${fee.collateralType || fee.mortgageType} · ${fee.propertyDescription || '—'}`,
        amount: String(annotationTotal(fee)),
        approved: fee.status === 'approved',
        payment: fee.payment,
        status: rowStatus(fee.status === 'approved', fee.payment, { label: 'For Approval', tone: 'warning' }),
      })),
    ...SAMPLE_FEES.filter((fee) => fee.list === 'fee-approvals').flatMap((fee): FeeRow[] => {
      const entry = SAMPLE_APPLICATIONS[fee.sample];
      const person = entry?.registration.signUpData;
      if (!person) return [];
      const sampleKey = `sample-${fee.sample}`;
      const state = sampleState[`sample-${fee.sample}`];
      const payment = state?.payment ?? fee.payment;
      const approved = (state?.decision ?? fee.status) === 'approved';
      if (state?.decision === 'declined') return [];
      return [
        {
          key: sampleKey,
          sampleKey,
          name: `${person.firstName} ${person.lastName}`,
          email: person.email,
          loanNo: getLoanNumber(person.email),
          officer: entry.registration.application.assignedOfficer ?? '—',
          kind: fee.kind,
          details: fee.details,
          amount: fee.amount,
          approved,
          payment,
          status: approved ? PAYMENT_STATUS_COPY[paymentStatus(payment)] : { label: 'For Approval', tone: 'warning' },
        },
      ];
    }),
  ];
  const typeLabel = (kind: FeeRow['kind']) => feeTypeLabel(kind);
  // The table filter bar (like the Application List's): search, Status, Type.
  const statusOptions = ['For Approval', PAYMENT_STATUS_COPY['for-payment'].label];
  const needle = search.trim().toLocaleLowerCase();
  // Fee Approvals holds only For Approval and Pending Payment (2026-11-26) — once its payment is
  // submitted a fee moves to Payment Verification (For Verification → Paid).
  const actionable = (row: FeeRow) => (row.approved ? paymentStatus(row.payment) === 'for-payment' : row.status.label === 'For Approval');
  // One row for the live application (2026-11-26): its first fee waiting on an action (CI Fee,
  // then the Appraisal Fee bundles); the next one shows once that one moves on. Samples keep theirs.
  // Annotation Fees are their own rows (2026-12-03) — prepared at Legal, apart from the earlier fees.
  const firstLive = rows.find((row) => !row.sampleKey && row.kind !== 'annotation-fee' && actionable(row));
  const shownRows = rows
    .filter((row) => actionable(row) && (row.sampleKey || row === firstLive || row.kind === 'annotation-fee'))
    .filter((row) => statusFilter === 'all' || row.status.label === statusFilter)
    .filter((row) => typeFilter === 'all' || row.kind === typeFilter)
    .filter((row) => !needle || [row.name, row.loanNo, typeLabel(row.kind), row.details, row.officer, row.status.label].join(' ').toLocaleLowerCase().includes(needle));
  // The row and its button open the modal (2026-11-26 — no fee page): Review (For Approval) or
  // Submit Payment (Pending Payment).
  const pendingPayment = (row: FeeRow) => row.approved && paymentStatus(row.payment) === 'for-payment';
  function targetFor(row: FeeRow): RowTarget {
    return {
      kind: row.kind,
      bundleId: row.bundleId,
      feeId: row.feeId,
      revision: row.revision,
      sampleKey: row.sampleKey,
      subtitle: `${row.name} · ${feeNoun(row.kind)} · ${fCurrency(row.amount)}`,
      details: [
        ['Type', typeLabel(row.kind)],
        ['Details', row.details],
        ['Amount', fCurrency(row.amount)],
        ['Requested by', row.officer],
        // Edited while For Approval (2026-12-03): when, and what changed (from → to).
        ...(row.edited
          ? ([
              [
                'Edited',
                <Box key="edited">
                  <Box component="span" sx={{ color: '#B36A05' }}>
                    {formatAdminDate(row.edited.at, { time: true })}
                  </Box>
                  {row.edited.changes.map((change) => (
                    <Box key={change.label} sx={{ fontWeight: 500, color: '#5A6273', mt: 0.25 }}>
                      {change.label}: {change.from} → <Box component="span" sx={{ fontWeight: 700, color: '#14172A' }}>{change.to}</Box>
                    </Box>
                  ))}
                </Box>,
              ],
            ] as [string, React.ReactNode][])
          : []),
      ],
    };
  }
  // An edit that lands while the dialog is open (another tab's save syncs in) shows at once.
  const annotationFees = review.legal.annotationFees;
  useEffect(() => {
    if (!reviewing || reviewing.kind !== 'annotation-fee' || !reviewing.feeId) return;
    const fresh = annotationFees.find((fee) => fee.id === reviewing.feeId);
    if (!fresh || fresh.revision !== reviewing.revision || fresh.status !== 'pending-approval') staleAnnotation(reviewing);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the fees change
  }, [annotationFees]);
  const openRow = (row: FeeRow) => {
    const target = targetFor(row);
    setConflict(false);
    if (pendingPayment(row)) setPaying(target);
    else setReviewing(target);
  };
  const filterSelectSx = {
    height: 36,
    borderRadius: '10px',
    fontSize: 13.5,
    bgcolor: 'common.white',
    minWidth: 160,
    '& .MuiOutlinedInput-notchedOutline': { borderColor: '#E1E4ED' },
  };

  return (
    <Container disableGutters maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <ReviewFeeDialog
        open={!!reviewing}
        subtitle={reviewing?.subtitle ?? ''}
        details={reviewing?.details ?? []}
        notice={
          conflict ? (
            <AdminNotice tone="warning" title="This request was edited while you were reviewing it">
              Nothing was approved or declined. Check the updated amounts below, then decide again.
            </AdminNotice>
          ) : undefined
        }
        onClose={() => {
          setReviewing(null);
          setConflict(false);
        }}
        onApprove={approve}
        onDecline={decline}
      />
      <SubmitPaymentDialog open={!!paying} subtitle={paying?.subtitle ?? ''} onClose={() => setPaying(null)} onSubmit={submitPayment} />
      <Stack spacing={3}>
        <Box sx={{ px: 1 }}>
          <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>
            Fee Approvals
          </Typography>
          <Typography sx={{ fontSize: 14, color: '#5A6273', mt: 0.5 }}>
            Credit Investigation, Appraisal and Annotation fee requests — approve them, then submit each one&apos;s payment for verification.
          </Typography>
        </Box>

        {!signUpData ? (
          <Box sx={{ ...adminCardSx, p: { xs: 4, md: 6 }, textAlign: 'center' }}>
            <Iconify icon="solar:wallet-money-bold-duotone" width={48} sx={{ color: '#C7CCDA', mb: 2 }} />
            <Typography sx={adminTypographySx.cardTitle}>
              Nothing waiting on you yet
            </Typography>
            <Typography sx={{ fontSize: 14, color: '#8891A6', mb: 2.5 }}>
              There’s no live application in this session yet. Start one from the Application List.
            </Typography>
            <Button
              component={RouterLink}
              href={paths.admin.accountSolicitation}
              variant="outlined"
              sx={{ ...outlinedNavyButtonSx, px: 2.5 }}
            >
              Go to Application List
            </Button>
          </Box>
        ) : (
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" rowGap={1} sx={adminTableToolbarSx}>
              <TextField
                size="small"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search borrower, fee, officer…"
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
                {statusOptions.map((label) => (
                  <MenuItem key={label} value={label}>
                    {label}
                  </MenuItem>
                ))}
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
                    {/* Fits the card — no horizontal scroll (no minWidth; fixed layout), long text ends in an ellipsis. */}
                    <TableCell sx={{ width: '22%' }}>Borrower</TableCell>
                    <TableCell sx={{ width: '15%' }}>Type</TableCell>
                    {/* Details takes the rest. */}
                    <TableCell>Details</TableCell>
                    <TableCell sx={{ width: '12%' }}>Requested By</TableCell>
                    <TableCell align="right" sx={{ width: '10%' }}>Amount</TableCell>
                    <TableCell sx={{ width: '13%' }}>Status</TableCell>
                    {/* Room for the widest button (Submit Proof of Payment) plus the cell's 16px padding each side. */}
                    <TableCell align="right" sx={{ width: 224 }} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {shownRows.map((row) => (
                    <TableRow
                      key={row.key}
                      hover
                      // No fee page (2026-11-26): the row opens the same modal as its button.
                      onClick={() => openRow(row)}
                      sx={adminTableBodyRowSx({ clickable: true })}
                    >
                      <TableCell>
                        {/* Like the Application List: the name opens the Applicant Profile, the loan number the Application Profile. */}
                        <AdminTablePrimaryCell
                          seed={row.email}
                          title={row.name}
                          subtitle={row.loanNo}
                          onTitleClick={(event) => {
                            event.stopPropagation();
                            router.push(paths.admin.applicantProfile(encodeURIComponent(row.email)));
                          }}
                          // The loan number opens the Application Profile — the live application's only.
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
                        <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={row.details}>
                          {row.details}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography sx={{ fontSize: 13.5, color: '#5A6273' }} noWrap title={row.officer}>
                          {row.officer}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: '#1C2A6E', fontVariantNumeric: 'tabular-nums' }}>{fCurrency(row.amount)}</Typography>
                      </TableCell>
                      <TableCell>
                        <StatusBadge tone={row.status.tone} label={row.status.label} />
                        {/* Edited while For Approval (2026-12-03) — the approver sees it changed. */}
                        {row.edited && (
                          <Typography sx={{ fontSize: 12, color: '#B36A05', mt: 0.25, whiteSpace: 'nowrap' }} title={row.edited.changes.map((change) => `${change.label}: ${change.from} → ${change.to}`).join('\n')}>
                            Edited {formatAdminDate(row.edited.at, { time: true })}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        {/* The row's button (2026-11-26): Review (For Approval) or Submit Proof of Payment (Pending Payment; was "Submit Payment", then "Payment Verification"; 2026-12-03). */}
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={(event) => {
                            event.stopPropagation();
                            openRow(row);
                          }}
                          startIcon={<Iconify icon={pendingPayment(row) ? 'solar:wallet-money-bold-duotone' : 'solar:checklist-minimalistic-bold-duotone'} width={15} />}
                          // Both row buttons alike — outlined navy, small, the same width (as the Report List's Present).
                          sx={{ ...outlinedNavyButtonSx, width: 192, px: 1.25, py: 0.25, fontSize: 12.5, whiteSpace: 'nowrap' }}
                        >
                          {pendingPayment(row) ? 'Submit Proof of Payment' : 'Review'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </AdminTableCard>
            ) : (
              <AdminTableEmptyState icon="solar:magnifer-bold-duotone" title="No fee requests match" description="Try a different search or filter." />
            )}
          </Stack>
        )}
      </Stack>
    </Container>
  );
}
