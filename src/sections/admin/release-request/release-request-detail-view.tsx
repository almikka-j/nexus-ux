'use client';

import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';
import { useRegisterPageActions } from 'src/layouts/admin/page-actions-context';

import { Iconify } from 'src/components/iconify';
import {
  adminCardSx,
  adminPageSx,
  AdminCardHeading,
  useAdminToast,
  AdminPreviewCard,
  AdminDecisionCard,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { pesoAmount } from '../amortization-schedule/amortization-figures';
import { longDate } from '../loan-availment/loan-availment-source';
import { ReturnedNotice, approvalResolved } from '../loan-processing/loan-processing-progress';
import { useReleaseRequestSource } from './release-request-source';
import { ReleaseRequestContent, ReleaseRequestReportModal, RELEASE_REQUEST_TITLE } from './release-request-report';
import { releaseRequestStatus, releaseRequestMissing } from './release-request-state';

// ----------------------------------------------------------------------
// Request Release (docs/260-loan-availment.md § Request Release, 2026-12-29). The Request for Loan
// Release: every figure is the Amortization Schedule's; the officer sets the request type, the check's
// payee, the instructions and the requirements (Edit → modal). One Submit sends it to Check → Note →
// Approve in Report Approvals; its approval moves the application to Loan Release. Nothing before it
// is waited on — at this page every earlier step counts as done.
// ----------------------------------------------------------------------

export function ReleaseRequestDetailView() {
  const { hydrated, adminUser, setReleaseRequest, submitReleaseRequest, fillReleaseRequestSample, clearReleaseRequestSample } = useAdmin();
  const { signUpData, application } = useRegistration();
  const source = useReleaseRequestSource();
  const { draft, account, figures, inputs, amortization } = source;
  const { showToast, toastElement } = useAdminToast();
  const [previewOpen, setPreviewOpen] = useState(false);
  const officer = application?.assignedOfficer ?? (adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : null);
  const submitted = !!draft.submittedAt;
  const missing = releaseRequestMissing(draft, source.payees);

  useRegisterPageActions(
    useMemo(
      () => [
        ...(submitted
          ? []
          : [{ key: 'release-request-sample', label: 'Fill with Sample Data', icon: 'solar:magic-stick-3-bold-duotone', onClick: () => fillReleaseRequestSample(amortization.defaults, officer) }]),
        ...(draft.sampleData ? [{ key: 'release-request-sample-clear', label: 'Remove Sample Data', icon: 'solar:eraser-bold-duotone', onClick: clearReleaseRequestSample }] : []),
      ],
      [submitted, fillReleaseRequestSample, clearReleaseRequestSample, amortization.defaults, officer, draft.sampleData]
    )
  );

  const backLink = (
    <Box>
      <Button
        component={RouterLink}
        href={paths.admin.releaseRequest}
        startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={18} />}
        sx={{ color: '#5A6273', fontWeight: 600, fontSize: 13, px: 0.5 }}
      >
        Back to Request Release
      </Button>
    </Box>
  );

  if (!hydrated) return null;

  if (!signUpData) {
    return (
      <Container maxWidth="md" sx={adminPageSx}>
        <Stack spacing={ADMIN_CARD_STACK_SPACING}>
          {backLink}
          <AdminTableEmptyState
            icon="solar:document-text-bold-duotone"
            title="No application"
            description="There’s no live application in this session yet. Start one from the Application List."
            action={
              <Button component={RouterLink} href={paths.admin.accountSolicitation} variant="outlined" sx={outlinedNavyButtonSx}>
                Go to Application List
              </Button>
            }
          />
        </Stack>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={adminPageSx}>
      {toastElement}
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        {backLink}
        <AdminApprovalHeaderCard
          title={account.borrower}
          subtitle={[`PN No. ${account.promissoryNote}`, account.email, account.contact].filter((part) => part && part !== '—').join(' · ')}
          status={releaseRequestStatus(draft)}
          // The same header as the other Loan Processing pages: the approved loan — values, never fields.
          chips={[
            { label: 'Approved Loan Amount', value: account.approvedAmount },
            { label: 'Credit Type', value: account.creditType },
            { label: 'Loan Facility', value: account.loanFacility },
            { label: 'Approved Rate · Term', value: account.approvedTerms },
          ]}
        />

        {!submitted && <ReturnedNotice approval={draft.approval} label="Request Release" />}

        {/* The whole form on the page (2026-12-29 — one document): the figures as read-only rows, the
            officer's part as fields, saved as they type; plain group labels like the other forms. */}
        <Box sx={adminCardSx}>
          <AdminCardHeading
            title={RELEASE_REQUEST_TITLE}
            subtitle={`Net proceeds ${figures.principal ? pesoAmount(figures.netProceeds) : '—'} on ${longDate(inputs.releaseDate)} — the figures come from the Amortization Schedule; fill in the release instructions and requirements.`}
          />
          <ReleaseRequestContent onEdit={submitted ? undefined : (fields) => setReleaseRequest(fields, officer)} />
        </Box>

        <AdminPreviewCard
          text="View the full request for loan release, with the sign-off, to print."
          buttonLabel="Preview Request for Loan Release"
          onClick={() => setPreviewOpen(true)}
        />
        <AdminDecisionCard
          title="Submit Request Release"
          subtitle={
            submitted
              ? 'Submitted — the request is locked while it is checked, noted and approved in Report Approvals.'
              : missing
                ? `${missing} before submitting.`
                : 'Everything is in. Submit the request; it is then locked.'
          }
          primary={
            submitted
              ? undefined
              : {
                  label: 'Submit',
                  tone: 'primary',
                  icon: 'solar:send-square-bold-duotone',
                  disabled: !!missing,
                  onClick: () => {
                    submitReleaseRequest(officer);
                    showToast('Request Release submitted');
                  },
                }
          }
          resolved={approvalResolved(draft)}
        />
      </Stack>

      <ReleaseRequestReportModal open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </Container>
  );
}
