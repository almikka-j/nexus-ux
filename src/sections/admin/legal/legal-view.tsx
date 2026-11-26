'use client';

import { useMemo, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Container from '@mui/material/Container';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';
import { adminPageSx, useAdminToast, AdminSectionNav, ADMIN_CARD_STACK_SPACING } from 'src/components/admin-ui';

import { ApplicationReviewHeader } from '../application-review-header';
import { ApplicationDetailsCard } from '../application-details-card';
import { withFacilityEdits } from '../credit-approval/credit-approval-report';
import { SAMPLE_LEGAL_DOCUMENTS } from '../credit-approval/sample-credit-approval';
import { presentationReports } from '../presentation/presentation-sections';
import { collectStepDocuments } from '../application-profile/application-documents';
import { legalRows } from './legal-state';
import { prefillFields, type LegalContext } from './legal-templates';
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

export function LegalView() {
  const { signUpData, application } = useRegistration();
  const admin = useAdmin();
  const { review, setCreditApproval, generateLegalDocument, markLegalForSigning, uploadSignedLegalDocument, decideLegal, fillLegalSample, clearLegalSample } = admin;
  const { showToast, toastElement } = useAdminToast();
  const officer = application?.assignedOfficer ?? null;

  // The application's details the templates are prefilled with.
  const context: LegalContext = useMemo(() => {
    const info = application.personalInfo;
    const fin = application.financialInfo;
    const snapshot = review.creditApproval.submittedSnapshot;
    const recommendation = snapshot ? withFacilityEdits(snapshot.report, review.creditApproval.facilityEdits).recommendation : null;
    const [collateral] = review.applicationProfile.collaterals;
    const number = (value: string | undefined) => (value ?? '').replace(/[^\d.]/g, '');
    return {
      borrower: signUpData ? [signUpData.firstName, signUpData.middleName, signUpData.lastName].filter(Boolean).join(' ') : '',
      address: info ? [info.address, info.barangay, info.city, info.province].filter(Boolean).join(', ') : '',
      amount: number(recommendation?.loanAmount) || (fin ? String(fin.desiredLoanAmount) : ''),
      term: number(recommendation?.term) || (fin ? String(fin.loanTermMonths) : ''),
      rate: number(recommendation?.interestRate),
      collateral: collateral ? [collateral.type, collateral.location].filter(Boolean).join(' — ') : '',
      tct: collateral?.refNo ?? '',
      spouse: info?.spouseFirstName ? `${info.spouseFirstName} ${info.spouseLastName ?? ''}`.trim() : '',
      date: new Date().toISOString().slice(0, 10),
    };
  }, [application, signUpData, review.creditApproval, review.applicationProfile.collaterals]);

  // By the Legal step the Credit Approval has picked its legal documents (2026-11-26): opening the
  // page with none picked takes the Credit Approval sample's, so the table always has documents.
  useEffect(() => {
    if (signUpData && !review.creditApproval.legalDocuments.length) setCreditApproval({ legalDocuments: SAMPLE_LEGAL_DOCUMENTS });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signUpData?.email, review.creditApproval.legalDocuments.length]);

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

  return (
    <Container maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      {toastElement}
      <ApplicationReviewHeader step="Legal" reviewStep="legal" hideApplicationCard />
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        <ApplicationDetailsCard collapsible officerNotesProcess="Legal" />

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems="flex-start">
          <Box sx={{ width: { xs: 1, md: 240 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 92 }, order: { xs: -1, md: 0 } }}>
            <AdminSectionNav items={LEGAL_SECTIONS} />
          </Box>
          <Stack spacing={ADMIN_CARD_STACK_SPACING} sx={{ flex: 1, minWidth: 0, width: 1 }}>
            <LegalReportList reports={reports} />
            <LegalDocumentFiles documents={documents} />
            <LegalPresentedIds ids={ids} />
            <LegalDocumentsTable
              rows={rows}
              prefill={(key) => prefillFields(key, context)}
              onGenerate={(key, fields) => {
                generateLegalDocument(key, fields);
                showToast('Document generated');
              }}
              onForSigning={() => {
                markLegalForSigning();
                showToast('Sent for document signing');
              }}
              onUploadSigned={(key, fileName, fileData) => {
                uploadSignedLegalDocument(key, fileName, fileData);
                showToast('Signed document uploaded');
              }}
            />
            <LegalDecisionCard
              key={`${review.legal.decision}-${review.legal.decidedAt ?? ''}`}
              rows={rows}
              saved={review.legal.decision}
              savedRemarks={review.legal.remarks}
              decidedAt={review.legal.decidedAt}
              onSave={(decision, remarks) => {
                decideLegal(decision, remarks, officer);
                showToast('Legal decision saved');
              }}
            />
          </Stack>
        </Stack>
      </Stack>
    </Container>
  );
}
