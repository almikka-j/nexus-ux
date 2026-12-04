'use client';

import type { ReactNode } from 'react';

import { useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';

import { fileToDataUrl } from 'src/utils/file-to-data-url';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  StatusBadge,
  adminCardSx,
  AdminTableCard,
  formatAdminDate,
  AdminCardHeading,
  AdminDecisionCard,
  openAdminDocument,
  downloadAdminFile,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  primaryNavyButtonSx,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminFileTypeBadge,
  AdminNotice,
  AdminImagePreviewDialog,
} from 'src/components/admin-ui';

import { LegalGenerateDialog } from './legal-generate-dialog';
import { LegalPreviewDialog } from './legal-preview-dialog';
import { StepDocumentsBrowser } from '../application-profile/step-documents-browser';
import { downloadLegalPdf, downloadLegalDocx } from './legal-export';
import { PresentationPresenterDialog } from '../presentation/presentation-presenter-dialog';
import { canDecide, allSigned, allGenerated, legalDocLabel, LEGAL_DOC_STATUS_COPY, LEGAL_DECISION_OPTIONS } from './legal-state';

import type { LegalDocDraft, LegalDecision, GeneratedDocKey } from './legal-types';
import type { PresentationReport } from '../presentation/presentation-sections';
import type { StepDocument } from '../application-profile/application-documents';
import type { LegalDocument } from '../credit-approval/credit-approval-types';

// The Legal page's cards (docs/220-legal.md) — one page, like the Presentation: Report List,
// Documents, Presented IDs, Legal Documents (the main table) and Legal Decision.

export const LEGAL_SECTIONS = [
  { id: 'legal-reports', label: 'Report List' },
  { id: 'legal-documents-files', label: 'Documents' },
  { id: 'legal-ids', label: 'Presented IDs' },
  { id: 'legal-documents', label: 'Legal Documents' },
  // Prepared in parallel with the legal documents (2026-12-03).
  { id: 'legal-annotation-fee', label: 'Annotation Fee' },
  { id: 'legal-decision', label: 'Legal Decision' },
];

// `bare` — just the content, for a side column, a tab or a side panel (the layout gives the frame).
function Section({ id, title, subtitle, action, children, bare }: { id: string; title: string; subtitle: ReactNode; action?: ReactNode; children: ReactNode; bare?: boolean }) {
  if (bare) return <Stack spacing={1.5}>{children}</Stack>;
  return (
    <Box id={id} sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <AdminCardHeading title={title} subtitle={subtitle} action={action} />
      <Stack spacing={1.5}>{children}</Stack>
    </Box>
  );
}

const rowButtonSx = { ...outlinedNavyButtonSx, px: 1.25, py: 0.25, fontSize: 12.5, whiteSpace: 'nowrap' } as const;

// ---------------------------------------------------------------- Report List

export function LegalReportList({ reports, bare }: { reports: PresentationReport[]; bare?: boolean }) {
  const [viewing, setViewing] = useState<number | null>(null);
  return (
    <Section bare={bare} id="legal-reports" title="Report List" subtitle={`All ${reports.length} system-generated reports. View opens a report full screen.`}>
      <AdminTableCard compact>
        <TableHead>
          <TableRow sx={adminTableHeadRowSx}>
            <TableCell>Report</TableCell>
            <TableCell align="right" sx={{ width: 120 }} />
          </TableRow>
        </TableHead>
        <TableBody>
          {reports.map((report, index) => (
            <TableRow key={report.label} sx={adminTableBodyRowSx()}>
              <TableCell>
                <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>{report.label}</Typography>
              </TableCell>
              <TableCell align="right">
                <Button size="small" variant="outlined" onClick={() => setViewing(index)} endIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />} sx={rowButtonSx}>
                  View
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </AdminTableCard>
      <PresentationPresenterDialog reports={reports} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} />
    </Section>
  );
}

// ---------------------------------------------------------------- Documents

export function LegalDocumentFiles({ documents, bare }: { documents: StepDocument[]; bare?: boolean }) {
  return (
    <Section bare={bare} id="legal-documents-files" title="Documents" subtitle="Every file uploaded for the application, across the steps.">
      {/* Displayed as the Application Profile does (2026-11-26): search, a card per step, the file list. */}
      {documents.length ? (
        <StepDocumentsBrowser documents={documents} />
      ) : (
        <AdminTableEmptyState compact icon="solar:folder-with-files-bold-duotone" title="No documents uploaded yet" />
      )}
    </Section>
  );
}

// ---------------------------------------------------------------- Presented IDs

export type LegalPresentedId = { label: string; type: string; number: string; expiry: string; images: { src: string; label: string }[] };

export function LegalPresentedIds({ ids, bare }: { ids: LegalPresentedId[]; bare?: boolean }) {
  const [preview, setPreview] = useState<LegalPresentedId | null>(null);
  return (
    <Section bare={bare} id="legal-ids" title="Presented IDs" subtitle="The borrower's IDs — View shows the front and back together.">
      <AdminTableCard compact>
        <TableHead>
          <TableRow sx={adminTableHeadRowSx}>
            <TableCell sx={{ width: '22%' }}>ID</TableCell>
            <TableCell>Type / No.</TableCell>
            <TableCell sx={{ width: 140 }}>Expiry</TableCell>
            <TableCell align="right" sx={{ width: 120 }} />
          </TableRow>
        </TableHead>
        <TableBody>
          {ids.map((id) => (
            <TableRow key={id.label} sx={adminTableBodyRowSx()}>
              <TableCell>
                <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>{id.label}</Typography>
              </TableCell>
              <TableCell>
                <Typography sx={{ fontSize: 13, color: '#14172A' }}>{id.type || '—'}</Typography>
                {id.number && <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{id.number}</Typography>}
              </TableCell>
              <TableCell sx={{ fontSize: 12.5, color: '#5A6273' }}>{id.expiry || '—'}</TableCell>
              <TableCell align="right">
                <Button size="small" variant="outlined" disabled={!id.images.length} onClick={() => setPreview(id)} endIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />} sx={rowButtonSx}>
                  View
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </AdminTableCard>
      <AdminImagePreviewDialog open={!!preview} onClose={() => setPreview(null)} src={preview?.images[0]?.src ?? null} images={preview?.images} title={preview?.label ?? ''} />
    </Section>
  );
}

// ---------------------------------------------------------------- Legal Documents (the main table)

export function LegalDocumentsTable({
  rows,
  prefill,
  onGenerate,
  onForSigning,
  onUploadSigned,
  id = 'legal-documents',
  title = 'Legal Documents',
  subtitle = 'The documents the Credit Approval requested — generate each, send them for signing, upload the signed copies.',
}: {
  rows: LegalDocDraft[];
  /** The template's fields prefilled from the application (a stored row keeps its own). */
  prefill: (key: GeneratedDocKey) => Record<string, string>;
  onGenerate: (key: GeneratedDocKey, fields: Record<string, string>) => void;
  onForSigning: () => void;
  onUploadSigned: (key: GeneratedDocKey, fileName: string, fileData: string) => void;
  /** The card (2026-12-03) — the same table also makes the Approval Letter on Reviews and Approval. */
  id?: string;
  title?: string;
  subtitle?: string;
}) {
  const [generating, setGenerating] = useState<LegalDocDraft | null>(null);
  // View — the document itself (2026-11-26): its fields, or prefilled ones while Requested.
  const [viewing, setViewing] = useState<LegalDocDraft | null>(null);
  const uploadFor = useRef<GeneratedDocKey | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const [file] = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (file && uploadFor.current) onUploadSigned(uploadFor.current, file.name, await fileToDataUrl(file));
  };

  return (
    <Section
      id={id}
      title={title}
      subtitle={subtitle}
      action={
        // Once every document is generated (2026-11-26): notarize, the client signs, it comes back.
        <Button
          size="small"
          variant="contained"
          disabled={!allGenerated(rows) || !rows.some((row) => row.status === 'generated')}
          onClick={onForSigning}
          startIcon={<Iconify icon="solar:pen-2-bold-duotone" width={16} />}
          sx={{ ...primaryNavyButtonSx, px: 1.75, py: 0.5, fontSize: 12.5 }}
        >
          For Document Signing
        </Button>
      }
    >
      <input ref={fileInput} type="file" accept="image/*,.pdf" hidden onChange={upload} />
      {rows.length ? (
        <AdminTableCard compact>
          <TableHead>
            <TableRow sx={adminTableHeadRowSx}>
              {/* Widths that fit (2026-12-03): the badge, a date with its time, and the longest
                  button set (View · PDF · DOCX · Upload Signed) on one line — no wrapping. */}
              <TableCell>Document</TableCell>
              <TableCell sx={{ width: 140 }}>Status</TableCell>
              <TableCell sx={{ width: 170 }}>Updated</TableCell>
              <TableCell align="right" sx={{ width: 380 }} />
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => {
              const copy = LEGAL_DOC_STATUS_COPY[row.status];
              const pdf = (
                <Button size="small" variant="outlined" onClick={() => downloadLegalPdf(row.key, row.fields)} sx={rowButtonSx}>
                  PDF
                </Button>
              );
              const docx = (
                <Button size="small" variant="outlined" onClick={() => downloadLegalDocx(row.key, row.fields)} sx={rowButtonSx}>
                  DOCX
                </Button>
              );
              return (
                <TableRow key={row.key} sx={adminTableBodyRowSx()}>
                  <TableCell>
                    <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }}>{legalDocLabel(row.key)}</Typography>
                    {row.signedFileName && <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{row.signedFileName}</Typography>}
                  </TableCell>
                  <TableCell>
                    <StatusBadge tone={copy.tone} label={copy.label} />
                  </TableCell>
                  <TableCell sx={{ fontSize: 12.5, color: '#8891A6', whiteSpace: 'nowrap' }}>{row.updatedAt ? formatAdminDate(row.updatedAt, { time: true }) : '—'}</TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.75} justifyContent="flex-end" alignItems="center" flexWrap={{ xs: 'wrap', md: 'nowrap' }} useFlexGap>
                      <Button size="small" variant="outlined" onClick={() => setViewing(row)} endIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />} sx={rowButtonSx}>
                        View
                      </Button>
                      {row.status === 'requested' && (
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => setGenerating(row)}
                          startIcon={<Iconify icon="solar:document-add-bold-duotone" width={15} />}
                          sx={{ ...primaryNavyButtonSx, px: 1.5, py: 0.25, fontSize: 12.5 }}
                        >
                          Generate
                        </Button>
                      )}
                      {/* Regenerate only while Generated — not once it is out for signing. */}
                      {row.status === 'generated' && (
                        <>
                          <Button size="small" variant="outlined" onClick={() => setGenerating(row)} sx={rowButtonSx}>
                            Regenerate
                          </Button>
                          {pdf}
                          {docx}
                        </>
                      )}
                      {row.status === 'for-signing' && (
                        <>
                          {pdf}
                          {docx}
                          <Button
                            size="small"
                            variant="contained"
                            onClick={() => {
                              uploadFor.current = row.key;
                              fileInput.current?.click();
                            }}
                            startIcon={<Iconify icon="solar:upload-minimalistic-bold-duotone" width={15} />}
                            sx={{ ...primaryNavyButtonSx, px: 1.5, py: 0.25, fontSize: 12.5 }}
                          >
                            Upload Signed
                          </Button>
                        </>
                      )}
                      {row.status === 'signed' && (
                        <>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => row.signedFileData && openAdminDocument(row.signedFileData, row.signedFileName ?? legalDocLabel(row.key))}
                            endIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />}
                            sx={rowButtonSx}
                          >
                            View Signed
                          </Button>
                          {pdf}
                        </>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </AdminTableCard>
      ) : (
        <AdminTableEmptyState
          compact
          icon="solar:document-text-bold-duotone"
          title="No legal documents were requested in the Credit Approval"
          description="Select them in the Credit Approval's Legal Documents."
        />
      )}
      <LegalPreviewDialog
        doc={viewing}
        fields={viewing ? (Object.keys(viewing.fields).length ? viewing.fields : prefill(viewing.key)) : {}}
        onClose={() => setViewing(null)}
      />
      <LegalGenerateDialog
        open={!!generating}
        docKey={generating?.key ?? null}
        initial={generating ? (Object.keys(generating.fields).length ? generating.fields : prefill(generating.key)) : {}}
        onClose={() => setGenerating(null)}
        onGenerate={(fields) => {
          if (generating) onGenerate(generating.key, fields);
          setGenerating(null);
        }}
      />
    </Section>
  );
}

// ---------------------------------------------------------------- Legal Decision

export function LegalDecisionCard({
  rows,
  annotationPending = '',
  saved,
  savedRemarks,
  decidedAt,
  onSave,
}: {
  rows: LegalDocDraft[];
  /** What keeps the annotation fees from being done ('' once done) — Docs in Order waits for it (2026-12-04). */
  annotationPending?: string;
  saved: LegalDecision;
  savedRemarks: string;
  decidedAt: string | null;
  onSave: (decision: LegalDecision, remarks: string) => void;
}) {
  // The standard decision card (docs/225 G10, 2026-12-02) — buttons like Financial Evaluation /
  // Call Report, not a segmented control: Docs in Order (green, every document Signed and the
  // annotation fees done — every title annotated, every fee Paid, 2026-12-04); For Deviation /
  // Incomplete (outlined) ask for a reason in a dialog.
  const [asking, setAsking] = useState<'for-deviation' | 'incomplete' | null>(null);
  const [reason, setReason] = useState('');
  const label = (value: LegalDecision) => LEGAL_DECISION_OPTIONS.find((option) => option.value === value)?.label ?? '';
  const when = decidedAt ? ` on ${formatAdminDate(decidedAt)}` : '';
  const close = () => {
    setAsking(null);
    setReason('');
  };
  // What Docs in Order still waits for — the documents, the annotation fees, or both.
  const waitingFor = [
    !allSigned(rows) && 'every legal document is Signed',
    annotationPending && `every title is annotated and its fee Paid — ${annotationPending}`,
  ].filter(Boolean);
  return (
    <Box id="legal-decision" sx={{ scrollMarginTop: 96 }}>
      <AdminDecisionCard
        title="Legal Decision"
        subtitle="Docs in Order once every document is signed and the annotation fees are paid; For Deviation or Incomplete need a reason."
        notice={
          saved === 'for-deviation' || saved === 'incomplete' ? (
            <AdminNotice tone="warning" title={`${label(saved)}${when}`}>
              {savedRemarks}
            </AdminNotice>
          ) : waitingFor.length ? (
            <AdminNotice tone="info" title={annotationPending ? (allSigned(rows) ? 'Annotation fees needed' : 'Signed documents and annotation fees needed') : 'Signed documents needed'}>
              Docs in Order is available once {waitingFor.join(', and ')}.
            </AdminNotice>
          ) : undefined
        }
        primary={{ label: 'Docs in Order', onClick: () => onSave('docs-in-order', ''), disabled: !canDecide('docs-in-order', rows, '', annotationPending) }}
        more={[
          { label: 'For Deviation', tone: 'neutral', icon: 'solar:danger-triangle-bold-duotone', onClick: () => setAsking('for-deviation') },
          { label: 'Incomplete', tone: 'neutral', onClick: () => setAsking('incomplete') },
        ]}
        resolved={saved === 'docs-in-order' ? { tone: 'success', message: `Docs in Order${when}.` } : undefined}
      />

      <ConfirmDialog
        open={!!asking}
        onClose={close}
        title={asking ? `Reason — ${label(asking)}` : 'Reason'}
        content={
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            placeholder="Explain why…"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            sx={{ mt: 1, '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
          />
        }
        action={
          <Button
            variant="contained"
            disabled={!asking || !canDecide(asking, rows, reason)}
            onClick={() => {
              if (asking) onSave(asking, reason);
              close();
            }}
            sx={confirmDialogActionToneSx.default}
          >
            Confirm
          </Button>
        }
      />
    </Box>
  );
}
