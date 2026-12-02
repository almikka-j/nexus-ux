'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  AdminNotice,
  formatAdminDate,
  AdminDecisionCard,
  primaryNavyButtonSx,
} from 'src/components/admin-ui';

import { MultiSelectField } from '../credit-approval/credit-approval-fields';
import { allVoted, canDecline, COMMITTEE_MEMBERS } from './presentation-state';
import { COMMITTEE_SHORT, presentationDecisionLabel } from './presentation-options';

import type { PresentationDraft } from './presentation-types';

// The presenter's decision (docs/215-presentation.md, 2026-12-02), at the bottom of the
// Presentation page, in the standard decision card (docs/225 G10): Proceed to Reviews and Approval
// (once every attendee has voted), Proceed to CRECOM / EXECOM — a modal to select who attends
// (multiple); they join the vote — or Decline (a reason, like Financial Evaluation's Disapprove).

type Escalate = 'crecom' | 'execom';
type Member = { name: string; position: string };

export function PresentationDecisionCard({
  draft,
  onProceed,
  onEscalate,
  onDecline,
}: {
  draft: PresentationDraft;
  onProceed: () => void;
  onEscalate: (committee: Escalate, people: Member[]) => void;
  onDecline: (remarks: string) => void;
}) {
  const [selecting, setSelecting] = useState<Escalate | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const voted = allVoted(draft);
  const last = draft.escalations[draft.escalations.length - 1];
  const waiting = (draft.decision === 'proceed-crecom' || draft.decision === 'proceed-execom') && last;
  const when = draft.decidedAt ? ` — ${formatAdminDate(draft.decidedAt, { time: true })}` : '';

  // The committee's members not yet on its vote — selecting someone twice would double their vote.
  const members = selecting ? COMMITTEE_MEMBERS[selecting] : [];
  const onVote = new Set(selecting ? draft.attendees[selecting].map((attendee) => (attendee.name ?? '').trim().toLowerCase()) : []);
  const options = members
    .filter((member) => !onVote.has(member.name.toLowerCase()))
    .map((member) => ({ value: member.name, label: `${member.name} — ${member.position}` }));
  const alreadyNames = members.filter((member) => onVote.has(member.name.toLowerCase())).map((member) => member.name);

  const select = (committee: Escalate) => {
    setSelected([]);
    setSelecting(committee);
  };
  const closeDecline = () => {
    setDeclineOpen(false);
    setDeclineReason('');
  };

  return (
    <Box id="presentation-decision" sx={{ scrollMarginTop: 96 }}>
      {/* The standard decision card (docs/225 G10), like Financial Evaluation / Call Report: the
          forward action green, the others outlined; Decline asks for a reason. */}
      <AdminDecisionCard
        title="Proceed application?"
        subtitle="Proceed to Reviews and Approval once every attendee has voted, take it to CRECOM or EXECOM, or decline it."
        notice={
          waiting ? (
            <AdminNotice tone="info" title={`${presentationDecisionLabel(draft.decision)}${when}`}>
              Waiting for {last.attendees.join(', ')} ({COMMITTEE_SHORT[last.committee]}) to vote.
            </AdminNotice>
          ) : !voted && draft.decision !== 'proceed' && draft.decision !== 'declined' ? (
            <AdminNotice tone="info" title="Votes needed before proceeding">
              Every attendee votes in Request → Report Approvals before it can proceed to Reviews and Approval.
            </AdminNotice>
          ) : undefined
        }
        primary={{ label: 'Proceed to Reviews and Approval', onClick: onProceed, disabled: !voted }}
        more={[
          { label: 'Proceed to CRECOM', icon: 'solar:users-group-rounded-bold-duotone', onClick: () => select('crecom') },
          { label: 'Proceed to EXECOM', icon: 'solar:users-group-rounded-bold-duotone', onClick: () => select('execom') },
          { label: 'Decline', tone: 'neutral', onClick: () => setDeclineOpen(true) },
        ]}
        resolved={
          draft.decision === 'proceed'
            ? { tone: 'success', message: `Proceeded to Reviews and Approval${when}.` }
            : draft.decision === 'declined'
              ? { tone: 'error', message: `Declined${when}${draft.remarks ? ` — ${draft.remarks}` : ''}` }
              : undefined
        }
      />

      <ConfirmDialog
        open={declineOpen}
        onClose={closeDecline}
        title="Reason for declining"
        content={
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            placeholder="Explain why…"
            value={declineReason}
            onChange={(event) => setDeclineReason(event.target.value)}
            sx={{ mt: 1, '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
          />
        }
        action={
          <Button
            variant="contained"
            disabled={!canDecline(declineReason)}
            onClick={() => {
              onDecline(declineReason);
              closeDecline();
            }}
            sx={confirmDialogActionToneSx.destructive}
          >
            Confirm
          </Button>
        }
      />

      {/* Proceed to CRECOM / EXECOM — select who attends (multiple); they join the vote. */}
      <Dialog open={!!selecting} onClose={() => setSelecting(null)} fullWidth maxWidth="sm">
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
          <Box>
            <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }}>Proceed to {selecting ? COMMITTEE_SHORT[selecting] : ''}</Typography>
            <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>
              Select who will attend — they join the vote, and the presentation waits for their votes.
            </Typography>
          </Box>
          <IconButton onClick={() => setSelecting(null)} aria-label="Close">
            <Iconify icon="mingcute:close-line" width={20} />
          </IconButton>
        </Stack>
        <DialogContent sx={{ px: 3, pt: 1 }}>
          {options.length ? (
            // The app's dropdown multi-select (as the Credit Approval's Legal Documents) — 2026-12-02.
            <Box sx={{ pt: 1 }}>
              <MultiSelectField label="Attendees" options={options} value={selected} placeholder="Select attendees" onChange={setSelected} />
            </Box>
          ) : (
            <Typography sx={{ fontSize: 13, color: '#8891A6' }}>Every {selecting ? COMMITTEE_SHORT[selecting] : ''} member is already on the vote.</Typography>
          )}
          {alreadyNames.length > 0 && (
            <Typography sx={{ fontSize: 12.5, color: '#8891A6', mt: 1 }}>Already on the vote: {alreadyNames.join(', ')}</Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Typography sx={{ flex: 1, fontSize: 12.5, color: '#5A6273' }}>{selected.length} selected</Typography>
          <Button variant="outlined" color="inherit" onClick={() => setSelecting(null)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={!selected.length}
            onClick={() => {
              if (selecting) onEscalate(selecting, members.filter((member) => selected.includes(member.name)));
              setSelecting(null);
            }}
            startIcon={<Iconify icon="solar:users-group-rounded-bold-duotone" width={18} />}
            sx={{ ...primaryNavyButtonSx, px: 2.5 }}
          >
            Add to the Vote
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
