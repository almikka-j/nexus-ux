'use client';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';
import { useAdminToast, adminPageSx, AdminSectionNav, ADMIN_CARD_STACK_SPACING } from 'src/components/admin-ui';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { ApprovalLetterCard } from './reviews-approval-letter';
import { useApprovalLetterFields } from './approval-letter';
import { MemorandumCard } from './reviews-approval-memorandum';
import { withSampleLetterFields } from './sample-reviews-approval';
import { isSettled, memorandumOpen, reviewsApprovalStage } from './reviews-approval-state';
import { ClientDecisionCard } from './reviews-approval-decision';

// Reviews and Approval (Application → Reviews and Approval, after the Presentation) —
// docs/218-reviews-and-approval.md. The Presentation's "Proceed to Reviews and Approval" lands
// here. The flow (2026-12-10, the business's Application Process chart): the officer reads the
// Approval Letter to the client on the call → the Client's Decision (the page's Decision card):
// Accepted (signed letter → Legal), Declined (→ the Negative List; ends) or Deferred (the requested
// amendment) → the Memorandum Approval opens (written here, endorsed; the Presentation's voters
// vote in Memorandum Approval) → Approved: Proceed to Requirement Checklist / Credit Approval (the loop) /
// Disapproved → Retain Credit Approval (back to the client) or Approved – Not Availed (ends).

const CLIENT_TOAST = { deferred: 'Client deferred — write the Memorandum Approval', declined: 'Client declined — added to the Negative List' } as const;

export function ReviewsApprovalView() {
  const { signUpData, application } = useRegistration();
  const {
    review,
    decideReviewsApproval,
    respondReviewsApprovalClient,
    setReviewsApprovalMemorandum,
    endorseReviewsApprovalMemorandum,
    fillMemorandumSampleVotes,
    addToNegativeList,
    fillReviewsApprovalSample,
    clearReviewsApprovalSample,
    setReviewsApprovalLetterFields,
  } = useAdmin();
  const { showToast, toastElement } = useAdminToast();
  const router = useRouter();
  const draft = review.reviewsApproval;
  const officer = application?.assignedOfficer ?? null;
  const committees = review.creditApproval.approvalAuthority;
  // The Approval Letter as it stands — auto-populated from the Credit Approval and the Appraisal
  // Reports; with sample data on, a blank reads a sample value.
  const liveLetter = useApprovalLetterFields();
  const letterFields = draft.sampleData ? withSampleLetterFields(liveLetter) : liveLetter;
  // Legal View (2026-12-10, floating settings): Legal edits the Approval Letter's Account Name,
  // Address and Terms and Conditions; the page opens in the Admin View.
  const [legalView, setLegalView] = useState(false);
  const letterEdited = Object.keys(draft.approvalLetter.fields).length > 0;
  const stage = reviewsApprovalStage(draft);
  const showMemo = memorandumOpen(draft);
  const memoVoting = showMemo && !!draft.memorandum.submittedAt && stage === 'memorandum';
  // The memo's card (2026-12-10): the form while a draft; once endorsed, its status row (View Memo,
  // Open Memorandum Approval once there is a result).
  const memoForm = showMemo;

  // The memo's outcome is decided on the Memorandum Approval nav's page (2026-12-10), not here.

  // Legal View: Legal only edits and saves the letter — no Client's Decision, memo or other decision.
  const sections = legalView
    ? [{ id: 'reviews-approval-letter', label: 'Approval Letter' }]
    : [
    { id: 'reviews-approval-letter', label: 'Approval Letter' },
    { id: 'reviews-approval-decision-card', label: "Client's Decision" },
    ...(memoForm ? [{ id: 'reviews-approval-memorandum', label: 'Memorandum Approval' }] : []),
      ];

  useRegisterPageActions(
    useMemo(
      () => [
        // Fill with Sample Data always (it fills whatever form is open, never starts over);
        // Remove Sample Data once a sample is on.
        { key: 'reviews-approval-sample', label: 'Fill with Sample Data', icon: 'solar:magic-stick-3-bold-duotone', onClick: () => fillReviewsApprovalSample(officer) },
        ...(draft.sampleData ? [{ key: 'reviews-approval-sample-clear', label: 'Remove Sample Data', icon: 'solar:trash-bin-minimalistic-bold-duotone', onClick: clearReviewsApprovalSample }] : []),
        // While the memo is out for the vote (like the Presentation's Fill with Sample Votes).
        // Fill with Sample Data during the vote gives a Disapproved vote (above); this one, Approved.
        ...(memoVoting ? [{ key: 'reviews-approval-memo-votes', label: 'Fill with Sample Votes', icon: 'solar:like-bold-duotone', onClick: () => fillMemorandumSampleVotes('approved') }] : []),
        // Always listed, like the Presentation's process views (2026-12-10).
        // Legal View ⇄ Admin View (2026-12-10): the other view is always offered, to go back.
        legalView
          ? { key: 'reviews-approval-admin-view', label: 'Switch to Admin View', icon: 'solar:user-id-bold-duotone', onClick: () => setLegalView(false) }
          : { key: 'reviews-approval-legal-view', label: 'Switch to Legal View', icon: 'solar:scale-bold-duotone', onClick: () => setLegalView(true) },
      ],
      [draft.sampleData, clearReviewsApprovalSample, fillReviewsApprovalSample, fillMemorandumSampleVotes, memoVoting, officer, legalView]
    )
  );

  if (!signUpData) return null;
  const id = encodeURIComponent(signUpData.email);

  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      {toastElement}
      <ApplicationReviewHeader step="Reviews and Approval" reviewStep="reviewsApproval" hideApplicationCard />
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {/* The Presentation (decision, votes, minutes, Legal Notes) and the Credit Approval as report
            buttons, like the other step reports (2026-12-03) — not cards on the page. */}
        <ApplicationDetailsCard
          collapsible
          officerNotesProcess="Reviews and Approval"
          reports={[
            { label: 'Credit approval report', icon: 'solar:document-text-bold-duotone', href: paths.admin.creditApprovalResult(id) },
            { label: 'Presentation report', icon: 'solar:presentation-graph-bold-duotone', href: paths.admin.presentationResult(id) },
          ]}
        />

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
            <AdminSectionNav items={sections} />
          </Box>
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            {/* The Approval Letter: View / Download, read to the client on the call — no signing
                (2026-12-10). */}
            <ApprovalLetterCard
              liveFields={letterFields}
              editing={legalView && !isSettled(draft)}
              edited={letterEdited}
              onSave={(changes) => setReviewsApprovalLetterFields(changes)}
              onReset={() => setReviewsApprovalLetterFields(null)}
            />
            {/* The page's Decision — the client's decision (2026-12-10); not in Legal View. */}
            {!legalView && (
            <ClientDecisionCard
              draft={draft}
              memoHref={paths.admin.memorandumApprovalDetail(id)}
              onAccept={() => {
                respondReviewsApprovalClient('accepted', '', officer);
                decideReviewsApproval('proceed-legal', '', officer);
                router.push(paths.admin.legal(id));
              }}
              onRespond={(response, remarks) => {
                respondReviewsApprovalClient(response, remarks, officer);
                if (response === 'declined') addToNegativeList({ email: signUpData.email, name: `${signUpData.firstName} ${signUpData.lastName}`.trim(), reason: remarks.trim(), process: 'reviews-approval', outcome: 'Client Declined', recordedBy: officer });
                showToast(response ? CLIENT_TOAST[response] : 'Deferred cleared');
              }}
            />
            )}
            {!legalView && memoForm && (
              <MemorandumCard
                memo={draft.memorandum}
                committees={committees}
                onChange={setReviewsApprovalMemorandum}
                onEndorse={() => {
                  endorseReviewsApprovalMemorandum(officer);
                  // Endorse goes to the memo's page (Memorandum Approval nav, 2026-12-10).
                  router.push(paths.admin.memorandumApprovalDetail(id));
                }}
                // The result's decision is on the Memorandum Approval nav's page (2026-12-10).
                resultHref={paths.admin.memorandumApprovalDetail(id)}
              />
            )}
          </Stack>
        </Stack>
      </Stack>
    </Container>
  );
}
