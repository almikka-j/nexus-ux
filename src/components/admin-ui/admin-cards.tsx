'use client';

import type { ReactNode } from 'react';

import { cloneElement, isValidElement } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ButtonGroup from '@mui/material/ButtonGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { Iconify } from 'src/components/iconify';

import {
  TONE_COLORS,
  adminCardSx,
  adminTypographySx,
  outlinedNavyButtonSx,
  type SemanticTone,
  primaryNavyButtonSx,
} from './admin-tokens';
import { StatusBadge } from './status-badge';

// ----------------------------------------------------------------------
// Shared card patterns for the bottom of process and approval pages
// (docs/225 §6): the preview row, the decision card, the fact-chip strip,
// an inline notice, and the approval status copy (G9–G13).
// ----------------------------------------------------------------------

/** "View the full … generated from everything above." + a Preview button. */
export function AdminPreviewCard({
  text,
  buttonLabel,
  onClick,
  disabled = false,
  disabledText,
  icon = 'solar:document-text-bold-duotone',
  secondary,
  title,
}: {
  /** With a title (2026-12-23) the card reads like the others: a card title over the text as its subtitle. */
  title?: string;
  text: string;
  buttonLabel: string;
  onClick: () => void;
  disabled?: boolean;
  disabledText?: string;
  icon?: string;
  /** A second outlined button before the preview (2026-12-16) — e.g. Edit beside Preview on a document
   * card; same size and style, so the cards stay alike. */
  secondary?: { label: string; onClick: () => void; icon?: string; disabled?: boolean };
}) {
  return (
    <Box sx={adminCardSx}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        spacing={1.5}
      >
        {title ? (
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
            <Typography component="div" sx={adminTypographySx.denseSubtitle}>
              {disabled && disabledText ? disabledText : text}
            </Typography>
          </Box>
        ) : (
          <Stack direction="row" spacing={1} alignItems="center">
            <Iconify icon={icon} width={18} sx={{ color: '#5A6273', flexShrink: 0 }} />
            <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
              {disabled && disabledText ? disabledText : text}
            </Typography>
          </Stack>
        )}
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          {secondary && (
            <Button
              onClick={secondary.onClick}
              disabled={secondary.disabled}
              variant="outlined"
              startIcon={<Iconify icon={secondary.icon ?? 'solar:pen-bold-duotone'} width={18} />}
              sx={{ ...outlinedNavyButtonSx, px: 2, flexShrink: 0 }}
            >
              {secondary.label}
            </Button>
          )}
          <Button
            onClick={onClick}
            disabled={disabled}
            variant="outlined"
            startIcon={<Iconify icon={icon} width={18} />}
            sx={{ ...outlinedNavyButtonSx, px: 2, flexShrink: 0 }}
          >
            {buttonLabel}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}

export type AdminDecisionAction = {
  label: string;
  onClick: () => void;
  icon?: string;
  disabled?: boolean;
  tone?: 'success' | 'primary' | 'neutral' | 'destructive';
};

const CONTAINED_TONES = {
  success: { bgcolor: '#12B76A', '&:hover': { bgcolor: '#0C8A4F' } },
  primary: primaryNavyButtonSx,
} as const;

const OUTLINED_TONES = {
  neutral: {
    color: '#5A6273',
    borderColor: '#C7CCDA',
    '&:hover': { color: '#1C2A6E', borderColor: '#1C2A6E', bgcolor: '#F5F7FF' },
  },
  destructive: {
    color: '#B32C22',
    borderColor: '#F3C4BE',
    '&:hover': { borderColor: '#B32C22', bgcolor: 'rgba(179,44,34,0.04)' },
  },
} as const;

function DecisionButton({ action, variant }: { action: AdminDecisionAction; variant: 'contained' | 'outlined' }) {
  const tone = action.tone ?? (variant === 'contained' ? 'success' : 'neutral');
  const toneSx =
    variant === 'contained'
      ? CONTAINED_TONES[tone === 'primary' ? 'primary' : 'success']
      : OUTLINED_TONES[tone === 'destructive' ? 'destructive' : 'neutral'];
  const defaultIcon = variant === 'contained' ? 'solar:check-circle-bold-duotone' : 'solar:close-circle-bold-duotone';
  return (
    <Button
      onClick={action.onClick}
      disabled={action.disabled}
      variant={variant}
      startIcon={<Iconify icon={action.icon ?? defaultIcon} width={18} />}
      sx={{ borderRadius: '10px', px: 2.5, ...toneSx }}
    >
      {action.label}
    </Button>
  );
}

/** Title + subtitle + primary/secondary actions; `resolved` replaces the actions.
 * Single action (2026-12-14): with only `primary` — no secondary / more / notice (fields) / headerAction —
 * the button sits at the right of the title, like the Preview card's, and the card is one row shorter.
 * Cards with fields or several decisions keep their buttons below. */
export function AdminDecisionCard({
  title,
  subtitle,
  primary,
  secondary,
  more,
  resolved,
  notice,
  headerAction,
}: {
  title: string;
  subtitle: ReactNode;
  /** Top right of the card, beside the title (2026-12-10) — a small undo-style action that is not
   * a decision, e.g. Reviews and Approval's Clear Deferred. */
  headerAction?: ReactNode;
  primary?: AdminDecisionAction;
  secondary?: AdminDecisionAction;
  /** Extra actions after the primary pair: outlined navy (e.g. Reload, Save All), or
   * styled like `secondary` when given a `tone` (e.g. a third decision). */
  more?: AdminDecisionAction[];
  resolved?: { tone: SemanticTone; message: ReactNode; icon?: string };
  notice?: ReactNode;
}) {
  const inline = !!primary && !secondary && !more?.length && !notice && !headerAction && !resolved;
  return (
    <Box sx={adminCardSx}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={inline ? { xs: 'flex-start', sm: 'center' } : 'flex-start'}
        gap={1.5}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
          <Typography sx={adminTypographySx.denseSubtitle}>{subtitle}</Typography>
        </Box>
        {headerAction && <Box sx={{ flexShrink: 0 }}>{headerAction}</Box>}
        {inline && primary && (
          <Box sx={{ flexShrink: 0 }}>
            <DecisionButton action={primary} variant="contained" />
          </Box>
        )}
      </Stack>
      {notice && <Box sx={{ mt: 2 }}>{notice}</Box>}
      {resolved ? (
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mt: 2 }}>
          <Iconify
            icon={
              resolved.icon ??
              (resolved.tone === 'error' ? 'solar:close-circle-bold-duotone' : 'solar:check-circle-bold-duotone')
            }
            width={20}
            sx={{ color: TONE_COLORS[resolved.tone].text, flexShrink: 0 }}
          />
          <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>{resolved.message}</Typography>
        </Stack>
      ) : (
        !inline &&
        (primary || secondary || more?.length) && (
          <Stack direction="row" spacing={1.5} flexWrap="wrap" rowGap={1.5} sx={{ mt: 2 }}>
            {primary && <DecisionButton action={primary} variant="contained" />}
            {secondary && <DecisionButton action={secondary} variant="outlined" />}
            {more?.map((action) =>
              action.tone ? (
                <DecisionButton key={action.label} action={action} variant="outlined" />
              ) : (
              <Button
                key={action.label}
                onClick={action.onClick}
                disabled={action.disabled}
                variant="outlined"
                startIcon={action.icon ? <Iconify icon={action.icon} width={18} /> : undefined}
                sx={{ ...outlinedNavyButtonSx, px: 2.5 }}
              >
                {action.label}
              </Button>
              )
            )}
          </Stack>
        )
      )}
    </Box>
  );
}

/** One label-over-value cell of an AdminFactChipRow. */
export function AdminFactChip({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Stack spacing={0.25} sx={{ px: 1.75, py: 1, minWidth: 0, flex: '1 1 128px' }}>
      <Typography
        title={label}
        sx={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          color: '#9AA2B4',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {label}
      </Typography>
      <Typography
        title={typeof value === 'string' ? value : undefined}
        sx={{
          fontSize: 13.5,
          fontWeight: 700,
          color: '#14172A',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {value || '—'}
      </Typography>
    </Stack>
  );
}

/** A quick-read strip of AdminFactChips (docs/225 §6 FactChip recipe). */
export function AdminFactChipRow({ children }: { children: ReactNode }) {
  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      sx={{
        borderRadius: '12px',
        border: '1px solid #EEF0F5',
        bgcolor: '#FAFBFD',
        overflow: 'hidden',
        '& > div:not(:last-of-type)': { borderRight: { xs: 'none', sm: '1px solid #EEF0F5' } },
      }}
    >
      {children}
    </Stack>
  );
}

const NOTICE_ICON = {
  neutral: 'solar:info-circle-bold-duotone',
  info: 'solar:info-circle-bold-duotone',
  warning: 'solar:danger-triangle-bold-duotone',
  error: 'solar:danger-triangle-bold-duotone',
  success: 'solar:check-circle-bold-duotone',
} as const;

/** A tinted inline message, e.g. "Approval needed before endorsement". */
export function AdminNotice({
  tone,
  title,
  children,
  action,
}: {
  /** 'neutral' is a quiet grey note (e.g. Call Report's "Reconsidered" note). */
  tone: 'neutral' | 'info' | 'warning' | 'success' | 'error';
  title?: string;
  children: ReactNode;
  /** A button at the right (stacks under the text on xs). */
  action?: ReactNode;
}) {
  return (
    <Stack
      direction="row"
      spacing={1.25}
      alignItems="flex-start"
      sx={{
        p: 1.5,
        borderRadius: '10px',
        bgcolor: tone === 'neutral' ? '#FAFBFD' : TONE_COLORS[tone].bg,
        // Neutral matches the other grey panels (AI review boxes).
        ...(tone === 'neutral' && { border: '1px solid #EEF0F5' }),
      }}
    >
      <Iconify
        icon={NOTICE_ICON[tone]}
        width={18}
        sx={{ color: tone === 'neutral' ? '#8891A6' : TONE_COLORS[tone].text, flexShrink: 0, mt: 0.1 }}
      />
      <Box sx={{ minWidth: 0, flex: action ? 1 : undefined }}>
        {title && (
          <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: tone === 'neutral' ? '#14172A' : TONE_COLORS[tone].text }}>
            {title}
          </Typography>
        )}
        <Typography component="div" sx={{ fontSize: 12.5, color: '#5A6273', lineHeight: 1.55 }}>
          {children}
        </Typography>
        {action && <Box sx={{ mt: 1, display: { sm: 'none' } }}>{action}</Box>}
      </Box>
      {action && <Box sx={{ flexShrink: 0, display: { xs: 'none', sm: 'block' } }}>{action}</Box>}
    </Stack>
  );
}

export type ApprovalStatus = 'not-submitted' | 'pending-approval' | 'approved' | 'declined';

/** One status label/tone per approval stage, shared by lists and detail pages. */
export const APPROVAL_STATUS_COPY: Record<ApprovalStatus, { label: string; tone: SemanticTone }> = {
  'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
  'pending-approval': { label: 'For Approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  declined: { label: 'Declined', tone: 'error' },
};

/**
 * The header card at the top of every approval detail page: an icon tile,
 * the applicant (title) and "App No. · email" (subtitle), the request's
 * status, then a fact-chip strip of the request's key details — and, optionally (2026-12-10), a
 * divider and a row of report buttons under it, like the Application Details card of the process
 * pages (AdminOverflowActions, G43: one line, the rest in ⋯).
 */
export function AdminApprovalHeaderCard({
  icon = 'solar:document-text-bold-duotone',
  title,
  subtitle,
  status,
  chips,
  actions,
}: {
  /** Defaults to the original report icon — every approval page uses it. */
  icon?: string;
  title: string;
  subtitle: ReactNode;
  status: { tone: SemanticTone; label: string };
  chips: { label: string; value: ReactNode }[];
  /** Report buttons under the chips — pass an `<AdminOverflowActions>` (e.g. the reports an
   * approver weighs the request against). */
  actions?: ReactNode;
}) {
  return (
    <Box sx={adminCardSx}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        spacing={1.5}
      >
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
          <Box
            sx={{
              width: 42,
              height: 42,
              flexShrink: 0,
              borderRadius: '12px',
              display: 'grid',
              placeItems: 'center',
              bgcolor: TONE_COLORS.info.bg,
            }}
          >
            <Iconify icon={icon} width={20} sx={{ color: '#1C2A6E' }} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
            <Typography sx={{ ...adminTypographySx.denseSubtitle, wordBreak: 'break-word' }}>{subtitle}</Typography>
          </Box>
        </Stack>
        <Box sx={{ flexShrink: 0 }}>
          <StatusBadge tone={status.tone} label={status.label} />
        </Box>
      </Stack>
      <Box sx={{ mt: 2 }}>
        <AdminFactChipRow>
          {chips.map((chip) => (
            <AdminFactChip key={chip.label} label={chip.label} value={chip.value} />
          ))}
        </AdminFactChipRow>
      </Box>
      {actions ? <Box sx={{ mt: 2.5, pt: 2.5, borderTop: '1px solid #EEF0F5' }}>{actions}</Box> : null}
    </Box>
  );
}

/** Prepared By / Noted By sign-off cells at the foot of a report form. */
export function AdminSignOff({
  entries,
}: {
  entries: { label: string; name: string; meta?: string; pending?: boolean }[];
}) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
      {entries.map((entry) => (
        <Box
          key={entry.label}
          sx={{ flex: 1, minWidth: 0, p: 1.75, borderRadius: '12px', border: '1px solid #EEF0F5', bgcolor: '#FAFBFD' }}
        >
          <Typography
            sx={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#9AA2B4' }}
          >
            {entry.label}
          </Typography>
          <Typography
            sx={{
              mt: 0.5,
              fontSize: 13,
              fontWeight: entry.pending ? 600 : 700,
              color: entry.pending ? '#8891A6' : '#14172A',
            }}
          >
            {entry.pending ? 'Pending review' : entry.name}
          </Typography>
          {entry.meta && <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{entry.meta}</Typography>}
        </Box>
      ))}
    </Stack>
  );
}

/** Sign-off date/time: "Nov 5, 2026 · 09:05 AM" ("—" when not stamped). */
export function formatSignOffDate(iso: string | null | undefined) {
  if (!iso) return '—';
  const date = new Date(iso);
  const day = date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  const time = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  return `${day} · ${time}`;
}

/** Every report's closing sign-off: a "Sign-off" section header over AdminSignOff. */
export function AdminReportSignOff({ entries }: { entries: Parameters<typeof AdminSignOff>[0]['entries'] }) {
  return (
    <Stack spacing={1.25}>
      <AdminNumberedSectionHeader title="Sign-off" />
      <AdminSignOff entries={entries} />
    </Stack>
  );
}

/** A navy segmented control — filter tabs with counts, or a kind toggle (G18). */
export function AdminSegmentedControl<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
}) {
  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      value={value}
      onChange={(_event, next: T | null) => {
        if (next) onChange(next);
      }}
      sx={{
        flexShrink: 0,
        '& .MuiToggleButton-root': {
          gap: 0.75,
          px: 1.5,
          py: 0.5,
          textTransform: 'none',
          fontSize: 12.5,
          fontWeight: 700,
          borderColor: '#DDE1EA',
          color: '#5A6273',
          '&.Mui-selected': { bgcolor: '#1C2A6E', color: 'common.white', '&:hover': { bgcolor: '#14205A' } },
        },
      }}
    >
      {options.map((option) => (
        <ToggleButton key={option.value} value={option.value}>
          {option.label}
          {option.count !== undefined && (
            <Box
              component="span"
              sx={{
                minWidth: 18,
                px: 0.5,
                borderRadius: '999px',
                fontSize: 11,
                lineHeight: '18px',
                bgcolor: value === option.value ? 'rgba(255,255,255,0.18)' : '#EEF0F5',
              }}
            >
              {option.count}
            </Box>
          )}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

/** "① LOAN — who & what": the label above one group of form fields; the number is optional (G19). */
export function AdminFormGroupLabel({
  index,
  title,
  hint,
  action,
}: {
  index?: number;
  title: string;
  hint?: string;
  /** Shown at the right of the row (2026-12-15), e.g. the group's "+ Add …" button. */
  action?: ReactNode;
}) {
  return (
    <Stack direction="row" alignItems="center" spacing={1}>
      {index !== undefined && (
        <Box
          sx={{
            width: 20,
            height: 20,
            flexShrink: 0,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            fontSize: 11,
            fontWeight: 800,
            color: TONE_COLORS.info.text,
            bgcolor: TONE_COLORS.info.bg,
          }}
        >
          {index}
        </Box>
      )}
      <Typography
        sx={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#3B4256' }}
      >
        {title}
      </Typography>
      {hint && <Typography sx={{ fontSize: 11.5, color: '#9AA2B4' }}>— {hint}</Typography>}
      {action && <Box sx={{ ml: 'auto !important', flexShrink: 0 }}>{action}</Box>}
    </Stack>
  );
}

/** Pill section header for read-only reports (light-blue bar, uppercase navy label). */
export function AdminNumberedSectionHeader({
  index,
  title,
  action,
}: {
  index?: string;
  title: string;
  /** Shown at the right (e.g. a status badge). */
  action?: ReactNode;
}) {
  return (
    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ px: 2, py: 1.25, borderRadius: '10px', bgcolor: '#EEF1FE' }}>
      <Typography
        sx={{ flex: 1, fontSize: 12.5, fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', color: '#1C2A6E' }}
      >
        {index ? `${index}. ${title}` : title}
      </Typography>
      {action}
    </Stack>
  );
}

/** The Call Report validation-style tab buttons for a single choice (G22). */
export function AdminChoiceTabs<T extends string>({
  value,
  options,
  onChange,
  disabled,
}: {
  value: T | '';
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  /** Read-only: the pick still shows, dimmed. */
  disabled?: boolean;
}) {
  return (
    <ButtonGroup size="small" disabled={disabled} sx={{ flexShrink: 0, maxWidth: '100%', overflowX: 'auto' }}>
      {options.map((option) => (
        <Button
          key={option.value}
          onClick={() => onChange(option.value)}
          variant={value === option.value ? 'contained' : 'outlined'}
          sx={
            value === option.value
              ? {
                  bgcolor: '#1C2A6E',
                  borderColor: '#1C2A6E',
                  whiteSpace: 'nowrap',
                  '&:hover': { bgcolor: '#14205A' },
                  '&.Mui-disabled': { bgcolor: '#1C2A6E', color: 'common.white', opacity: 0.55 },
                }
              : { color: '#5A6273', borderColor: '#D2D6E0', whiteSpace: 'nowrap' }
          }
        >
          {option.label}
        </Button>
      ))}
    </ButtonGroup>
  );
}

/** A labelled single choice as one form row — label left, tab buttons right, divider below (G22). */
export function AdminChoiceRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: ReactNode;
  value: T | '';
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <Box sx={{ py: 1.5, borderBottom: '1px solid #EEF0F5' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'flex-start', sm: 'center' }}>
        <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', flex: 1, minWidth: 0 }}>{label}</Typography>
        <AdminChoiceTabs value={value} options={options} onChange={onChange} />
      </Stack>
    </Box>
  );
}

/** The normal form field: the label above (fieldLabel), then the field (G28). */
export function AdminLabeledField({
  label,
  children,
  helper,
  badge,
}: {
  label: ReactNode;
  children: ReactNode;
  /** Small grey note under the field (e.g. where the value came from). */
  helper?: ReactNode;
  /** Shown at the right of the label (e.g. a "Changed" / "Override" badge). */
  badge?: ReactNode;
}) {
  // One label style (2026-11-14): a text / select field carries its name on the
  // border (outlined label), like the Application Profile and the Call Report.
  // Group controls (radios, checklists, an upload) keep the label above.
  const outlined =
    isValidElement(children) &&
    (children.type === TextField || (children.type as { outlinedLabel?: boolean }).outlinedLabel === true);
  if (outlined) {
    const field = children as React.ReactElement<{ label?: ReactNode; InputLabelProps?: object; sx?: unknown }>;
    const ownSx = field.props.sx;
    return (
      <Box sx={{ minWidth: 0 }}>
        {badge && (
          <Stack direction="row" justifyContent="flex-end" sx={{ mb: 0.5 }}>
            {badge}
          </Stack>
        )}
        {cloneElement(field, {
          label,
          InputLabelProps: { ...field.props.InputLabelProps, shrink: true },
          // The notch fits the 12px floating label (as adminFieldSx does).
          sx: [{ '& .MuiOutlinedInput-notchedOutline legend': { fontSize: 12 } }, ...(Array.isArray(ownSx) ? ownSx : [ownSx])],
        })}
        {helper && <Typography sx={{ mt: 0.5, fontSize: 11.5, color: '#8891A6', lineHeight: 1.4 }}>{helper}</Typography>}
      </Box>
    );
  }
  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mb: 0.75 }}>
        <Typography sx={adminTypographySx.fieldLabel}>{label}</Typography>
        {badge}
      </Stack>
      {children}
      {helper && <Typography sx={{ mt: 0.5, fontSize: 11.5, color: '#8891A6', lineHeight: 1.4 }}>{helper}</Typography>}
    </Box>
  );
}

/**
 * A form table (G31): an uppercase column-title row, then hairline-ruled
 * rows of fields; `numbered` prefixes the first cell with 1., 2., … On xs
 * each row stacks. For editable lists like Credit Scoring's screening.
 */
export function AdminFormTable({
  columns,
  template,
  rows,
  numbered,
}: {
  columns: string[];
  /** md+ grid columns. */
  template: string;
  rows: { key: string; cells: ReactNode[] }[];
  numbered?: boolean;
}) {
  const gridSx = { display: 'grid', gridTemplateColumns: { xs: '1fr', md: template }, columnGap: 2, alignItems: 'center' };
  return (
    <Box>
      <Box sx={{ ...gridSx, display: { xs: 'none', md: 'grid' }, py: 1, borderBottom: '1px solid #EEF0F5' }}>
        {columns.map((column, index) => (
          <Typography
            key={column}
            sx={{
              fontSize: 10.5,
              fontWeight: 700,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: '#8891A6',
              pl: numbered && index === 0 ? 3 : 0,
            }}
          >
            {column}
          </Typography>
        ))}
      </Box>
      {rows.map((row, rowIndex) => (
        <Box key={row.key} sx={{ ...gridSx, rowGap: 1, py: 1.25, borderBottom: '1px solid #EEF0F5' }}>
          {row.cells.map((cell, cellIndex) =>
            numbered && cellIndex === 0 ? (
              <Stack key={cellIndex} direction="row" spacing={1} sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: 12, color: '#8891A6', minWidth: 16 }}>{rowIndex + 1}.</Typography>
                <Box sx={{ minWidth: 0, flex: 1 }}>{cell}</Box>
              </Stack>
            ) : (
              <Box key={cellIndex} sx={{ minWidth: 0 }}>
                {cell}
              </Box>
            )
          )}
        </Box>
      ))}
    </Box>
  );
}

/** A form field on one line — label left (35%), the field right, divider below; stacks on xs (G24). */
export function AdminFieldRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <Box sx={{ py: 1.5, borderBottom: '1px solid #EEF0F5' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.75, sm: 2 }} alignItems={{ xs: 'stretch', sm: 'flex-start' }}>
        <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', width: { sm: '35%' }, flexShrink: 0, pt: { sm: 1 } }}>
          {label}
        </Typography>
        <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
      </Stack>
    </Box>
  );
}

/** A checklist — small checkboxes in two columns (one on xs); returns the ticked values in option order (G23). */
export function AdminChecklist<T extends string>({
  options,
  selected,
  disabled,
  row,
  onChange,
}: {
  options: { value: T; label: string }[];
  selected: T[];
  /** Read-only: sheet-style marks (navy ✓ box + bold label for ticked), not greyed-out checkboxes. */
  disabled?: boolean;
  /** One wrapping line instead of the two-column grid. */
  row?: boolean;
  onChange: (selected: T[]) => void;
}) {
  const toggle = (value: T) => {
    const next = selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value];
    onChange(options.map((option) => option.value).filter((item) => next.includes(item)));
  };
  return (
    <Box
      sx={
        row
          ? { display: 'flex', flexWrap: 'wrap', columnGap: 3 }
          : { display: 'grid', columnGap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }
      }
    >
      {disabled
        ? options.map((option) => {
            const checked = selected.includes(option.value);
            return (
              <Stack key={option.value} direction="row" spacing={1} alignItems="center" sx={{ py: 0.75 }}>
                <Box
                  data-checked={checked}
                  sx={{
                    width: 16,
                    height: 16,
                    flexShrink: 0,
                    borderRadius: '4px',
                    border: `1.5px solid ${checked ? '#1C2A6E' : '#C7CEEA'}`,
                    bgcolor: checked ? '#1C2A6E' : 'common.white',
                    color: 'common.white',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 11,
                    fontWeight: 800,
                    lineHeight: 1,
                  }}
                >
                  {checked ? '✓' : null}
                </Box>
                <Typography
                  sx={{ fontSize: 13, fontWeight: checked ? 700 : 500, color: checked ? '#14172A' : '#5A6273' }}
                >
                  {option.label}
                </Typography>
              </Stack>
            );
          })
        : options.map((option) => (
            <FormControlLabel
              key={option.value}
              control={
                <Checkbox size="small" checked={selected.includes(option.value)} onChange={() => toggle(option.value)} />
              }
              label={<Typography sx={{ fontSize: 13 }}>{option.label}</Typography>}
            />
          ))}
    </Box>
  );
}

/** One repeatable entry in a form list — badge, optional title, Remove (G20). */
export function AdminEntryCard({
  label,
  title,
  onRemove,
  children,
}: {
  label: string;
  title?: ReactNode;
  onRemove?: () => void;
  children: ReactNode;
}) {
  return (
    <Box sx={{ p: 2, borderRadius: '12px', border: '1px solid #EEF0F5', bgcolor: '#FAFBFD' }}>
      <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mb: 1.5 }}>
        <StatusBadge tone="info" label={label} />
        <Typography sx={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 700, color: '#14172A' }} noWrap>
          {title}
        </Typography>
        {onRemove && (
          <Button
            onClick={onRemove}
            size="small"
            startIcon={<Iconify icon="solar:trash-bin-trash-bold-duotone" width={15} />}
            sx={{ color: '#5A6273', '&:hover': { bgcolor: '#F5F6FA' } }}
          >
            Remove
          </Button>
        )}
      </Stack>
      {children}
    </Box>
  );
}

/** "+ Add …" under a list of AdminEntryCards (G20). */
export function AdminAddEntryButton({ label, onClick, disabled = false }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <Button
      onClick={onClick}
      disabled={disabled}
      variant="outlined"
      size="small"
      startIcon={<Iconify icon="solar:add-circle-bold-duotone" width={18} />}
      sx={{ ...outlinedNavyButtonSx, alignSelf: 'flex-start' }}
    >
      {label}
    </Button>
  );
}
