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
import {
  StatusBadge,
  adminCardSx,
  adminFieldSx,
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
  AdminSegmentedControl,
  AdminImagePreviewDialog,
} from 'src/components/admin-ui';

import { LegalGenerateDialog } from './legal-generate-dialog';
import { downloadLegalPdf, downloadLegalDocx } from './legal-export';
import { PresentationPresenterDialog } from '../presentation/presentation-presenter-dialog';
import { canDecide, allGenerated, legalDocLabel, LEGAL_DOC_STATUS_COPY, LEGAL_DECISION_OPTIONS } from './legal-state';

import type { LegalDocDraft, LegalDecision } from './legal-types';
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
  { id: 'legal-decision', label: 'Legal Decision' },
];

function Section({ id, title, subtitle, action, children }: { id: string; title: string; subtitle: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <Box id={id} sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <AdminCardHeading title={title} subtitle={subtitle} action={action} />
      <Stack spacing={1.5}>{children}</Stack>
    </Box>
  );
}

const rowButtonSx = { ...outlinedNavyButtonSx, px: 1.25, py: 0.25, fontSize: 12.5, whiteSpace: 'nowrap' } as const;

// ---------------------------------------------------------------- Report List

export function LegalReportList({ reports }: { reports: PresentationReport[] }) {
  const [viewing, setViewing] = useState<number | null>(null);
  return (
    <Section id="legal-reports" title="Report List" subtitle={`All ${reports.length} system-generated reports. View opens a report full screen.`}>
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

export function LegalDocumentFiles({ documents }: { documents: StepDocument[] }) {
  return (
    <Section id="legal-documents-files" title="Documents" subtitle="Every file uploaded for the application, across the steps.">
      {documents.length ? (
        <AdminTableCard compact>
          <TableHead>
            <TableRow sx={adminTableHeadRowSx}>
              <TableCell>Document</TableCell>
              <TableCell sx={{ width: '24%' }}>Step</TableCell>
              <TableCell sx={{ width: 120 }}>Uploaded</TableCell>
              <TableCell align="right" sx={{ width: 190 }} />
            </TableRow>
          </TableHead>
          <TableBody>
            {documents.map((doc) => (
              <TableRow key={doc.id} sx={adminTableBodyRowSx()}>
                <TableCell>
                  <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
                    <AdminFileTypeBadge fileName={doc.fileName} href={doc.href} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#14172A' }} noWrap title={doc.label}>
                        {doc.label}
                      </Typography>
                      <Typography sx={{ fontSize: 12, color: '#8891A6' }} noWrap title={doc.fileName}>
                        {doc.fileName}
                      </Typography>
                    </Box>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Typography sx={{ fontSize: 12.5, color: '#5A6273' }} noWrap title={doc.group ? `${doc.step} · ${doc.group}` : doc.step}>
                    {doc.step}
                  </Typography>
                </TableCell>
                <TableCell sx={{ fontSize: 12.5, color: '#8891A6' }}>{doc.uploadedAt ? formatAdminDate(doc.uploadedAt) : '—'}</TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={0.75} justifyContent="flex-end">
                    <Button size="small" variant="outlined" disabled={!doc.href} onClick={() => doc.href && openAdminDocument(doc.href, doc.fileName)} sx={rowButtonSx}>
                      View
                    </Button>
                    <Button size="small" variant="outlined" disabled={!doc.href} onClick={() => doc.href && downloadAdminFile(doc.href, doc.fileName)} sx={rowButtonSx}>
                      Download
                    </Button>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </AdminTableCard>
      ) : (
        <AdminTableEmptyState compact icon="solar:folder-with-files-bold-duotone" title="No documents uploaded yet" />
      )}
    </Section>
  );
}

// ---------------------------------------------------------------- Presented IDs

export type LegalPresentedId = { label: string; type: string; number: string; expiry: string; images: { src: string; label: string }[] };

export function LegalPresentedIds({ ids }: { ids: LegalPresentedId[] }) {
  const [preview, setPreview] = useState<LegalPresentedId | null>(null);
  return (
    <Section id="legal-ids" title="Presented IDs" subtitle="The borrower's IDs — View shows the front and back together.">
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
}: {
  rows: LegalDocDraft[];
  /** The template's fields prefilled from the application (a stored row keeps its own). */
  prefill: (key: LegalDocument) => Record<string, string>;
  onGenerate: (key: LegalDocument, fields: Record<string, string>) => void;
  onForSigning: () => void;
  onUploadSigned: (key: LegalDocument, fileName: string, fileData: string) => void;
}) {
  const [generating, setGenerating] = useState<LegalDocDraft | null>(null);
  const uploadFor = useRef<LegalDocument | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const [file] = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (file && uploadFor.current) onUploadSigned(uploadFor.current, file.name, await fileToDataUrl(file));
  };

  return (
    <Section
      id="legal-documents"
      title="Legal Documents"
      subtitle="The documents the Credit Approval requested — generate each, send them for signing, upload the signed copies."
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
              <TableCell>Document</TableCell>
              <TableCell sx={{ width: 130 }}>Status</TableCell>
              <TableCell sx={{ width: 150 }}>Updated</TableCell>
              <TableCell align="right" sx={{ width: 300 }} />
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
                    <Stack direction="row" spacing={0.75} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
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
  saved,
  savedRemarks,
  decidedAt,
  onSave,
}: {
  rows: LegalDocDraft[];
  saved: LegalDecision;
  savedRemarks: string;
  decidedAt: string | null;
  onSave: (decision: LegalDecision, remarks: string) => void;
}) {
  const [decision, setDecision] = useState<LegalDecision>(saved);
  const [remarks, setRemarks] = useState(savedRemarks);
  const savedLabel = LEGAL_DECISION_OPTIONS.find((option) => option.value === saved)?.label;
  return (
    <Box id="legal-decision" sx={{ scrollMarginTop: 96 }}>
      <AdminDecisionCard
        title="Legal Decision"
        subtitle={
          savedLabel
            ? `Decided: ${savedLabel}${decidedAt ? ` on ${formatAdminDate(decidedAt)}` : ''}. It can be changed.`
            : 'Docs in Order once every document is signed; For Deviation or Incomplete need remarks.'
        }
        notice={
          <Stack spacing={2}>
            <Box sx={{ overflowX: 'auto' }}>
              <AdminSegmentedControl value={decision} options={LEGAL_DECISION_OPTIONS} onChange={setDecision} />
            </Box>
            <TextField
              fullWidth
              multiline
              minRows={3}
              size="small"
              value={remarks}
              placeholder={decision && decision !== 'docs-in-order' ? 'Remarks (required)' : 'Remarks'}
              onChange={(event) => setRemarks(event.target.value)}
              inputProps={{ 'aria-label': 'Remarks' }}
              sx={adminFieldSx}
            />
          </Stack>
        }
        primary={{ label: 'Save Decision', onClick: () => onSave(decision, remarks), disabled: !canDecide(decision, rows, remarks) }}
      />
    </Box>
  );
}
