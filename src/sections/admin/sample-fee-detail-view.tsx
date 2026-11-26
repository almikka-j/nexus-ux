'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { paymentStatus, PAYMENT_STATUS_COPY, type PaymentDetails } from 'src/auth/admin-context';

import { fCurrency } from 'src/utils/format-number';
import { getLoanNumber } from 'src/utils/get-loan-number';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  StatusBadge,
  adminCardSx,
  adminPageSx,
  adminTypographySx,
  primaryNavyButtonSx,
  AdminTableEmptyState,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { SAMPLE_FEES } from './sample-fees';
import { FeePaymentAction } from './submit-payment-dialog';
import { SAMPLE_APPLICATIONS } from './sample-applications';

// A sample fee's page (2026-11-26) — what a sample row in Fee Approvals opens, laid out like
// the live approval pages (ci-fee-approval-bundle-view / appraisal-fee-approval-bundle-view):
// the header card (icon tile, applicant, App No. · email, status, fact strip), then the
// "{Fee} Details" card (the line item, the total) with Approve / Decline (For Approval) or
// Submit Payment (Pending Payment) at its foot. Everything happens on this page only (page
// state) — a sample never touches the live application, and reloading starts it over.

// Same label-over-value chip as the live approval pages' FactChip.
function FactChip({ label, value }: { label: string; value?: string }) {
  return (
    <Stack spacing={0.35} sx={{ px: 1.75, py: 1, minWidth: 0, flex: '1 1 128px' }}>
      <Typography
        sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#9AA2B4', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
        title={label}
      >
        {label}
      </Typography>
      <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={value}>
        {value || '—'}
      </Typography>
    </Stack>
  );
}

const SAMPLE_BADGE_SX = {
  px: 0.75,
  py: 0.1,
  borderRadius: '5px',
  bgcolor: '#F5F6FA',
  color: '#8891A6',
  fontSize: 9.5,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
} as const;

export function SampleFeeDetailView({ sample }: { sample: number }) {
  const fee = SAMPLE_FEES.find((item) => item.sample === sample && item.list === 'fee-approvals');
  const entry = SAMPLE_APPLICATIONS[sample];
  const person = entry?.registration.signUpData;
  const [decision, setDecision] = useState<'for-approval' | 'approved' | 'declined'>(fee?.status ?? 'for-approval');
  const [payment, setPayment] = useState<PaymentDetails | null>(fee?.payment ?? null);
  // Approve / Decline open their dialogs, like a live fee page (2026-11-26).
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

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
  const isCi = fee.kind === 'ci-fee';
  const feeLabel = isCi ? 'Credit Investigation Fee' : 'Appraisal Fee';
  const officer = entry.registration.application.assignedOfficer ?? '—';
  const status =
    decision === 'approved'
      ? PAYMENT_STATUS_COPY[paymentStatus(payment)]
      : decision === 'declined'
        ? { label: 'Declined', tone: 'error' as const }
        : { label: 'For Approval', tone: 'warning' as const };
  const tcts = fee.tctNumbers ?? [];

  return (
    <Container maxWidth="md" sx={adminPageSx}>
      <Stack spacing={3}>
        {backLink}

        {/* The header card — as on the live approval pages. */}
        <Box sx={{ ...adminCardSx, p: { xs: 2.5, md: 3 } }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" spacing={1}>
            <Stack direction="row" spacing={1.75} alignItems="center">
              <Box sx={{ width: 42, height: 42, flexShrink: 0, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#EEF1FE' }}>
                <Iconify icon="solar:wallet-money-bold-duotone" width={20} sx={{ color: '#1C2A6E' }} />
              </Box>
              <Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography sx={adminTypographySx.cardTitle}>{name}</Typography>
                  <Box component="span" sx={SAMPLE_BADGE_SX}>
                    Sample
                  </Box>
                </Stack>
                <Typography sx={adminTypographySx.denseSubtitle}>
                  App No. {getLoanNumber(person.email)} · {person.email}
                </Typography>
              </Box>
            </Stack>
            <StatusBadge tone={status.tone} label={status.label} />
          </Stack>

          <Stack
            direction="row"
            flexWrap="wrap"
            sx={{
              mt: 2.5,
              border: '1px solid #EEF0F5',
              borderRadius: '12px',
              bgcolor: '#FAFBFD',
              '& > div:not(:last-of-type)': { borderRight: { xs: 'none', sm: '1px solid #EEF0F5' } },
            }}
          >
            {isCi ? (
              <>
                <FactChip label="Description" value={fee.description} />
                <FactChip label="Credit Investigation Fee Amount" value={fCurrency(fee.amount)} />
              </>
            ) : (
              <>
                <FactChip label="Properties" value={String(tcts.length)} />
                <FactChip label="Appraisal Fee" value={fCurrency(fee.amount)} />
                <FactChip label="Requested On" value={new Date(fee.requestedAt).toLocaleDateString()} />
              </>
            )}
          </Stack>
        </Box>

        {/* "{Fee} Details" — the line item and the total, then the decision / payment. */}
        <Box sx={{ ...adminCardSx }}>
          <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A', mb: 2.5 }}>{feeLabel} Details</Typography>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            justifyContent="space-between"
            spacing={1.5}
            sx={{ p: 1.75, borderRadius: '10px', border: '1px solid #EEF0F5', bgcolor: '#F9FAFC' }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>{isCi ? name : tcts.join(', ')}</Typography>
              {!isCi && <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#1C2A6E', mt: 0.5 }}>{fee.appraiserName ?? 'No appraiser assigned'}</Typography>}
              <Typography sx={{ fontSize: 12, color: '#8891A6', mt: 0.5 }}>{fee.description}</Typography>
            </Box>
            <Typography sx={{ fontSize: 14, fontWeight: 800, color: '#1C2A6E', flexShrink: 0 }}>{fCurrency(fee.amount)}</Typography>
          </Stack>

          <Divider sx={{ my: 1.5, borderColor: '#EEF0F5' }} />
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 0.5, py: 0.75 }}>
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#5A6273' }}>Total {feeLabel}</Typography>
            <Typography sx={{ fontSize: 18, fontWeight: 800, color: '#1C2A6E' }}>{fCurrency(fee.amount)}</Typography>
          </Stack>

          {decision === 'for-approval' && (
            <Stack spacing={1.25} sx={{ mt: 3 }}>
              <Typography sx={{ fontSize: 12.5, color: '#5A6273' }}>
                This request is waiting on your decision. Requested by {officer} on {new Date(fee.requestedAt).toLocaleDateString()}.
              </Typography>
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ mt: 0.75 }}>
                <Button
                  variant="contained"
                  onClick={() => setConfirmOpen(true)}
                  startIcon={<Iconify icon="solar:check-circle-bold-duotone" width={18} />}
                  sx={{ ...primaryNavyButtonSx, px: 2.5 }}
                >
                  Approve {feeLabel}
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => setDeclineOpen(true)}
                  startIcon={<Iconify icon="solar:close-circle-bold-duotone" width={18} />}
                  // Same as a live fee page's Decline.
                  sx={{ color: '#B32C22', borderColor: '#F3C4BE', borderRadius: '10px', px: 2.5, '&:hover': { borderColor: '#B32C22', bgcolor: 'rgba(179,44,34,0.04)' } }}
                >
                  Decline {feeLabel}
                </Button>
              </Stack>
            </Stack>
          )}
          {decision === 'declined' && (
            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mt: 3 }}>
              <Iconify icon="solar:info-circle-bold-duotone" width={20} sx={{ color: '#8891A6' }} />
              <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>
                This sample request was declined{declineReason.trim() ? ` — ${declineReason.trim()}` : ''}.
              </Typography>
            </Stack>
          )}
          {decision === 'approved' && (
            <>
              <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mt: 3 }}>
                <Iconify icon="solar:check-circle-bold-duotone" width={20} sx={{ color: '#0C8A4F' }} />
                <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>
                  Approved the {feeLabel} for {name}.
                </Typography>
              </Stack>
              {/* Pending Payment → Submit Payment, like a live fee's page. */}
              <Box sx={{ mt: 2 }}>
                <FeePaymentAction
                  payment={payment}
                  subtitle={`${name} · ${isCi ? 'Credit Investigation fee' : 'Appraisal fee'} · ${fCurrency(fee.amount)}`}
                  onSubmit={(data) => setPayment((current) => current && { ...current, ...data, submittedAt: new Date().toISOString(), submittedBy: officer })}
                />
              </Box>
            </>
          )}
        </Box>
      </Stack>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={`Approve ${feeLabel}?`}
        content={
          <>
            Approving moves it to Pending Payment for <strong>{name}</strong> ({fCurrency(fee.amount)}). This can’t be undone from here.
          </>
        }
        action={
          <Button
            variant="contained"
            onClick={() => {
              setDecision('approved');
              setConfirmOpen(false);
            }}
            sx={confirmDialogActionToneSx.default}
          >
            Approve
          </Button>
        }
      />

      <ConfirmDialog
        open={declineOpen}
        onClose={() => setDeclineOpen(false)}
        title="Reason for declining"
        content={
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            placeholder={`Explain why this ${feeLabel} request is being declined…`}
            value={declineReason}
            onChange={(event) => setDeclineReason(event.target.value)}
            sx={{ mt: 1, '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
          />
        }
        action={
          <Button
            variant="contained"
            disabled={!declineReason.trim()}
            onClick={() => {
              setDecision('declined');
              setDeclineOpen(false);
            }}
            sx={confirmDialogActionToneSx.destructive}
          >
            Confirm
          </Button>
        }
      />
    </Container>
  );
}
