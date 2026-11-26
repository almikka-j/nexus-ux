'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';

import { Iconify } from 'src/components/iconify';
import { CollapsibleSection } from 'src/components/collapsible-section';
import {
  StatusBadge,
  adminFieldSx,
  openAdminDocument,
  downloadAdminFile,
  AdminFileTypeBadge,
  AdminTableEmptyState,
  AdminImagePreviewDialog,
} from 'src/components/admin-ui';

import type { StepDocument } from './application-documents';

// The application's documents as the Application Profile shows them (2026-11-26, shared with the
// Legal page): a search over every step, then one collapsible card per step ("N files", "Last
// uploaded"), groups inside a step (e.g. each collateral), and a file list — type badge, name,
// file · date · who, the remark — with View / Download (and Delete where the page allows it).

export type BrowsedDocument = StepDocument & { added?: boolean };

const shortDate = (at: string) => new Date(at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });

export function StepDocumentsBrowser({
  documents,
  openSteps = [],
  onDelete,
}: {
  documents: BrowsedDocument[];
  /** Steps whose card starts open (the others start closed). */
  openSteps?: string[];
  /** Delete — only for documents added on the page (`added`); omitted, there is no Delete. */
  onDelete?: (doc: BrowsedDocument) => void;
}) {
  const [query, setQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [preview, setPreview] = useState<{ src: string; name: string } | null>(null);

  const needle = query.trim().toLowerCase();
  const shown = documents.filter(
    (doc) => !needle || [doc.label, doc.fileName, doc.remarks ?? '', doc.group ?? ''].some((text) => text.toLowerCase().includes(needle))
  );
  const steps = shown
    .map((doc) => doc.step)
    .filter((step, index, list) => list.indexOf(step) === index)
    .map((step) => ({ step, docs: shown.filter((doc) => doc.step === step) }));

  const fileList = (rows: BrowsedDocument[]) => (
    <Box sx={{ border: '1px solid #EEF0F5', borderRadius: '12px', bgcolor: 'common.white', overflow: 'hidden' }}>
      {rows.map((doc) => (
        <Stack
          key={doc.id}
          direction="row"
          spacing={1.5}
          alignItems="center"
          sx={{ px: 1.5, py: 1.1, '&:not(:last-of-type)': { borderBottom: '1px dashed #EEF0F5' }, '&:hover': { bgcolor: '#FAFBFD' } }}
        >
          <AdminFileTypeBadge fileName={doc.fileName} href={doc.href} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#14172A', wordBreak: 'break-word' }}>{doc.label}</Typography>
            <Typography sx={{ fontSize: 12.5, color: '#8891A6', wordBreak: 'break-word' }}>
              {[doc.fileName, doc.uploadedAt ? shortDate(doc.uploadedAt) : null, doc.uploadedBy].filter(Boolean).join(' · ')}
            </Typography>
            {doc.remarks && <Typography sx={{ fontSize: 12.5, color: '#3B4256', fontStyle: 'italic', mt: 0.25, wordBreak: 'break-word' }}>“{doc.remarks}”</Typography>}
          </Box>
          <Stack direction="row" spacing={0.25} sx={{ flexShrink: 0 }}>
            <Tooltip title={doc.href ? 'View' : 'Only the file name was kept'}>
              <span>
                <IconButton
                  size="small"
                  disabled={!doc.href}
                  aria-label={`View ${doc.label}`}
                  onClick={() => doc.href && (doc.href.startsWith('data:image') ? setPreview({ src: doc.href, name: doc.label }) : openAdminDocument(doc.href, doc.fileName))}
                >
                  <Iconify icon="solar:eye-bold-duotone" width={18} />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title={doc.href ? 'Download' : 'Only the file name was kept'}>
              <span>
                <IconButton size="small" disabled={!doc.href} aria-label={`Download ${doc.label}`} onClick={() => doc.href && downloadAdminFile(doc.href, doc.fileName)}>
                  <Iconify icon="solar:download-minimalistic-bold-duotone" width={18} />
                </IconButton>
              </span>
            </Tooltip>
            {onDelete && (
              <Tooltip title={doc.added ? 'Delete' : `Kept by ${doc.step} — delete it there`}>
                <span>
                  <IconButton size="small" disabled={!doc.added} aria-label={`Delete ${doc.label}`} onClick={() => onDelete(doc)}>
                    <Iconify icon="solar:trash-bin-trash-bold-duotone" width={18} />
                  </IconButton>
                </span>
              </Tooltip>
            )}
          </Stack>
        </Stack>
      ))}
    </Box>
  );

  return (
    <Stack spacing={1.25}>
      <AdminImagePreviewDialog open={!!preview} onClose={() => setPreview(null)} src={preview?.src ?? null} title={preview?.name ?? ''} />
      {/* Search across every step; matching groups open. */}
      <TextField
        fullWidth
        size="small"
        placeholder="Search a document, file name or remark…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Iconify icon="solar:magnifer-bold-duotone" width={18} sx={{ color: '#8891A6' }} />
            </InputAdornment>
          ),
        }}
        sx={adminFieldSx}
      />
      {/* One collapsible card per step; inside, a group per collateral etc. */}
      {steps.map(({ step, docs }) => {
        const open = needle ? true : (openGroups[step] ?? openSteps.includes(step));
        const groups = docs.map((doc) => doc.group ?? '').filter((group, index, list) => list.indexOf(group) === index);
        const last = docs.reduce<string | null>((latest, doc) => (doc.uploadedAt && (!latest || doc.uploadedAt > latest) ? doc.uploadedAt : latest), null);
        return (
          <Box key={step} sx={{ border: '1px solid #EEF0F5', borderRadius: '12px', bgcolor: 'common.white', px: 2, py: 1.25 }}>
            <CollapsibleSection
              title={step}
              titleFontSize={14}
              badge={<StatusBadge tone="neutral" label={`${docs.length} ${docs.length === 1 ? 'file' : 'files'}`} />}
              subtitle={last ? `Last uploaded ${shortDate(last)}` : undefined}
              subtitleSx={{ fontSize: 12.5 }}
              expanded={open}
              onToggle={() => setOpenGroups((current) => ({ ...current, [step]: !open }))}
              bodySx={{ pt: 1.5 }}
            >
              <Stack spacing={1.25}>
                {groups.map((group) => {
                  const rows = docs.filter((doc) => (doc.group ?? '') === group);
                  if (!group) return <Box key="all">{fileList(rows)}</Box>;
                  const key = `${step}/${group}`;
                  // A step's own groups (e.g. each collateral) open on their own; the first one starts open.
                  const groupOpen = needle ? true : (openGroups[key] ?? group === groups[0]);
                  return (
                    <CollapsibleSection
                      key={key}
                      title={group}
                      titleFontSize={13}
                      badge={<StatusBadge tone="neutral" label={String(rows.length)} />}
                      expanded={groupOpen}
                      onToggle={() => setOpenGroups((current) => ({ ...current, [key]: !groupOpen }))}
                      bodySx={{ pt: 1 }}
                    >
                      {fileList(rows)}
                    </CollapsibleSection>
                  );
                })}
              </Stack>
            </CollapsibleSection>
          </Box>
        );
      })}
      {needle && !steps.length && (
        <AdminTableEmptyState compact icon="solar:magnifer-bold-duotone" title="No matching documents" description={`Nothing matches “${query}”. Try a document name, file name or remark.`} />
      )}
    </Stack>
  );
}
