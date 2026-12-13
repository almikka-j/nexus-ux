'use client';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import Container from '@mui/material/Container';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { Iconify } from 'src/components/iconify';
import { RichTextField } from 'src/components/rich-text-field';
import {
  adminCardSx,
  adminPageSx,
  StatusBadge,
  useAdminToast,
  adminFieldSx,
  AdminCurrencyField,
  formatAdminDate,
  AdminCardHeading,
  AdminFormGroupLabel,
  AdminPreviewCard,
  AdminDecisionCard,
  AdminLabeledField,
  primaryNavyButtonSx,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { FacilityField } from '../credit-approval/credit-approval-fields';
import { useSlipSource } from './loan-availment-source';
import { ProcessingSlipReportModal } from './loan-availment-report';
import { ReturnedNotice, approvalResolved } from '../loan-processing/loan-processing-progress';
import {
  TERM_UNIT_OPTIONS,
  loanAvailmentStatus,
  loanAvailmentMissing,
  INSURANCE_TYPE_OPTIONS,
  COMPUTATION_TYPE_OPTIONS,
  type LoanAvailmentDraft,
  type LoanAvailmentTermUnit,
} from './loan-availment-state';

// ----------------------------------------------------------------------
// Loan Availment — the Processing Slip (docs/260-loan-availment.md, 2026-12-11). The business's
// screenshot gives the content; the look is the design system's: the header card (the approved loan
// as chips — values, never fields), then one form card — three fields per row, the Computation under
// its own label, Remarks as rich text — auto-saved; then, like the Call Report (2026-12-14), the report
// preview card ("View the full processing slip generated from everything above." → the report modal,
// loan-availment-report.tsx) and the Submit decision card. Once submitted the slip is locked.
// ----------------------------------------------------------------------

// Form spacing (2026-12-14): 16px between columns; 24px between rows, since each field's outlined label
// rises above its border — so rows read 16px apart, like the columns.
const grid = {
  display: 'grid',
  columnGap: 2,
  rowGap: 3,
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
};

export function LoanAvailmentDetailView() {
  const { review, hydrated, adminUser, setLoanAvailment, submitLoanAvailment, fillLoanAvailmentSample, clearLoanAvailmentSample } = useAdmin();
  const { signUpData, application } = useRegistration();
  const source = useSlipSource();
  const { showToast, toastElement } = useAdminToast();
  const [previewOpen, setPreviewOpen] = useState(false);
  const draft = review.loanAvailment;
  // Prepared By: the assigned officer, else whoever is signed in.
  const officer = application?.assignedOfficer ?? (adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : null);
  const missing = loanAvailmentMissing(draft);
  const submitted = !!draft.submittedAt;

  useRegisterPageActions(
    useMemo(
      () => [
        // Fill only while the slip is open; Remove stays after Submit (it resets the demo).
        ...(submitted
          ? []
          : [
              {
                key: 'loan-availment-sample',
                label: 'Fill with Sample Data',
                icon: 'solar:magic-stick-3-bold-duotone',
                onClick: () => fillLoanAvailmentSample({ amount: source.amount, rate: source.rate, term: source.term }, officer),
              },
            ]),
        ...(draft.sampleData
          ? [{ key: 'loan-availment-sample-clear', label: 'Remove Sample Data', icon: 'solar:eraser-bold-duotone', onClick: clearLoanAvailmentSample }]
          : []),
      ],
      [submitted, fillLoanAvailmentSample, clearLoanAvailmentSample, source.amount, source.rate, source.term, officer, draft.sampleData]
    )
  );

  const backLink = (
    <Box>
      <Button
        component={RouterLink}
        href={paths.admin.loanAvailment}
        startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={18} />}
        sx={{ color: '#5A6273', fontWeight: 600, fontSize: 13, px: 0.5 }}
      >
        Back to Loan Availment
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
            icon="solar:hand-money-bold-duotone"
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

  const set = (fields: Partial<LoanAvailmentDraft>) => setLoanAvailment(fields, officer);

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      {toastElement}
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {backLink}
        <AdminApprovalHeaderCard
          title={source.accountName || `${signUpData.firstName} ${signUpData.lastName}`}
          subtitle={`App No. ${getLoanNumber(signUpData.email)} · ${signUpData.email}`}
          status={loanAvailmentStatus(draft)}
          // The approved loan at a glance (2026-12-14): what was approved and on what terms — the
          // values the slip is prepared from.
          chips={[
            { label: 'Approved Loan Amount', value: source.creditLine },
            { label: 'Credit Type', value: source.creditType },
            { label: 'Loan Facility', value: source.loanFacility },
            { label: 'Approved Rate · Term', value: source.approvedTerms },
          ]}
        />

        {/* Returned by the checker / approver (2026-12-14): why, above the reopened form. */}
        {!submitted && <ReturnedNotice approval={draft.approval} label="Processing Slip" />}

        {/* The form while the slip is open; once submitted it is locked and reads in the preview. */}
        {!submitted && (
          <Box sx={adminCardSx}>
            <AdminCardHeading title="Processing Slip" subtitle="The amounts and the computation for the release. Saved as you type." />
            <Stack spacing={3}>
              <Box sx={{ ...grid, pt: 1 }}>
                {/* The design system's ₱ input (thousands separators, 2 decimals). */}
                <AdminLabeledField label="Face Value of PO / Invoices">
                  <AdminCurrencyField label="Face Value of PO / Invoices" value={draft.faceValue} onChange={(faceValue) => set({ faceValue })} sx={{ ...adminFieldSx, width: '100%' }} />
                </AdminLabeledField>
                <AdminLabeledField label="Loanable Amount *">
                  <AdminCurrencyField label="Loanable Amount *" value={draft.loanableAmount} onChange={(loanableAmount) => set({ loanableAmount })} sx={{ ...adminFieldSx, width: '100%' }} />
                </AdminLabeledField>
                <AdminLabeledField label="Expected Date of Release">
                  <TextField
                    fullWidth
                    type="date"
                    size="small"
                    value={draft.expectedReleaseDate}
                    onChange={(event) => set({ expectedReleaseDate: event.target.value })}
                    inputProps={{ 'aria-label': 'Expected Date of Release' }}
                    sx={adminFieldSx}
                  />
                </AdminLabeledField>
              </Box>

              <Stack spacing={2.5}>
                {/* A form group label (G19) — the pill header is for reports only. */}
                <AdminFormGroupLabel title="Computation" />
                <Box sx={grid}>
                  <FacilityField label="Type of Computation *" kind="select" options={COMPUTATION_TYPE_OPTIONS} value={draft.computationType} onChange={(computationType) => set({ computationType })} />
                  <FacilityField label="Interest Rate *" kind="percent" value={draft.interestRate} onChange={(interestRate) => set({ interestRate })} />
                  <FacilityField label="Processing Fee *" kind="percent" value={draft.processingFee} onChange={(processingFee) => set({ processingFee })} />
                  <FacilityField label="Term *" kind="text" value={draft.term} onChange={(term) => set({ term: term.replace(/[^\d]/g, '') })} />
                  <FacilityField label="Term Unit" kind="select" options={TERM_UNIT_OPTIONS} value={draft.termUnit} onChange={(termUnit) => set({ termUnit: termUnit as LoanAvailmentTermUnit })} />
                  <FacilityField label="Insurance Type *" kind="select" options={INSURANCE_TYPE_OPTIONS} value={draft.insuranceType} onChange={(insuranceType) => set({ insuranceType })} />
                </Box>
              </Stack>

              <AdminLabeledField label="Remarks *">
                <RichTextField value={draft.remarks} placeholder="Release conditions, deductions, anything the releasing team should know" onChange={(remarks) => set({ remarks })} />
              </AdminLabeledField>

            </Stack>
          </Box>
        )}

        {/* Preview & Submit (2026-12-14) — like the Call Report / Credit Approval: the report preview
            card, then the decision card. */}
        <AdminPreviewCard
          text="View the full processing slip generated from everything above."
          buttonLabel="Preview Processing Slip"
          onClick={() => setPreviewOpen(true)}
        />
        <AdminDecisionCard
          title="Submit Processing Slip"
          subtitle={
            submitted
              ? 'Submitted — the slip is locked while it is checked and approved in Report Approvals.'
              : missing
                ? `${missing} before submitting.`
                : 'Everything is in. Submit the slip; it is then locked.'
          }
          primary={
            submitted
              ? undefined
              : {
                  label: 'Submit',
                  tone: 'primary',
                  icon: 'solar:send-square-bold-duotone',
                  disabled: !!missing,
                  onClick: () => {
                    submitLoanAvailment(officer);
                    showToast('Processing Slip submitted');
                  },
                }
          }
          // Where it is in Check → Approve (2026-12-14).
          resolved={approvalResolved(draft)}
        />
      </Stack>

      <ProcessingSlipReportModal open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </Container>
  );
}
