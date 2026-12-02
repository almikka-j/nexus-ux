'use client';

import type { ReactNode } from 'react';
import type { SxProps, Theme } from '@mui/material/styles';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';

import { Iconify } from 'src/components/iconify';

import { TONE_COLORS, adminCardSx, adminTypographySx, primaryNavyButtonSx, type SemanticTone } from './admin-tokens';

// ----------------------------------------------------------------------
// The global admin table, extracted from Account Solicitation's queue table
// (application-list-view.tsx) — the reference every admin data table now
// builds on instead of re-typing the recipe. Values: docs/225 §6.
// ----------------------------------------------------------------------

export const adminTableHeadRowSx = {
  '& th': {
    bgcolor: '#FBFBFD',
    borderBottom: '1px solid #E1E4ED',
    fontSize: 11,
    fontWeight: 700,
    color: '#8891A6',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    py: 1.5,
    px: 2,
  },
} as const;

export function adminTableBodyRowSx({ clickable = false }: { clickable?: boolean } = {}) {
  return {
    cursor: clickable ? 'pointer' : 'default',
    transition: 'background-color 0.12s ease',
    '&:last-of-type td': { borderBottom: 0 },
    // Rows are ruled with a dashed hairline; the header and frame stay solid (2026-11-14).
    '& td': { borderBottom: '1px dashed #EEF0F5', py: 1.375, px: 2 },
    '&:hover': clickable ? { bgcolor: '#FAFBFF' } : undefined,
  } as const;
}

// Search + filter bar above a table (Account Solicitation's toolbar).
export const adminTableToolbarSx = {
  p: 1,
  borderRadius: '16px',
  bgcolor: '#F7F8FB',
  border: '1px solid #EEF0F5',
} as const;

export function AdminTableCard({
  children,
  minWidth,
  compact = false,
  sx,
}: {
  children: ReactNode;
  minWidth?: number;
  /** Compact rows (2026-11-26): the report-table spacing — cells py 0.75 / px 1.5, header py 1 —
   * for lists inside a card (e.g. Presentation's Report List and attendees). */
  compact?: boolean;
  sx?: SxProps<Theme>;
}) {
  return (
    <TableContainer
      sx={{
        ...adminCardSx,
        p: 0,
        overflowX: 'auto',
        ...(compact && { '& thead th': { py: 1, px: 1.5 }, '& tbody td': { py: 0.75, px: 1.5 } }),
        ...(sx as object),
      }}
    >
      <Table sx={{ minWidth, tableLayout: 'fixed', borderCollapse: 'separate' }}>{children}</Table>
    </TableContainer>
  );
}

// Deterministic per-person avatar colour — the same person always gets the
// same colour across renders and pages.
const AVATAR_PALETTES = [
  { bg: '#EEF1FE', text: '#3448B0' },
  { bg: '#E7F8F0', text: '#0C8A4F' },
  { bg: '#FEF0D6', text: '#B36A05' },
  { bg: '#FDE2DF', text: '#B32C22' },
  { bg: '#F3E8FD', text: '#7C3AED' },
  { bg: '#E0F7FA', text: '#0E7490' },
];

export function getAdminAvatarPalette(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
}

const AVATAR_FONT_SIZE = { 30: 12.5, 52: 19, 60: 22 } as const;

export function AdminAvatar({ seed, name, size = 30 }: { seed: string; name: string; size?: 30 | 52 | 60 }) {
  const palette = getAdminAvatarPalette(seed);
  return (
    <Box
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: palette.bg,
        color: palette.text,
        fontSize: AVATAR_FONT_SIZE[size],
        fontWeight: size === 30 ? 700 : 800,
      }}
    >
      {name?.[0]?.toUpperCase() ?? '?'}
    </Box>
  );
}

// Avatar + name + sub-line (e.g. loan number) — the first column of a
// person-centred queue table.
export function AdminTablePrimaryCell({
  seed,
  title,
  subtitle,
  badge,
  onTitleClick,
  onSubtitleClick,
}: {
  seed: string;
  title: string;
  subtitle?: ReactNode;
  badge?: ReactNode;
  onTitleClick?: (event: React.MouseEvent) => void;
  /** Makes the sub-line its own link too (e.g. the loan number → the Application Profile, 2026-11-26). */
  onSubtitleClick?: (event: React.MouseEvent) => void;
}) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center">
      <AdminAvatar seed={seed} name={title} />
      <Stack spacing={0.15} sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" rowGap={0.5}>
          <Typography
            title={title}
            onClick={onTitleClick}
            sx={{
              fontSize: 13.5,
              fontWeight: 600,
              color: '#14172A',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: 220,
              ...(onTitleClick && {
                cursor: 'pointer',
                '&:hover': { color: '#1C2A6E', textDecoration: 'underline' },
              }),
            }}
          >
            {title}
          </Typography>
          {badge}
        </Stack>
        {subtitle && (
          <Typography
            onClick={onSubtitleClick}
            sx={{
              fontSize: 11.5,
              color: '#8891A6',
              fontVariantNumeric: 'tabular-nums',
              ...(onSubtitleClick && {
                cursor: 'pointer',
                alignSelf: 'flex-start',
                '&:hover': { color: '#1C2A6E', textDecoration: 'underline' },
              }),
            }}
          >
            {subtitle}
          </Typography>
        )}
      </Stack>
    </Stack>
  );
}

// A category label (Personal / CI Fee / Appraisal Report …) — names a kind,
// not a status, so it is a flat pill rather than a StatusBadge.
export function AdminTypePill({ label, tone = 'neutral' }: { label: string; tone?: SemanticTone }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        px: 1,
        py: 0.3,
        borderRadius: '6px',
        bgcolor: TONE_COLORS[tone].bg,
        color: TONE_COLORS[tone].text,
        fontSize: 11.5,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </Box>
  );
}

export function AdminTableEmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
}: {
  icon: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  /** A smaller box for a sub-list inside a section (e.g. the Application Profile's lists). */
  compact?: boolean;
}) {
  return (
    <Box sx={{ ...adminCardSx, p: compact ? 2.5 : { xs: 4, md: 6 }, textAlign: 'center' }}>
      <Iconify icon={icon} width={compact ? 32 : 48} sx={{ color: '#C7CCDA', mb: compact ? 1 : 2 }} />
      <Typography sx={compact ? { fontSize: 14, fontWeight: 700, color: '#14172A' } : adminTypographySx.cardTitle}>{title}</Typography>
      {description ? (
        <Typography sx={{ fontSize: compact ? 13 : 14, color: '#8891A6', mb: action ? (compact ? 1.5 : 2.5) : 0 }}>{description}</Typography>
      ) : (
        action && <Box sx={{ mb: compact ? 1.5 : 2.5 }} />
      )}
      {action}
    </Box>
  );
}

// A table row that reveals a full-width detail row (e.g. an application's
// loan releases). `cells` are the row's own <TableCell>s; a leading chevron
// cell is added here. Disabled rows (nothing to reveal) show no chevron.
export function AdminTableExpandableRow({
  cells,
  colSpan,
  expanded,
  onToggle,
  detail,
  disabled = false,
}: {
  cells: ReactNode;
  colSpan: number;
  expanded: boolean;
  onToggle: () => void;
  detail: ReactNode;
  disabled?: boolean;
}) {
  return (
    <>
      <TableRow
        onClick={disabled ? undefined : onToggle}
        aria-expanded={disabled ? undefined : expanded}
        sx={{ ...adminTableBodyRowSx({ clickable: !disabled }), ...(expanded && { '& td': { borderColor: '#EEF0F5', py: 1.375, px: 2, borderBottom: 0 } }) }}
      >
        <TableCell sx={{ width: 44 }}>
          {!disabled && (
            <Iconify
              icon="eva:chevron-down-fill"
              width={20}
              sx={{
                color: '#8891A6',
                transition: 'transform 0.15s ease',
                transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)',
              }}
            />
          )}
        </TableCell>
        {cells}
      </TableRow>
      <TableRow sx={{ '& > td': { p: 0, borderColor: '#EEF0F5', borderBottom: expanded ? undefined : 0 } }}>
        <TableCell colSpan={colSpan}>
          <Collapse in={expanded} unmountOnExit>
            <Box sx={{ bgcolor: '#FAFBFD', px: 2, py: 1.5 }}>{detail}</Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}

// ----------------------------------------------------------------------
// Editing a table row in place (G45, 2026-12-03 — first used by Reviews and Approval's Collateral
// Amendments): Edit opens the row's fields right under that line, inside the table, on a grey band
// (#F5F6FA) that fills the full width edge to edge — no white margin, no card — and the row being
// edited takes the same grey, so the two read as one. Fields are the in-place edit fields
// (adminFieldSx, 12px gaps, three per row); small grey Cancel + small navy Save on the right. Row
// actions stay small neutral icon buttons (`adminRowIconButtonSx` — pencil / trash, light grey → navy on
// hover, never red).

const EDITING_GREY = '#F5F6FA';

/** The row being edited (an MUI table row) — the edit's grey, no rule under it. Spread after `adminTableBodyRowSx()`. */
export const adminTableEditingRowSx = { '& td': { borderBottom: 0, bgcolor: EDITING_GREY } } as const;

/** The row being edited in a grid table (`FieldColumnTable`) — the edit's grey. */
export const adminGridEditingRowSx = { bgcolor: EDITING_GREY } as const;

/** A row's Edit / Remove icon buttons (18px duotone icons). */
export const adminRowIconButtonSx = { color: '#A0A7B5', '&:hover': { color: '#1C2A6E', bgcolor: '#F1F3F8' } } as const;

/**
 * The edit itself — the fields and Cancel / Save on the full-width grey band, continuing the row
 * above it. `AdminTableEditRow` puts it in a table row; a grid table (`FieldColumnTable
 * rowDetail`, the Application Profile's lists) uses it directly under the row being edited.
 */
export function AdminTableEditPanel({
  saveLabel = 'Save Changes',
  onCancel,
  onSave,
  saveDisabled = false,
  children,
}: {
  saveLabel?: string;
  onCancel: () => void;
  onSave: () => void;
  /** Save stays disabled until the required inputs are in. */
  saveDisabled?: boolean;
  children: ReactNode;
}) {
  return (
    // Full width, edge to edge; 12px sides like the cells. A very subtle dashed line, edge to edge,
    // separates the row above from its form; 16px under it for the outlined labels.
    <Box sx={{ ...adminGridEditingRowSx, borderTop: '1px dashed #EEF0F5', px: 1.5, pt: 2, pb: 1.5 }}>
      {children}
      <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mt: 1.5 }}>
        <Button size="small" onClick={onCancel} sx={{ color: '#5A6273' }}>
          Cancel
        </Button>
        <Button size="small" variant="contained" onClick={onSave} disabled={saveDisabled} sx={{ ...primaryNavyButtonSx, px: 2, fontWeight: 700 }}>
          {saveLabel}
        </Button>
      </Stack>
    </Box>
  );
}

export function AdminTableEditRow({
  colSpan,
  ...panel
}: {
  colSpan: number;
  saveLabel?: string;
  onCancel: () => void;
  onSave: () => void;
  /** Save stays disabled until the required inputs are in. */
  saveDisabled?: boolean;
  children: ReactNode;
}) {
  return (
    // `td.MuiTableCell-root` outranks a compact table's `tbody td` padding (the white edges).
    <TableRow sx={{ '& > td.MuiTableCell-root': { p: 0, borderBottom: '1px dashed #EEF0F5' }, '&:last-of-type > td.MuiTableCell-root': { borderBottom: 0 } }}>
      <TableCell colSpan={colSpan}>
        <AdminTableEditPanel {...panel} />
      </TableCell>
    </TableRow>
  );
}
