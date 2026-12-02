'use client';

import { useMemo } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';
import {
  StatusBadge,
  adminCardSx,
  useAdminToast,
  adminPageSx,
  formatAdminDate,
  AdminSectionNav,
  AdminCardHeading,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { PresentationVotes } from '../presentation/presentation-sections';
import { presentationDecisionLabel } from '../presentation/presentation-options';
import { LegalDocumentsTable } from '../legal/legal-sections';
import { prefillFields } from '../legal/legal-templates';
import { useLegalContext } from '../legal/use-legal-context';
import { collateralLine } from './reviews-approval-state';
import { ReviewsApprovalDecisionCard } from './reviews-approval-decision';
import { CollateralAmendmentsCard } from './reviews-approval-collateral';

// Reviews and Approval (Application → Reviews and Approval, after the Presentation) —
// docs/218-reviews-and-approval.md. The Presentation's "Proceed to Reviews and Approval" lands
// here. Its purpose (2026-12-03): the client is told of the approval (by phone, outside the system)
// and the Approval Letter generated — plus, optionally, additional collateral — then the decision. The
// Presentation and the Credit Approval open as reports from the Application Details card.

// This step's work: the Approval Letter, any additional collateral (optional), the decision.
const SECTIONS = [
  { id: 'reviews-approval-letter', label: 'Approval Letter' },
  { id: 'reviews-approval-collateral', label: 'Collateral Amendments' },
  { id: 'reviews-approval-decision-card', label: 'Decision' },
];

const DECISION_TONE = { proceed: 'success', 'proceed-crecom': 'info', 'proceed-execom': 'info', declined: 'error' } as const;
const hasText = (html: string) => html.replace(/<[^>]*>/g, '').trim().length > 0;

export function ReviewsApprovalView() {
  const { signUpData, application } = useRegistration();
  const {
    review,
    addCollateralAmendment,
    updateCollateralAmendment,
    removeCollateralAmendment,
    decideReviewsApproval,
    generateApprovalLetter,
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
  // The Approval Letter is prefilled like the Legal documents (the shared context), with every
  // Offered Collateral — agreed amendments included.
  const legalContext = useLegalContext();
  const collateral = collateralLine(review.applicationProfile.collaterals);

  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'reviews-approval-sample',
          label: draft.sampleData ? 'Remove Sample Data' : 'Fill with Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick: draft.sampleData ? clearReviewsApprovalSample : () => fillReviewsApprovalSample(legalContext, collateral, officer),
        },
      ],
      [draft.sampleData, clearReviewsApprovalSample, fillReviewsApprovalSample, legalContext, collateral, officer]
    )
  );

  if (!signUpData) return null;

  const last = presentation.escalations[presentation.escalations.length - 1];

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
            { label: 'Presentation report', icon: 'solar:presentation-graph-bold-duotone', href: paths.admin.presentationResult(encodeURIComponent(signUpData.email)) },
          ]}
        />

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
            <AdminSectionNav items={SECTIONS} />
          </Box>
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            {/* The Approval Letter — the Legal page's own table and generator (Generate → For
                Document Signing → Upload Signed), so a change there applies here too. */}
            <LegalDocumentsTable
              id="reviews-approval-letter"
              title="Approval Letter"
              subtitle="Generate the approval letter from its template, send it for the client's signature, upload the signed copy."
              rows={[draft.approvalLetter]}
              prefill={(key) => prefillFields(key, { ...legalContext, collateral: collateral || legalContext.collateral })}
              onGenerate={(_, fields) => {
                generateApprovalLetter(fields);
                showToast('Approval letter generated');
              }}
              onForSigning={() => {
                sendApprovalLetterForSigning();
                showToast('Sent for signing');
              }}
              onUploadSigned={(_, fileName, fileData) => {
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

            <ReviewsApprovalDecisionCard
              draft={draft}
              onDecide={(decision, remarks) => {
                decideReviewsApproval(decision, remarks, officer);
                if (decision === 'proceed-legal') router.push(paths.admin.legal(encodeURIComponent(signUpData.email)));
                else showToast(decision === 'amendment-rejected' ? 'Amendment rejected' : 'Credit Approval sent back for revision');
              }}
            />

          </Stack>
        </Stack>
      </Stack>
    </Container>
  );
}
