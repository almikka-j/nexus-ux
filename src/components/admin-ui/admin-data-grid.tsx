'use client';

import type { ReactNode } from 'react';

import { useState, useEffect } from 'react';
import { NumericFormat } from 'react-number-format';

import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableRow from '@mui/material/TableRow';
import InputBase from '@mui/material/InputBase';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableContainer from '@mui/material/TableContainer';

import { StatusBadge } from './status-badge';
import { adminTableHeadRowSx } from './admin-table';

import type { SemanticTone } from './admin-tokens';

// ----------------------------------------------------------------------
// Spreadsheet-style data-entry grid (docs/225 §6, G15): period/value
// columns across, a sticky label column, white input rows, tinted computed
// rows, section bands, and status rows (e.g. a balance-sheet Tally). The
// caller wraps it in its own adminCardSx card. Inputs commit on blur, so a
// value is saved once per edit rather than on every keystroke.
// ----------------------------------------------------------------------

export type AdminDataGridColumn = { key: string; label: string; sublabel?: string };

const LABEL_WIDTH = 300;
const COLUMN_MIN_WIDTH = 132;

const stickyLabelSx = {
  position: 'sticky',
  left: 0,
  zIndex: 1,
  bgcolor: 'inherit',
  borderRight: '1px solid #EEF0F5',
} as const;

const cellSx = { borderColor: '#EEF0F5', py: 0.75, px: 1.5, fontSize: 13 } as const;

export function AdminDataGrid({
  columns,
  labelWidth,
  compact = false,
  children,
}: {
  columns: AdminDataGridColumn[];
  labelWidth?: number;
  /** Tighter rows and inputs and a narrower label column, for a short grid inside a modal
   * (2026-12-03, the Annotation Fee) — like `AdminTableCard compact`. */
  compact?: boolean;
  children: ReactNode;
}) {
  const labelColumn = labelWidth ?? (compact ? 240 : LABEL_WIDTH);
  return (
    <TableContainer
      sx={{
        overflowX: 'auto',
        borderRadius: '12px',
        border: '1px solid #EEF0F5',
        ...(compact && {
          '& .MuiTableCell-root': { py: '3px', fontSize: 12.5 },
          '& thead .MuiTableCell-root': { py: '6px' },
          '& .MuiInputBase-root': { height: 26, fontSize: 12.5 },
        }),
      }}
    >
      <Table sx={{ minWidth: labelColumn + columns.length * COLUMN_MIN_WIDTH, tableLayout: 'fixed', borderCollapse: 'separate' }}>
        <TableHead>
          <TableRow sx={adminTableHeadRowSx}>
            <TableCell sx={{ ...stickyLabelSx, width: labelColumn, bgcolor: '#FBFBFD' }} />
            {columns.map((column) => (
              <TableCell key={column.key} align="right">
                {column.label}
                {column.sublabel && (
                  <Box
                    component="span"
                    sx={{ ml: 0.75, fontSize: 10.5, fontWeight: 600, color: '#8891A6', textTransform: 'none', letterSpacing: 0 }}
                  >
                    {column.sublabel}
                  </Box>
                )}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>{children}</TableBody>
      </Table>
    </TableContainer>
  );
}

/** A full-width category band, e.g. "Current Assets". */
export function AdminDataGridSectionRow({ label, colSpan }: { label: string; colSpan: number }) {
  return (
    <TableRow sx={{ bgcolor: '#EEF1FE' }}>
      <TableCell colSpan={colSpan} sx={{ ...cellSx, py: 1, fontSize: 12, fontWeight: 800, color: '#1C2A6E' }}>
        {label}
      </TableCell>
    </TableRow>
  );
}

function GridMoneyInput({
  value,
  onCommit,
  disabled,
  allowNegative,
  ariaLabel,
}: {
  value: string;
  onCommit: (value: string) => void;
  disabled?: boolean;
  allowNegative?: boolean;
  ariaLabel: string;
}) {
  const [draft, setDraft] = useState(value);
  // Follow outside changes (sample fill, reset) between edits.
  useEffect(() => setDraft(value), [value]);

  return (
    <NumericFormat
      customInput={InputBase}
      value={draft}
      disabled={disabled}
      placeholder="₱"
      thousandSeparator=","
      decimalScale={2}
      allowNegative={!!allowNegative}
      valueIsNumericString
      onValueChange={({ value: next }) => setDraft(next)}
      onBlur={() => {
        if (draft !== value) onCommit(draft);
      }}
      inputProps={{ 'aria-label': ariaLabel, style: { textAlign: 'right' } }}
      sx={{
        width: 1,
        height: 32,
        px: 1,
        fontSize: 13,
        borderRadius: '8px',
        border: '1px solid #E3E7F0',
        bgcolor: 'common.white',
        fontVariantNumeric: 'tabular-nums',
        '&.Mui-focused': { borderColor: '#1C2A6E' },
      }}
    />
  );
}

/** A white row of money inputs, one per column. */
export function AdminDataGridInputRow({
  label,
  columns,
  values,
  onCommit,
  disabled,
  allowNegative,
}: {
  label: string;
  columns: AdminDataGridColumn[];
  values: Record<string, string>;
  onCommit: (columnKey: string, value: string) => void;
  disabled?: boolean;
  allowNegative?: boolean;
}) {
  return (
    <TableRow sx={{ bgcolor: 'common.white' }}>
      <TableCell sx={{ ...cellSx, ...stickyLabelSx, color: '#3B4256' }}>{label}</TableCell>
      {columns.map((column) => (
        <TableCell key={column.key} sx={cellSx}>
          <GridMoneyInput
            value={values[column.key] ?? ''}
            onCommit={(value) => onCommit(column.key, value)}
            disabled={disabled}
            allowNegative={allowNegative}
            ariaLabel={`${label} — ${column.label}`}
          />
        </TableCell>
      ))}
    </TableRow>
  );
}

/** A tinted, read-only row of figures produced by the inputs above it. */
export function AdminDataGridComputedRow({
  label,
  columns,
  values,
  emphasis = 'subtotal',
}: {
  label: string;
  columns: AdminDataGridColumn[];
  values: Record<string, ReactNode>;
  emphasis?: 'subtotal' | 'total';
}) {
  const weight = emphasis === 'total' ? 800 : 700;
  return (
    <TableRow sx={{ bgcolor: emphasis === 'total' ? '#EEF1FE' : '#F7F8FE' }}>
      <TableCell sx={{ ...cellSx, ...stickyLabelSx, fontWeight: weight, color: '#14172A' }}>{label}</TableCell>
      {columns.map((column) => (
        <TableCell
          key={column.key}
          align="right"
          sx={{ ...cellSx, fontWeight: weight, color: '#14172A', fontVariantNumeric: 'tabular-nums' }}
        >
          {values[column.key] ?? '—'}
        </TableCell>
      ))}
    </TableRow>
  );
}

/** A row of status badges, e.g. the balance-sheet Tally. */
export function AdminDataGridStatusRow({
  label,
  columns,
  values,
}: {
  label: string;
  columns: AdminDataGridColumn[];
  values: Record<string, { tone: SemanticTone; label: string }>;
}) {
  return (
    <TableRow sx={{ bgcolor: 'common.white' }}>
      <TableCell sx={{ ...cellSx, ...stickyLabelSx, fontWeight: 700, color: '#14172A' }}>{label}</TableCell>
      {columns.map((column) => {
        const status = values[column.key];
        return (
          <TableCell key={column.key} align="right" sx={cellSx}>
            {status && <StatusBadge tone={status.tone} label={status.label} />}
          </TableCell>
        );
      })}
    </TableRow>
  );
}
