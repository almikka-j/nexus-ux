'use client';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TableRow from '@mui/material/TableRow';
import Checkbox from '@mui/material/Checkbox';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { Iconify } from 'src/components/iconify';
import {
  AdminCellInput,
  AdminTableCard,
  adminTypographySx,
  primaryNavyButtonSx,
  adminTableHeadRowSx,
  AdminTableEmptyState,
} from 'src/components/admin-ui';

import { money, pesoAmount } from './amortization-figures';
import {
  type UnpaidLoan,
  loanBalanceOf,
  unpaidLoanTotal,
  unpaidLoanEdited,
  UNPAID_LOAN_AMOUNTS,
  type UnpaidLoanAmountKey,
} from './amortization-state';

// Unpaid Loans (2026-12-15) — the legacy system's modal behind Loan Balance: the borrower's unpaid PGFC
// loans; tick the ones this loan pays off, change any amount but the OS Balance, Save → Loan Balance.
// Changes stay in the modal until Save; Cancel (or the X) drops them.

const EDITED_TINT = '#FFFBF2'; // the schedule's edited-row tint

/** One editable amount: plain until hovered, typed freely, kept on blur. */
function AmountCell({ value, label, edited, onCommit }: { value: number; label: string; edited: boolean; onCommit: (value: number) => void }) {
  const [text, setText] = useState(money(value));
  useEffect(() => setText(money(value)), [value]);
  return (
    <Box sx={{ '& input': { textAlign: 'right' }, borderRadius: '8px', bgcolor: edited ? EDITED_TINT : undefined }}>
      <AdminCellInput
        value={text}
        ariaLabel={label}
        onChange={(next) => setText(next.replace(/[^\d.,]/g, ''))}
        onCommit={(_, to) => {
          const amount = Math.max(Math.round((Number(to.replace(/,/g, '')) || 0) * 100) / 100, 0);
          onCommit(amount);
          setText(money(amount));
        }}
      />
    </Box>
  );
}

export function UnpaidLoansDialog({
  open,
  loans,
  onClose,
  onSave,
}: {
  open: boolean;
  loans: UnpaidLoan[];
  onClose: () => void;
  onSave: (loans: UnpaidLoan[]) => void;
}) {
  const [rows, setRows] = useState(loans);
  useEffect(() => {
    if (open) setRows(loans);
  }, [open, loans]);

  const update = (id: string, change: (loan: UnpaidLoan) => UnpaidLoan) => setRows((current) => current.map((loan) => (loan.id === id ? change(loan) : loan)));
  const setAmount = (id: string, key: UnpaidLoanAmountKey, value: number) => update(id, (loan) => ({ ...loan, amounts: { ...loan.amounts, [key]: value } }));
  const selected = rows.filter((loan) => loan.selected);
  const allSelected = rows.length > 0 && selected.length === rows.length;
  const numberCell = { fontSize: 13, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } as const;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg" scroll="paper" PaperProps={{ sx: { borderRadius: '16px', bgcolor: '#F8F9FC' } }}>
      <DialogTitle sx={{ position: 'sticky', top: 0, zIndex: 2, p: { xs: 2, md: 2.5 }, bgcolor: 'common.white', borderBottom: '1px solid #EEF0F5' }}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>Unpaid Loans</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>
              Tick the loans this loan pays off. Amounts other than the OS Balance can be changed; changed cells are tinted.
            </Typography>
          </Box>
          <IconButton onClick={onClose} aria-label="Close">
            <Iconify icon="mingcute:close-line" width={22} />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Box sx={{ pt: { xs: 2, md: 2.5 } }}>
          {!rows.length ? (
            <AdminTableEmptyState compact icon="solar:bill-check-bold-duotone" title="No unpaid loans" description="This borrower has no unpaid PGFC loans on record." />
          ) : (
          <AdminTableCard compact minWidth={1040} sx={{ '&& .MuiTableCell-root': { py: '4px' }, '&& .MuiInputBase-root': { height: 28, fontSize: 13 } }}>
            <TableHead>
              <TableRow sx={adminTableHeadRowSx}>
                <TableCell padding="checkbox">
                  <Checkbox
                    size="small"
                    checked={allSelected}
                    indeterminate={selected.length > 0 && !allSelected}
                    disabled={!rows.length}
                    onChange={(event) => setRows((current) => current.map((loan) => ({ ...loan, selected: event.target.checked })))}
                    inputProps={{ 'aria-label': 'Select all unpaid loans' }}
                  />
                </TableCell>
                <TableCell>PN No.</TableCell>
                <TableCell align="right">OS Balance</TableCell>
                {UNPAID_LOAN_AMOUNTS.map((amount) => (
                  <TableCell key={amount.key} align="right">
                    {amount.short}
                  </TableCell>
                ))}
                <TableCell align="right">Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((loan) => (
                  <TableRow key={loan.id} sx={{ opacity: loan.selected ? 1 : 0.72 }}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        size="small"
                        checked={loan.selected}
                        onChange={(event) => update(loan.id, (current) => ({ ...current, selected: event.target.checked }))}
                        inputProps={{ 'aria-label': `Select ${loan.pnNo}` }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', whiteSpace: 'nowrap' }}>{loan.pnNo}</Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6', whiteSpace: 'nowrap' }}>Loan {pesoAmount(loan.loanAmount)}</Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ ...numberCell, color: '#5A6273' }}>
                      {money(loan.osBalance)}
                    </TableCell>
                    {UNPAID_LOAN_AMOUNTS.map((amount) => (
                      <TableCell key={amount.key} align="right" sx={{ minWidth: 112 }}>
                        <AmountCell
                          value={loan.amounts[amount.key]}
                          label={`${loan.pnNo} ${amount.label}`}
                          edited={unpaidLoanEdited(loan, amount.key)}
                          onCommit={(value) => setAmount(loan.id, amount.key, value)}
                        />
                      </TableCell>
                    ))}
                    <TableCell align="right" sx={{ ...numberCell, fontWeight: 700, color: '#1C2A6E' }}>
                      {money(unpaidLoanTotal(loan))}
                    </TableCell>
                  </TableRow>
              ))}
            </TableBody>
          </AdminTableCard>
          )}
        </Box>
      </DialogContent>

      {/* The standard modal footer: the selected total, Cancel + Save, fixed under the scroll. */}
      <DialogActions disableSpacing sx={{ px: 3, py: 2, gap: 1.5, bgcolor: 'common.white', borderTop: '1px solid #EEF0F5' }}>
        <Typography sx={{ flex: 1, fontSize: 13, color: '#5A6273' }}>
          {selected.length ? `${selected.length} selected · ` : 'None selected · '}
          <Box component="span" sx={{ fontWeight: 700, color: '#14172A' }}>
            Loan Balance {pesoAmount(loanBalanceOf(rows))}
          </Box>
        </Typography>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={() => onSave(rows)}
          startIcon={<Iconify icon="solar:diskette-bold-duotone" width={18} />}
          sx={{ ...primaryNavyButtonSx, px: 2.5, whiteSpace: 'nowrap' }}
        >
          Save Changes
        </Button>
      </DialogActions>
    </Dialog>
  );
}
