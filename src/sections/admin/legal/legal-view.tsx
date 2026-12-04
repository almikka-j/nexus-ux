'use client';

import { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';
import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  adminPageSx,
  useAdminToast,
  AdminSidePanel,
  AdminChoiceTabs,
  AdminSectionNav,
  AdminCardHeading,
  outlinedNavyButtonSx,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { SAMPLE_LEGAL_DOCUMENTS } from '../credit-approval/sample-credit-approval';
import { presentationReports } from '../presentation/presentation-sections';
import { collectStepDocuments } from '../application-profile/application-documents';
import { legalRows } from './legal-state';
import { prefillFields } from './legal-templates';
import { useLegalContext } from './use-legal-context';
import { SAMPLE_LEGAL_COLLATERALS } from './sample-legal';
import { LegalAnnotationFeeCard } from './legal-annotation-fee';
import { annotationPending } from './annotation-fee';

import type { LegalDocument } from '../credit-approval/credit-approval-types';
import {
  LEGAL_SECTIONS,
  LegalReportList,
  LegalDecisionCard,
  LegalPresentedIds,
  LegalDocumentFiles,
  LegalDocumentsTable,
  type LegalPresentedId,
} from './legal-sections';

// Legal page (docs/220-legal.md) — one page, after the Presentation: the reports, the
// application's documents, the borrower's IDs, the legal documents the Credit Approval asked
// for (generate → for signing → signed) and the legal team's decision.

type RefKey = 'reports' | 'documents' | 'ids';

export function LegalView() {
  const { signUpData, application } = useRegistration();
  const admin = useAdmin();
  const { review, setCreditApproval, setApplicationProfile, createAnnotationFee, resubmitAnnotationFee, generateLegalDocument, markLegalForSigning, uploadSignedLegalDocument, decideLegal, fillLegalSample, clearLegalSample } = admin;
  const { showToast, toastElement } = useAdminToast();
  const officer = application?.assignedOfficer ?? null;
  // Layout samples (2026-11-26, to choose one): ?layout=a — references in a right column;
  // b — references in one tabbed card under the legal work; c — references in a side panel.
  const layout = useSearchParams().get('layout') ?? 'current';
  const [refTab, setRefTab] = useState<RefKey>('reports');
  const [panel, setPanel] = useState<RefKey | null>(null);

  // The application's details the templates are prefilled with (shared with the Approval Letter).
  const context = useLegalContext();

  // By the Legal step the Credit Approval has picked its legal documents (2026-11-26): opening the
  // page with none picked takes the Credit Approval sample's, so the table always has documents.
  useEffect(() => {
    if (signUpData && !review.creditApproval.legalDocuments.length) setCreditApproval({ legalDocuments: SAMPLE_LEGAL_DOCUMENTS });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signUpData?.email, review.creditApproval.legalDocuments.length]);

  // Several titles to request annotation fees for (2026-12-03): with fewer than three on the Offered
  // Collateral, opening the page adds the sample titles (six Real Estate, two Chattels) not yet there.
  const collateralCount = review.applicationProfile.collaterals.length;
  useEffect(() => {
    if (!signUpData || collateralCount >= 3) return;
    setApplicationProfile((profile) => {
      const have = new Set(profile.collaterals.map((item) => item.id));
      return { ...profile, collaterals: [...profile.collaterals, ...SAMPLE_LEGAL_COLLATERALS.filter((item) => !have.has(item.id))] };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signUpData?.email, collateralCount]);

  // Sample data — always available here, like the Presentation page.
  useRegisterPageActions(
    useMemo(
      () => [
        {
          key: 'legal-sample',
          label: review.legal.sampleData ? 'Remove Sample Data' : 'Fill with Sample Data',
          icon: 'solar:magic-stick-3-bold-duotone',
          onClick: review.legal.sampleData ? clearLegalSample : () => fillLegalSample(context, officer),
        },
      ],
      [review.legal.sampleData, clearLegalSample, fillLegalSample, context, officer]
    )
  );

  if (!signUpData) return null;

  const applicantId = encodeURIComponent(signUpData.email);
  const reports = presentationReports(applicantId, review.appraisal.reportBundles[0]?.id ?? null);
  const documents = collectStepDocuments(application, review);
  const rows = legalRows(review.legal, review.creditApproval.legalDocuments);

  // The borrower's IDs: the profile's images win, else the application's own upload.
  const info = application.personalInfo;
  const borrower = review.borrowerProfile;
  const filed = (file: unknown) => (typeof file === 'string' ? file : null);
  const images = (front: string | null | undefined, back: string | null | undefined) => [
    ...(front ? [{ src: front, label: 'Front' }] : []),
    ...(back ? [{ src: back, label: 'Back' }] : []),
  ];
  const ids: LegalPresentedId[] = [
    {
      label: 'Primary ID',
      type: info?.idType ?? '',
      number: info?.idNumber ?? '',
      expiry: borrower.primaryIdExpiry,
      images: images(borrower.idImages.primaryFront ?? filed(info?.idFile), borrower.idImages.primaryBack ?? filed(info?.idFileBack)),
    },
    {
      label: 'Secondary ID',
      type: borrower.secondaryIdType,
      number: borrower.secondaryIdNo,
      expiry: borrower.secondaryIdExpiry,
      images: images(borrower.idImages.secondaryFront, borrower.idImages.secondaryBack),
    },
    { label: 'Selfie with ID', type: '', number: '', expiry: '', images: images(application.selfiePhoto, null) },
  ];

  const legalWork = (
    <>
            <LegalDocumentsTable
              rows={rows}
              prefill={(key) => prefillFields(key, context)}
              onGenerate={(key, fields) => {
                generateLegalDocument(key as LegalDocument, fields);
                showToast('Document generated');
              }}
              onForSigning={() => {
                markLegalForSigning();
                showToast('Sent for document signing');
              }}
              onUploadSigned={(key, fileName, fileData) => {
                uploadSignedLegalDocument(key as LegalDocument, fileName, fileData);
                showToast('Signed document uploaded');
              }}
            />
            <LegalAnnotationFeeCard
              fees={review.legal.annotationFees}
              collaterals={review.applicationProfile.collaterals}
              defaults={{ propertyOwner: context.borrower, loanAmount: context.amount }}
              onCreate={(data) => {
                createAnnotationFee(data);
                showToast('Annotation fee submitted for approval');
              }}
              onResubmit={(id, data) => {
                const wasDeclined = review.legal.annotationFees.find((fee) => fee.id === id)?.status === 'declined';
                resubmitAnnotationFee(id, data);
                showToast(wasDeclined ? 'Annotation fee resubmitted for approval' : 'Annotation fee updated');
              }}
            />
            <LegalDecisionCard
              key={`${review.legal.decision}-${review.legal.decidedAt ?? ''}`}
              rows={rows}
              annotationPending={annotationPending(review.legal.annotationFees, review.applicationProfile.collaterals.map((item) => item.id))}
              saved={review.legal.decision}
              savedRemarks={review.legal.remarks}
              decidedAt={review.legal.decidedAt}
              onSave={(decision, remarks) => {
                decideLegal(decision, remarks, officer);
                showToast('Legal decision saved');
              }}
            />
    </>
  );
  const refs: { key: RefKey; label: string; count: number; icon: string }[] = [
    { key: 'reports', label: 'Report List', count: reports.length, icon: 'solar:documents-bold-duotone' },
    { key: 'documents', label: 'Documents', count: documents.length, icon: 'solar:folder-with-files-bold-duotone' },
    { key: 'ids', label: 'Presented IDs', count: ids.filter((id) => id.images.length).length, icon: 'solar:card-bold-duotone' },
  ];
  const refContent = (key: RefKey, bare: boolean) =>
    key === 'reports' ? <LegalReportList reports={reports} bare={bare} /> : key === 'documents' ? <LegalDocumentFiles documents={documents} bare={bare} /> : <LegalPresentedIds ids={ids} bare={bare} />;
  // Legal Documents and Legal Decision first in the nav when the references step aside.
  // The legal work (Legal Documents, Annotation Fee, Legal Decision), then the references.
  const legalWorkNav = LEGAL_SECTIONS.slice(3);
  const legalFirstNav = [...legalWorkNav, ...LEGAL_SECTIONS.slice(0, 3)];
  const nav = (items: typeof LEGAL_SECTIONS) => (
    <Box sx={{ position: { lg: 'sticky' }, top: { lg: 92 } }}>
      <AdminSectionNav items={items} />
    </Box>
  );

  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      {toastElement}
      <ApplicationReviewHeader step="Legal" reviewStep="legal" hideApplicationCard />
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        <ApplicationDetailsCard collapsible officerNotesProcess="Legal" />

        {layout === 'a' ? (
          // A — the Application Profile's side-column layout: Sections · the legal work · references.
          <Box sx={{ display: 'grid', gap: 2.5, alignItems: 'start', gridTemplateColumns: { xs: '1fr', lg: '232px minmax(0, 1fr) 360px' } }}>
            {nav(legalFirstNav)}
            <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ minWidth: 0 }}>
              {legalWork}
            </Stack>
            <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ minWidth: 0 }}>
              {refContent('reports', false)}
              {refContent('documents', false)}
              {refContent('ids', false)}
            </Stack>
          </Box>
        ) : layout === 'b' ? (
          // B — the legal work, then one References card with tabs (AdminChoiceTabs).
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
            <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0 }}>{nav([...legalWorkNav, { id: 'legal-references', label: 'References' }])}</Box>
            <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
              {legalWork}
              <Box id="legal-references" sx={{ ...adminCardSx, scrollMarginTop: 96 }}>
                <AdminCardHeading title="References" subtitle="What the committee saw — one at a time." />
                <Stack spacing={1.5}>
                  <Box>
                    <AdminChoiceTabs value={refTab} options={refs.map((ref) => ({ value: ref.key, label: `${ref.label} (${ref.count})` }))} onChange={setRefTab} />
                  </Box>
                  {refContent(refTab, true)}
                </Stack>
              </Box>
            </Stack>
          </Stack>
        ) : layout === 'c' ? (
          // C — only the legal work on the page; each reference opens the side panel (AdminSidePanel).
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
            <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0 }}>{nav(legalWorkNav)}</Box>
            <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {refs.map((ref) => (
                  <Button
                    key={ref.key}
                    variant="outlined"
                    onClick={() => setPanel(ref.key)}
                    startIcon={<Iconify icon={ref.icon} width={18} />}
                    sx={{ ...outlinedNavyButtonSx, bgcolor: 'common.white', px: 2 }}
                  >
                    {ref.label} · {ref.count}
                  </Button>
                ))}
              </Stack>
              {legalWork}
            </Stack>
            {refs.map((ref) => (
              <AdminSidePanel key={ref.key} open={panel === ref.key} onClose={() => setPanel(null)} icon={ref.icon} title={ref.label} subtitle={`${ref.count} — what the committee saw`}>
                <Box sx={{ ...adminCardSx, p: 1.5 }}>{refContent(ref.key, true)}</Box>
              </AdminSidePanel>
            ))}
          </Stack>
        ) : (
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
            <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
              <AdminSectionNav items={LEGAL_SECTIONS} />
            </Box>
            <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
              {refContent('reports', false)}
              {refContent('documents', false)}
              {refContent('ids', false)}
              {legalWork}
            </Stack>
          </Stack>
        )}
      </Stack>
    </Container>
  );
}
