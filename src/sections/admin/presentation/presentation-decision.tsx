'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  AdminNotice,
  adminCardSx,
  adminFieldSx,
  AdminCardHeading,
  outlinedNavyButtonSx,
  formatAdminDate,
  AdminDecisionCard,
} from 'src/components/admin-ui';

import type { SemanticTone } from 'src/components/admin-ui';

import { canDecline, approverVoter, presentVoters, PRESENTATION_APPROVER } from './presentation-state';
import { VOTE_COPY, COMMITTEE_SHORT, DEFER_ACTION_LABEL } from './presentation-options';

import type { Committee, AttendeeVote, PresentationDraft, PresentationAttendee } from './presentation-types';

// The Presentation's Result and the Voters View (docs/215-presentation.md, 2026-12-10), both the
// standard decision card (docs/225 G10).
//
// Result — on Minutes & Directives once the vote is in and the Legal Notes are submitted; the
// Admin / AO records it: Approve (→ Reviews and Approval, where the Approval Letter fills in),
// Disapprove (a reason; the application stops and the client goes to the Negative List) or Defer
// (a reason; then Proceed to Requirement Checklist, Proceed to Credit Approval or Add to Negative
// List).
//
// Voters View — the floating settings' Switch to Voters View while the vote is open: you vote right
// on the page as yourself (the fixed simulated approver, like Report Approvals — no per-user login).
// The Admin View shows the votes but cannot vote.

type DeferAction = 'requirement-checklist' | 'credit-approval' | 'negative-list';

function ReasonDialog({
  open,
  title,
  destructive,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  destructive?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const close = () => {
    setReason('');
    onClose();
  };
  return (
    <ConfirmDialog
      open={open}
      onClose={close}
      title={title}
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
          disabled={!canDecline(reason)}
          onClick={() => {
            onConfirm(reason);
            close();
          }}
          sx={destructive ? confirmDialogActionToneSx.destructive : confirmDialogActionToneSx.default}
        >
          Confirm
        </Button>
      }
    />
  );
}

/** The vote's tally, as the Result card's guide (the Result is still the Admin / AO's). */
function tally(draft: PresentationDraft) {
  const voters = presentVoters(draft).map(({ attendee }) => attendee);
  const count = (vote: AttendeeVote) => voters.filter((attendee) => attendee.vote === vote).length;
  return { total: voters.length, approved: count('approved'), declined: count('declined'), deferred: count('deferred') };
}

export function PresentationResultCard({
  draft,
  onDecide,
  onDefer,
}: {
  draft: PresentationDraft;
  onDecide: (decision: 'approved' | 'disapproved' | 'deferred', remarks: string) => void;
  onDefer: (action: DeferAction) => void;
}) {
  const [asking, setAsking] = useState<'disapproved' | 'deferred' | null>(null);
  const votes = tally(draft);
  const when = draft.decidedAt ? ` — ${formatAdminDate(draft.decidedAt, { time: true })}` : '';
  const deferredOpen = draft.decision === 'deferred' && !draft.deferAction;
  const voteNotice = (
    <AdminNotice tone="info" title={`The vote: ${votes.approved} of ${votes.total} approved`}>
      {`${votes.approved} approved · ${votes.declined} declined · ${votes.deferred} deferred. The result is yours to record.`}
    </AdminNotice>
  );

  const resolved =
    draft.decision === 'approved'
      ? { tone: 'success' as const, message: `Approved${when} — proceeded to Reviews and Approval.` }
      : draft.decision === 'disapproved'
        ? { tone: 'error' as const, message: `Disapproved${when} — ${draft.remarks}. Added to the Negative List.` }
        : draft.decision === 'deferred' && draft.deferAction === 'negative-list'
          ? { tone: 'error' as const, message: `Deferred, then added to the Negative List${when} — ${draft.remarks}` }
          : undefined;

  return (
    <Box id="presentation-result" sx={{ scrollMarginTop: 96 }}>
      {deferredOpen ? (
        <AdminDecisionCard
          title="Result"
          subtitle="Deferred — where does the application go next?"
          notice={
            <AdminNotice tone="warning" title={`Deferred${when}`}>
              {draft.remarks}
            </AdminNotice>
          }
          primary={{ label: DEFER_ACTION_LABEL['requirement-checklist'], tone: 'primary', icon: 'solar:checklist-minimalistic-bold-duotone', onClick: () => onDefer('requirement-checklist') }}
          more={[
            { label: DEFER_ACTION_LABEL['credit-approval'], icon: 'solar:document-text-bold-duotone', onClick: () => onDefer('credit-approval') },
            { label: DEFER_ACTION_LABEL['negative-list'], tone: 'neutral', icon: 'solar:user-block-bold-duotone', onClick: () => onDefer('negative-list') },
          ]}
        />
      ) : (
        <AdminDecisionCard
          title="Result"
          subtitle="Record the committee's result. Approve opens Reviews and Approval (the Approval Letter fills in there); Disapprove ends the application; Defer sends it back or to the Negative List."
          notice={draft.decision ? undefined : voteNotice}
          primary={{ label: 'Approve', onClick: () => onDecide('approved', '') }}
          secondary={{ label: 'Disapprove', tone: 'destructive', onClick: () => setAsking('disapproved') }}
          more={[{ label: 'Defer', tone: 'neutral', icon: 'solar:clock-circle-bold-duotone', onClick: () => setAsking('deferred') }]}
          resolved={resolved}
        />
      )}
      <ReasonDialog
        open={!!asking}
        title={asking === 'disapproved' ? 'Reason for disapproving' : 'Reason for deferring'}
        destructive={asking === 'disapproved'}
        onClose={() => setAsking(null)}
        onConfirm={(reason) => asking && onDecide(asking, reason)}
      />
    </Box>
  );
}

/** Your Vote (2026-12-10) — one card for the Voters View, Report Approvals' Presentation and
 * Memorandum Approval (docs/225 G10), as a clear process:
 * - **not voted:** "waiting on your vote — n of m have voted", an optional Remarks field,
 *   Approve / Decline / Defer;
 * - **voted:** "You voted … — date" (with the remarks when there are any) and **Change Vote** at
 *   the card's upper right — no vote buttons until you choose to change it;
 * - **changing:** the Remarks field (your remarks kept), the three buttons (your current vote
 *   disabled) and Cancel;
 * - **closed / not on the list:** the message only. */
export function YourVoteCard({
  attendee,
  open,
  waitingLabel,
  voted,
  total,
  closedMessage,
  notOnListMessage,
  onVote,
  resolved,
}: {
  /** You on the vote (null when you are not on the list). */
  attendee: PresentationAttendee | null;
  /** The vote is open (else only the saved vote / message shows). */
  open: boolean;
  /** "This presentation" / "This memorandum". */
  waitingLabel: string;
  voted: number;
  total: number;
  /** Shown when the vote is not open (not yet / closed). */
  closedMessage: string;
  notOnListMessage: string;
  onVote: (vote: Exclude<AttendeeVote, ''>, remarks: string) => void;
  resolved?: { tone: SemanticTone; message: string };
}) {
  const [changing, setChanging] = useState(false);
  const [remarks, setRemarks] = useState('');
  const hasVote = !!attendee?.vote;
  const editing = !!attendee && open && (!hasVote || changing);
  const count = `${voted} of ${total} ${total === 1 ? 'has' : 'have'} voted`;

  const vote = (value: Exclude<AttendeeVote, ''>) => {
    onVote(value, remarks);
    setRemarks('');
    setChanging(false);
  };
  const startChange = () => {
    setRemarks(attendee?.remarks ?? '');
    setChanging(true);
  };

  const subtitle = !attendee
    ? notOnListMessage
    : !open
      ? closedMessage
      : hasVote && !changing
        ? `You have voted — ${count}.`
        : changing
          ? `Change your vote — ${count}.`
          : `${waitingLabel} is waiting on your vote — ${count}.`;

  const savedNotice = attendee?.vote ? (
    <AdminNotice
      tone={VOTE_COPY[attendee.vote].tone}
      title={`You voted ${VOTE_COPY[attendee.vote].label} — ${attendee.updatedAt ? formatAdminDate(attendee.updatedAt, { time: true }) : ''}`.replace(/ — $/, '')}
    >
      {attendee.remarks?.trim() && attendee.remarks.trim() !== '-' ? attendee.remarks : null}
    </AdminNotice>
  ) : null;

  const notice = (
    <Stack spacing={1.5}>
      {savedNotice}
      {editing && (
        <TextField
          fullWidth
          multiline
          minRows={2}
          size="small"
          label="Remarks (optional)"
          placeholder="Add a note to your vote"
          value={remarks}
          onChange={(event) => setRemarks(event.target.value)}
          InputLabelProps={{ shrink: true }}
          sx={{ ...adminFieldSx, '& .MuiInputBase-input': { fontSize: 13 } }}
        />
      )}
    </Stack>
  );

  const current = attendee?.vote;
  // Voted (not changing): Change Vote at the card's upper right (AdminCardHeading, G44 — 2026-12-10).
  if (attendee && open && hasVote && !changing && !resolved)
    return (
      <Box sx={adminCardSx}>
        <AdminCardHeading
          title="Your Vote"
          subtitle={subtitle}
          action={
            <Button variant="outlined" onClick={startChange} startIcon={<Iconify icon="solar:pen-2-bold-duotone" width={18} />} sx={{ ...outlinedNavyButtonSx, px: 2 }}>
              Change Vote
            </Button>
          }
        />
        {savedNotice}
      </Box>
    );
  return (
    <AdminDecisionCard
      title="Your Vote"
      subtitle={subtitle}
      notice={savedNotice || editing ? notice : undefined}
      primary={editing ? { label: 'Approve', onClick: () => vote('approved'), disabled: changing && current === 'approved' } : undefined}
      secondary={editing ? { label: 'Decline', tone: 'destructive', onClick: () => vote('declined'), disabled: changing && current === 'declined' } : undefined}
      more={
        editing
          ? [
              { label: 'Defer', tone: 'neutral', icon: 'solar:clock-circle-bold-duotone', onClick: () => vote('deferred'), disabled: changing && current === 'deferred' },
              ...(changing ? [{ label: 'Cancel', tone: 'neutral' as const, icon: 'solar:close-circle-bold-duotone', onClick: () => setChanging(false) }] : []),
            ]
          : undefined
      }
      resolved={resolved}
    />
  );
}

/** Voters View — you vote here as yourself (the fixed simulated approver, like Report Approvals). */
export function PresentationVoterCard({
  draft,
  onVote,
}: {
  draft: PresentationDraft;
  onVote: (committee: Committee, id: string, vote: AttendeeVote, remarks: string) => void;
}) {
  const me = approverVoter(draft);
  const voters = presentVoters(draft);
  return (
    <Box id="presentation-voter" sx={{ scrollMarginTop: 96 }}>
      <YourVoteCard
        attendee={me?.attendee ?? null}
        open
        waitingLabel="This presentation"
        voted={voters.filter(({ attendee }) => !!attendee.vote).length}
        total={voters.length}
        closedMessage=""
        notOnListMessage={`${PRESENTATION_APPROVER} is not on the attendee list of this presentation.`}
        onVote={(vote, remarks) => me && onVote(me.committee, me.attendee.id, vote, remarks)}
      />
    </Box>
  );
}
