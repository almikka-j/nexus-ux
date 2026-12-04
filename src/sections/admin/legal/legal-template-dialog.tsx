'use client';

import type { ReactNode } from 'react';

import { useMemo, useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import Checkbox from '@mui/material/Checkbox';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  AdminNotice,
  adminFieldSx,
  AdminTableCard,
  AdminFileDropzone,
  adminTypographySx,
  primaryNavyButtonSx,
  outlinedNavyButtonSx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { readDocx } from './docx-reader';
import { LEGAL_SIGNATORIES } from './legal-templates';
import { PlaceholderChip, PlaceholderGuide } from './placeholder-guide';
import { draftOf, saveTemplate, latestVersion, latestPublished } from './legal-template-store';
import { typedFieldsFor, templateProblems, parsePlaceholders, TYPED_FIELD_TYPES } from './template-placeholders';

import type { GeneratedDocKey } from './legal-types';
import type { ManagedTemplate, TypedFieldType, TypedFieldConfig, FoundPlaceholder } from './template-placeholders';

// Add Document / Edit (Legal Document Management, 2026-12-04, docs/220-legal.md) — one modal laid
// out like the Financial Statement (sticky white header with Save, section cards on grey), the
// Placeholder Guide beside it (Show / Hide Guide in the header, 2026-12-04). Upload the .docx → its placeholders show at once (system, lists,
// typed, automatic; unknown and wrongly written ones flagged with what to do) → set up the typed
// fields → Save. Edit saves the changes as the next version (Remarks say what changed).

const DOCX_ACCEPT = { 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] };

type Parsed = { html: string; text: string; fileName: string; fileSize: number };

const fileSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

function SectionCard({ title, subtitle, action, children }: { title: string; subtitle?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <Box sx={adminCardSx}>
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={2} sx={{ mb: 2 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={adminTypographySx.cardTitle}>{title}</Typography>
          {subtitle && (
            <Typography component="div" sx={adminTypographySx.denseSubtitle}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {action}
      </Stack>
      {children}
    </Box>
  );
}

function ChipGroup({ label, items }: { label: string; items: FoundPlaceholder[] }) {
  return (
    <Box>
      <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#3B4256', mb: 0.75 }}>
        {label} · {items.length}
      </Typography>
      {items.length ? (
        <Stack direction="row" flexWrap="wrap" gap={0.75}>
          {items.map((item) => (
            <PlaceholderChip key={item.raw} name={item.raw} copy={false} />
          ))}
        </Stack>
      ) : (
        <Typography sx={{ fontSize: 12.5, color: '#8891A6' }}>None</Typography>
      )}
    </Box>
  );
}

/** Add — optionally for a document picked already (a sample row's Edit); Edit — a new version. */
export type TemplateDialogMode = { kind: 'add'; docKey?: GeneratedDocKey } | { kind: 'edit'; template: ManagedTemplate };

const GUIDE_KEY = 'hhc-lms:legal-template-guide';

export function LegalTemplateDialog({
  mode,
  documents,
  uploadedBy,
  onClose,
  onSaved,
}: {
  mode: TemplateDialogMode;
  /** The documents a new template can be for (Add) — those without an uploaded one. */
  documents: { value: GeneratedDocKey; label: string }[];
  uploadedBy: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const editing = mode.kind === 'edit' ? mode.template : null;
  const current = editing ? latestVersion(editing) : null;
  // Save as Draft / Publish (2026-12-04): Edit opens the draft if there is one.
  const draft = editing ? draftOf(editing) : null;
  const published = editing ? latestPublished(editing) : null;

  const [docKey, setDocKey] = useState<GeneratedDocKey | ''>(editing?.docKey ?? (mode.kind === 'add' ? mode.docKey ?? '' : ''));
  const [files, setFiles] = useState<File[]>([]);
  const [parsed, setParsed] = useState<Parsed | null>(current ? { html: current.html, text: current.text, fileName: current.fileName, fileSize: current.fileSize } : null);
  const [fields, setFields] = useState<TypedFieldConfig[]>(current?.fields ?? []);
  const [remarks, setRemarks] = useState(draft?.remarks ?? '');
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState('');
  const [saveError, setSaveError] = useState('');
  // Show / Hide the Placeholder Guide (2026-12-04) — remembered for next time; hidden, the form takes the full width.
  const [guideShown, setGuideShown] = useState(() => {
    try {
      return window.localStorage.getItem(GUIDE_KEY) !== 'hidden';
    } catch {
      return true;
    }
  });
  const toggleGuide = () =>
    setGuideShown((shown) => {
      try {
        window.localStorage.setItem(GUIDE_KEY, shown ? 'hidden' : 'shown');
      } catch {
        // Storage blocked — the toggle still works for this visit.
      }
      return !shown;
    });

  const found = useMemo(() => (parsed ? parsePlaceholders(parsed.text) : []), [parsed]);

  // A new file: read it, then keep the set-up of typed fields that are still in it.
  useEffect(() => {
    const [file] = files;
    if (!file) return undefined;
    let cancelled = false;
    setReading(true);
    setReadError('');
    if (!file.name.toLowerCase().endsWith('.docx')) {
      setReading(false);
      setReadError('Only Word files (.docx) can be read — save the template as .docx and upload it again.');
      return undefined;
    }
    readDocx(file)
      .then(({ html, text }) => {
        if (cancelled) return;
        setParsed({ html, text, fileName: file.name, fileSize: file.size });
        setFields((existing) => typedFieldsFor(parsePlaceholders(text), existing));
      })
      .catch(() => !cancelled && setReadError("This file couldn't be read. Open it in Word, save it as .docx (Word 2007 or later) and upload it again."))
      .finally(() => !cancelled && setReading(false));
    return () => {
      cancelled = true;
    };
  }, [files]);

  const byCategory = (...categories: FoundPlaceholder['category'][]) => found.filter((item) => categories.includes(item.category));
  // A draft only needs the document and the file; publishing needs everything right.
  const draftBlockers = [
    !docKey && 'Pick the legal document',
    !parsed && 'Upload the template (.docx)',
    reading && 'Reading the template…',
  ].filter((item): item is string => !!item);
  const problems = [
    ...draftBlockers,
    ...(parsed ? templateProblems(found, fields) : []),
    published && !remarks.trim() && 'Say what changed in Remarks',
  ].filter((item): item is string => !!item);
  const flagged = byCategory('unknown', 'invalid');

  const setField = (name: string, patch: Partial<TypedFieldConfig>) =>
    setFields((list) => list.map((field) => (field.name === name ? { ...field, ...patch } : field)));

  const save = (status: 'draft' | 'published') => {
    if (!parsed || !docKey || (status === 'draft' ? draftBlockers.length : problems.length)) return;
    const content = { fileName: parsed.fileName, fileSize: parsed.fileSize, html: parsed.html, text: parsed.text, fields, remarks: remarks.trim(), uploadedBy };
    const title = documents.find((option) => option.value === docKey)?.label ?? editing?.title ?? docKey;
    const { ok, version } = saveTemplate(editing ? { id: editing.id } : { docKey, title }, content, status);
    if (!ok) {
      setSaveError("The browser's storage is full — the template is too large to keep. Remove pictures from the Word file or upload a smaller one.");
      return;
    }
    onSaved(status === 'draft' ? `${title} — draft v${version} saved` : `${title} — v${version} published; the Legal step uses it now`);
  };

  const defaultInput = (field: TypedFieldConfig) => {
    if (field.type === 'image') return <Typography sx={{ fontSize: 13, color: '#8891A6' }}>—</Typography>;
    if (field.type === 'signatory') {
      return (
        <TextField select fullWidth size="small" value={field.defaultValue} onChange={(event) => setField(field.name, { defaultValue: event.target.value })} SelectProps={{ displayEmpty: true }} sx={adminFieldSx}>
          <MenuItem value="">
            <Typography sx={{ fontSize: 13, color: '#8891A6' }}>None</Typography>
          </MenuItem>
          {LEGAL_SIGNATORIES.map((person) => (
            <MenuItem key={person.name} value={person.name}>
              {person.name} — {person.position}
            </MenuItem>
          ))}
        </TextField>
      );
    }
    return (
      <TextField
        fullWidth
        size="small"
        type={field.type === 'date' ? 'date' : 'text'}
        value={field.defaultValue}
        onChange={(event) => setField(field.name, { defaultValue: event.target.value })}
        inputProps={{ inputMode: field.type === 'amount' || field.type === 'number' ? 'decimal' : undefined }}
        sx={adminFieldSx}
      />
    );
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="lg" scroll="paper" PaperProps={{ sx: { borderRadius: '16px', bgcolor: '#F8F9FC' } }}>
      <DialogTitle sx={{ position: 'sticky', top: 0, zIndex: 2, p: { xs: 2, md: 2.5 }, bgcolor: 'common.white', borderBottom: '1px solid #EEF0F5' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={adminTypographySx.cardTitle}>{editing ? `Edit ${editing.title}` : 'Add Document'}</Typography>
            <Typography sx={adminTypographySx.denseSubtitle}>
              {draft
                ? `Draft v${draft.version} — not used yet${published ? ` (the Legal step uses v${published.version})` : ''}; Publish to use it`
                : published
                  ? `Published v${published.version} in use · Save as Draft to keep working, Publish makes v${published.version + 1}`
                  : 'Upload the Word template (.docx) with its placeholders — the fields show as soon as it is read. Save as Draft any time; Publish puts it to use.'}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Button
              onClick={toggleGuide}
              variant="outlined"
              aria-pressed={guideShown}
              startIcon={<Iconify icon="solar:book-bookmark-bold-duotone" width={18} />}
              sx={{ ...outlinedNavyButtonSx, px: 2, whiteSpace: 'nowrap' }}
            >
              {guideShown ? 'Hide Guide' : 'Show Guide'}
            </Button>
            <Tooltip title={draftBlockers.join(' · ')}>
              <span>
                <Button
                  onClick={() => save('draft')}
                  disabled={draftBlockers.length > 0}
                  variant="outlined"
                  startIcon={<Iconify icon="solar:diskette-bold-duotone" width={18} />}
                  sx={{ ...outlinedNavyButtonSx, px: 2, whiteSpace: 'nowrap' }}
                >
                  Save as Draft
                </Button>
              </span>
            </Tooltip>
            <Tooltip title={problems.join(' · ')}>
              <span>
                <Button
                  onClick={() => save('published')}
                  disabled={problems.length > 0}
                  variant="contained"
                  startIcon={<Iconify icon="solar:upload-square-bold-duotone" width={18} />}
                  sx={{ ...primaryNavyButtonSx, px: 2.5, whiteSpace: 'nowrap' }}
                >
                  Publish
                </Button>
              </span>
            </Tooltip>
            <IconButton onClick={onClose} aria-label="Close">
              <Iconify icon="mingcute:close-line" width={22} />
            </IconButton>
          </Stack>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Box sx={{ pt: { xs: 2, md: 2.5 }, display: 'grid', gap: ADMIN_CARD_STACK_SPACING, gridTemplateColumns: { xs: '1fr', md: guideShown ? 'minmax(0, 1fr) 340px' : 'minmax(0, 1fr)' }, alignItems: 'start' }}>
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ minWidth: 0 }}>
            <SectionCard title="Document" subtitle="Which legal document this template is for, and the Word file.">
              <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, alignItems: 'start' }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Legal Document *"
                  value={docKey}
                  disabled={!!editing}
                  onChange={(event) => setDocKey(event.target.value as GeneratedDocKey)}
                  InputLabelProps={{ shrink: true }}
                  SelectProps={{ displayEmpty: true }}
                  sx={adminFieldSx}
                >
                  <MenuItem value="" disabled>
                    <Typography sx={{ fontSize: 14, color: '#8891A6' }}>Select the document</Typography>
                  </MenuItem>
                  {(editing ? [{ value: editing.docKey, label: editing.title }] : documents).map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
                <Box sx={{ gridColumn: { md: 'span 2' } }}>
                  {parsed && !files.length ? (
                    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ px: 1.25, minHeight: 40, borderRadius: '10px', border: '1px solid #EEF0F5', bgcolor: '#F9FAFC' }}>
                      <Iconify icon="solar:document-text-bold-duotone" width={20} sx={{ color: '#1C2A6E', flexShrink: 0 }} />
                      <Typography noWrap sx={{ fontSize: 13, fontWeight: 600, color: '#3B4256', flex: 1, minWidth: 0 }}>
                        {parsed.fileName}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6', flexShrink: 0 }}>{fileSize(parsed.fileSize)}</Typography>
                      <Button size="small" onClick={() => setParsed(null)} sx={{ color: '#1C2A6E', fontWeight: 600, flexShrink: 0 }}>
                        Replace
                      </Button>
                    </Stack>
                  ) : (
                    <AdminFileDropzone
                      single
                      files={files}
                      accept={DOCX_ACCEPT}
                      label="Choose the template — Word (.docx)"
                      onChange={(next) => {
                        setFiles(next);
                        if (!next.length) {
                          setParsed(editing && current ? { html: current.html, text: current.text, fileName: current.fileName, fileSize: current.fileSize } : null);
                          if (!editing) setFields([]);
                          setReadError('');
                        }
                      }}
                    />
                  )}
                </Box>
              </Box>
              {reading && <Typography sx={{ fontSize: 12.5, color: '#5A6273', mt: 1.5 }}>Reading the template…</Typography>}
              {readError && (
                <Box sx={{ mt: 1.5 }}>
                  <AdminNotice tone="error" title="Couldn't read the file">
                    {readError}
                  </AdminNotice>
                </Box>
              )}
            </SectionCard>

            <SectionCard
              title="Placeholders found in the template"
              subtitle={parsed ? `${found.length} in ${parsed.fileName}` : 'Upload the .docx — its placeholders show here.'}
            >
              {parsed ? (
                <Stack spacing={2}>
                  {flagged.length > 0 ? (
                    <AdminNotice tone="warning" title={`${flagged.length} to fix in the Word file, then upload it again`}>
                      <Stack spacing={0.75} sx={{ mt: 0.75 }}>
                        {flagged.map((item) => (
                          <Stack key={item.raw} direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                            <PlaceholderChip name={item.raw} tone={item.category === 'invalid' ? 'error' : 'warning'} copy={false} />
                            <span>
                              {item.message}
                              {item.suggestion && ' — did you mean '}
                            </span>
                            {item.suggestion && <PlaceholderChip name={item.suggestion} />}
                          </Stack>
                        ))}
                      </Stack>
                    </AdminNotice>
                  ) : (
                    found.length > 0 && (
                      <AdminNotice tone="success">
                        Every placeholder is recognised — {byCategory('system', 'list').length} from the application,{' '}
                        {byCategory('typed').length} for the officer to fill in, {byCategory('automatic').length} worked out automatically.
                      </AdminNotice>
                    )
                  )}
                  <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } }}>
                    <ChipGroup label="System fields (from the application)" items={byCategory('system')} />
                    <ChipGroup label="Lists" items={byCategory('list')} />
                    <ChipGroup label="Typed fields" items={byCategory('typed')} />
                    <ChipGroup label="Automatic forms (in words, day, position…)" items={byCategory('automatic')} />
                  </Box>
                </Stack>
              ) : (
                <Box sx={{ py: 3, textAlign: 'center', border: '1px dashed #E1E4ED', borderRadius: '10px' }}>
                  <Iconify icon="solar:document-add-bold-duotone" width={32} sx={{ color: '#C7CCDA' }} />
                  <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.5 }}>No template uploaded yet.</Typography>
                </Box>
              )}
            </SectionCard>

            {parsed && (
              <SectionCard
                title="Typed Fields"
                subtitle={
                  <>
                    What the legal officer fills in when generating — every <PlaceholderChip name="name" copy={false} /> without a dot.
                  </>
                }
              >
                {fields.length ? (
                  <AdminTableCard compact minWidth={900}>
                    <colgroup>
                      <col style={{ width: 170 }} />
                      <col />
                      <col style={{ width: 130 }} />
                      <col style={{ width: 170 }} />
                      <col style={{ width: 80 }} />
                      <col />
                      <col style={{ width: 70 }} />
                    </colgroup>
                    <TableHead>
                      <TableRow sx={adminTableHeadRowSx}>
                        <TableCell>Placeholder</TableCell>
                        <TableCell>Label (shown to the officer)</TableCell>
                        <TableCell>Type</TableCell>
                        <TableCell>Default</TableCell>
                        <TableCell align="center">Required</TableCell>
                        <TableCell>Help Text</TableCell>
                        <TableCell>Order</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {fields.map((field) => (
                        <TableRow key={field.name} sx={adminTableBodyRowSx()}>
                          <TableCell sx={{ overflow: 'hidden' }}>
                            <PlaceholderChip name={field.name} copy={false} />
                          </TableCell>
                          <TableCell>
                            <TextField fullWidth size="small" value={field.label} error={!field.label.trim()} onChange={(event) => setField(field.name, { label: event.target.value })} sx={adminFieldSx} />
                          </TableCell>
                          <TableCell>
                            <TextField
                              select
                              fullWidth
                              size="small"
                              value={field.type}
                              onChange={(event) => setField(field.name, { type: event.target.value as TypedFieldType, defaultValue: '' })}
                              sx={adminFieldSx}
                            >
                              {TYPED_FIELD_TYPES.map((option) => (
                                <MenuItem key={option.value} value={option.value}>
                                  {option.label}
                                </MenuItem>
                              ))}
                            </TextField>
                          </TableCell>
                          <TableCell>{defaultInput(field)}</TableCell>
                          <TableCell align="center">
                            <Checkbox size="small" checked={field.required} onChange={(event) => setField(field.name, { required: event.target.checked })} inputProps={{ 'aria-label': `${field.label} required` }} />
                          </TableCell>
                          <TableCell>
                            <TextField fullWidth size="small" value={field.help} onChange={(event) => setField(field.name, { help: event.target.value })} sx={adminFieldSx} />
                          </TableCell>
                          <TableCell>
                            <TextField
                              fullWidth
                              size="small"
                              value={field.order}
                              inputProps={{ inputMode: 'numeric', 'aria-label': `${field.label} order` }}
                              onChange={(event) => setField(field.name, { order: Number(event.target.value.replace(/\D/g, '')) || 0 })}
                              sx={adminFieldSx}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </AdminTableCard>
                ) : (
                  <Typography sx={{ fontSize: 13, color: '#8891A6' }}>No typed fields — everything comes from the application.</Typography>
                )}
                <TextField
                  fullWidth
                  multiline
                  minRows={2}
                  size="small"
                  label={published ? 'Remarks (what changed in this version) *' : 'Remarks (what changed in this version)'}
                  value={remarks}
                  onChange={(event) => setRemarks(event.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ ...adminFieldSx, mt: 2.5 }}
                />
                {saveError && (
                  <Box sx={{ mt: 1.5 }}>
                    <AdminNotice tone="error">{saveError}</AdminNotice>
                  </Box>
                )}
              </SectionCard>
            )}
          </Stack>

          {guideShown && (
            <Box sx={{ ...adminCardSx, position: { md: 'sticky' }, top: { md: 0 }, maxHeight: { md: 'calc(100vh - 200px)' }, overflowY: 'auto' }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <Iconify icon="solar:book-bookmark-bold-duotone" width={20} sx={{ color: '#1C2A6E' }} />
                <Typography sx={{ ...adminTypographySx.cardTitle, flex: 1 }}>Placeholder Guide</Typography>
                <IconButton size="small" onClick={toggleGuide} aria-label="Hide the Placeholder Guide">
                  <Iconify icon="mingcute:close-line" width={18} />
                </IconButton>
              </Stack>
              <PlaceholderGuide />
            </Box>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
