'use client';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { Iconify } from 'src/components/iconify';
import { StatusBadge, adminCardSx, adminTypographySx, primaryNavyButtonSx, AdminAddEntryButton, AdminFormGroupLabel } from 'src/components/admin-ui';

import { FacilityField } from '../credit-approval/credit-approval-fields';
import { ComakerForm } from '../amortization-schedule/amortization-detail-view';
import { createAmortizationComaker } from '../amortization-schedule/amortization-state';
import { LOAN_PURPOSE_LABELS } from './pn-disclosure-source';

import type { PnSignatory } from './pn-disclosure-state';

// Edit Promissory Note (2026-12-16) — the PN's only inputs, in the standard modal: Loan Purpose and the
// signatories. Nothing is kept until Save Changes. The Disclosure Statement has nothing to edit.

export type PnEditValues = { loanPurpose: string; loanPurposeOther: string; signatories: PnSignatory[] };

const grid = {
  display: 'grid',
  columnGap: 2,
  rowGap: 3,
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
};

const lineSx = { px: 2, py: 1.25, borderRadius: '12px', border: '1px solid #EEF0F5', bgcolor: '#FAFBFD' } as const;

export function PnEditDialog({
  open,
  borrower,
  values,
  onClose,
  onSave,
}: {
  open: boolean;
  borrower: string;
  values: PnEditValues;
  onClose: () => void;
  onSave: (values: PnEditValues) => void;
}) {
  const [form, setForm] = useState(values);
  // The signatory being added or edited — its fields open only then.
  const [signatoryEdit, setSignatoryEdit] = useState<PnSignatory | null>(null);
  useEffect(() => {
    if (open) {
      setForm(values);
      setSignatoryEdit(null);
    }
  }, [open, values]);

  const edit = (fields: Partial<PnEditValues>) => setForm((current) => ({ ...current, ...fields }));
  const other = form.loanPurpose === 'Other';
  const saveSignatory = () => {
    if (!signatoryEdit) return;
    const saved = { ...signatoryEdit, name: signatoryEdit.name.trim() };
    edit({
      signatories: form.signatories.some((entry) => entry.id === saved.id)
        ? form.signatories.map((entry) => (entry.id === saved.id ? saved : entry))
        : [...form.signatories, saved],
    });
    setSignatoryEdit(null);
  };
  const incomplete = !form.loanPurpose || (other && !form.loanPurposeOther.trim()) || !!signatoryEdit;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" scroll="paper" PaperProps={{ sx: { borderRadius: '16px', bgcolor: '#F8F9FC' } }}>
      <DialogTitle sx={{ position: 'sticky', top: 0, zIndex: 2, p: { xs: 2, md: 2.5 }, bgcolor: 'common.white', borderBottom: '1px solid #EEF0F5' }}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>Edit Promissory Note</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>The loan purpose and who signs the PN. The figures come from the Amortization Schedule.</Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Close">
            <Iconify icon="mingcute:close-line" width={22} />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack spacing={2} sx={{ pt: { xs: 2, md: 2.5 } }}>
          <Box sx={adminCardSx}>
            <Stack spacing={2}>
              <AdminFormGroupLabel title="Loan Purpose" />
              <Box sx={grid}>
                {/* Alone, Loan Purpose spans the row; with "Other", Specify takes the rest — no empty slot. */}
                <Box sx={{ gridColumn: other ? undefined : '1 / -1' }}>
                  <FacilityField label="Loan Purpose *" kind="select" options={LOAN_PURPOSE_LABELS} value={form.loanPurpose} onChange={(loanPurpose) => edit({ loanPurpose })} />
                </Box>
                {other && (
                  <Box sx={{ gridColumn: { sm: 'span 1', md: 'span 2' } }}>
                    <FacilityField label="Specify Loan Purpose *" kind="text" value={form.loanPurposeOther} onChange={(loanPurposeOther) => edit({ loanPurposeOther })} />
                  </Box>
                )}
              </Box>
            </Stack>
          </Box>

          <Box sx={adminCardSx}>
            <Stack spacing={1.5}>
              <AdminFormGroupLabel
                title="Signatories"
                hint="The borrower and the co-makers who sign the PN"
                action={<AdminAddEntryButton label="Add Signatory" disabled={!!signatoryEdit} onClick={() => setSignatoryEdit(createAmortizationComaker())} />}
              />
              <Stack direction="row" alignItems="center" spacing={1.25} sx={lineSx}>
                <StatusBadge tone="neutral" label="Borrower" />
                <Typography noWrap sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', flex: 1, minWidth: 0 }}>
                  {borrower}
                </Typography>
              </Stack>
              {form.signatories.map((signatory, index) =>
                signatoryEdit?.id === signatory.id ? (
                  <ComakerForm key={signatory.id} value={signatoryEdit} onChange={(fields) => setSignatoryEdit({ ...signatoryEdit, ...fields })} onCancel={() => setSignatoryEdit(null)} onSave={saveSignatory} />
                ) : (
                  <Stack key={signatory.id} direction="row" alignItems="center" spacing={1.25} sx={lineSx}>
                    <StatusBadge tone="info" label={`Co-maker ${index + 1}`} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography noWrap sx={{ fontSize: 13, fontWeight: 700, color: '#14172A' }}>
                        {signatory.name || 'No name yet'}
                      </Typography>
                      <Typography noWrap sx={{ fontSize: 12.5, color: '#5A6273' }}>
                        {[signatory.relationship, signatory.contactNumber, signatory.address].filter(Boolean).join(' · ') || '—'}
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      disabled={!!signatoryEdit}
                      onClick={() => setSignatoryEdit({ ...signatory })}
                      startIcon={<Iconify icon="solar:pen-bold-duotone" width={15} />}
                      sx={{ color: '#3448B0', '&:hover': { bgcolor: '#F5F6FA' } }}
                    >
                      Edit
                    </Button>
                    <Button
                      size="small"
                      disabled={!!signatoryEdit}
                      onClick={() => edit({ signatories: form.signatories.filter((entry) => entry.id !== signatory.id) })}
                      startIcon={<Iconify icon="solar:trash-bin-trash-bold-duotone" width={15} />}
                      sx={{ color: '#5A6273', '&:hover': { bgcolor: '#F5F6FA' } }}
                    >
                      Remove
                    </Button>
                  </Stack>
                )
              )}
              {signatoryEdit && !form.signatories.some((entry) => entry.id === signatoryEdit.id) && (
                <ComakerForm value={signatoryEdit} onChange={(fields) => setSignatoryEdit({ ...signatoryEdit, ...fields })} onCancel={() => setSignatoryEdit(null)} onSave={saveSignatory} />
              )}
            </Stack>
          </Box>
        </Stack>
      </DialogContent>

      {/* The standard modal footer: Cancel + Save Changes, fixed under the scroll. */}
      <DialogActions disableSpacing sx={{ px: 3, py: 2, gap: 1.5, bgcolor: 'common.white', borderTop: '1px solid #EEF0F5' }}>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={incomplete}
          onClick={() => onSave({ ...form, loanPurposeOther: other ? form.loanPurposeOther.trim() : '' })}
          startIcon={<Iconify icon="solar:diskette-bold-duotone" width={18} />}
          sx={{ ...primaryNavyButtonSx, px: 2.5, whiteSpace: 'nowrap' }}
        >
          Save Changes
        </Button>
      </DialogActions>
    </Dialog>
  );
}
