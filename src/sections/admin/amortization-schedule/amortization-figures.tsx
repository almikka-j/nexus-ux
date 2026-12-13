import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';

import { Iconify } from 'src/components/iconify';
import { FieldTable, FieldTableRow } from 'src/components/admin-ui';

import { DST_NOTE, type amortizationFigures } from './amortization-state';

// Shared by the Amortization Schedule page and its report.

const labelWidth = { sm: 150, md: 175 };

export const money = (value: number) => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pesoAmount = (value: number) => `₱${money(value)}`;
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

export function ComputedFigures({ figures, computationType }: { figures: ReturnType<typeof amortizationFigures>; computationType: string }) {
  const show = (value: number) => (figures.principal ? pesoAmount(value) : '—');
  // Three per row (2026-12-14, space saving); Insurance Premium and Other Charges are typed above, so
  // they are not repeated here.
  return (
    <FieldTable>
      <FieldTableRow labelWidth={labelWidth} pairs={[['Maturity Value', show(figures.maturityValue)], ['Monthly Amortization', show(figures.amortization)], ['Interest Discounted', computationType === 'Discounted' ? show(figures.interestDiscounted) : '—']]} />
      <FieldTableRow labelWidth={labelWidth} pairs={[['Processing Fee', show(figures.processingFee)], [dstLabel, show(figures.documentaryStamp)], ['Loan Balance', show(figures.loanBalance)]]} />
      <FieldTableRow labelWidth={labelWidth} pairs={[['Total Outright Charges', show(figures.totalOutright)], ['Net Proceeds', show(figures.netProceeds)]]} />
    </FieldTable>
  );
}
