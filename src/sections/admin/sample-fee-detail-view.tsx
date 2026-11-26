'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { paymentStatus, PAYMENT_STATUS_COPY, type PaymentDetails } from 'src/auth/admin-context';

import { fCurrency } from 'src/utils/format-number';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  adminPageSx,
  adminTypographySx,
  primaryNavyButtonSx,
  AdminTableEmptyState,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { SAMPLE_FEES } from './sample-fees';
import { FeePaymentAction } from './submit-payment-dialog';
import { SAMPLE_APPLICATIONS } from './sample-applications';

// A sample fee's page (2026-11-26) — what a sample row in Fee Approvals opens, like a live fee's
// page: the request, then Approve / Decline (For Approval) or Submit Payment (Pending Payment).
// Everything happens on this page only (page state) — a sample never touches the live
// application, and reloading starts it over.

export function SampleFeeDetailView({ sample }: { sample: number }) {
  const fee = SAMPLE_FEES.find((item) => item.sample === sample && item.list === 'fee-approvals');
  const entry = SAMPLE_APPLICATIONS[sample];
  const person = entry?.registration.signUpData;
  const [decision, setDecision] = useState<'for-approval' | 'approved' | 'declined'>(fee?.status ?? 'for-approval');
  const [payment, setPayment] = useState<PaymentDetails | null>(fee?.payment ?? null);

  const backLink = (
    <Box>
      <Button
        component={RouterLink}
        href={paths.admin.feeApprovals}
        startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={18} />}
        sx={{ color: '#5A6273', fontWeight: 600, fontSize: 13, px: 0.5 }}
      >
        Back to Fee Approvals
      </Button>
    </Box>
  );

  if (!fee || !person || !payment) {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <Stack spacing={ADMIN_CARD_STACK_SPACING}>
          {backLink}
          <AdminTableEmptyState icon="solar:wallet-money-bold-duotone" title="Request not found" description="This sample fee isn't in Fee Approvals." />
        </Stack>
      </Container>
    );
  }

  const name = `${person.firstName} ${person.lastName}`;
  const feeLabel = fee.kind === 'ci-fee' ? 'Credit Investigation Fee' : 'Appraisal Fee';
  const officer = entry.registration.application.assignedOfficer ?? '—';
  const status =
    decision === 'approved'
      ? PAYMENT_STATUS_COPY[paymentStatus(payment)]
      : decision === 'declined'
        ? { label: 'Declined', tone: 'error' as const }
        : { label: 'For Approval', tone: 'warning' as const };

  return (
    <Container maxWidth="md" sx={adminPageSx}>
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {backLink}
        <AdminApprovalHeaderCard
          icon="solar:wallet-money-bold-duotone"
          title={`${name} · Sample`}
          subtitle={`App No. ${getLoanNumber(person.email)} · ${person.email}`}
          status={status}
          chips={[
            { label: 'Type', value: feeLabel },
            { label: 'Amount', value: fCurrency(fee.amount) },
            { label: 'Requested By', value: officer },
          ]}
        />

        <Box sx={adminCardSx}>
          <Typography sx={adminTypographySx.cardTitle}>{feeLabel}</Typography>
          <Typography sx={{ ...adminTypographySx.denseSubtitle, mb: 2 }}>The fee the officer requested for this application.</Typography>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={2}
            sx={{ px: 1.75, py: 1.5, border: '1px solid #EEF0F5', borderRadius: '12px', bgcolor: '#FAFBFD' }}
          >
            <Typography sx={{ fontSize: 13.5, color: '#14172A', fontWeight: 600 }}>{fee.details}</Typography>
            <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#1C2A6E', flexShrink: 0 }}>{fCurrency(fee.amount)}</Typography>
          </Stack>

          <Box sx={{ mt: 3 }}>
            {decision === 'for-approval' && (
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                <Button
                  variant="contained"
                  onClick={() => setDecision('approved')}
                  startIcon={<Iconify icon="solar:check-circle-bold-duotone" width={18} />}
                  sx={{ ...primaryNavyButtonSx, px: 2.5 }}
                >
                  Approve {feeLabel}
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => setDecision('declined')}
                  startIcon={<Iconify icon="solar:close-circle-bold-duotone" width={18} />}
                  // Same as a live fee page's Decline.
                  sx={{ color: '#B32C22', borderColor: '#F3C4BE', borderRadius: '10px', px: 2.5, '&:hover': { borderColor: '#B32C22', bgcolor: 'rgba(179,44,34,0.04)' } }}
                >
                  Decline {feeLabel}
                </Button>
              </Stack>
            )}
            {decision === 'declined' && (
              <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>This sample request was declined.</Typography>
            )}
            {decision === 'approved' && (
              <Stack spacing={2}>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <Iconify icon="solar:check-circle-bold-duotone" width={20} sx={{ color: '#0C8A4F' }} />
                  <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>
                    Approved the {feeLabel} for {name}.
                  </Typography>
                </Stack>
                {/* Pending Payment → Submit Payment, like a live fee's page. */}
                <FeePaymentAction
                  payment={payment}
                  subtitle={`${name} · ${fee.kind === 'ci-fee' ? 'Credit Investigation fee' : 'Appraisal fee'} · ${fCurrency(fee.amount)}`}
                  onSubmit={(data) => setPayment((current) => current && { ...current, ...data, submittedAt: new Date().toISOString(), submittedBy: officer })}
                />
              </Stack>
            )}
          </Box>
        </Box>
      </Stack>
    </Container>
  );
}
