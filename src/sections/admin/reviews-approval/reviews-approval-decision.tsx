'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';

import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import { AdminNotice, adminCardSx, formatAdminDate, AdminChoiceTabs, AdminCardHeading, AdminDecisionCard } from 'src/components/admin-ui';

import { isSettled, canRespond, letterSigned, canProceedToLegal, CLIENT_RESPONSE_COPY } from './reviews-approval-state';

import type { ClientResponse, ReviewsApprovalDraft } from './reviews-approval-types';

// Reviews and Approval's last two cards (docs/218-reviews-and-approval.md, 2026-12-04).
// Two cards: the Client's Decision (joined Accepted / Deferred / Declined buttons right of the title,
// G22; Deferred / Declined ask for a reason) and the Decision — the standard
// decision card (docs/225 G10): Proceed to Legal (green — the signed letter uploaded and the client accepted),
//   Revise Credit Approval (the Credit Approval is revised and the process loops — Report
//   Approvals, the Presentation, back here) and Amendment Rejected (the client would not add the
//   collateral). The last two ask for a reason.

type Asking = 'revise-credit-approval' | 'amendment-rejected';

const RESPONSE_OPTIONS: { value: Exclude<ClientResponse, ''>; label: string }[] = [
  { value: 'accepted', label: 'Accepted' },
  { value: 'deferred', label: 'Deferred' },
  { value: 'declined', label: 'Declined' },
];

const ASKING_COPY: Record<Asking, { title: string; placeholder: string }> = {
  'revise-credit-approval': { title: 'Revise Credit Approval', placeholder: 'What to revise in the Credit Approval…' },
  'amendment-rejected': { title: 'Amendment rejected', placeholder: 'Why the client did not agree to the additional collateral…' },
};

/** The reason modal — Amendment Rejected here, Revise Credit Approval from the Application Details card. */
export function ReasonDialog({ asking, onClose, onConfirm }: { asking: Asking | null; onClose: () => void; onConfirm: (asking: Asking, reason: string) => void }) {
  const [reason, setReason] = useState('');
  const close = () => {
    setReason('');
    onClose();
  };
  return (
    <ConfirmDialog
      open={!!asking}
      onClose={close}
      title={asking ? ASKING_COPY[asking].title : ''}
      content={
        <TextField
          autoFocus
          fullWidth
          multiline
          minRows={3}
          placeholder={asking ? ASKING_COPY[asking].placeholder : ''}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          sx={{ mt: 1, '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
        />
      }
      action={
        <Button
          variant="contained"
          disabled={!reason.trim()}
          onClick={() => {
            if (asking) onConfirm(asking, reason);
            close();
          }}
          sx={confirmDialogActionToneSx.default}
        >
          Confirm
        </Button>
      }
    />
  );
}

// ---------------------------------------------------------------- Decision

// ---------------------------------------------------------------- Client's Decision

/** The client's decision on the Approval Letter (2026-12-04) — its own card: the heading with the
 * joined choice buttons on the right, in line with the title (AdminChoiceTabs, docs/225 G22).
 * Deferred / Declined ask for the reason; clicking the picked one again clears it; it can change
 * until the step is decided. Once recorded, a toned notice under the heading. */
export function ClientDecisionCard({
  draft,
  revisionPending,
  onRespond,
}: {
  draft: ReviewsApprovalDraft;
  revisionPending: boolean;
  /** '' clears it. */
  onRespond: (response: ClientResponse, remarks: string) => void;
}) {
  // Deferred / Declined ticked — waiting for the reason.
  const [responding, setResponding] = useState<'deferred' | 'declined' | null>(null);
  const [reason, setReason] = useState('');
  const open = canRespond(draft) && !revisionPending;
  const recorded = !!draft.clientResponse;
  const close = () => {
    setResponding(null);
    setReason('');
  };

  return (
    // Nothing recorded yet: the heading alone, without its bottom margin.
    // The buttons are centred against the title and subtitle, on one line (2026-12-04).
    <Box
      id="reviews-approval-client-decision"
      sx={{ ...adminCardSx, scrollMarginTop: 96, '& > .MuiStack-root:first-of-type': { alignItems: { sm: 'center' }, ...(!recorded && { mb: 0 }) } }}
    >
      <AdminCardHeading
        title="Client's Decision"
        subtitle="What the client decided on the Approval Letter. Deferred and Declined ask for the reason."
        action={
          // Joined buttons right of the title (the Call Report's tab buttons, G22); the picked one again clears it.
          <AdminChoiceTabs
            value={draft.clientResponse}
            options={RESPONSE_OPTIONS}
            disabled={!open}
            onChange={(picked) => {
              const next = picked === draft.clientResponse ? '' : picked;
              if (next === 'deferred' || next === 'declined') setResponding(next);
              else onRespond(next, '');
            }}
          />
        }
      />
      {recorded && draft.clientResponse && (
        <AdminNotice
          tone={draft.clientResponse === 'accepted' ? 'success' : draft.clientResponse === 'deferred' ? 'warning' : 'error'}
          title={`${CLIENT_RESPONSE_COPY[draft.clientResponse].label}${draft.clientRespondedAt ? ` — ${formatAdminDate(draft.clientRespondedAt, { time: true })}` : ''}`}
        >
          {draft.clientRemarks || 'The client accepted the Approval Letter.'}
        </AdminNotice>
      )}
      <ConfirmDialog
        open={!!responding}
        onClose={close}
        title={responding === 'deferred' ? 'Reason — Deferred' : 'Reason — Declined'}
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
            disabled={!reason.trim()}
            onClick={() => {
              if (responding) onRespond(responding, reason);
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

// ---------------------------------------------------------------- Decision

export function ReviewsApprovalDecisionCard({
  draft,
  revisionPending,
  onDecide,
}: {
  draft: ReviewsApprovalDraft;
  /** The last Revise Credit Approval is not presented again yet. */
  revisionPending: boolean;
  onDecide: (decision: 'proceed-legal' | 'amendment-rejected', remarks: string) => void;
}) {
  const [asking, setAsking] = useState<Asking | null>(null);
  const ready = canProceedToLegal(draft);
  const when = draft.decidedAt ? ` — ${formatAdminDate(draft.decidedAt, { time: true })}` : '';
  const lastRevision = draft.revisions[draft.revisions.length - 1];
  const missing = [draft.clientResponse !== 'accepted' && "tick the client's Accepted", !letterSigned(draft) && 'upload the signed Approval Letter'].filter(Boolean);

  const notice =
    revisionPending && lastRevision ? (
      <AdminNotice tone="warning" title={`Credit Approval under revision — ${formatAdminDate(lastRevision.requestedAt, { time: true })}`}>
        {lastRevision.reason} — once it is revised, approved again in Report Approvals and presented again, the application comes back here.
      </AdminNotice>
    ) : !isSettled(draft) && missing.length ? (
      <AdminNotice tone="info" title="Before Proceed to Legal">
        {`${missing.join(' and ')}.`.replace(/^./, (letter) => letter.toUpperCase())}
      </AdminNotice>
    ) : undefined;

  return (
    <Box id="reviews-approval-decision-card" sx={{ scrollMarginTop: 96 }}>
      <AdminDecisionCard
        title="Proceed application?"
        subtitle={
          draft.revisions.length
            ? `Round ${draft.revisions.length + 1} — after ${draft.revisions.length} Credit Approval revision${draft.revisions.length > 1 ? 's' : ''}. Proceed to Legal once the client accepted and the signed letter is in.`
            : 'Proceed to Legal once the client accepted and the signed letter is in, or reject the amendment if the client won’t add the collateral.'
        }
        notice={notice}
        primary={{ label: 'Proceed to Legal', onClick: () => onDecide('proceed-legal', ''), disabled: !ready || revisionPending }}
        // Revise Credit Approval sits beside the Credit approval report, in the Application Details card (2026-12-04).
        more={[{ label: 'Amendment Rejected', tone: 'neutral', onClick: () => setAsking('amendment-rejected'), disabled: revisionPending }]}
        resolved={
          draft.decision === 'proceed-legal'
            ? { tone: 'success', message: `Proceeded to Legal${when}.` }
            : draft.decision === 'amendment-rejected'
              ? { tone: 'error', message: `Amendment rejected${when} — ${draft.remarks}` }
              : undefined
        }
      />
      <ReasonDialog asking={asking} onClose={() => setAsking(null)} onConfirm={(value, reason) => onDecide(value as 'amendment-rejected', reason)} />
    </Box>
  );
}
