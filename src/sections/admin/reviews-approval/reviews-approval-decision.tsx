'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';

import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import { AdminNotice, formatAdminDate, AdminDecisionCard } from 'src/components/admin-ui';

import { canProceedToLegal,REVIEWS_APPROVAL_DECISION_COPY } from './reviews-approval-state';

import type { ReviewsApprovalDraft } from './reviews-approval-types';

// The Reviews and Approval decision (docs/218-reviews-and-approval.md, 2026-12-03) — the standard
// decision card (docs/225 G10): Proceed to Legal (green — once the letter is generated), Revise Credit Approval (back to the officer, re-approved in Report Approvals) and
// Amendment Rejected (the client would not add the collateral) — the last two ask for a reason.

type Asking = 'revise-credit-approval' | 'amendment-rejected';

export function ReviewsApprovalDecisionCard({
  draft,
  onDecide,
}: {
  draft: ReviewsApprovalDraft;
  onDecide: (decision: 'proceed-legal' | Asking, remarks: string) => void;
}) {
  const [asking, setAsking] = useState<Asking | null>(null);
  const [reason, setReason] = useState('');
  const close = () => {
    setAsking(null);
    setReason('');
  };
  const ready = canProceedToLegal(draft);
  const when = draft.decidedAt ? ` — ${formatAdminDate(draft.decidedAt, { time: true })}` : '';

  return (
    <Box id="reviews-approval-decision-card" sx={{ scrollMarginTop: 96 }}>
      <AdminDecisionCard
        title="Proceed application?"
        subtitle="Proceed to Legal once the Approval Letter is generated; revise the Credit Approval, or reject the amendment if the client won't add the collateral."
        notice={
          draft.decision === 'revise-credit-approval' ? (
            <AdminNotice tone="warning" title={`${REVIEWS_APPROVAL_DECISION_COPY['revise-credit-approval'].label}${when}`}>
              {draft.remarks} — once it is revised and approved again, proceed to Legal.
            </AdminNotice>
          ) : !ready ? (
            <AdminNotice tone="info" title="Before Proceed to Legal">
              Generate the Approval Letter first.
            </AdminNotice>
          ) : undefined
        }
        primary={{ label: 'Proceed to Legal', onClick: () => onDecide('proceed-legal', ''), disabled: !ready }}
        more={[
          { label: 'Revise Credit Approval', tone: 'neutral', icon: 'solar:pen-new-square-bold-duotone', onClick: () => setAsking('revise-credit-approval') },
          { label: 'Amendment Rejected', tone: 'neutral', onClick: () => setAsking('amendment-rejected') },
        ]}
        resolved={
          draft.decision === 'proceed-legal'
            ? { tone: 'success', message: `Proceeded to Legal${when}.` }
            : draft.decision === 'amendment-rejected'
              ? { tone: 'error', message: `Amendment rejected${when} — ${draft.remarks}` }
              : undefined
        }
      />

      <ConfirmDialog
        open={!!asking}
        onClose={close}
        title={asking === 'amendment-rejected' ? 'Amendment rejected' : 'Revise Credit Approval'}
        content={
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            placeholder={asking === 'amendment-rejected' ? 'Why the client did not agree to the additional collateral…' : 'What to revise in the Credit Approval…'}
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
              if (asking) onDecide(asking, reason);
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
