import Box from '@mui/material/Box';
import InputBase from '@mui/material/InputBase';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

// ----------------------------------------------------------------------
// Extracted from appraisal-report-view.tsx (2026-10-19) as the shared
// label/value primitive for every inline, read-only report view in this
// app — see docs/110-appraisal.md, docs/080-account-solicitation-call-report.md,
// and docs/070-account-solicitation-initial-credit-checking.md for which
// pages use it. A printed-form look: uppercase section label with a
// divider underneath, then fields sitting on their own hairline rule in a
// responsive grid — the same visual language across every "view what was
// submitted" screen instead of each one inventing its own.
// ----------------------------------------------------------------------

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Box>
      <Typography
        sx={{
          fontSize: 11.5,
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: '#8891A6',
        }}
      >
        {children}
      </Typography>
      <Divider sx={{ mt: 0.75, borderColor: '#EEF0F5' }} />
    </Box>
  );
}

// A single "form line" — label in small-caps above, value sitting directly
// on a hairline rule below, the way a filled-in printed form reads.
export function Field({ label, value, span = 1 }: { label: string; value: string; span?: number }) {
  if (!value) return null;
  return (
    <Box sx={{ minWidth: 0, gridColumn: `span ${span}` }}>
      <Typography sx={{ fontSize: 11.5, color: '#8891A6' }}>{label}</Typography>
      <Typography
        sx={{
          mt: 0.25,
          pb: 0.6,
          fontSize: 13.5,
          fontWeight: 600,
          color: '#14172A',
          wordBreak: 'break-word',
          borderBottom: '1px solid #EEF0F5',
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

// Responsive field grid — 2 columns on mobile, 4 on desktop, matching a
// typical printed form's row-of-boxes layout. `Field` itself returns null
// for an empty value, so an all-empty row collapses to nothing.
export function FieldGrid({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
        columnGap: 2.5,
        rowGap: 1.75,
      }}
    >
      {children}
    </Box>
  );
}

// ----------------------------------------------------------------------
// FieldTable / FieldTableRow — a bordered 2-column field table (shaded
// label cell, white value cell, horizontal dividers between rows), the
// Initial Credit Checking Result's own Memorandum/Client Information
// layout. Extracted from credit-checking-result-modal.tsx (2026-10-24) so
// other read-only "application details"-shaped views can reuse the same
// shaded-label key-value table instead of each inventing its own.
// ----------------------------------------------------------------------

export function FieldTableRow({
  pairs,
  labelWidth,
}: {
  /** Labels may be nodes (e.g. with a required mark); values may be inputs. */
  pairs: [label: React.ReactNode, value: React.ReactNode][];
  labelWidth?: { sm?: number | string; md?: number | string; lg?: number | string };
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        '&:not(:last-of-type)': { borderBottom: '1px solid #EEF0F5' },
        '& > div': { flex: 1, minWidth: 0 },
        '& > div:not(:last-of-type)': {
          borderBottom: { xs: '1px solid #EEF0F5', sm: 'none' },
          borderRight: { xs: 'none', sm: '1px solid #EEF0F5' },
        },
      }}
    >
      {pairs.map(([label, value], index) => (
        <Box key={index} sx={{ display: 'flex', minWidth: 0 }}>
          <Box
            sx={{
              width: labelWidth ? { xs: 200, ...labelWidth } : 200,
              flexShrink: 0,
              px: 1.5,
              py: 0.75,
              bgcolor: '#F5F6FA',
              borderRight: '1px solid #EEF0F5',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {/* Labels vary a lot across callers (e.g. Call Report's
                "Identity / Authorized Representative") — wrap instead of
                nowrap so a long label grows the row's height rather than
                spilling past this fixed-width cell into the value cell. */}
            <Typography component="div" sx={{ fontSize: 13, color: '#8891A6', lineHeight: 1.35 }}>
              {label}
            </Typography>
          </Box>
          <Box sx={{ flex: 1, minWidth: 0, px: 1.5, py: 0.75, display: 'flex', alignItems: 'center' }}>
            <Typography
              component="div"
              sx={{ fontSize: 13.5, fontWeight: 700, color: '#14172A', minWidth: 0, width: 1, wordBreak: 'break-word' }}
            >
              {value}
            </Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}

export function FieldTable({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ border: '1px solid #EEF0F5', borderRadius: '12px', bgcolor: 'common.white', overflow: 'hidden' }}>
      {children}
    </Box>
  );
}

// A report table with column titles (G26) — for rows that compare several
// values side by side (e.g. Indicator · Result · Policy). Same frame and
// colours as FieldTable: a shaded header row, then hairline-ruled rows. The
// first column reads as the row label; a row with fewer cells stretches its
// last cell over the rest; on xs each row stacks.
export function FieldColumnTable({
  columns,
  rows,
  template,
  hideHeader,
}: {
  columns: string[];
  rows: React.ReactNode[][];
  /** sm+ grid columns; equal widths by default. */
  template?: string;
  /** Drops the column-title row (the columns still set the cells). */
  hideHeader?: boolean;
}) {
  const gridTemplateColumns = { xs: '1fr', sm: template ?? `repeat(${columns.length}, minmax(0, 1fr))` };
  const cellSx = { px: 1.5, py: 0.75, minWidth: 0, display: 'flex', alignItems: 'center' };
  return (
    <FieldTable>
      {!hideHeader && (
        <Box
          data-row="header"
          sx={{ display: { xs: 'none', sm: 'grid' }, gridTemplateColumns, bgcolor: '#F5F6FA', borderBottom: '1px solid #EEF0F5' }}
        >
          {columns.map((column) => (
            <Box key={column} sx={cellSx}>
              <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#8891A6' }}>{column}</Typography>
            </Box>
          ))}
        </Box>
      )}
      {rows.map((row, rowIndex) => (
        <Box
          key={rowIndex}
          data-row={rowIndex}
          sx={{ display: 'grid', gridTemplateColumns, '&:not(:last-of-type)': { borderBottom: '1px solid #EEF0F5' } }}
        >
          {row.map((cell, cellIndex) => (
            <Box
              key={columns[cellIndex]}
              sx={{
                ...cellSx,
                bgcolor: cellIndex === 0 ? '#FAFBFD' : 'transparent',
                // A short row's last cell takes the remaining columns.
                gridColumn:
                  cellIndex === row.length - 1 && row.length < columns.length
                    ? { sm: `span ${columns.length - row.length + 1}` }
                    : undefined,
              }}
            >
              <Typography
                component="div"
                sx={{
                  fontSize: 13,
                  fontWeight: cellIndex === 0 ? 600 : 700,
                  color: cellIndex === 0 ? '#3B4256' : '#14172A',
                  minWidth: 0,
                  width: 1,
                  wordBreak: 'break-word',
                }}
              >
                {cell}
              </Typography>
            </Box>
          ))}
        </Box>
      ))}
    </FieldTable>
  );
}

// ----------------------------------------------------------------------
// Editable cells for a FieldTable / FieldColumnTable (G35) — a report table
// that is also the form (the Application Profile): borderless until hovered
// or focused, the same weight as a report value.
// ----------------------------------------------------------------------

const cellSx = {
  width: 1,
  fontSize: 13,
  fontWeight: 600,
  color: '#14172A',
  borderRadius: '8px',
  border: '1px solid transparent',
  px: 1,
  py: 0.25,
  '&:hover': { borderColor: '#EEF0F5' },
  '&.Mui-focused': { borderColor: '#3448B0', bgcolor: 'common.white' },
  '& input::placeholder': { color: '#98A1B3', fontWeight: 400, opacity: 1 },
} as const;

export function AdminCellInput({
  value,
  onChange,
  placeholder,
  prefix,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** e.g. ₱ */
  prefix?: string;
  ariaLabel: string;
}) {
  return (
    <InputBase
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      inputProps={{ 'aria-label': ariaLabel }}
      startAdornment={prefix ? <Box component="span" sx={{ mr: 0.5, color: '#8891A6' }}>{prefix}</Box> : undefined}
      sx={cellSx}
    />
  );
}

export function AdminCellSelect({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  ariaLabel: string;
}) {
  return (
    <Box
      component="select"
      value={value}
      aria-label={ariaLabel}
      onChange={(event: React.ChangeEvent<HTMLSelectElement>) => onChange(event.target.value)}
      sx={{
        ...cellSx,
        py: 0.75,
        font: 'inherit',
        fontSize: 13,
        fontWeight: 600,
        bgcolor: 'transparent',
        cursor: 'pointer',
        '&:focus': { outline: 'none', borderColor: '#3448B0', bgcolor: 'common.white' },
      }}
    >
      <option value="">Select…</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </Box>
  );
}

/** A value filled by an earlier step: the value, then a grey "from …". */
export function AdminCellSource({ value, source }: { value: string; source: string }) {
  return (
    <Box component="span" sx={{ fontWeight: 600, color: '#3B4256' }}>
      {value || '—'}
      <Box component="span" sx={{ ml: 0.75, fontSize: 11.5, fontWeight: 400, color: '#98A1B3' }}>
        from {source}
      </Box>
    </Box>
  );
}
