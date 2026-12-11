'use client';

import type { ReactNode } from 'react';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Autocomplete from '@mui/material/Autocomplete';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { paths } from 'src/routes/paths';

import { Iconify } from 'src/components/iconify';
import { RichTextField } from 'src/components/rich-text-field/rich-text-field';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  StatusBadge,
  AdminNotice,
  adminFieldSx,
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
} from 'src/components/admin-ui';

import { attendeeName, presentVoters, PEOPLE_DIRECTORY, canSendToVote, canSubmitLegalNotes } from './presentation-state';
import { VOTE_COPY, COMMITTEES, COMMITTEE_SHORT } from './presentation-options';
import { PresentationPresenterDialog } from './presentation-presenter-dialog';

import type { Committee, PresentationDraft, PresentationStage, PresentationAttendee, PresentationProcessView } from './presentation-types';

// The presentation's parts (docs/215-presentation.md): the reports to present,
// the deck, the attendees per committee and the minutes & directives. The
// manager's page edits them; Report Approvals shows them read-only.

// In the flow's order (2026-12-10): the vote, then the Legal Notes, then Minutes & Directives.
export const PRESENTATION_SECTIONS = [
  { id: 'presentation-reports', label: 'Report List' },
  { id: 'presentation-attendees', label: 'Voting' },
  { id: 'presentation-legal-notes', label: 'Legal Notes' },
  { id: 'presentation-minutes', label: 'Minutes & Directives' },
] as const;

/** The presenter's cards shown at a stage (2026-12-10) — one screen, they open in turn. */
export function presentationSectionsAt(stage: PresentationStage, view: PresentationProcessView = 'admin', hasMinutes = false) {
  const after = stage === 'result' || stage === 'decided';
  return PRESENTATION_SECTIONS.filter(
    (section) =>
      (section.id !== 'presentation-legal-notes' || view === 'legal' || stage === 'legal-notes' || after) &&
      (section.id !== 'presentation-minutes' || (stage === 'result' && view === 'minutes') || (stage === 'decided' && (view === 'minutes' || hasMinutes)))
  );
}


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

/** The vote's progress and every attendee's vote, by committee (the required one first) — the
 * Presentation's Voting card, and the Memorandum Approval's vote (Reviews and Approval and its
 * Report Approvals page, 2026-12-10). `onRemove` — the presenter can remove an added attendee. */
export function PresentationVotes({
  draft,
  committees,
  onRemove,
}: {
  /** The attendees by committee — the Presentation's, or the Memorandum Approval's (2026-12-10). */
  draft: Pick<PresentationDraft, 'attendees'>;
  /** The required committees (the Credit Approval's Required Approval Authority — several can be). */
  committees: Committee[];
  onRemove?: (committee: Committee, attendee: PresentationAttendee) => void;
}) {
  // Every attendee's vote (no Availability — all of them vote, 2026-11-26): approved / declined / deferred / not yet.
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
  const orderedCommittees = [...COMMITTEES].sort((a, b) => Number(committees.includes(b.value)) - Number(committees.includes(a.value)));
  const attendeeRows = orderedCommittees.flatMap(({ value: key }) =>
    draft.attendees[key].map((attendee) => (
      <TableRow key={attendee.id} sx={adminTableBodyRowSx()}>
        <TableCell>
          {/* Name with the position under it — no avatar (2026-11-26), like Report Approvals' applicant cell. */}
          <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }} noWrap title={attendeeName(attendee)}>
            {attendeeName(attendee)}
          </Typography>
          {attendee.name?.trim() && attendee.role && <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{attendee.role}</Typography>}
        </TableCell>
        <TableCell>
          <StatusBadge tone={committees.includes(key) ? 'info' : 'neutral'} label={COMMITTEE_SHORT[key]} />
        </TableCell>
        <TableCell>
          {attendee.vote ? (
            <StatusBadge tone={VOTE_COPY[attendee.vote].tone} label={VOTE_COPY[attendee.vote].label} />
          ) : (
            // No Availability (2026-11-26): every attendee votes.
            <StatusBadge tone="neutral" label="No vote yet" />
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
        {onRemove && (
          <TableCell align="right">
            {attendee.added && (
              // Neutral, like every remove in the app (never red).
              <IconButton size="small" aria-label={`Remove ${attendeeName(attendee)}`} onClick={() => onRemove(key, attendee)} sx={neutralIconSx}>
                <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} />
              </IconButton>
            )}
          </TableCell>
        )}
      </TableRow>
    ))
  );

  return (
    <>
      {/* Progress / result of the vote (no outcome rule — counts only). */}
      {(
        <Box sx={{ px: 2, py: 1.5, border: '1px solid #EEF0F5', borderRadius: '12px', bgcolor: '#FAFBFD' }}>
          <Stack direction="row" alignItems="center" spacing={1.5} flexWrap="wrap" useFlexGap>
            <Typography sx={{ fontSize: 13, color: '#5A6273' }}>
              <Box component="b" sx={{ color: '#14172A' }}>
                {voting.approved} of {voting.present}
              </Box>{' '}
              attendees approved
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
      <AdminTableCard compact>
        <TableHead>
          <TableRow sx={adminTableHeadRowSx}>
            <TableCell sx={{ width: '19%' }}>Attendee</TableCell>
            <TableCell sx={{ width: '10%' }}>Committee</TableCell>
            <TableCell sx={{ width: '11%' }}>Vote</TableCell>
            <TableCell sx={{ width: '14%' }}>Last Update</TableCell>
            <TableCell>Remarks</TableCell>
            {onRemove && <TableCell sx={{ width: 56 }} />}
          </TableRow>
        </TableHead>
        <TableBody>{attendeeRows}</TableBody>
      </AdminTableCard>
    </>
  );
}

export type PresentationContentProps = {
  draft: PresentationDraft;
  /** The required committees (the Credit Approval's Required Approval Authority — several can be). */
  committees: Committee[];
  applicantId: string;
  appraisalReportId: string | null;
  officer: string | null;
  editable: boolean;
  onChange?: (data: Partial<PresentationDraft>) => void;
  onAttendee?: (committee: Committee, id: string, data: Partial<PresentationAttendee>) => void;
  onAddAttendee?: (committee: Committee, name: string, position: string) => void;
  onRemoveAttendee?: (committee: Committee, id: string) => void;
  onToast?: (message: string, tone?: 'deleted') => void;
  /** The presenter's stage (2026-12-10) — the cards open in turn; the approver page leaves it out. */
  stage?: PresentationStage;
  /** The floating settings' process view (2026-12-10) — each process is done only in its own view. */
  view?: PresentationProcessView;
  /** Proceed — the attendees are set; the vote opens. */
  onSendToVote?: () => void;
  /** Submit the Legal Notes. */
  onSubmitLegalNotes?: () => void;
  /** A card right after Voting (the Voting View's Your Vote). */
  afterVoting?: ReactNode;
};

export function PresentationContent({
  draft,
  committees,
  applicantId,
  appraisalReportId,
  officer,
  editable,
  onChange,
  onAttendee,
  onAddAttendee,
  onRemoveAttendee,
  onToast,
  stage,
  view = 'admin',
  onSendToVote,
  onSubmitLegalNotes,
  afterVoting,
}: PresentationContentProps) {
  // The presenter's page opens the cards in turn (2026-12-10); the approver's (no stage) shows
  // what is written.
  // Each process only in its own view (2026-12-10).
  const settingAttendees = editable && stage === 'attendees' && view === 'attendees';
  // The Legal Notes View writes the notes until they are submitted; the Minutes & Directives View
  // writes the minutes once they are (someone else's job — Submit does not open it, 2026-12-10).
  const minutesWritten = hasText(draft.minutes) || hasText(draft.directives);
  const showLegalNotes = editable ? view === 'legal' || (!!stage && stage !== 'attendees' && stage !== 'voting') : hasText(draft.legalNotes);
  const writingLegalNotes = editable && view === 'legal' && !draft.legalNotesSubmittedAt;
  // Only in its own view until the Result is recorded — Submit on the Legal Notes shows just that.
  const showMinutes = editable ? (stage === 'result' && view === 'minutes') || (stage === 'decided' && (view === 'minutes' || minutesWritten)) : minutesWritten;
  const writingMinutes = editable && stage === 'result' && view === 'minutes';
  const votedCount = presentVoters(draft).filter(({ attendee }) => !!attendee.vote).length;
  const totalVoters = presentVoters(draft).length;
  // Who still has to vote — named on the Voting card while the vote is open: each person once (one
  // can sit on two committees), the first three, then "and N more" (the table lists everyone).
  const notYetVoted = Array.from(new Set(presentVoters(draft).filter(({ attendee }) => !attendee.vote).map(({ attendee }) => attendeeName(attendee))));
  const waitingFor =
    notYetVoted.length > 3 ? `${notYetVoted.slice(0, 3).join(', ')} and ${notYetVoted.length - 3} more` : notYetVoted.join(', ');
  const [adding, setAdding] = useState<{ committee: Committee; name: string; position: string } | null>(null);
  // Add Attendee suggestions: the people directory, without anyone already on the vote.
  const onVote = new Set(presentVoters(draft).map(({ attendee }) => (attendee.name ?? '').trim().toLowerCase()));
  const suggestions = PEOPLE_DIRECTORY.filter((person) => !onVote.has(person.name.toLowerCase()));
  const positionOf = (name: string) => PEOPLE_DIRECTORY.find((person) => person.name.toLowerCase() === name.trim().toLowerCase())?.position ?? '';
  const [toRemove, setToRemove] = useState<{ committee: Committee; attendee: PresentationAttendee } | null>(null);
  // The presenter modal: the report shown (null = closed).
  const [presenting, setPresenting] = useState<number | null>(null);

  const reports = presentationReports(applicantId, appraisalReportId);
  return (
    <Stack spacing={ADMIN_CARD_STACK_SPACING}>
      <Section
        id="presentation-reports"
        title="Report List"
        // View Report per row (2026-11-26) — no Present buttons, no Revise Financial
        // Evaluation Report.
        subtitle={`All ${reports.length} system-generated reports. View Report opens a report full screen.`}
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
                    endIcon={<Iconify icon="solar:eye-bold-duotone" width={15} />}
                    sx={{ ...outlinedNavyButtonSx, px: 1.5, py: 0.25, fontSize: 12.5, whiteSpace: 'nowrap' }}
                  >
                    View Report
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </AdminTableCard>
      </Section>

      <Section
        id="presentation-attendees"
        title="Voting"
        subtitle={
          !editable
            ? 'Who attended and how each one voted. Cast your vote below.'
            : settingAttendees
              ? 'Set who attends, then Proceed — the vote opens and the list is locked.'
              : 'Who is attending and how each one voted.'
        }
        action={
          editable && stage === 'voting' ? (
            // After Proceed (2026-12-10): the vote's state on the card itself.
            <StatusBadge tone="info" label="Voting in Progress" />
          ) : editable && stage && stage !== 'attendees' ? (
            <StatusBadge tone="success" label="Voting Complete" />
          ) : settingAttendees && !adding ? (
            <Button
              size="small"
              onClick={() => setAdding({ committee: committees[0] ?? 'smt', name: '', position: '' })}
              startIcon={<Iconify icon="solar:add-circle-bold-duotone" width={18} />}
              sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: 12.5, fontWeight: 700, color: '#1C2A6E', textTransform: 'none' }}
            >
              Add Attendee
            </Button>
          ) : undefined
        }
      >
        {adding && (
          <AdminInlineEdit
            saveLabel="Add Attendee"
            saveDisabled={!adding.name.trim()}
            onCancel={() => setAdding(null)}
            onSave={() => {
              onAddAttendee?.(adding.committee, adding.name, positionOf(adding.name));
              setAdding(null);
              onToast?.('Attendee added');
            }}
          >
            {/* Name only, with type-ahead suggestions (2026-12-02) — no Position or Committee: a
                suggested person brings their position; they join the required committee. */}
            <Autocomplete
              freeSolo
              options={suggestions}
              getOptionLabel={(option) => (typeof option === 'string' ? option : option.name)}
              renderOption={(props, option) => (
                <li {...props} key={option.name}>
                  <Box>
                    <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: '#14172A' }}>{option.name}</Typography>
                    <Typography sx={{ fontSize: 12, color: '#8891A6' }}>{option.position}</Typography>
                  </Box>
                </li>
              )}
              inputValue={adding.name}
              onInputChange={(_, value) => setAdding((current) => current && { ...current, name: value })}
              renderInput={(params) => (
                <TextField {...params} fullWidth size="small" label="Name" placeholder="Type a name" InputLabelProps={{ ...params.InputLabelProps, shrink: true }} sx={adminFieldSx} />
              )}
            />
          </AdminInlineEdit>
        )}
        {editable && stage === 'voting' && view !== 'voting' && (
          <AdminNotice tone="info" title={`Voting in progress — ${votedCount} of ${totalVoters} voted`}>
            {`Waiting for ${waitingFor}.`}
          </AdminNotice>
        )}
        <PresentationVotes
          draft={draft}
          committees={committees}
          onRemove={settingAttendees ? (key, attendee) => setToRemove({ committee: key, attendee }) : undefined}
        />
        {settingAttendees && (
          // Proceed at the bottom right, like the other forms' submit.
          <Stack direction="row" justifyContent="flex-end">
            <Button
              variant="contained"
              disabled={!canSendToVote(draft)}
              onClick={onSendToVote}
              startIcon={<Iconify icon="solar:send-square-bold-duotone" width={18} />}
              sx={{ ...primaryNavyButtonSx, px: 2.5 }}
            >
              Proceed
            </Button>
          </Stack>
        )}
      </Section>

      {afterVoting}

      {/* Legal Notes (2026-12-02) — written in the Legal Notes View of the floating settings, then
          Submit; read-only after that, and for the approver only once written (2026-12-03). */}
      {showLegalNotes && (
        <Section id="presentation-legal-notes" title="Legal Notes" subtitle="For the legal team — what to check or prepare for the legal documents.">
          {writingLegalNotes ? (
            <>
              <RichTextField
                value={draft.legalNotes}
                placeholder="e.g. title and lien checks on the collateral, who signs, documents the legal team needs"
                onChange={(html) => onChange?.({ legalNotes: html })}
              />
              <Stack direction="row" justifyContent="flex-end">
                <Button
                  variant="contained"
                  disabled={!canSubmitLegalNotes(draft)}
                  onClick={onSubmitLegalNotes}
                  startIcon={<Iconify icon="solar:send-square-bold-duotone" width={18} />}
                  sx={{ ...primaryNavyButtonSx, px: 2.5 }}
                >
                  Submit
                </Button>
              </Stack>
            </>
          ) : hasText(draft.legalNotes) ? (
            <>
              <Box
                sx={{ fontSize: 13.5, color: '#3B4256', lineHeight: 1.6, '& p': { m: 0 }, '& ul, & ol': { my: 0.5, pl: 2.5 }, '& ul': { listStyleType: 'disc' }, '& ol': { listStyleType: 'decimal' } }}
                dangerouslySetInnerHTML={{ __html: draft.legalNotes }}
              />
              {editable && draft.legalNotesSubmittedAt && (
                <Typography sx={{ fontSize: 12, color: '#8891A6' }}>
                  {`Submitted ${formatAdminDate(draft.legalNotesSubmittedAt, { time: true })}${draft.legalNotesSubmittedBy ? ` by ${draft.legalNotesSubmittedBy}` : ''}`}
                </Typography>
              )}
            </>
          ) : (
            <Typography sx={{ fontSize: 13, color: '#8891A6', fontStyle: 'italic' }}>No legal notes yet.</Typography>
          )}
        </Section>
      )}

      {/* After the Legal Notes are submitted (2026-12-10), with the Result under it; read-only for
          the approver — shown only once something is written (2026-12-03). */}
      {showMinutes && (
        <Section
          id="presentation-minutes"
          title="Minutes & Directives"
          subtitle="Written by the presenter. Approvers read these alongside the reports."
        >
          <Stack spacing={2}>
            {(['minutes', 'directives'] as const).map((key) => (
              <Stack key={key} spacing={1}>
                <AdminSubHeading>{key === 'minutes' ? 'Minutes' : 'Directives'}</AdminSubHeading>
                {writingMinutes ? (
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
      )}

      <PresentationPresenterDialog reports={reports} index={presenting} onIndex={setPresenting} onClose={() => setPresenting(null)} />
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
