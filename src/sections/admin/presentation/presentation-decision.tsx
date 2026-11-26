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
import {
  adminFieldSx,
  formatAdminDate,
  AdminDecisionCard,
  primaryNavyButtonSx,
  AdminAddEntryButton,
  AdminSegmentedControl,
} from 'src/components/admin-ui';

import { allVoted } from './presentation-state';
import { COMMITTEE_SHORT, PRESENTATION_DECISION_OPTIONS } from './presentation-options';

import type { PresentationDraft, PresentationDecision } from './presentation-types';

// The presenter's decision (docs/215-presentation.md, 2026-11-26), at the bottom of the
// Presentation page: Proceed (to Legal) once every attendee has voted, or Proceed to CRECOM /
// EXECOM — a modal adds that committee's attendees to the vote, and the presentation waits for
// their votes again.

type Person = { name: string; position: string };
const blank = (): Person => ({ name: '', position: '' });

export function PresentationDecisionCard({
  draft,
  onProceed,
  onEscalate,
}: {
  draft: PresentationDraft;
  onProceed: () => void;
  onEscalate: (committee: 'crecom' | 'execom', people: Person[]) => void;
}) {
  const [decision, setDecision] = useState<PresentationDecision>(draft.decision);
  const [adding, setAdding] = useState<'crecom' | 'execom' | null>(null);
  const [people, setPeople] = useState<Person[]>([blank()]);
  const voted = allVoted(draft);
  const saved = PRESENTATION_DECISION_OPTIONS.find((option) => option.value === draft.decision)?.label;
  const last = draft.escalations[draft.escalations.length - 1];
  const ready = people.some((person) => person.name.trim() && person.position.trim());
  const incomplete = people.some((person) => (person.name.trim() ? !person.position.trim() : !!person.position.trim()));

  const save = () => {
    if (decision === 'proceed') onProceed();
    else if (decision === 'proceed-crecom' || decision === 'proceed-execom') {
      setPeople([blank()]);
      setAdding(decision === 'proceed-crecom' ? 'crecom' : 'execom');
    }
  };

  return (
    <Box id="presentation-decision" sx={{ scrollMarginTop: 96 }}>
      <AdminDecisionCard
        title="Decision"
        subtitle={
          saved
            ? `${saved}${draft.decidedAt ? ` — ${formatAdminDate(draft.decidedAt, { time: true })}` : ''}${
                draft.decision !== 'proceed' && last ? ` · waiting for ${last.attendees.join(', ')} (${COMMITTEE_SHORT[last.committee]}) to vote` : ''
              }.`
            : 'Proceed once every attendee has voted, or take it to CRECOM / EXECOM — you add their attendees to the vote.'
        }
        notice={
          <Stack spacing={1.5}>
            <Box sx={{ overflowX: 'auto' }}>
              <AdminSegmentedControl value={decision} options={PRESENTATION_DECISION_OPTIONS} onChange={setDecision} />
            </Box>
            {decision === 'proceed' && !voted && (
              <Typography sx={{ fontSize: 12.5, color: '#8891A6' }}>Waiting for every attendee to vote before it can proceed.</Typography>
            )}
          </Stack>
        }
        primary={{
          label: decision === 'proceed' ? 'Proceed' : 'Continue',
          onClick: save,
          disabled: !decision || (decision === 'proceed' && (!voted || draft.decision === 'proceed')),
        }}
      />

      {/* Proceed to CRECOM / EXECOM — add that committee's attendees; they join the vote. */}
      <Dialog open={!!adding} onClose={() => setAdding(null)} fullWidth maxWidth="sm">
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ px: 3, pt: 2.5, pb: 1.5 }}>
          <Box>
            <Typography sx={{ fontSize: 16, fontWeight: 700, color: '#14172A' }}>Proceed to {adding ? COMMITTEE_SHORT[adding] : ''}</Typography>
            <Typography sx={{ fontSize: 13, color: '#8891A6', mt: 0.25 }}>
              Add the {adding ? COMMITTEE_SHORT[adding] : ''} attendees — they join the vote, and the presentation waits for their votes.
            </Typography>
          </Box>
          <IconButton onClick={() => setAdding(null)} aria-label="Close">
            <Iconify icon="mingcute:close-line" width={20} />
          </IconButton>
        </Stack>
        <DialogContent sx={{ px: 3, pt: 1 }}>
          <Stack spacing={1.5} sx={{ pt: 1 }}>
            {people.map((person, index) => (
              // eslint-disable-next-line react/no-array-index-key
              <Stack key={index} direction="row" spacing={1.5} alignItems="center">
                <TextField
                  fullWidth
                  size="small"
                  label="Name"
                  placeholder="e.g. Juan Dela Cruz"
                  value={person.name}
                  onChange={(event) => setPeople((current) => current.map((item, at) => (at === index ? { ...item, name: event.target.value } : item)))}
                  InputLabelProps={{ shrink: true }}
                  sx={adminFieldSx}
                />
                <TextField
                  fullWidth
                  size="small"
                  label="Position"
                  placeholder="e.g. President"
                  value={person.position}
                  onChange={(event) => setPeople((current) => current.map((item, at) => (at === index ? { ...item, position: event.target.value } : item)))}
                  InputLabelProps={{ shrink: true }}
                  sx={adminFieldSx}
                />
                {/* Remove — neutral, like every remove in the app. */}
                <IconButton
                  size="small"
                  aria-label="Remove attendee"
                  disabled={people.length === 1}
                  onClick={() => setPeople((current) => current.filter((_, at) => at !== index))}
                  sx={{ color: '#8891A6', '&:hover': { color: '#1C2A6E' } }}
                >
                  <Iconify icon="solar:trash-bin-minimalistic-bold-duotone" width={18} />
                </IconButton>
              </Stack>
            ))}
            <Box>
              <AdminAddEntryButton label="Add Attendee" onClick={() => setPeople((current) => [...current, blank()])} />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="outlined" color="inherit" onClick={() => setAdding(null)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={!ready || incomplete}
            onClick={() => {
              if (adding) onEscalate(adding, people);
              setAdding(null);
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
