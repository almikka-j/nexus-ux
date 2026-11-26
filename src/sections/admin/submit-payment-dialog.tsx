'use client';

import type { ReactNode } from 'react';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { paymentStatus, PAYMENT_METHOD_OPTIONS, DEPOSITED_TO_ROSTER, type PaymentMethod, type PaymentDetails } from 'src/auth/admin-context';

import { fileToDataUrl } from 'src/utils/file-to-data-url';

import { Iconify } from 'src/components/iconify';
import { adminFieldSx, openAdminDocument, AdminFileDropzone, AdminLabeledField, primaryNavyButtonSx } from 'src/components/admin-ui';

// Submit Payment (docs/155-request-fee-approvals.md, 2026-11-26): once a fee is approved,
// the officer records how it was paid — the proof (optional), Payment Method, Payment Date,
// Deposited To (optional), Reference No., Remarks (optional) — and submits it for
// verification. Payment Verification then verifies it (Paid).

export type SubmittedPayment = Pick<
  PaymentDetails,
  'paymentMethod' | 'depositedTo' | 'orNumber' | 'orDate' | 'attachmentFileName' | 'attachmentFileUrl' | 'remarks'
>;

const required = (text: string) => (
  <>
    {text}{' '}
    <Box component="span" sx={{ color: '#B42318' }}>
      *
    </Box>
  </>
);
const optional = (text: string) => (
  <>
    {text}{' '}
    <Box component="span" sx={{ color: '#8891A6', fontWeight: 400 }}>
      (optional)
    </Box>
  </>
);

// The form's fields and validation — shared by the modal and the inline form (2026-11-26).
function usePaymentFormFields(resetKey: unknown) {
  const [files, setFiles] = useState<File[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [paymentDate, setPaymentDate] = useState('');
  const [depositedTo, setDepositedTo] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [remarks, setRemarks] = useState('');

  // A fresh form each time it opens.
  useEffect(() => {
    setFiles([]);
    setPaymentMethod('');
    setPaymentDate('');
    setDepositedTo('');
    setReferenceNo('');
    setRemarks('');
  }, [resetKey]);

  const canSubmit = !!paymentMethod && !!paymentDate && !!referenceNo.trim();
  const build = async (): Promise<SubmittedPayment> => {
    const [file] = files;
    return {
      paymentMethod: paymentMethod || null,
      depositedTo: depositedTo || null,
      orNumber: referenceNo.trim(),
      orDate: paymentDate,
      attachmentFileName: file?.name ?? null,
      attachmentFileUrl: file ? await fileToDataUrl(file) : null,
      remarks: remarks.trim(),
    };
  };
  const fields = (
    <Stack spacing={2}>
    <AdminFileDropzone single files={files} onChange={setFiles} label="Drag and drop, or browse — PDF, JPG, PNG" />
    {/* Two per row, like the screenshot: Method · Date, Deposited To · Reference No., then Remarks. */}
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } }}>
      <AdminLabeledField label={required('Payment method')}>
        <TextField
          select
          fullWidth
          size="small"
          value={paymentMethod}
          onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
          SelectProps={{ displayEmpty: true }}
          sx={adminFieldSx}
        >
          <MenuItem value="" disabled>
            <Typography sx={{ fontSize: 13, color: '#8891A6' }}>Select method</Typography>
          </MenuItem>
          {PAYMENT_METHOD_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value} sx={{ fontSize: 13 }}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </AdminLabeledField>
      <AdminLabeledField label={required('Payment date')}>
        <TextField fullWidth size="small" type="date" value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} sx={adminFieldSx} />
      </AdminLabeledField>
      <AdminLabeledField label={optional('Deposited to')}>
        <TextField
          select
          fullWidth
          size="small"
          value={depositedTo}
          onChange={(event) => setDepositedTo(event.target.value)}
          SelectProps={{ displayEmpty: true }}
          sx={adminFieldSx}
        >
          <MenuItem value="">
            <Typography sx={{ fontSize: 13, color: '#8891A6' }}>Select bank</Typography>
          </MenuItem>
          {DEPOSITED_TO_ROSTER.map((name) => (
            <MenuItem key={name} value={name} sx={{ fontSize: 13 }}>
              {name}
            </MenuItem>
          ))}
        </TextField>
      </AdminLabeledField>
      <AdminLabeledField label={required('Reference no.')}>
        <TextField fullWidth size="small" placeholder="Reference number" value={referenceNo} onChange={(event) => setReferenceNo(event.target.value)} sx={adminFieldSx} />
      </AdminLabeledField>
      <Box sx={{ gridColumn: '1 / -1' }}>
        <AdminLabeledField label={optional('Remarks')}>
          <TextField fullWidth multiline minRows={3} size="small" value={remarks} onChange={(event) => setRemarks(event.target.value)} sx={adminFieldSx} />
        </AdminLabeledField>
      </Box>
    </Box>
    </Stack>
  );
  return { fields, canSubmit, build };
}

export function SubmitPaymentDialog({
  open,
  subtitle,
  onClose,
  onSubmit,
}: {
  open: boolean;
  /** e.g. "Maria Santos · Appraisal fee · ₱750". */
  subtitle: string;
  onClose: () => void;
  onSubmit: (payment: SubmittedPayment) => void;
}) {
  const { fields, canSubmit, build } = usePaymentFormFields(open);
  const submit = async () => {
    if (canSubmit) onSubmit(await build());
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
        <Box>
          <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#14172A' }}>Submit payment</Typography>
          <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>{subtitle}</Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close">
          <Iconify icon="mingcute:close-line" width={20} />
        </IconButton>
      </Stack>
      <DialogContent sx={{ px: 3, pt: 0.5 }}>{fields}</DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="contained" disabled={!canSubmit} onClick={submit} sx={{ ...primaryNavyButtonSx, px: 2.5 }}>
          Submit for verification
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** The Submit payment form inline on the fee's page (Pending Payment) — no modal (2026-11-26). */
export function SubmitPaymentForm({ subtitle, onSubmit }: { subtitle: string; onSubmit: (payment: SubmittedPayment) => void }) {
  const { fields, canSubmit, build } = usePaymentFormFields('inline');
  const submit = async () => {
    if (canSubmit) onSubmit(await build());
  };
  return (
    <Box sx={{ p: 2, border: '1px solid #EEF0F5', borderRadius: '12px', bgcolor: '#FAFBFD' }}>
      <Typography sx={{ fontSize: 15, fontWeight: 700, color: '#14172A' }}>Submit payment</Typography>
      <Typography sx={{ fontSize: 12.5, color: '#8891A6', mt: 0.25, mb: 2 }}>{subtitle}</Typography>
      {fields}
      <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
        <Button variant="contained" disabled={!canSubmit} onClick={submit} sx={{ ...primaryNavyButtonSx, px: 2.5 }}>
          Submit for verification
        </Button>
      </Stack>
    </Box>
  );
}

/** Verify Payment (2026-11-26) — the submitted payment, read-only, with Verify Payment (→ Paid). */
export function VerifyPaymentDialog({
  open,
  subtitle,
  payment,
  onClose,
  onVerify,
}: {
  open: boolean;
  subtitle: string;
  payment: PaymentDetails | null;
  onClose: () => void;
  onVerify: () => void;
}) {
  const method = PAYMENT_METHOD_OPTIONS.find((option) => option.value === payment?.paymentMethod)?.label;
  const rows: [string, ReactNode][] = payment
    ? [
        ['Payment method', method ?? '—'],
        ['Payment date', payment.orDate || '—'],
        ['Deposited to', payment.depositedTo || '—'],
        ['Reference no.', payment.orNumber || '—'],
        ['Remarks', payment.remarks || '—'],
        [
          'Proof of payment',
          payment.attachmentFileUrl ? (
            <Button
              size="small"
              onClick={() => openAdminDocument(payment.attachmentFileUrl ?? '', payment.attachmentFileName ?? 'Proof of payment')}
              startIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />}
              sx={{ p: 0, minWidth: 0, fontSize: 13, fontWeight: 700, color: '#1C2A6E', textTransform: 'none' }}
            >
              {payment.attachmentFileName ?? 'View'}
            </Button>
          ) : (
            payment.attachmentFileName || '—'
          ),
        ],
        [
          'Submitted',
          `${payment.submittedAt ? new Date(payment.submittedAt).toLocaleString() : '—'}${payment.submittedBy ? ` by ${payment.submittedBy}` : ''}`,
        ],
      ]
    : [];
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
        <Box>
          <Typography sx={{ fontSize: 18, fontWeight: 700, color: '#14172A' }}>Verify payment</Typography>
          <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>{subtitle}</Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close">
          <Iconify icon="mingcute:close-line" width={20} />
        </IconButton>
      </Stack>
      <DialogContent sx={{ px: 3, pt: 0.5 }}>
        <Box sx={{ border: '1px solid #EEF0F5', borderRadius: '12px', overflow: 'hidden' }}>
          {rows.map(([label, value], index) => (
            <Stack
              key={label}
              direction="row"
              spacing={2}
              sx={{ px: 1.75, py: 1.1, borderTop: index ? '1px dashed #EEF0F5' : 'none', bgcolor: index % 2 ? 'common.white' : '#FAFBFD' }}
            >
              <Typography sx={{ fontSize: 13, color: '#8891A6', width: 140, flexShrink: 0 }}>{label}</Typography>
              <Box sx={{ fontSize: 13, color: '#14172A', fontWeight: 600, minWidth: 0, wordBreak: 'break-word' }}>{value}</Box>
            </Stack>
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={onVerify}
          startIcon={<Iconify icon="solar:check-circle-bold-duotone" width={18} />}
          sx={{ ...primaryNavyButtonSx, px: 2.5 }}
        >
          Verify Payment
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * On an approved fee's detail page (Fee Approvals): Submit Payment while it isn't submitted;
 * then where the payment stands — submitted for verification, or verified (paid).
 */
export function FeePaymentAction({
  payment,
  subtitle,
  onSubmit,
  onVerify,
}: {
  payment: PaymentDetails;
  subtitle: string;
  onSubmit: (payment: SubmittedPayment) => void;
  /** Verify Payment on the same page — off on Fee Approvals (verified in Payment Verification). */
  onVerify?: () => void;
}) {
  const [verifying, setVerifying] = useState(false);
  const status = paymentStatus(payment);
  if (status === 'for-verification' && !onVerify)
    return (
      <Stack direction="row" spacing={1} alignItems="center">
        <Iconify icon="solar:clock-circle-bold-duotone" width={18} sx={{ color: '#1C2A6E' }} />
        <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
          {`Payment submitted for verification${payment.submittedAt ? ` on ${new Date(payment.submittedAt).toLocaleDateString()}` : ''} — in Payment Verification.`}
        </Typography>
      </Stack>
    );
  if (status === 'for-verification')
    return (
      <Stack spacing={1.25} alignItems="flex-start">
        <Stack direction="row" spacing={1} alignItems="center">
          <Iconify icon="solar:clock-circle-bold-duotone" width={18} sx={{ color: '#1C2A6E' }} />
          <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
            {`Payment submitted for verification${payment.submittedAt ? ` on ${new Date(payment.submittedAt).toLocaleDateString()}` : ''}.`}
          </Typography>
        </Stack>
        <Button
          variant="contained"
          onClick={() => setVerifying(true)}
          startIcon={<Iconify icon="solar:check-circle-bold-duotone" width={18} />}
          sx={{ ...primaryNavyButtonSx, px: 2.5 }}
        >
          Verify Payment
        </Button>
        <VerifyPaymentDialog
          open={verifying}
          subtitle={subtitle}
          payment={payment}
          onClose={() => setVerifying(false)}
          onVerify={() => {
            onVerify?.();
            setVerifying(false);
          }}
        />
      </Stack>
    );
  if (status === 'paid')
    return (
      <Stack direction="row" spacing={1} alignItems="center">
        <Iconify icon={status === 'paid' ? 'solar:check-circle-bold-duotone' : 'solar:clock-circle-bold-duotone'} width={18} sx={{ color: status === 'paid' ? '#0C8A4F' : '#1C2A6E' }} />
        <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
          {`Payment verified${payment.paidAt ? ` on ${new Date(payment.paidAt).toLocaleDateString()}` : ''}.`}
        </Typography>
      </Stack>
    );
  // Pending Payment: the Submit payment form is right on the page (2026-11-26).
  return <SubmitPaymentForm subtitle={subtitle} onSubmit={onSubmit} />;
}
