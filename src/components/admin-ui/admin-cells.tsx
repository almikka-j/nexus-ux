'use client';

import { useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import InputBase from '@mui/material/InputBase';
import IconButton from '@mui/material/IconButton';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------
// Editable cells for a FieldTable / FieldColumnTable (G35) — a report table
// that is also the form (the Application Profile): borderless until hovered
// or focused, the same weight as a report value.
//
// - AdminCellInput / AdminCellSelect: a field filled here. `onCommit`
//   reports a finished change (on blur / pick) for the audit trail; `edit`
//   shows the subtle edited mark.
// - AdminCellAuto: a value filled by an earlier step — a link icon (tooltip
//   "From the …", click opens the source) and, when `onSave` is given, a
//   pencil to correct it here (the change goes to the audit trail).
// - AdminEditedChip: the subtle edited mark (a grey history icon); its
//   tooltip lists every change — who, when, and from what to what —
//   newest first, so changes pile up rather than replace each other.
// ----------------------------------------------------------------------

export type AdminCellChange = { by: string; at: string; from: string; to: string };
/** The latest change, plus every change to the field (newest first) when known. */
export type AdminCellEdit = { by: string; at: string; from: string; history?: AdminCellChange[] };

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
  '& input::placeholder': { color: '#8891A6', fontWeight: 400, opacity: 1 },
} as const;

const when = (iso: string) =>
  `${new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })} · ${new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;

// Subtle on purpose: a small grey history icon (amber on hover); the
// tooltip carries who changed it, when, and what it was.
function EditHistory({ edit }: { edit: AdminCellEdit }) {
  const changes = edit.history?.length ? edit.history : [{ ...edit, to: '' }];
  return (
    <Box sx={{ py: 0.25, maxWidth: 320 }}>
      <Box sx={{ fontSize: 11, fontWeight: 700, opacity: 0.7, mb: 0.75 }}>
        {changes.length === 1 ? 'Edited once' : `Edited ${changes.length} times`} · newest first
      </Box>
      {changes.map((change, index) => (
        <Box key={`${change.at}-${index}`} sx={{ fontSize: 11.5, lineHeight: 1.45, '& + &': { mt: 0.75, pt: 0.75, borderTop: '1px solid rgba(255,255,255,0.16)' } }}>
          <Box sx={{ fontWeight: 700 }}>{change.by}</Box>
          <Box sx={{ opacity: 0.75 }}>{when(change.at)}</Box>
          <Box>
            “{change.from || '—'}”{change.to ? ` → “${change.to}”` : ''}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

export function AdminEditedChip({ edit, title }: { edit: AdminCellEdit; title?: string }) {
  return (
    <Tooltip title={title ?? <EditHistory edit={edit} />}>
      <Box
        component="span"
        tabIndex={0}
        aria-label={edit.history && edit.history.length > 1 ? `Edited ${edit.history.length} times` : 'Edited'}
        sx={{
          display: 'inline-flex',
          flexShrink: 0,
          color: '#B0B8CC',
          cursor: 'help',
          '&:hover, &:focus-visible': { color: '#B36A05', outline: 'none' },
        }}
      >
        <Iconify icon="solar:history-bold-duotone" width={14} />
      </Box>
    </Tooltip>
  );
}

export function AdminCellInput({
  value,
  onChange,
  onCommit,
  edit,
  placeholder,
  prefix,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  /** A finished change (on blur), with the value before it. */
  onCommit?: (from: string, to: string) => void;
  edit?: AdminCellEdit;
  placeholder?: string;
  /** e.g. ₱ */
  prefix?: string;
  ariaLabel: string;
}) {
  const before = useRef(value);
  return (
    <InputBase
      value={value}
      onFocus={() => {
        before.current = value;
      }}
      onBlur={() => {
        if (onCommit && before.current !== value) onCommit(before.current, value);
      }}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      inputProps={{ 'aria-label': ariaLabel }}
      startAdornment={prefix ? <Box component="span" sx={{ mr: 0.5, color: '#8891A6' }}>{prefix}</Box> : undefined}
      endAdornment={edit ? <AdminEditedChip edit={edit} /> : undefined}
      sx={cellSx}
    />
  );
}

export function AdminCellSelect({
  value,
  options,
  onChange,
  onCommit,
  edit,
  ariaLabel,
}: {
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  onCommit?: (from: string, to: string) => void;
  edit?: AdminCellEdit;
  ariaLabel: string;
}) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, width: 1 }}>
      <Box
        component="select"
        value={value}
        aria-label={ariaLabel}
        onChange={(event: React.ChangeEvent<HTMLSelectElement>) => {
          onChange(event.target.value);
          if (onCommit && event.target.value !== value) onCommit(value, event.target.value);
        }}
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
      {edit && <AdminEditedChip edit={edit} />}
    </Box>
  );
}

export function AdminCellAuto({
  value,
  source,
  sourceUrl,
  onSave,
  edit,
  ariaLabel,
}: {
  value: string;
  /** e.g. "application", "Call Report" */
  source: string;
  /** Opens where the value came from (new tab). */
  sourceUrl?: string;
  /** Lets the officer correct it here. */
  onSave?: (value: string) => void;
  edit?: AdminCellEdit;
  ariaLabel: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (editing && onSave) {
    const save = () => {
      setEditing(false);
      if (draft !== value) onSave(draft);
    };
    return (
      <InputBase
        autoFocus
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') save();
          if (event.key === 'Escape') {
            setDraft(value);
            setEditing(false);
          }
        }}
        inputProps={{ 'aria-label': ariaLabel }}
        sx={{ ...cellSx, borderColor: '#3448B0', bgcolor: 'common.white' }}
      />
    );
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, width: 1, minWidth: 0, px: 1, '&:hover .cell-edit': { opacity: 1 } }}>
      <Box component="span" sx={{ fontSize: 13, fontWeight: 600, color: '#3B4256', minWidth: 0, wordBreak: 'break-word' }}>
        {value || '—'}
      </Box>
      <Tooltip title={`From the ${source}${sourceUrl ? ' — click to open it' : ''}`}>
        <IconButton
          size="small"
          aria-label={`From the ${source}`}
          onClick={sourceUrl ? () => window.open(sourceUrl, '_blank', 'noopener,noreferrer') : undefined}
          sx={{ p: 0.25, color: '#B0B8CC', '&:hover': { color: '#3448B0' } }}
        >
          <Iconify icon="solar:link-round-bold-duotone" width={14} />
        </IconButton>
      </Tooltip>
      {edit && <AdminEditedChip edit={edit} />}
      {onSave && (
        <Tooltip title="Correct it here">
          <IconButton
            className="cell-edit"
            size="small"
            aria-label={`Edit ${ariaLabel}`}
            onClick={() => {
              setDraft(value);
              setEditing(true);
            }}
            sx={{ p: 0.25, ml: 'auto', color: '#8891A6', opacity: { xs: 1, md: 0 }, '&:focus-visible': { opacity: 1 } }}
          >
            <Iconify icon="solar:pen-bold-duotone" width={14} />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );
}

/** A read-only cell: the value (or a grey "—") and, when changed, the edited mark. */
export function AdminCellValue({ value, edit }: { value: string; edit?: AdminCellEdit }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, width: 1, minWidth: 0, px: 1 }}>
      <Box component="span" sx={{ fontSize: 13, fontWeight: 600, color: value ? '#14172A' : '#8891A6', minWidth: 0, wordBreak: 'break-word' }}>
        {value || '—'}
      </Box>
      {edit && <AdminEditedChip edit={edit} />}
    </Box>
  );
}
