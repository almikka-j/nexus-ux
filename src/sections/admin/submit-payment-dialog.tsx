'use client';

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
import { adminFieldSx, AdminFileDropzone, AdminLabeledField, primaryNavyButtonSx } from 'src/components/admin-ui';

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
  const [files, setFiles] = useState<File[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [paymentDate, setPaymentDate] = useState('');
  const [depositedTo, setDepositedTo] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [remarks, setRemarks] = useState('');

  // A fresh form each time it opens.
  useEffect(() => {
    if (!open) return;
    setFiles([]);
    setPaymentMethod('');
    setPaymentDate('');
    setDepositedTo('');
    setReferenceNo('');
    setRemarks('');
  }, [open]);

  const canSubmit = !!paymentMethod && !!paymentDate && !!referenceNo.trim();

  const submit = async () => {
    if (!canSubmit) return;
    const [file] = files;
    onSubmit({
      paymentMethod: paymentMethod || null,
      depositedTo: depositedTo || null,
      orNumber: referenceNo.trim(),
      orDate: paymentDate,
      attachmentFileName: file?.name ?? null,
      attachmentFileUrl: file ? await fileToDataUrl(file) : null,
      remarks: remarks.trim(),
    });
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
      <DialogContent sx={{ px: 3, pt: 0.5 }}>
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
      </DialogContent>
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

/**
 * On an approved fee's detail page (Fee Approvals): Submit Payment while it isn't submitted;
 * then where the payment stands — submitted for verification, or verified (paid).
 */
export function FeePaymentAction({
  payment,
  subtitle,
  onSubmit,
}: {
  payment: PaymentDetails;
  subtitle: string;
  onSubmit: (payment: SubmittedPayment) => void;
}) {
  const [open, setOpen] = useState(false);
  const status = paymentStatus(payment);
  if (status !== 'for-payment')
    return (
      <Stack direction="row" spacing={1} alignItems="center">
        <Iconify icon={status === 'paid' ? 'solar:check-circle-bold-duotone' : 'solar:clock-circle-bold-duotone'} width={18} sx={{ color: status === 'paid' ? '#0C8A4F' : '#1C2A6E' }} />
        <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
          {status === 'paid'
            ? `Payment verified${payment.paidAt ? ` on ${new Date(payment.paidAt).toLocaleDateString()}` : ''}.`
            : `Payment submitted for verification${payment.submittedAt ? ` on ${new Date(payment.submittedAt).toLocaleDateString()}` : ''} — in Payment Verification.`}
        </Typography>
      </Stack>
    );
  return (
    <>
      <Button
        variant="contained"
        onClick={() => setOpen(true)}
        startIcon={<Iconify icon="solar:wallet-money-bold-duotone" width={18} />}
        sx={{ ...primaryNavyButtonSx, px: 2.5, alignSelf: 'flex-start' }}
      >
        Submit Payment
      </Button>
      <SubmitPaymentDialog
        open={open}
        subtitle={subtitle}
        onClose={() => setOpen(false)}
        onSubmit={(data) => {
          onSubmit(data);
          setOpen(false);
        }}
      />
    </>
  );
}
