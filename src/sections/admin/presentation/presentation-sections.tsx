'use client';

import type { ReactNode } from 'react';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';
import IconButton from '@mui/material/IconButton';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { paths } from 'src/routes/paths';

import { fileToDataUrl } from 'src/utils/file-to-data-url';

import { Iconify } from 'src/components/iconify';
import { RichTextField } from 'src/components/rich-text-field/rich-text-field';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  StatusBadge,
  adminFieldSx,
  AdminChoiceTabs,
  AdminInlineEdit,
  formatAdminDate,
  AdminSubHeading,
  AdminTableCard,
  adminTableHeadRowSx,
  adminTableBodyRowSx,
  primaryNavyButtonSx,
  outlinedNavyButtonSx,
  adminCardSx,
  AdminCardHeading,
  ADMIN_CARD_STACK_SPACING,
  AdminFileTypeBadge,
  AdminFileDropzone,
  AdminTableEmptyState,
  openAdminDocument,
} from 'src/components/admin-ui';

import { attendeeName, presentVoters, newAttendeeId } from './presentation-state';
import { VOTE_COPY, COMMITTEES, COMMITTEE_SHORT, AVAILABILITY_OPTIONS } from './presentation-options';
import { PresentationPresenterDialog } from './presentation-presenter-dialog';
import { PresentationReviseReport } from './presentation-revise-report';

import type { Committee, PresentationDraft, PresentationAttendee, PresentationAttachment } from './presentation-types';

// The presentation's parts (docs/215-presentation.md): the reports to present,
// the deck, the attendees per committee and the minutes & directives. The
// manager's page edits them; Report Approvals shows them read-only.

export const PRESENTATION_SECTIONS = [
  { id: 'presentation-reports', label: 'Report List' },
  { id: 'presentation-attachments', label: 'Additional Files' },
  { id: 'presentation-attendees', label: 'Voting' },
  { id: 'presentation-minutes', label: 'Minutes & Directives' },
] as const;

/** Suggested names for Attach Additional Files (any other name works too). */
const ATTACHMENT_NAME_OPTIONS = ['Presentation Deck', 'Collateral Photos', 'Site Visit Photos', 'Business Photos', 'Supporting Documents', 'Other'];

const neutralIconSx = { color: '#8891A6', '&:hover': { color: '#1C2A6E' } };
const hasText = (html: string) => html.replace(/<[^>]*>/g, '').trim().length > 0;

export type PresentationReport = { label: string; href: string };

/** The 11 reports the manager presents, in presenting order — one list (2026-11-26). */
export function presentationReports(applicantId: string, appraisalReportId: string | null): PresentationReport[] {
  const checks = paths.admin.creditCheckingResult(applicantId);
  return [
    { label: 'Initial Credit Checking', href: checks },
    { label: 'Call Report', href: paths.admin.callReportResult(applicantId) },
    { label: 'Credit Investigation Report', href: paths.admin.creditInvestigationResult(applicantId) },
    { label: 'Appraisal Report', href: appraisalReportId ? paths.admin.appraisalReportResult(appraisalReportId) : paths.admin.appraisal(applicantId) },
    { label: 'Financial Evaluation Report', href: paths.admin.financialEvaluationResult(applicantId) },
    { label: 'Bank Statement Analysis', href: paths.admin.financialEvaluationResult(applicantId) },
    { label: 'Credit Score', href: paths.admin.creditScoringResult(applicantId) },
    { label: 'CIC Check', href: checks },
    { label: 'CMAP Check', href: checks },
    { label: 'NFIS/BAP Check', href: checks },
    { label: 'Loandex Check', href: checks },
  ];
}

// Each part is its own card, like the other process pages (Credit Scoring): AdminCardHeading
// (G44 — title + subtitle on the left, the action on the right), no section pill bar (2026-11-26).
function Section({
  id,
  title,
  subtitle,
  action,
  children,
}: {
  id: string;
  title: string;
  subtitle: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Box id={id} sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
      <AdminCardHeading title={title} subtitle={subtitle} action={action} />
      <Stack spacing={1.5}>{children}</Stack>
    </Box>
  );
}

export type PresentationContentProps = {
  draft: PresentationDraft;
  /** The committee that votes (the Credit Approval's Required Approval Authority). */
  committee: Committee | '';
  applicantId: string;
  appraisalReportId: string | null;
  officer: string | null;
  editable: boolean;
  onChange?: (data: Partial<PresentationDraft>) => void;
  onAttendee?: (committee: Committee, id: string, data: Partial<PresentationAttendee>) => void;
  onAddAttendee?: (committee: Committee, name: string, position: string) => void;
  onRemoveAttendee?: (committee: Committee, id: string) => void;
  onToast?: (message: string, tone?: 'deleted') => void;
};

export function PresentationContent({
  draft,
  committee,
  applicantId,
  appraisalReportId,
  officer,
  editable,
  onChange,
  onAttendee,
  onAddAttendee,
  onRemoveAttendee,
  onToast,
}: PresentationContentProps) {
  const [adding, setAdding] = useState<{ committee: Committee; name: string; position: string } | null>(null);
  const [toRemove, setToRemove] = useState<{ committee: Committee; attendee: PresentationAttendee } | null>(null);
  // Attach Additional Files (2026-11-26): one document at a time — a Document Name and its
  // file (like the Application Profile's Add Document); the file being removed.
  const [attaching, setAttaching] = useState<{ name: string; files: File[] } | null>(null);
  const [fileToRemove, setFileToRemove] = useState<PresentationAttachment | null>(null);
  const uploadDocument = async () => {
    const [file] = attaching?.files ?? [];
    if (!attaching || !file || !attaching.name.trim()) return;
    const added: PresentationAttachment = {
      id: newAttendeeId(),
      documentName: attaching.name.trim(),
      fileName: file.name,
      fileData: await fileToDataUrl(file),
      uploadedAt: new Date().toISOString(),
      uploadedBy: officer,
    };
    onChange?.({ attachments: [...draft.attachments, added] });
    setAttaching(null);
    onToast?.('Document uploaded');
  };
  // The presenter modal: the report shown (null = closed).
  const [presenting, setPresenting] = useState<number | null>(null);

  const reports = presentationReports(applicantId, appraisalReportId);
  // The vote of every present attendee (all of them vote, 2026-11-26): approved / declined / deferred / not yet.
  const presentList = presentVoters(draft).map(({ attendee }) => attendee);
  const voting = {
    present: presentList.length,
    approved: presentList.filter((attendee) => attendee.vote === 'approved').length,
    declined: presentList.filter((attendee) => attendee.vote === 'declined').length,
    deferred: presentList.filter((attendee) => attendee.vote === 'deferred').length,
    pending: presentList.filter((attendee) => !attendee.vote).length,
  };

  // One list of attendees, categorized by committee (the required one first), in the
  // admin table pattern (docs/225 "Admin table": AdminTableCard and the row tokens; the
  // name with the position under it, no avatar). Vote: their own vote, "No vote yet" when
  // present, else "—".
  const orderedCommittees = [...COMMITTEES].sort((a, b) => Number(b.value === committee) - Number(a.value === committee));
  const attendeeRows = orderedCommittees.flatMap(({ value: key }) =>
    draft.attendees[key].map((attendee) => (
      <TableRow key={attendee.id} sx={adminTableBodyRowSx()}>
        <TableCell>
          {/* Name with the position under it — no avatar (2026-11-26), like Report Approvals' applicant cell. */}
          <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }} noWrap title={attendeeName(attendee)}>
            {attendeeName(attendee)}
          </Typography>
          {attendee.name?.trim() && <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{attendee.role}</Typography>}
        </TableCell>
        <TableCell>
          <StatusBadge tone={key === committee ? 'info' : 'neutral'} label={COMMITTEE_SHORT[key]} />
        </TableCell>
        <TableCell>
          {editable ? (
            <AdminChoiceTabs
              value={attendee.availability}
              options={AVAILABILITY_OPTIONS}
              onChange={(availability) => onAttendee?.(key, attendee.id, { availability })}
            />
          ) : (
            <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
              {AVAILABILITY_OPTIONS.find((option) => option.value === attendee.availability)?.label ?? '—'}
            </Typography>
          )}
        </TableCell>
        <TableCell>
          {attendee.vote ? (
            <StatusBadge tone={VOTE_COPY[attendee.vote].tone} label={VOTE_COPY[attendee.vote].label} />
          ) : attendee.availability === 'present' ? (
            <StatusBadge tone="neutral" label="No vote yet" />
          ) : (
            <Typography sx={{ fontSize: 13, color: '#8891A6' }}>—</Typography>
          )}
        </TableCell>
        <TableCell sx={{ fontSize: 12.5, color: '#8891A6', whiteSpace: 'nowrap' }}>
          {attendee.updatedAt ? formatAdminDate(attendee.updatedAt, { time: true }) : '—'}
        </TableCell>
        <TableCell>
          {/* Up to two lines; the full remark on hover. */}
          <Typography
            title={attendee.remarks || undefined}
            sx={{ fontSize: 13, color: '#5A6273', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
          >
            {attendee.remarks || '—'}
          </Typography>
        </TableCell>
        {editable && (
          <TableCell align="right">
            {attendee.added && (
              // Neutral, like every remove in the app (never red).
              <IconButton size="small" aria-label={`Remove ${attendeeName(attendee)}`} onClick={() => setToRemove({ committee: key, attendee })} sx={neutralIconSx}>
                <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} />
              </IconButton>
            )}
          </TableCell>
        )}
      </TableRow>
    ))
  );

  return (
    <Stack spacing={ADMIN_CARD_STACK_SPACING}>
      <Section
        id="presentation-reports"
        title="Report List"
        subtitle={
          editable
            ? `All ${reports.length} system-generated reports. Present opens them one after another, full screen.`
            : `All ${reports.length} system-generated reports. View opens a report full screen.`
        }
        // The approver views the reports; only the presenter presents them (2026-11-26).
        // Revise Financial Evaluation Report (opens the Financial Evaluation page) beside Present all — presenter only.
        action={
          editable ? (
            <Stack direction="row" spacing={1} alignItems="center">
            <PresentationReviseReport applicantId={applicantId} />
            <Button
              size="small"
              variant="contained"
              onClick={() => setPresenting(0)}
              startIcon={<Iconify icon="solar:play-bold-duotone" width={16} />}
              sx={{ ...primaryNavyButtonSx, px: 1.75, py: 0.5, fontSize: 12.5 }}
            >
              Present all
            </Button>
            </Stack>
          ) : undefined
        }
      >
        {/* One list, no numbers or categories — in the admin table pattern like the attendees (2026-11-26). */}
        <AdminTableCard compact>
          <TableHead>
            <TableRow sx={adminTableHeadRowSx}>
              <TableCell>Report</TableCell>
              <TableCell align="right" sx={{ width: 140 }} />
            </TableRow>
          </TableHead>
          <TableBody>
            {reports.map((report, index) => (
              <TableRow key={report.label} sx={adminTableBodyRowSx()}>
                <TableCell>
                  <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>{report.label}</Typography>
                </TableCell>
                <TableCell align="right">
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => setPresenting(index)}
                    endIcon={<Iconify icon={editable ? 'solar:square-top-down-bold-duotone' : 'solar:eye-bold-duotone'} width={15} />}
                    sx={{ ...outlinedNavyButtonSx, px: 1.5, py: 0.25, fontSize: 12.5 }}
                  >
                    {editable ? 'Present' : 'View'}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </AdminTableCard>
      </Section>

      {/* Attach Additional Files (2026-11-26): the presenter attaches files beyond the system
          reports (a deck, photos …); approvers view them. Same compact admin table as the Report List. */}
      <Section
        id="presentation-attachments"
        title="Additional Files"
        subtitle={
          editable
            ? 'Files beyond the system reports — a presentation deck, photos, other supporting documents. Approvers can view them.'
            : 'Files attached by the presenter.'
        }
        action={
          editable && !attaching ? (
            <Button
              size="small"
              variant="contained"
              onClick={() => setAttaching({ name: '', files: [] })}
              startIcon={<Iconify icon="solar:paperclip-bold-duotone" width={16} />}
              sx={{ ...primaryNavyButtonSx, px: 1.75, py: 0.5, fontSize: 12.5 }}
            >
              Attach Additional Files
            </Button>
          ) : undefined
        }
      >
        {attaching && (
          <AdminInlineEdit
            saveLabel="Upload Document"
            saveDisabled={!attaching.name.trim() || !attaching.files.length}
            onCancel={() => setAttaching(null)}
            onSave={uploadDocument}
          >
            <Stack spacing={2}>
              {/* Type to see the usual names; any name works too. */}
              <Autocomplete
                freeSolo
                size="small"
                options={ATTACHMENT_NAME_OPTIONS}
                inputValue={attaching.name}
                onInputChange={(_, value) => setAttaching((current) => current && { ...current, name: value })}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Document Name"
                    placeholder="Type to search, e.g. Presentation Deck"
                    InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
                    sx={adminFieldSx}
                  />
                )}
                ListboxProps={{ style: { fontSize: 13 } }}
              />
              <AdminFileDropzone
                single
                files={attaching.files}
                label="Choose the file — image or PDF"
                onChange={(files) => setAttaching((current) => current && { ...current, files })}
              />
            </Stack>
          </AdminInlineEdit>
        )}
        {draft.attachments.length === 0 ? (
          !attaching && 
<AdminTableEmptyState compact icon="solar:folder-with-files-bold-duotone" title="No additional files attached" />
        ) : (
          <AdminTableCard compact>
            <TableHead>
              <TableRow sx={adminTableHeadRowSx}>
                <TableCell>Document</TableCell>
                <TableCell sx={{ width: 220 }}>Attached</TableCell>
                <TableCell align="right" sx={{ width: editable ? 150 : 110 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {draft.attachments.map((file) => (
                <TableRow key={file.id} sx={adminTableBodyRowSx()}>
                  <TableCell>
                    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
                      <AdminFileTypeBadge fileName={file.fileName} href={file.fileData} />
                      {/* The document name, the file's own name under it. */}
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }} noWrap title={file.documentName || file.fileName}>
                          {file.documentName || file.fileName}
                        </Typography>
                        {file.documentName && (
                          <Typography sx={{ fontSize: 12, color: '#8891A6' }} noWrap title={file.fileName}>
                            {file.fileName}
                          </Typography>
                        )}
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Typography sx={{ fontSize: 12.5, color: '#5A6273' }}>{formatAdminDate(file.uploadedAt, { time: true })}</Typography>
                    {file.uploadedBy && <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{file.uploadedBy}</Typography>}
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end">
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => openAdminDocument(file.fileData, file.fileName)}
                        endIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />}
                        sx={{ ...outlinedNavyButtonSx, px: 1.5, py: 0.25, fontSize: 12.5 }}
                      >
                        View
                      </Button>
                      {editable && (
                        <IconButton size="small" aria-label={`Remove ${file.fileName}`} onClick={() => setFileToRemove(file)} sx={neutralIconSx}>
                          <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} />
                        </IconButton>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </AdminTableCard>
        )}
      </Section>

      <Section
        id="presentation-attendees"
        title="Voting"
        subtitle={
          editable
            ? 'Every present attendee votes in Request → Report Approvals. Mark who attended; add attendees if needed.'
            : 'Who attended and how each one voted. Cast your vote below.'
        }
        action={
          editable && !adding ? (
            <Button
              size="small"
              onClick={() => setAdding({ committee: committee || 'smt', name: '', position: '' })}
              startIcon={<Iconify icon="solar:add-circle-bold-duotone" width={18} />}
              sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: 12.5, fontWeight: 700, color: '#1C2A6E', textTransform: 'none' }}
            >
              Add Attendee
            </Button>
          ) : undefined
        }
      >
        {/* Progress / result of the vote (no outcome rule — counts only). */}
        {(
          <Box sx={{ px: 2, py: 1.5, border: '1px solid #EEF0F5', borderRadius: '12px', bgcolor: '#FAFBFD' }}>
            <Stack direction="row" alignItems="center" spacing={1.5} flexWrap="wrap" useFlexGap>
              <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
                <Box component="b" sx={{ color: '#14172A' }}>
                  {voting.approved} of {voting.present}
                </Box>{' '}
                present attendees approved
              </Typography>
              <LinearProgress
                variant="determinate"
                value={voting.present ? (voting.approved / voting.present) * 100 : 0}
                sx={{ flex: 1, minWidth: 120, height: 6, borderRadius: 999, bgcolor: '#EEF0F5', '& .MuiLinearProgress-bar': { bgcolor: '#12B76A' } }}
              />
              <StatusBadge tone="success" label={`${voting.approved} approved`} />
              <StatusBadge tone="error" label={`${voting.declined} declined`} />
              <StatusBadge tone="warning" label={`${voting.deferred} deferred`} />
              <StatusBadge tone="neutral" label={`${voting.pending} not yet`} />
            </Stack>
          </Box>
        )}
        {adding && (
          <AdminInlineEdit
            saveLabel="Add Attendee"
            saveDisabled={!adding.name.trim() || !adding.position.trim()}
            onCancel={() => setAdding(null)}
            onSave={() => {
              onAddAttendee?.(adding.committee, adding.name, adding.position);
              setAdding(null);
              onToast?.('Attendee added');
            }}
          >
            {/* Three per row: Name, Position, Committee. */}
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' } }}>
              <TextField
                fullWidth
                size="small"
                label="Name"
                placeholder="e.g. Juan Dela Cruz"
                value={adding.name}
                onChange={(event) => setAdding({ ...adding, name: event.target.value })}
                InputLabelProps={{ shrink: true }}
                sx={adminFieldSx}
              />
              <TextField
                fullWidth
                size="small"
                label="Position"
                placeholder="e.g. Treasury Head"
                value={adding.position}
                onChange={(event) => setAdding({ ...adding, position: event.target.value })}
                InputLabelProps={{ shrink: true }}
                sx={adminFieldSx}
              />
              <TextField
                select
                fullWidth
                size="small"
                label="Committee"
                value={adding.committee}
                onChange={(event) => setAdding({ ...adding, committee: event.target.value as Committee })}
                InputLabelProps={{ shrink: true }}
                sx={adminFieldSx}
              >
                {COMMITTEES.map((option) => (
                  <MenuItem key={option.value} value={option.value} sx={{ fontSize: 13.5 }}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </Box>
          </AdminInlineEdit>
        )}
        <AdminTableCard compact minWidth={editable ? 920 : 820}>
          <TableHead>
            <TableRow sx={adminTableHeadRowSx}>
              <TableCell sx={{ width: '19%' }}>Attendee</TableCell>
              <TableCell sx={{ width: '10%' }}>Committee</TableCell>
              <TableCell sx={{ width: editable ? '17%' : '11%' }}>Availability</TableCell>
              <TableCell sx={{ width: '11%' }}>Vote</TableCell>
              <TableCell sx={{ width: '14%' }}>Last Update</TableCell>
              <TableCell>Remarks</TableCell>
              {editable && <TableCell sx={{ width: 56 }} />}
            </TableRow>
          </TableHead>
          <TableBody>{attendeeRows}</TableBody>
        </AdminTableCard>
      </Section>

      <Section
        id="presentation-minutes"
        title="Minutes & Directives"
        subtitle="Written by the presenter. Approvers read these alongside the reports."
      >
        <Stack spacing={2}>
          {(['minutes', 'directives'] as const).map((key) => (
            <Stack key={key} spacing={1}>
              <AdminSubHeading>{key === 'minutes' ? 'Minutes' : 'Directives'}</AdminSubHeading>
              {editable ? (
                <RichTextField
                  value={draft[key]}
                  placeholder={key === 'minutes' ? 'Summary of the application, key findings from the reports, risks and recommendation' : 'What the committee directed — action items, who is responsible, due dates'}
                  onChange={(html) => onChange?.({ [key]: html })}
                />
              ) : hasText(draft[key]) ? (
                <Box
                  sx={{ fontSize: 13.5, color: '#3B4256', lineHeight: 1.6, '& p': { m: 0 }, '& ul, & ol': { my: 0.5, pl: 2.5 }, '& ul': { listStyleType: 'disc' }, '& ol': { listStyleType: 'decimal' } }}
                  dangerouslySetInnerHTML={{ __html: draft[key] }}
                />
              ) : (
                <Typography sx={{ fontSize: 13, color: '#8891A6', fontStyle: 'italic' }}>
                  {key === 'minutes' ? 'No minutes yet.' : 'No directives yet.'}
                </Typography>
              )}
            </Stack>
          ))}
        </Stack>
      </Section>

      <PresentationPresenterDialog reports={reports} index={presenting} onIndex={setPresenting} onClose={() => setPresenting(null)} />
      <ConfirmDialog
        open={!!fileToRemove}
        onClose={() => setFileToRemove(null)}
        title={`Remove ${fileToRemove ? fileToRemove.documentName || fileToRemove.fileName : 'this document'}?`}
        content="The document is removed from the presentation."
        action={
          <Button
            variant="contained"
            sx={confirmDialogActionToneSx.default}
            onClick={() => {
              if (fileToRemove) onChange?.({ attachments: draft.attachments.filter((file) => file.id !== fileToRemove.id) });
              setFileToRemove(null);
              onToast?.('File removed', 'deleted');
            }}
          >
            Remove
          </Button>
        }
      />
      <ConfirmDialog
        open={!!toRemove}
        onClose={() => setToRemove(null)}
        title={`Remove ${toRemove ? attendeeName(toRemove.attendee) : 'this attendee'}?`}
        content={toRemove?.attendee.vote ? 'Their vote is removed with them.' : 'They are removed from this committee.'}
        action={
          <Button
            variant="contained"
            sx={confirmDialogActionToneSx.default}
            onClick={() => {
              if (toRemove) onRemoveAttendee?.(toRemove.committee, toRemove.attendee.id);
              setToRemove(null);
              onToast?.('Attendee removed', 'deleted');
            }}
          >
            Remove
          </Button>
        }
      />
    </Stack>
  );
}
