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
import { withSampleLetterFields } from './sample-reviews-approval';
import { ReasonDialog, ClientDecisionCard, ReviewsApprovalDecisionCard } from './reviews-approval-decision';
import { isSettled } from './reviews-approval-state';
import { CollateralAmendmentsCard } from './reviews-approval-collateral';

// Reviews and Approval (Application → Reviews and Approval, after the Presentation) —
// docs/218-reviews-and-approval.md. The Presentation's "Proceed to Reviews and Approval" lands
// here. Its purpose (2026-12-04): the officer downloads the Approval Letter and reads it to the
// client on the call (outside the system) — plus, optionally, additional collateral — the client
// signs it, and the client's response is recorded: Accept (→ Legal), Defer or Decline — or the
// Credit Approval is revised and the process loops. The Presentation and the Credit Approval open
// as reports from the Application Details card.

// This step's work: the Approval Letter, any additional collateral (optional), the client's decision, the decision.
const SECTIONS = [
  { id: 'reviews-approval-letter', label: 'Approval Letter' },
  { id: 'reviews-approval-collateral', label: 'Collateral Amendments' },
  { id: 'reviews-approval-client-decision', label: "Client's Decision" },
  { id: 'reviews-approval-decision-card', label: 'Decision' },
];


const CLIENT_TOAST = { accepted: 'Client accepted', deferred: 'Client deferred', declined: 'Client declined' } as const;

export function ReviewsApprovalView() {
  const { signUpData, application } = useRegistration();
  const {
    review,
    addCollateralAmendment,
    updateCollateralAmendment,
    removeCollateralAmendment,
    decideReviewsApproval,
    respondReviewsApprovalClient,
    sendApprovalLetterForSigning,
    uploadSignedApprovalLetter,
    fillReviewsApprovalSample,
    clearReviewsApprovalSample,
  } = useAdmin();
  const { showToast, toastElement } = useAdminToast();
  const router = useRouter();
  const presentation = review.presentation;
  const draft = review.reviewsApproval;
  const officer = application?.assignedOfficer ?? null;
  // The Approval Letter as it stands — auto-populated from the Credit Approval and the Appraisal
  // Reports; with sample data on, a blank reads a sample value.
  const liveLetter = useApprovalLetterFields();
  const letterFields = draft.sampleData ? withSampleLetterFields(liveLetter) : liveLetter;
  // A Revise Credit Approval round is open until the revised report is presented again.
  const revisionPending = draft.revisions.length > 0 && presentation.decision !== 'proceed';
  // Revise Credit Approval — beside the Credit approval report (2026-12-04); offered until the step
  // is decided and while no revision is open.
  const [revising, setRevising] = useState(false);
  const canRevise = !isSettled(draft) && !revisionPending;

  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'reviews-approval-sample',
          label: draft.sampleData ? 'Remove Sample Data' : 'Fill with Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick: draft.sampleData ? clearReviewsApprovalSample : () => fillReviewsApprovalSample(officer),
        },
      ],
      [draft.sampleData, clearReviewsApprovalSample, fillReviewsApprovalSample, officer]
    )
  );

  if (!signUpData) return null;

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
            { label: 'Credit approval report', icon: 'solar:document-text-bold-duotone', href: paths.admin.creditApprovalResult(encodeURIComponent(signUpData.email)) },
            ...(canRevise ? [{ label: 'Revise Credit Approval', icon: 'solar:pen-new-square-bold-duotone', onClick: () => setRevising(true) }] : []),
            { label: 'Presentation report', icon: 'solar:presentation-graph-bold-duotone', href: paths.admin.presentationResult(encodeURIComponent(signUpData.email)) },
          ]}
        />

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
            <AdminSectionNav items={SECTIONS} />
          </Box>
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            {/* The Approval Letter (2026-12-04): View / Download (read to the client on the call) →
                For Document Signing → Upload Signed — no Generate. */}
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
            <CollateralAmendmentsCard
              amendments={draft.collateralAmendments}
              onAdd={(entry) => {
                addCollateralAmendment(entry, officer);
                showToast('Collateral added — for client agreement');
              }}
              onUpdate={(id, entry) => {
                updateCollateralAmendment(id, entry);
                showToast('Collateral updated');
              }}
              onRemove={(id) => {
                removeCollateralAmendment(id);
                showToast('Collateral removed', 'deleted');
              }}
            />
            <ClientDecisionCard
              draft={draft}
              revisionPending={revisionPending}
              onRespond={(response, remarks) => {
                respondReviewsApprovalClient(response, remarks, officer);
                showToast(response ? CLIENT_TOAST[response] : "Client's decision cleared");
              }}
            />
            <ReviewsApprovalDecisionCard
              draft={draft}
              revisionPending={revisionPending}
              onDecide={(decision, remarks) => {
                decideReviewsApproval(decision, remarks, officer);
                const id = encodeURIComponent(signUpData.email);
                if (decision === 'proceed-legal') router.push(paths.admin.legal(id));
                else showToast('Amendment rejected');
              }}
            />
          </Stack>
        </Stack>
      </Stack>
      {/* Revise Credit Approval (from the Application Details card) — the loop: straight to the
          Credit Approval to revise it. */}
      <ReasonDialog
        asking={revising ? 'revise-credit-approval' : null}
        onClose={() => setRevising(false)}
        onConfirm={(_, remarks) => {
          decideReviewsApproval('revise-credit-approval', remarks, officer);
          router.push(paths.admin.creditApproval(encodeURIComponent(signUpData.email)));
        }}
      />
    </Container>
  );
}
