'use client';

import type { ReactNode } from 'react';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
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
  FieldColumnTable,
  AdminFileDropzone,
  downloadAdminFile,
  AdminFileTypeBadge,
  primaryNavyButtonSx,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminNumberedSectionHeader,
} from 'src/components/admin-ui';

import { approvedCount } from './presentation-state';
import { COMMITTEES, AVAILABILITY_OPTIONS } from './presentation-options';
import { PresentationPresenterDialog } from './presentation-presenter-dialog';

import type { Committee, PresentationDraft, PresentationAttendee } from './presentation-types';

// The presentation's parts (docs/215-presentation.md): the reports to present,
// the deck, the attendees per committee and the minutes & directives. The
// manager's page edits them; Report Approvals shows them read-only.

export const PRESENTATION_SECTIONS = [
  { id: 'presentation-status', label: 'Status' },
  { id: 'presentation-reports', label: 'Reports' },
  { id: 'presentation-file', label: 'Presentation File' },
  { id: 'presentation-minutes', label: 'Minutes & Directives' },
  { id: 'presentation-attendees', label: 'Voting' },
] as const;

const neutralIconSx = { color: '#8891A6', '&:hover': { color: '#1C2A6E' } };
const hasText = (html: string) => html.replace(/<[^>]*>/g, '').trim().length > 0;

export type PresentationReport = { number: number; group: string; label: string; href: string };

/** The 11 reports the manager presents, numbered, in two groups (the staging page's list). */
export function presentationReports(applicantId: string, appraisalReportId: string | null): PresentationReport[] {
  const checks = paths.admin.creditCheckingResult(applicantId);
  const evaluation = 'Credit Evaluation';
  const bureau = 'Bureau and Database Checks';
  const items: Omit<PresentationReport, 'number'>[] = [
    { group: evaluation, label: 'Initial Credit Checking', href: checks },
    { group: evaluation, label: 'Call Report', href: paths.admin.callReportResult(applicantId) },
    { group: evaluation, label: 'Credit Investigation Report', href: paths.admin.creditInvestigationResult(applicantId) },
    {
      group: evaluation,
      label: 'Appraisal Report',
      href: appraisalReportId ? paths.admin.appraisalReportResult(appraisalReportId) : paths.admin.appraisal(applicantId),
    },
    { group: evaluation, label: 'Financial Evaluation Report', href: paths.admin.financialEvaluationResult(applicantId) },
    { group: evaluation, label: 'Bank Statement Analysis', href: paths.admin.financialEvaluationResult(applicantId) },
    { group: evaluation, label: 'Credit Score', href: paths.admin.creditScoringResult(applicantId) },
    { group: bureau, label: 'CIC Check', href: checks },
    { group: bureau, label: 'CMAP Check', href: checks },
    { group: bureau, label: 'NFIS/BAP Check', href: checks },
    { group: bureau, label: 'Loandex Check', href: checks },
  ];
  return items.map((item, index) => ({ ...item, number: index + 1 }));
}

function Section({ id, title, action, children }: { id: string; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Stack spacing={1.25} id={id} sx={{ scrollMarginTop: 96 }}>
      <AdminNumberedSectionHeader title={title} action={action} />
      {children}
    </Stack>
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
  onAddAttendee?: (committee: Committee, role: string) => void;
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
  const [deckFiles, setDeckFiles] = useState<File[]>([]);
  const [deleteDeck, setDeleteDeck] = useState(false);
  const [adding, setAdding] = useState<{ committee: Committee; role: string } | null>(null);
  const [toRemove, setToRemove] = useState<{ committee: Committee; attendee: PresentationAttendee } | null>(null);
  // The presenter modal: the report shown (null = closed).
  const [presenting, setPresenting] = useState<number | null>(null);
  const open = (href: string) => window.open(href, '_blank', 'noopener,noreferrer');

  const reports = presentationReports(applicantId, appraisalReportId);
  // The required committee's vote: approved / declined / not yet, among the present attendees.
  const presentVoters = committee ? draft.attendees[committee].filter((attendee) => attendee.availability === 'present') : [];
  const voting = {
    present: presentVoters.length,
    approved: presentVoters.filter((attendee) => attendee.vote === 'approved').length,
    declined: presentVoters.filter((attendee) => attendee.vote === 'declined').length,
    pending: presentVoters.filter((attendee) => !attendee.vote).length,
  };

  // Vote: a badge once voted; "No vote yet" only after Mark as presented (votes open then), else "—".
  const attendeeRows = (key: Committee, required: boolean) =>
    draft.attendees[key].map((attendee) => {
      const row: ReactNode[] = [
        <Box key="role">
          {attendee.role}
          {attendee.added && <Typography sx={{ fontSize: 12.5, fontWeight: 500, color: '#8891A6' }}>Added</Typography>}
        </Box>,
        editable ? (
          <AdminChoiceTabs
            key="availability"
            value={attendee.availability}
            options={AVAILABILITY_OPTIONS}
            onChange={(availability) => onAttendee?.(key, attendee.id, { availability })}
          />
        ) : (
          AVAILABILITY_OPTIONS.find((option) => option.value === attendee.availability)?.label ?? '—'
        ),
        !required ? (
          '—'
        ) : attendee.vote ? (
          <StatusBadge
            key="vote"
            tone={attendee.vote === 'approved' ? 'success' : 'error'}
            label={attendee.vote === 'approved' ? 'Approved' : 'Declined'}
          />
        ) : attendee.availability === 'present' && draft.presentedAt ? (
          <StatusBadge key="vote" tone="neutral" label="No vote yet" />
        ) : (
          '—'
        ),
        attendee.updatedAt ? formatAdminDate(attendee.updatedAt, { time: true }) : '—',
        attendee.remarks || '—',
      ];
      if (editable)
        row.push(
          attendee.added ? (
            // Neutral, like every remove in the app (never red).
            <IconButton key="remove" size="small" aria-label={`Remove ${attendee.role}`} onClick={() => setToRemove({ committee: key, attendee })} sx={neutralIconSx}>
              <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} />
            </IconButton>
          ) : (
            ''
          )
        );
      return row;
    });

  return (
    <Stack spacing={2.5}>
      <Section
        id="presentation-reports"
        title="Reports"
        action={
          <Button
            size="small"
            variant="contained"
            onClick={() => setPresenting(0)}
            startIcon={<Iconify icon="solar:play-bold-duotone" width={16} />}
            sx={{ ...primaryNavyButtonSx, px: 1.75, py: 0.5, fontSize: 12.5 }}
          >
            Present all
          </Button>
        }
      >
        <Typography sx={{ fontSize: 12.5, color: '#8891A6', mt: -0.25 }}>
          All {reports.length} system-generated reports. Present opens them one after another, full screen.
        </Typography>
        {['Credit Evaluation', 'Bureau and Database Checks'].map((group) => (
          <Box key={group} sx={{ border: '1px solid #EEF0F5', borderRadius: '12px', bgcolor: 'common.white', overflow: 'hidden' }}>
            <Box sx={{ px: 2, py: 0.9, bgcolor: '#FAFBFD', borderBottom: '1px solid #EEF0F5' }}>
              <AdminSubHeading>{group}</AdminSubHeading>
            </Box>
            {reports
              .filter((report) => report.group === group)
              .map((report) => (
                <Stack
                  key={report.number}
                  direction="row"
                  alignItems="center"
                  spacing={1.5}
                  sx={{ px: 2, py: 1, '&:not(:last-of-type)': { borderBottom: '1px dashed #EEF0F5' } }}
                >
                  <Box
                    sx={{
                      minWidth: 24,
                      height: 24,
                      borderRadius: '8px',
                      bgcolor: '#F5F6FA',
                      color: '#5A6273',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    {report.number}
                  </Box>
                  <Typography sx={{ flex: 1, fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>{report.label}</Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => setPresenting(report.number - 1)}
                    endIcon={<Iconify icon="solar:square-top-down-bold-duotone" width={15} />}
                    sx={{ ...outlinedNavyButtonSx, px: 1.5, py: 0.25, fontSize: 12.5 }}
                  >
                    Present
                  </Button>
                </Stack>
              ))}
          </Box>
        ))}
      </Section>

      <Section id="presentation-file" title="Presentation File">
        {draft.file ? (
          <Stack
            direction="row"
            alignItems="center"
            spacing={1.5}
            sx={{ px: 2, py: 1.25, border: '1px solid #EEF0F5', borderRadius: '12px', bgcolor: 'common.white' }}
          >
            <AdminFileTypeBadge fileName={draft.file.fileName} href={draft.file.fileData} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }} noWrap>
                Presentation deck
              </Typography>
              <Typography sx={{ fontSize: 12.5, color: '#8891A6' }} noWrap>
                {[draft.file.fileName, formatAdminDate(draft.file.uploadedAt), draft.file.uploadedBy].filter(Boolean).join(' · ')}
              </Typography>
            </Box>
            <Tooltip title="View">
              <IconButton size="small" aria-label="View" onClick={() => open(draft.file!.fileData)} sx={neutralIconSx}>
                <Iconify icon="solar:eye-bold-duotone" width={18} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Download">
              <IconButton size="small" aria-label="Download" onClick={() => downloadAdminFile(draft.file!.fileData, draft.file!.fileName)} sx={neutralIconSx}>
                <Iconify icon="solar:download-minimalistic-bold-duotone" width={18} />
              </IconButton>
            </Tooltip>
            {editable && (
              <Tooltip title="Delete">
                <IconButton size="small" aria-label="Delete" onClick={() => setDeleteDeck(true)} sx={neutralIconSx}>
                  <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        ) : editable ? (
          <AdminFileDropzone
            single
            files={deckFiles}
            label="Upload the presentation deck — image or PDF"
            onChange={async (files) => {
              setDeckFiles(files);
              const [picked] = files;
              if (!picked) return;
              const fileData = await fileToDataUrl(picked);
              onChange?.({ file: { fileName: picked.name, fileData, uploadedAt: new Date().toISOString(), uploadedBy: officer } });
              setDeckFiles([]);
              onToast?.('Presentation file uploaded');
            }}
          />
        ) : (
          <AdminTableEmptyState compact icon="solar:presentation-graph-bold-duotone" title="No presentation file" />
        )}
      </Section>

      <Section id="presentation-minutes" title="Minutes & Directives">
        <Stack spacing={2}>
          {(['minutes', 'directives'] as const).map((key) => (
            <Stack key={key} spacing={1}>
              <AdminSubHeading>{key === 'minutes' ? 'Minutes' : 'Directives'}</AdminSubHeading>
              {editable ? (
                <RichTextField
                  value={draft[key]}
                  placeholder={key === 'minutes' ? 'What was presented and discussed…' : 'What the committee directed…'}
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

      <Section id="presentation-attendees" title="Voting">
        {/* Progress / result of the required committee's vote (no outcome rule — counts only). */}
        {committee && (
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
              <StatusBadge tone="neutral" label={`${voting.pending} not yet`} />
            </Stack>
            {!draft.presentedAt && (
              <Typography sx={{ mt: 0.75, fontSize: 12, color: '#8891A6' }}>Voting opens once it is marked as presented.</Typography>
            )}
          </Box>
        )}
        {COMMITTEES.map(({ value: key, label }) => {
          const required = key === committee;
          const { approved, present } = approvedCount(draft, key);
          return (
            <Stack key={key} spacing={1} sx={{ opacity: required ? 1 : 0.75 }}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <AdminSubHeading sx={{ flex: 1 }}>{label}</AdminSubHeading>
                {required ? (
                  <StatusBadge tone="info" label={`Approved ${approved}/${present}`} />
                ) : (
                  <StatusBadge tone="neutral" label="Not required" />
                )}
                {editable && (
                  <Button
                    size="small"
                    onClick={() => setAdding({ committee: key, role: '' })}
                    startIcon={<Iconify icon="solar:add-circle-bold-duotone" width={18} />}
                    sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: 12.5, fontWeight: 700, color: '#1C2A6E', textTransform: 'none' }}
                  >
                    Add Attendee
                  </Button>
                )}
              </Stack>
              {adding?.committee === key && (
                <AdminInlineEdit
                  saveLabel="Add Attendee"
                  saveDisabled={!adding.role.trim()}
                  onCancel={() => setAdding(null)}
                  onSave={() => {
                    onAddAttendee?.(key, adding.role);
                    setAdding(null);
                    onToast?.('Attendee added');
                  }}
                >
                  <TextField
                    fullWidth
                    size="small"
                    label="Name / Position"
                    placeholder="e.g. Treasury Head"
                    value={adding.role}
                    onChange={(event) => setAdding({ committee: key, role: event.target.value })}
                    InputLabelProps={{ shrink: true }}
                    sx={adminFieldSx}
                  />
                </AdminInlineEdit>
              )}
              <FieldColumnTable
                labelColumn={false}
                dashed
                columns={editable ? ['Attendee', 'Availability', 'Vote', 'Last update', 'Remarks', ''] : ['Attendee', 'Availability', 'Vote', 'Last update', 'Remarks']}
                template={
                  editable
                    ? 'minmax(150px, 1fr) minmax(190px, 1fr) minmax(110px, 0.7fr) minmax(150px, 0.9fr) minmax(0, 1.2fr) 44px'
                    : 'minmax(150px, 1fr) minmax(90px, 0.6fr) minmax(110px, 0.7fr) minmax(150px, 0.9fr) minmax(0, 1.4fr)'
                }
                rows={attendeeRows(key, required)}
              />
            </Stack>
          );
        })}
      </Section>

      <PresentationPresenterDialog reports={reports} index={presenting} onIndex={setPresenting} onClose={() => setPresenting(null)} />
      <ConfirmDialog
        open={deleteDeck}
        onClose={() => setDeleteDeck(false)}
        title="Delete the presentation file?"
        content="Upload another one before marking it as presented."
        action={
          <Button
            variant="contained"
            sx={confirmDialogActionToneSx.default}
            onClick={() => {
              onChange?.({ file: null });
              setDeleteDeck(false);
              onToast?.('Presentation file deleted', 'deleted');
            }}
          >
            Delete
          </Button>
        }
      />
      <ConfirmDialog
        open={!!toRemove}
        onClose={() => setToRemove(null)}
        title={`Remove ${toRemove?.attendee.role ?? 'this attendee'}?`}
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
