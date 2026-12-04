'use client';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableHead from '@mui/material/TableHead';
import TableCell from '@mui/material/TableCell';
import Container from '@mui/material/Container';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { useAdmin } from 'src/auth/admin-context';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  StatusBadge,
  adminPageSx,
  useAdminToast,
  AdminSidePanel,
  AdminTableCard,
  formatAdminDate,
  primaryNavyButtonSx,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  outlinedNavyButtonSx,
  adminRowIconButtonSx,
} from 'src/components/admin-ui';

import { PlaceholderGuide } from './legal/placeholder-guide';
import { LEGAL_DOCUMENT_OPTIONS } from './credit-approval/credit-approval-options';
import { LegalTemplateViewDialog } from './legal/legal-template-view-dialog';
import { templateFor, LEGAL_TEMPLATES, DOCUMENT_TEMPLATES } from './legal/legal-templates';
import { LegalTemplateDialog, type TemplateDialogMode } from './legal/legal-template-dialog';
import { toLegalTemplate, templateProblems, parsePlaceholders } from './legal/template-placeholders';
import {
  draftOf,
  latestVersion,
  archiveTemplate,
  latestPublished,
  activeTemplateOf,
  setVersionStatus,
  fillSampleTemplates,
  useManagedTemplates,
  clearSampleTemplates,
} from './legal/legal-template-store';

import type { LegalDocument } from './credit-approval/credit-approval-types';

// Legal Document Management (2026-12-03; uploads 2026-12-04, docs/220-legal.md): every legal
// document the Legal step generates, with the template it is generated from — the legal team's
// uploaded .docx, else the built-in sample. View shows the template with its fields highlighted;
// Edit uploads a new version (or the first one, for a sample); Delete archives an upload (the
// document goes back to its sample; what was already generated keeps its template). Add Document
// uploads a template for a document that has none yet. Save as Draft / Publish (2026-12-04): a
// draft is not used until published — the row shows what is in use and any draft waiting.

export function LegalDocumentsView() {
  const { adminUser } = useAdmin();
  const managed = useManagedTemplates();
  const { showToast, toastElement } = useAdminToast();
  const [dialog, setDialog] = useState<TemplateDialogMode | null>(null);
  const [viewing, setViewing] = useState<LegalDocument | null>(null);
  const [deleting, setDeleting] = useState<LegalDocument | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [changing, setChanging] = useState<LegalDocument | null>(null);

  // Fill with Sample Data (2026-12-04): a template for every document, so every status shows.
  const hasSample = managed.some((template) => template.sample);
  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'legal-templates-sample',
          label: hasSample ? 'Remove Sample Data' : 'Fill with Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick: () => {
            if (hasSample) clearSampleTemplates();
            else fillSampleTemplates();
          },
        },
      ],
      [hasSample]
    )
  );

  const rows = LEGAL_DOCUMENT_OPTIONS.map((option) => {
    const upload = activeTemplateOf(managed, option.value) ?? null;
    const published = upload ? latestPublished(upload) : null;
    const draft = upload ? draftOf(upload) : null;
    // templateFor without fields: the template new documents are generated from (the latest
    // published version, else the sample).
    const template = published ? templateFor(option.value) : DOCUMENT_TEMPLATES[option.value];
    // The row's Publish / Unpublish (2026-12-04) follows the last version: a draft or an
    // unpublished one can be published (once nothing is wrong in it); the published one, unpublished.
    const last = upload ? latestVersion(upload) : null;
    const lastStatus = last?.status ?? 'published';
    const change: { to: 'published' | 'unpublished'; version: number; blockers: string[] } | null = !last
      ? null
      : lastStatus === 'published'
        ? { to: 'unpublished', version: last.version, blockers: [] }
        : {
            to: 'published',
            version: last.version,
            blockers: [
              ...templateProblems(parsePlaceholders(last.text), last.fields),
              ...(published && !last.remarks.trim() ? ['Remarks — say what changed (Edit)'] : []),
            ],
          };
    const unpublished = last && lastStatus === 'unpublished' ? last : null;
    return { ...option, upload, published, draft, unpublished, change, template };
  });
  const withoutUpload = rows.filter((row) => !row.upload).map(({ value, label }) => ({ value, label }));
  const uploadedBy = adminUser ? `${adminUser.firstName} ${adminUser.lastName}`.trim() : 'Legal Officer';
  const viewingRow = rows.find((row) => row.value === viewing);
  const deletingRow = rows.find((row) => row.value === deleting);
  const changingRow = rows.find((row) => row.value === changing);
  const previousPublished = changingRow?.upload?.versions.filter((item) => (item.status ?? 'published') === 'published' && item.version !== changingRow.change?.version).at(-1);

  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      {/* Full width like the other admin pages (2026-12-04). */}
      <Stack spacing={4}>
        <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'flex-end' }} justifyContent="space-between" spacing={2} sx={{ px: 1 }}>
          <Box>
            <Typography sx={{ fontSize: 30, fontWeight: 800, color: '#14172A', letterSpacing: '-0.02em' }}>Legal Document Management</Typography>
            <Typography sx={{ fontSize: 14, color: '#5A6273', mt: 0.5 }}>
              The legal documents the Legal step generates, and the Word template each is generated from.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
            <Button
              variant="outlined"
              onClick={() => setGuideOpen(true)}
              startIcon={<Iconify icon="solar:book-bookmark-bold-duotone" width={18} />}
              sx={{ ...outlinedNavyButtonSx, px: 2 }}
            >
              Placeholder Guide
            </Button>
            <Tooltip title={withoutUpload.length ? '' : 'Every document has an uploaded template — use Edit to upload a new version.'}>
              <span>
                <Button
                  variant="contained"
                  disabled={!withoutUpload.length}
                  onClick={() => setDialog({ kind: 'add' })}
                  startIcon={<Iconify icon="solar:add-circle-bold-duotone" width={18} />}
                  sx={{ ...primaryNavyButtonSx, px: 2.5 }}
                >
                  Add Document
                </Button>
              </span>
            </Tooltip>
          </Stack>
        </Stack>

        <AdminTableCard minWidth={1040}>
          <colgroup>
            <col style={{ width: '27%' }} />
            <col style={{ width: '17%' }} />
            <col style={{ width: '15%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: 230 }} />
          </colgroup>
          <TableHead>
            <TableRow sx={adminTableHeadRowSx}>
              <TableCell>Document</TableCell>
              <TableCell>Template in use</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Fields</TableCell>
              <TableCell>Updated</TableCell>
              <TableCell align="right" aria-label="Actions" />
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => {
              const latest = row.upload ? latestVersion(row.upload) : null;
              const system = row.template.fields.filter((field) => field.from).length;
              const typed = row.template.fields.length - system;
              return (
                <TableRow key={row.value} sx={adminTableBodyRowSx()}>
                  <TableCell>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Iconify icon="solar:document-text-bold-duotone" width={20} sx={{ color: '#1C2A6E', flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>
                          {row.label}
                        </Typography>
                        <Typography noWrap title={latest?.fileName} sx={{ fontSize: 11.5, color: '#8891A6' }}>
                          {latest ? latest.fileName : 'No template uploaded'}
                        </Typography>
                      </Box>
                    </Stack>
                  </TableCell>
                  {/* Template in use — what the Legal step generates from now. */}
                  <TableCell>
                    <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>
                      {row.published ? `Uploaded · v${row.published.version}` : 'Built-in sample'}
                    </Typography>
                    <Typography noWrap title={row.published?.fileName} sx={{ fontSize: 11.5, color: '#8891A6' }}>
                      {row.published ? row.published.fileName : 'For legal review'}
                    </Typography>
                  </TableCell>
                  {/* Status (2026-12-04) — three only: Draft (a draft, or nothing uploaded yet), Published,
                      Unpublished — of the latest version; under a Draft / Unpublished one, what is in use. */}
                  <TableCell>
                    {(() => {
                      const status = !latest ? 'draft' : (latest.status ?? 'published');
                      if (status === 'published') return <StatusBadge tone="success" label="Published" />;
                      return (
                        <>
                          {status === 'draft' ? <StatusBadge tone="warning" label="Draft" /> : <StatusBadge tone="neutral" label="Unpublished" />}
                          <Typography sx={{ fontSize: 11.5, color: '#8891A6', mt: 0.5 }}>
                            {!latest ? 'No template yet · sample in use' : row.published ? `v${row.published.version} in use` : 'Sample in use'}
                          </Typography>
                        </>
                      );
                    })()}
                  </TableCell>
                  <TableCell sx={{ fontSize: 13, color: '#5A6273' }}>
                    {system} from app · {typed} typed
                  </TableCell>
                  <TableCell sx={{ fontSize: 13, color: '#5A6273' }}>{latest ? formatAdminDate(latest.uploadedAt) : '—'}</TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.25} justifyContent="flex-end" alignItems="center">
                      {row.change && (
                        <Tooltip title={row.change.blockers.length ? `Fix first: ${row.change.blockers.join(' · ')}` : ''}>
                          <span>
                            <Button
                              size="small"
                              variant="outlined"
                              disabled={row.change.blockers.length > 0}
                              onClick={() => setChanging(row.value)}
                              startIcon={
                                <Iconify icon={row.change.to === 'published' ? 'solar:upload-square-bold-duotone' : 'solar:archive-down-minimalistic-bold-duotone'} width={16} />
                              }
                              sx={{ ...outlinedNavyButtonSx, px: 1.25, mr: 0.75, whiteSpace: 'nowrap' }}
                            >
                              {row.change.to === 'published' ? `Publish v${row.change.version}` : 'Unpublish'}
                            </Button>
                          </span>
                        </Tooltip>
                      )}
                      <Tooltip title="View">
                        <IconButton size="small" aria-label={`View ${row.label}`} onClick={() => setViewing(row.value)} sx={adminRowIconButtonSx}>
                          <Iconify icon="solar:eye-bold-duotone" width={18} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={row.draft ? 'Continue the draft' : row.upload ? 'Edit — a new version' : 'Upload the template'}>
                        <IconButton
                          size="small"
                          aria-label={`Edit ${row.label}`}
                          onClick={() => setDialog(row.upload ? { kind: 'edit', template: row.upload } : { kind: 'add', docKey: row.value })}
                          sx={adminRowIconButtonSx}
                        >
                          <Iconify icon="solar:pen-bold-duotone" width={18} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={row.upload ? 'Delete' : 'Built-in sample — nothing to delete'}>
                        <span>
                          <IconButton size="small" aria-label={`Delete ${row.label}`} disabled={!row.upload} onClick={() => setDeleting(row.value)} sx={adminRowIconButtonSx}>
                            <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </AdminTableCard>
      </Stack>

      {dialog && (
        <LegalTemplateDialog
          mode={dialog}
          documents={withoutUpload}
          uploadedBy={uploadedBy}
          onClose={() => setDialog(null)}
          onSaved={(message) => {
            setDialog(null);
            showToast(message);
          }}
        />
      )}

      {viewingRow && (
        <LegalTemplateViewDialog
          template={
            viewingRow.published
              ? viewingRow.template
              : viewingRow.upload && viewingRow.draft
                ? toLegalTemplate(viewingRow.upload, viewingRow.draft)
                : LEGAL_TEMPLATES[viewingRow.value]
          }
          managed={viewingRow.upload}
          draft={!viewingRow.published && !!viewingRow.draft}
          onClose={() => setViewing(null)}
        />
      )}

      <ConfirmDialog
        open={!!changingRow?.change}
        onClose={() => setChanging(null)}
        title={
          changingRow?.change?.to === 'published'
            ? `Publish v${changingRow.change.version} of ${changingRow.label}?`
            : `Unpublish v${changingRow?.change?.version ?? ''} of ${changingRow?.label ?? ''}?`
        }
        content={
          changingRow?.change?.to === 'published'
            ? `The Legal step generates new ${changingRow.label} documents from v${changingRow.change.version}. Documents already generated keep theirs.`
            : `New documents use ${previousPublished ? `v${previousPublished.version}` : 'the built-in sample'} instead. It is kept, can be published again, and documents already generated from it keep it.`
        }
        action={
          <Button
            variant="contained"
            onClick={() => {
              const row = changingRow;
              if (row?.upload && row.change) {
                setVersionStatus(row.upload.id, row.change.version, row.change.to);
                showToast(row.change.to === 'published' ? `${row.label} — v${row.change.version} published` : `${row.label} — v${row.change.version} unpublished`);
              }
              setChanging(null);
            }}
            sx={confirmDialogActionToneSx.default}
          >
            {changingRow?.change?.to === 'published' ? 'Publish' : 'Unpublish'}
          </Button>
        }
      />

      <ConfirmDialog
        open={!!deletingRow?.upload}
        onClose={() => setDeleting(null)}
        title={`Delete the ${deletingRow?.label ?? ''} template?`}
        content={
          deletingRow?.published
            ? `New documents go back to the built-in sample until a template is published again${deletingRow.draft ? ', and the draft is removed too' : ''}. Documents already generated from it keep it.`
            : 'The draft is removed; the document keeps using the built-in sample.'
        }
        action={
          <Button
            variant="contained"
            onClick={() => {
              if (deletingRow?.upload) archiveTemplate(deletingRow.upload.id);
              showToast(`${deletingRow?.label ?? 'Template'} template deleted`, 'deleted');
              setDeleting(null);
            }}
            sx={confirmDialogActionToneSx.default}
          >
            Delete
          </Button>
        }
      />

      <AdminSidePanel
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        icon="solar:book-bookmark-bold-duotone"
        title="Placeholder Guide"
        subtitle="What a .docx template can use"
      >
        <PlaceholderGuide />
      </AdminSidePanel>

      {toastElement}
    </Container>
  );
}
