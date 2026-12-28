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
  adminPageSx,
  useAdminToast,
  AdminPreviewCard,
  AdminDecisionCard,
  outlinedNavyButtonSx,
  AdminTableEmptyState,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { pesoAmount } from '../amortization-schedule/amortization-figures';
import { ReturnedNotice, approvalResolved } from '../loan-processing/loan-processing-progress';
import { usePnDisclosureSource } from './pn-disclosure-source';
import { PnEditDialog, type PnEditValues } from './pn-edit-dialog';
import { PnDisclosureReportModal, type PnDisclosureDoc } from './pn-disclosure-reports';
import { pnDisclosureStatus, pnDisclosureMissing } from './pn-disclosure-state';

// ----------------------------------------------------------------------
// PN & Disclosure (docs/260-loan-availment.md § PN & Disclosure, 2026-12-16). One page, two separate
// reports. Every figure is the Amortization Schedule's (shown in the header, never re-typed); the
// officer sets the Loan Purpose, the signatories and the co-makers. Each document has its own preview card (and
// print); one Submit sends both to Check → Approve in Report Approvals. Nothing before it is waited on
// (2026-12-16): at this page every earlier step counts as done — no "not approved yet" notice or gate.
// ----------------------------------------------------------------------

export function PnDisclosureDetailView() {
  const { hydrated, adminUser, setPnDisclosure, submitPnDisclosure, fillPnDisclosureSample, clearPnDisclosureSample, setCallReportComakerList } = useAdmin();
  const { signUpData, application } = useRegistration();
  const { draft, amortization, loanPurpose, loanPurposeOther, purpose, signatories, comakers, disclosure } = usePnDisclosureSource();
  const { account } = amortization;
  const { showToast, toastElement } = useAdminToast();
  const [preview, setPreview] = useState<PnDisclosureDoc | null>(null);
  // Edit Promissory Note — a modal (2026-12-16); the card itself shows no details.
  const [editOpen, setEditOpen] = useState(false);
  const editValues = useMemo<PnEditValues>(() => ({ loanPurpose, loanPurposeOther, signatories, comakers }), [loanPurpose, loanPurposeOther, signatories, comakers]);
  const officer = application?.assignedOfficer ?? (adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : null);
  const submitted = !!draft.submittedAt;
  const missing = pnDisclosureMissing(purpose);

  useRegisterPageActions(
    useMemo(
      () => [
        ...(submitted
          ? []
          : [{ key: 'pn-disclosure-sample', label: 'Fill with Sample Data', icon: 'solar:magic-stick-3-bold-duotone', onClick: () => fillPnDisclosureSample(amortization.defaults, officer) }]),
        ...(draft.sampleData
          ? [{ key: 'pn-disclosure-sample-clear', label: 'Remove Sample Data', icon: 'solar:eraser-bold-duotone', onClick: clearPnDisclosureSample }]
          : []),
      ],
      [submitted, fillPnDisclosureSample, clearPnDisclosureSample, amortization.defaults, officer, draft.sampleData]
    )
  );

  const backLink = (
    <Box>
      <Button
        component={RouterLink}
        href={paths.admin.pnDisclosure}
        startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={18} />}
        sx={{ color: '#5A6273', fontWeight: 600, fontSize: 13, px: 0.5 }}
      >
        Back to PN & Disclosure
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
          status={pnDisclosureStatus(draft)}
          // The same header as the Processing Slip and the Amortization Schedule (2026-12-16): the approved
          // loan — values, never fields.
          chips={[
            { label: 'Approved Loan Amount', value: account.approvedAmount },
            { label: 'Credit Type', value: account.creditType },
            { label: 'Loan Facility', value: account.loanFacility },
            { label: 'Approved Rate · Term', value: account.approvedTerms },
          ]}
        />

        {!submitted && <ReturnedNotice approval={draft.approval} label="PN & Disclosure" />}

        {/* The two documents as alike cards (2026-12-16): text + buttons, no details on the page. The PN
            is the only one with an edit (Edit → modal); the Disclosure Statement is computed. */}
        <AdminPreviewCard
          icon="solar:document-text-bold-duotone"
          title="Promissory Note"
          text={`PN No. ${account.promissoryNote}${purpose ? ` · for ${purpose}` : ''} — edit the Loan Purpose, signatories and co-makers, or preview the note.`}
          secondary={submitted ? undefined : { label: 'Edit', icon: 'solar:pen-bold-duotone', onClick: () => setEditOpen(true) }}
          buttonLabel="Preview"
          onClick={() => setPreview('promissory-note')}
        />
        {/* Disclosure Statement: computed from the schedule — nothing to edit, only its preview (and print). */}
        <AdminPreviewCard
          icon="solar:bill-list-bold-duotone"
          title="Disclosure Statement"
          text={`R.A. 3765 Truth in Lending · net proceeds ${pesoAmount(disclosure.netProceeds)}, computed from the Amortization Schedule.`}
          buttonLabel="Preview"
          onClick={() => setPreview('disclosure')}
        />
        <AdminDecisionCard
          title="Submit PN & Disclosure"
          subtitle={
            submitted
              ? 'Submitted — both documents are locked while they are checked and approved in Report Approvals.'
              : missing
                ? `${missing} before submitting.`
                : 'Everything is in. Submit both documents; they are then locked.'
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
                    submitPnDisclosure(officer);
                    showToast('PN & Disclosure submitted');
                  },
                }
          }
          resolved={approvalResolved(draft)}
        />
      </Stack>

      <PnEditDialog
        open={editOpen}
        borrower={account.borrower}
        values={editValues}
        onClose={() => setEditOpen(false)}
        onSave={(values) => {
          setPnDisclosure({ loanPurpose: values.loanPurpose, loanPurposeOther: values.loanPurposeOther, signatories: values.signatories }, officer);
          // Co-makers (2026-12-28): the Call Report's list — saved there.
          setCallReportComakerList(values.comakers);
          setEditOpen(false);
          showToast('Promissory Note saved');
        }}
      />
      <PnDisclosureReportModal doc={preview} onClose={() => setPreview(null)} />
    </Container>
  );
}
