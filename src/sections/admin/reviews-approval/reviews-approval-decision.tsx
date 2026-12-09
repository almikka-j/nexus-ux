'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import { AdminNotice, formatAdminDate, AdminDecisionCard } from 'src/components/admin-ui';

import { memoCount, canRespond, letterSigned, pendingAmendments, reviewsApprovalStage } from './reviews-approval-state';

import type { AdminDecisionAction } from 'src/components/admin-ui';
import type { ReviewsApprovalDraft } from './reviews-approval-types';

// Reviews and Approval's decisions (docs/218-reviews-and-approval.md, 2026-12-10 — the business's
// Application Process chart), both the standard decision card (docs/225 G10):
// - the Client's Decision (the page's Decision): Accepted — Proceed to Legal (the signed letter
//   needed) · Declined (a reason → the Negative List; ends) · Deferred (no modal — the Memorandum
//   Approval opens below; its Request holds the amendment; written by the officer and voted on).
// - the Memorandum's outcome, under the memo: Approved → Endorse to Appraisal (after adding the
//   collateral); Disapproved → Retain Credit Approval / Approved Account Not Availed.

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
}: {
  draft: ReviewsApprovalDraft;
  /** Accepted — Proceed to Legal. */
  onAccept: () => void;
  /** Deferred (no modal — the memo's Request holds the amendment), Declined with the reason; ''
   * clears a Deferred one (before its memo is endorsed). */
  onRespond: (response: '' | 'deferred' | 'declined', remarks: string) => void;
}) {
  const [declining, setDeclining] = useState(false);
  // Always ongoing for the simulation (2026-12-10): a round sent back to the Appraisal does not
  // lock the page — the new round can be played at once.
  const open = canRespond(draft);
  const signed = letterSigned(draft);
  const lastRevision = draft.revisions[draft.revisions.length - 1];
  const when = (at: string | null) => (at ? ` — ${formatAdminDate(at, { time: true })}` : '');
  const round = draft.revisions.length ? `Round ${draft.revisions.length + 1}. ` : '';
  const deferred = draft.clientResponse === 'deferred';

  const notice =
    deferred ? (
      <AdminNotice tone="warning" title={`Deferred${when(draft.clientRespondedAt)}`}>
        The client asks to amend the terms — write the Memorandum Approval below (the amendment goes in its Request).
      </AdminNotice>
    ) : !signed ? (
      <AdminNotice tone="info" title="Before Accepted">
        Upload the signed Approval Letter — Accepted proceeds to Legal.
      </AdminNotice>
    ) : lastRevision && !draft.clientResponse ? (
      // The last round, for reference only — nothing is locked.
      <AdminNotice tone="info" title={`Round ${draft.revisions.length + 1} — sent back${when(lastRevision.requestedAt)}`}>
        {`${lastRevision.reason}. The collateral went to the Appraisal; this is the new round.`}
      </AdminNotice>
    ) : undefined;

  const resolved =
    draft.decision === 'proceed-legal'
      ? { tone: 'success' as const, message: `Accepted — proceeded to Legal${when(draft.decidedAt)}.` }
      : draft.decision === 'declined'
        ? { tone: 'error' as const, message: `Declined by the client${when(draft.decidedAt)} — ${draft.remarks}. Added to the Negative List.` }
        : undefined;

  return (
    <Box id="reviews-approval-decision-card" sx={{ scrollMarginTop: 96 }}>
      <AdminDecisionCard
        title="Client's Decision"
        subtitle={`${round}What the client decided on the Approval Letter. Accepted proceeds to Legal; Deferred opens the Memorandum Approval; Declined ends the application.`}
        notice={notice}
        primary={
          deferred
            ? undefined
            : { label: 'Accepted — Proceed to Legal', onClick: onAccept, disabled: !open || !signed }
        }
        secondary={deferred ? undefined : { label: 'Declined', tone: 'destructive', onClick: () => setDeclining(true), disabled: !open }}
        more={
          deferred
            ? open
              ? [{ label: 'Clear Deferred', tone: 'neutral', icon: 'solar:restart-bold-duotone', onClick: () => onRespond('', '') }]
              : undefined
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

/** Under the memo once the vote is in (or the step ended Not Availed): Endorse to Appraisal, or
 * Retain Credit Approval / Approved Account Not Availed. */
export function MemorandumDecisionCard({
  draft,
  onEndorse,
  onRetain,
  onNotAvailed,
}: {
  draft: ReviewsApprovalDraft;
  onEndorse: () => void;
  onRetain: () => void;
  onNotAvailed: (reason: string) => void;
}) {
  const [asking, setAsking] = useState(false);
  const stage = reviewsApprovalStage(draft);
  const { approved, total } = memoCount(draft.memorandum);
  const toEndorse = pendingAmendments(draft).length;
  const when = draft.decidedAt ? ` — ${formatAdminDate(draft.decidedAt, { time: true })}` : '';

  const card =
    stage === 'memo-approved' ? (
      <AdminDecisionCard
        title="Endorse to Appraisal?"
        subtitle="The memo is approved. The added collateral joins the Offered Collateral and goes to the Appraisal; then the Credit Approval is revised and presented again, and the application comes back here."
        notice={
          <AdminNotice tone="success" title={`Memorandum approved — ${approved} of ${total}`}>
            {toEndorse ? `${toEndorse} collateral to endorse.` : 'Add the collateral in Collateral Amendments above first.'}
          </AdminNotice>
        }
        primary={{ label: 'Endorse to Appraisal', tone: 'primary', icon: 'solar:send-square-bold-duotone', onClick: onEndorse, disabled: !toEndorse }}
      />
    ) : (
      <AdminDecisionCard
        title="Retain Credit Approval?"
        subtitle="Retain: the client is asked again on the Approval Letter as first approved. Otherwise the account is closed as Approved – Not Availed and the client gets a thank-you email."
        notice={
          stage === 'retain' ? (
            <AdminNotice tone="error" title={`Memorandum disapproved — ${approved} of ${total} approved`}>
              The committees did not approve the requested amendment.
            </AdminNotice>
          ) : undefined
        }
        primary={{ label: 'Retain Credit Approval', tone: 'primary', icon: 'solar:refresh-circle-bold-duotone', onClick: onRetain }}
        secondary={{ label: 'Approved Account Not Availed', tone: 'destructive', onClick: () => setAsking(true) }}
        resolved={draft.decision === 'not-availed' ? { tone: 'neutral', message: `Approved – Not Availed${when} — ${draft.remarks}` } : undefined}
      />
    );

  return (
    <Box id="reviews-approval-memo-decision" sx={{ scrollMarginTop: 96 }}>
      {card}
      <ReasonDialog
        open={asking}
        title="Approved Account Not Availed"
        description="The application ends and the client is sent a thank-you email."
        placeholder="Why the account is not availed…"
        destructive
        onClose={() => setAsking(false)}
        onConfirm={onNotAvailed}
      />
    </Box>
  );
}
