'use client';

import { useMemo } from 'react';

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
import { CollateralAmendmentsCard } from './reviews-approval-collateral';
import { memorandumOpen, reviewsApprovalStage } from './reviews-approval-state';
import { ClientDecisionCard, MemorandumDecisionCard } from './reviews-approval-decision';

// Reviews and Approval (Application → Reviews and Approval, after the Presentation) —
// docs/218-reviews-and-approval.md. The Presentation's "Proceed to Reviews and Approval" lands
// here. The flow (2026-12-10, the business's Application Process chart): the officer reads the
// Approval Letter to the client on the call → the Client's Decision (the page's Decision card):
// Accepted (signed letter → Legal), Declined (→ the Negative List; ends) or Deferred (the requested
// amendment) → the Memorandum Approval opens (written here, endorsed; the Presentation's voters
// vote in Report Approvals) → Approved: add the collateral → Endorse to Appraisal (the loop) /
// Disapproved → Retain Credit Approval (back to the client) or Approved Account Not Availed (ends).

const CLIENT_TOAST = { deferred: 'Client deferred — write the Memorandum Approval', declined: 'Client declined — added to the Negative List' } as const;

export function ReviewsApprovalView() {
  const { signUpData, application } = useRegistration();
  const {
    review,
    addCollateralAmendment,
    updateCollateralAmendment,
    removeCollateralAmendment,
    decideReviewsApproval,
    respondReviewsApprovalClient,
    setReviewsApprovalMemorandum,
    endorseReviewsApprovalMemorandum,
    fillMemorandumSampleVotes,
    retainReviewsApprovalCreditApproval,
    endorseCollateralToAppraisal,
    addToNegativeList,
    sendApprovalLetterForSigning,
    uploadSignedApprovalLetter,
    fillReviewsApprovalSample,
    clearReviewsApprovalSample,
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
  const stage = reviewsApprovalStage(draft);
  const showMemo = memorandumOpen(draft);
  // Collateral Amendments: once the memo is approved (and, read only, once collateral was endorsed in
  // an earlier round). Collateral not yet endorsed — e.g. from a draft stored under the 2026-12-04
  // flow — stays hidden until a memo is approved.
  const collateralEditable = stage === 'memo-approved';
  const endorsedBefore = draft.collateralAmendments.filter((item) => item.status !== 'pending');
  const showCollateral = collateralEditable || endorsedBefore.length > 0;
  const memoVoting = showMemo && !!draft.memorandum.submittedAt && stage === 'memorandum';

  // The memo's outcome card: once the vote is in (or the step ended Not Availed).
  const showMemoDecision = stage === 'memo-approved' || stage === 'retain' || draft.decision === 'not-availed';

  const sections = [
    { id: 'reviews-approval-letter', label: 'Approval Letter' },
    { id: 'reviews-approval-decision-card', label: "Client's Decision" },
    ...(showMemo ? [{ id: 'reviews-approval-memorandum', label: 'Memorandum Approval' }] : []),
    ...(showCollateral ? [{ id: 'reviews-approval-collateral', label: 'Collateral Amendments' }] : []),
    ...(showMemoDecision ? [{ id: 'reviews-approval-memo-decision', label: 'Decision' }] : []),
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
      ],
      [draft.sampleData, clearReviewsApprovalSample, fillReviewsApprovalSample, fillMemorandumSampleVotes, memoVoting, officer]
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
            {/* The Approval Letter: View / Download (read to the client on the call) → For Document
                Signing → Upload Signed. */}
            <ApprovalLetterCard
              letter={draft.approvalLetter}
              liveFields={letterFields}
              onForSigning={() => {
                sendApprovalLetterForSigning(letterFields);
                showToast('Sent for signing');
              }}
              onUploadSigned={(fileName, fileData) => {
                uploadSignedApprovalLetter(fileName, fileData);
                showToast('Signed approval letter uploaded');
              }}
            />
            {/* The page's Decision — the client's decision (2026-12-10). */}
            <ClientDecisionCard
              draft={draft}
              onAccept={() => {
                respondReviewsApprovalClient('accepted', '', officer);
                decideReviewsApproval('proceed-legal', '', officer);
                router.push(paths.admin.legal(id));
              }}
              onRespond={(response, remarks) => {
                respondReviewsApprovalClient(response, remarks, officer);
                if (response === 'declined') addToNegativeList({ email: signUpData.email, name: `${signUpData.firstName} ${signUpData.lastName}`.trim(), reason: remarks.trim() });
                showToast(response ? CLIENT_TOAST[response] : 'Deferred cleared');
              }}
            />
            {showMemo && (
              <MemorandumCard
                memo={draft.memorandum}
                committees={committees}
                onChange={setReviewsApprovalMemorandum}
                onEndorse={() => {
                  endorseReviewsApprovalMemorandum(officer);
                  showToast('Memo endorsed — for the committees’ vote');
                }}
              />
            )}
            {showCollateral && (
              <CollateralAmendmentsCard
                amendments={collateralEditable ? draft.collateralAmendments : endorsedBefore}
                editable={collateralEditable}
                onAdd={(entry) => {
                  addCollateralAmendment(entry, officer);
                  showToast('Collateral added');
                }}
                onUpdate={(itemId, entry) => {
                  updateCollateralAmendment(itemId, entry);
                  showToast('Collateral updated');
                }}
                onRemove={(itemId) => {
                  removeCollateralAmendment(itemId);
                  showToast('Collateral removed', 'deleted');
                }}
              />
            )}
            {showMemoDecision && (
              <MemorandumDecisionCard
                draft={draft}
                onEndorse={() => {
                  endorseCollateralToAppraisal(officer);
                  router.push(paths.admin.appraisal(id));
                }}
                onRetain={() => {
                  retainReviewsApprovalCreditApproval(officer);
                  showToast('Credit Approval retained — ask the client again');
                }}
                onNotAvailed={(reason) => {
                  decideReviewsApproval('not-availed', reason, officer);
                  showToast('Approved – Not Availed — thank-you email sent');
                }}
              />
            )}
          </Stack>
        </Stack>
      </Stack>
    </Container>
  );
}
