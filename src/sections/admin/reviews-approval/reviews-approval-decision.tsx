'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import { AdminNotice, formatAdminDate, AdminDecisionCard, outlinedNavyButtonSx } from 'src/components/admin-ui';
import { RouterLink } from 'src/routes/components';

import { Iconify } from 'src/components/iconify';

import { memoCount, canRespond, reviewsApprovalStage } from './reviews-approval-state';

import type { AdminDecisionAction } from 'src/components/admin-ui';
import type { ReviewsApprovalDraft } from './reviews-approval-types';

// Reviews and Approval's decisions (docs/218-reviews-and-approval.md, 2026-12-10 — the business's
// Application Process chart), both the standard decision card (docs/225 G10):
// - the Client's Decision (the page's Decision): Accepted — Proceed to Legal (the signed letter
//   needed) · Declined (a reason → the Negative List; ends) · Deferred (no modal — the Memorandum
//   Approval opens below; its Request holds the amendment; written by the officer and voted on).
// - the Memorandum's outcome, under the memo: Approved → Proceed to Requirement Checklist / Proceed
//   to Credit Approval (2026-12-10); Disapproved → Retain Credit Approval / Approved – Not Availed.

/** A reason modal (Confirm needs the reason). */
export function ReasonDialog({
  open,
  title,
  description,
  placeholder,
  destructive = false,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description?: string;
  placeholder: string;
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
        <>
          {description && <Typography sx={{ fontSize: 13, color: '#5A6273' }}>{description}</Typography>}
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            placeholder={placeholder}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            sx={{ mt: 1.5, '& .MuiOutlinedInput-root': { borderRadius: '10px', fontSize: 13 } }}
          />
        </>
      }
      action={
        <Button
          variant="contained"
          disabled={!reason.trim()}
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

// ---------------------------------------------------------------- Client's Decision


/** The page's Decision — the client's decision on the Approval Letter (2026-12-10). */
export function ClientDecisionCard({
  draft,
  onAccept,
  onRespond,
  memoHref,
}: {
  draft: ReviewsApprovalDraft;
  /** The memo's page (Memorandum Approval nav) — linked once the memo is endorsed (2026-12-10). */
  memoHref?: string;
  /** Accepted (2026-12-10: just "Accepted" — Legal and Loan Availment follow in parallel). */
  onAccept: () => void;
  /** Deferred (no modal — the memo's Request holds the amendment), Declined with the reason; ''
   * clears a Deferred one (before its memo is endorsed). */
  onRespond: (response: '' | 'deferred' | 'declined', remarks: string) => void;
}) {
  const [declining, setDeclining] = useState(false);
  // Always ongoing for the simulation (2026-12-10): a round sent back to the Appraisal does not
  // lock the page — the new round can be played at once.
  const open = canRespond(draft);
  const when = (at: string | null) => (at ? ` — ${formatAdminDate(at, { time: true })}` : '');
  const round = draft.revisions.length ? `Round ${draft.revisions.length + 1}. ` : '';
  const deferred = draft.clientResponse === 'deferred';

  const notice =
    deferred ? (
      <AdminNotice
        tone="warning"
        title={`Deferred${when(draft.clientRespondedAt)}`}
        action={
          memoHref && draft.memorandum.submittedAt ? (
            <Button component={RouterLink} href={memoHref} size="small" variant="outlined" sx={{ ...outlinedNavyButtonSx, px: 1.5, whiteSpace: 'nowrap' }}>
              Open Memorandum Approval
            </Button>
          ) : undefined
        }
      >
        {draft.memorandum.submittedAt
          ? 'The client asks to amend the terms — the memo is endorsed; its vote and result are in Memorandum Approval.'
          : 'The client asks to amend the terms — write the Memorandum Approval below (the amendment goes in its Request).'}
      </AdminNotice>
    ) : undefined;

  const resolved =
    draft.decision === 'proceed-legal'
      ? { tone: 'success' as const, message: `Accepted by the client${when(draft.decidedAt)}.` }
      : draft.decision === 'declined'
        ? { tone: 'error' as const, message: `Declined by the client${when(draft.decidedAt)} — ${draft.remarks}. Added to the Negative List.` }
        : undefined;

  return (
    <Box id="reviews-approval-decision-card" sx={{ scrollMarginTop: 96 }}>
      <AdminDecisionCard
        title="Client's Decision"
        subtitle={`${round}What the client decided on the Approval Letter. Accepted moves the application on; Deferred opens the Memorandum Approval; Declined ends the application.`}
        notice={notice}
        // Clear Deferred at the card's top right (2026-12-10) — an undo, not one of the decisions.
        headerAction={
          deferred && open ? (
            <Button
              size="small"
              variant="outlined"
              onClick={() => onRespond('', '')}
              startIcon={<Iconify icon="solar:restart-bold-duotone" width={16} />}
              sx={{ ...outlinedNavyButtonSx, px: 1.5, whiteSpace: 'nowrap' }}
            >
              Clear Deferred
            </Button>
          ) : undefined
        }
        primary={
          deferred
            ? undefined
            : { label: 'Accepted', onClick: onAccept, disabled: !open }
        }
        secondary={deferred ? undefined : { label: 'Declined', tone: 'destructive', onClick: () => setDeclining(true), disabled: !open }}
        more={
          deferred
            ? undefined
            : [{ label: 'Deferred', tone: 'neutral', icon: 'solar:clock-circle-bold-duotone', onClick: () => onRespond('deferred', ''), disabled: !open }]
        }
        resolved={resolved}
      />
      <ReasonDialog
        open={declining}
        title="Declined — reason"
        description="The client is added to the Negative List and the application ends. This cannot be undone."
        placeholder="Why the client declined…"
        destructive
        onClose={() => setDeclining(false)}
        onConfirm={(reason) => onRespond('declined', reason)}
      />
    </Box>
  );
}

// ---------------------------------------------------------------- The memo's outcome

/** Under the memo once the vote is in (or the step ended Not Availed) — 2026-12-10: Approved →
 * Proceed to Requirement Checklist / Proceed to Credit Approval; Disapproved → Retain Credit
 * Approval / Approved – Not Availed. */
export function MemorandumDecisionCard({
  draft,
  onProceed,
  onRetain,
  onNotAvailed,
}: {
  draft: ReviewsApprovalDraft;
  /** The approved memo goes back to an earlier step (the Credit Approval returned, presented again). */
  onProceed: (target: 'requirement-checklist' | 'credit-approval') => void;
  onRetain: () => void;
  onNotAvailed: (reason: string) => void;
}) {
  const [asking, setAsking] = useState(false);
  const stage = reviewsApprovalStage(draft);
  const when = draft.decidedAt ? ` — ${formatAdminDate(draft.decidedAt, { time: true })}` : '';

  const card =
    stage === 'memo-approved' ? (
      <AdminDecisionCard
        title="Memorandum Approved"
        subtitle="Where the amendment goes next: the Requirement Checklist (new collateral or documents) or straight to the Credit Approval. The Credit Approval is returned, presented again, and the application comes back here."
        notice={
          <AdminNotice tone="success" title="Memorandum approved">
            {draft.memorandum.subject || 'The requested amendment'}
          </AdminNotice>
        }
        primary={{ label: 'Proceed to Requirement Checklist', tone: 'primary', icon: 'solar:checklist-minimalistic-bold-duotone', onClick: () => onProceed('requirement-checklist') }}
        secondary={{ label: 'Proceed to Credit Approval', tone: 'neutral', icon: 'solar:document-text-bold-duotone', onClick: () => onProceed('credit-approval') }}
      />
    ) : (
      <AdminDecisionCard
        title="Retain Credit Approval?"
        subtitle="Retain: the client is asked again on the Approval Letter as first approved. Otherwise the client does not avail the approved loan (Approved – Not Availed): the application ends and the client gets a thank-you email."
        notice={
          stage === 'retain' ? (
            <AdminNotice tone="error" title="Memorandum disapproved">
              The committees did not approve the requested amendment.
            </AdminNotice>
          ) : undefined
        }
        primary={{ label: 'Retain Credit Approval', tone: 'primary', icon: 'solar:refresh-circle-bold-duotone', onClick: onRetain }}
        secondary={{ label: 'Approved – Not Availed', tone: 'destructive', onClick: () => setAsking(true) }}
        resolved={draft.decision === 'not-availed' ? { tone: 'neutral', message: `Approved – Not Availed${when} — ${draft.remarks}` } : undefined}
      />
    );

  return (
    <Box id="reviews-approval-memo-decision" sx={{ scrollMarginTop: 96 }}>
      {card}
      <ReasonDialog
        open={asking}
        title="Approved – Not Availed"
        description="The client does not avail the approved loan — the application ends and the client is sent a thank-you email."
        placeholder="Why the client is not availing the approved loan…"
        destructive
        onClose={() => setAsking(false)}
        onConfirm={onNotAvailed}
      />
    </Box>
  );
}
