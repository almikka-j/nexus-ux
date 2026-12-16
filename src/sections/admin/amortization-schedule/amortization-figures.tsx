import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';

import { Iconify } from 'src/components/iconify';
import { FieldTable, FieldTableRow } from 'src/components/admin-ui';

import { DST_NOTE, NEGATIVE_PROCEEDS, type amortizationFigures } from './amortization-state';

// Shared by the Amortization Schedule page and its report.

const labelWidth = { sm: 150, md: 175 };

export const money = (value: number) => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pesoAmount = (value: number) => (value < 0 ? `−₱${money(-value)}` : `₱${money(value)}`);
export const scheduleDate = (date: string) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: '2-digit' }) : '—';

/** The computed figures (grey on the screenshot) — values, never fields. */
// The DST is a sample rate until Finance confirms it — flagged on the label (an info icon), not as a
// line of its own (2026-12-14).
const dstLabel = (
  <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
    Documentary Stamp
    <Tooltip title={DST_NOTE}>
      <Box component="span" tabIndex={0} aria-label={DST_NOTE} sx={{ display: 'inline-flex', color: '#B0B8CC', cursor: 'help', '&:hover, &:focus-visible': { color: '#3448B0', outline: 'none' } }}>
        <Iconify icon="solar:info-circle-bold-duotone" width={14} />
      </Box>
    </Tooltip>
  </Box>
);

export function ComputedFigures({
  figures,
  loanBalanceAction,
}: {
  figures: ReturnType<typeof amortizationFigures>;
  /** The form's Select Loans (the Unpaid Loans modal) beside the Loan Balance; none in the report. */
  loanBalanceAction?: ReactNode;
}) {
  const show = (value: number) => (figures.principal ? pesoAmount(value) : '—');
  // Three per row (2026-12-14, space saving); Interest Discounted (a field since 2026-12-15), Insurance
  // Premium and Other Charges are typed above, so not repeated here. Loan Balance (2026-12-15) is the
  // selected unpaid loans — computed, with the form's Select Loans beside it.
  // Net Proceeds is shown as it is, even below zero, with a warning (2026-12-15) — never hidden as ₱0.
  const negative = !!figures.principal && figures.netProceeds < 0;
  return (
    <FieldTable>
      <FieldTableRow labelWidth={labelWidth} pairs={[['Maturity Value', show(figures.maturityValue)], ['Monthly Amortization', show(figures.amortization)], ['Processing Fee', show(figures.processingFee)]]} />
      <FieldTableRow
        labelWidth={labelWidth}
        pairs={[
          [dstLabel, show(figures.documentaryStamp)],
          [
            'Loan Balance',
            loanBalanceAction ? (
              // The action sits at the right end of the cell (2026-12-15).
              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ minWidth: 0, width: 1 }}>
                <span>{pesoAmount(figures.loanBalance)}</span>
                {loanBalanceAction}
              </Stack>
            ) : (
              show(figures.loanBalance)
            ),
          ],
          ['Total Outright Charges', show(figures.totalOutright)],
        ]}
      />
      <FieldTableRow
        labelWidth={labelWidth}
        pairs={[
          [
            'Net Proceeds',
            negative ? (
              <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: '#B76E00', fontWeight: 700 }}>
                {show(figures.netProceeds)}
                <Tooltip title={NEGATIVE_PROCEEDS}>
                  <Box component="span" tabIndex={0} aria-label={NEGATIVE_PROCEEDS} sx={{ display: 'inline-flex', cursor: 'help' }}>
                    <Iconify icon="solar:danger-triangle-bold-duotone" width={15} />
                  </Box>
                </Tooltip>
              </Box>
            ) : (
              show(figures.netProceeds)
            ),
          ],
        ]}
      />
    </FieldTable>
  );
}
