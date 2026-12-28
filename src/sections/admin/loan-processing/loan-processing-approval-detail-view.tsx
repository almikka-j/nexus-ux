'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Container from '@mui/material/Container';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog, confirmDialogActionToneSx } from 'src/components/custom-dialog';
import {
  adminCardSx,
  adminPageSx,
  formatAdminDate,
  AdminCardHeading,
  AdminDecisionCard,
  AdminTableEmptyState,
  AdminApprovalHeaderCard,
  ADMIN_CARD_STACK_SPACING,
} from 'src/components/admin-ui';

import { useSlipSource } from '../loan-availment/loan-availment-source';
import { ProcessingSlipReportContent } from '../loan-availment/loan-availment-report';
import { pesoAmount } from '../amortization-schedule/amortization-figures';
import { useAmortizationSource } from '../amortization-schedule/amortization-source';
import { AmortizationReportContent } from '../amortization-schedule/amortization-report';
import { longDate } from '../loan-availment/loan-availment-source';
import { usePnDisclosureSource } from '../pn-disclosure/pn-disclosure-source';
import { PromissoryNoteContent, DisclosureStatementContent } from '../pn-disclosure/pn-disclosure-reports';
import { ReleaseRequestContent, RELEASE_REQUEST_TITLE } from '../release-request/release-request-report';
import { LOAN_PROCESSING_DOC_LABEL, LOAN_PROCESSING_APPROVAL_COPY, type LoanProcessingDoc } from './loan-processing-approval';

// ----------------------------------------------------------------------
// Report Approvals → Processing Slip / Amortization Schedule (docs/260-loan-availment.md § Check and
// Approve, 2026-12-14). Like the other approval pages: the header card, the report in a card, then the
// decision for the step it is at — "Your Check" (Mark as Checked / Return) while For Checking, "Your
// Decision" (Approve / Return) while For Approval. Return asks for a reason; the officer's form reopens.
// The checker / approver is whoever is signed in (who holds the roles: to confirm with Credit Ops /
// Finance).
// ----------------------------------------------------------------------

const at = (iso: string | null) => (iso ? formatAdminDate(iso, { time: true }) : '—');

export function LoanProcessingApprovalDetailView({ doc }: { doc: LoanProcessingDoc }) {
  const { review, adminUser, checkLoanProcessing, noteLoanProcessing, approveLoanProcessing, returnLoanProcessing } = useAdmin();
  const { signUpData } = useRegistration();
  const slip = useSlipSource();
  const amortization = useAmortizationSource();
  const pn = usePnDisclosureSource();
  const [returnOpen, setReturnOpen] = useState(false);
  const [reason, setReason] = useState('');

  const label = LOAN_PROCESSING_DOC_LABEL[doc];
  const draft = review[doc];
  const { approval } = draft;
  const me = adminUser ? `${adminUser.firstName} ${adminUser.lastName}` : 'Approver';

  if (!signUpData) {
    return (
      <Container maxWidth="xl" sx={adminPageSx}>
        <AdminTableEmptyState icon="solar:document-text-bold-duotone" title="Request not found" description="There's no live application in this session yet." />
      </Container>
    );
  }

  const status = LOAN_PROCESSING_APPROVAL_COPY[approval.status];
  const checking = approval.status === 'for-checking';
  // The Noted step (2026-12-29, Request Release): Check → Note → Approve.
  const noting = approval.status === 'for-noting';
  const approving = approval.status === 'for-approval';
  const lastStep = approval.notedAt
    ? `Noted ${at(approval.notedAt)}${approval.notedBy ? ` by ${approval.notedBy}` : ''}`
    : `Checked ${at(approval.checkedAt)}${approval.checkedBy ? ` by ${approval.checkedBy}` : ''}`;

  const chips =
    doc === 'loanAvailment'
      ? [
          { label: 'Approved Loan Amount', value: slip.creditLine },
          { label: 'Loanable Amount', value: review.loanAvailment.loanableAmount ? pesoAmount(Number(review.loanAvailment.loanableAmount)) : '—' },
          { label: 'Prepared By', value: draft.preparedBy || '—' },
          { label: 'Submitted On', value: at(draft.submittedAt) },
        ]
      : doc === 'pnDisclosure'
        ? [
            { label: 'Principal', value: amortization.figures.principal ? pesoAmount(amortization.figures.principal) : '—' },
            { label: 'Maturity Date', value: longDate(amortization.figures.maturityDate) },
            { label: 'Prepared By', value: draft.preparedBy || '—' },
            { label: 'Submitted On', value: at(draft.submittedAt) },
          ]
      : [
          { label: 'Principal', value: amortization.figures.principal ? pesoAmount(amortization.figures.principal) : '—' },
          { label: 'Net Proceeds', value: amortization.figures.principal ? pesoAmount(amortization.figures.netProceeds) : '—' },
          { label: 'Prepared By', value: draft.preparedBy || '—' },
          { label: 'Submitted On', value: at(draft.submittedAt) },
        ];

  const resolved =
    approval.status === 'approved'
      ? { tone: 'success' as const, message: `Approved ${at(approval.approvedAt)}${approval.approvedBy ? ` by ${approval.approvedBy}` : ''}.` }
      : approval.status === 'returned'
        ? { tone: 'warning' as const, icon: 'solar:undo-left-round-bold-duotone', message: `Returned ${at(approval.returnedAt)}${approval.returnedBy ? ` by ${approval.returnedBy}` : ''}: ${approval.returnReason || 'no reason given'}.` }
        : !checking && !noting && !approving
          ? { tone: 'neutral' as const, message: `The ${label} hasn't been submitted yet.` }
          : undefined;

  const closeReturn = () => {
    setReturnOpen(false);
    setReason('');
  };

  return (
    <Container disableGutters maxWidth={false} sx={{ ...adminPageSx, px: { xs: 2, md: 5 } }}>
      <Stack spacing={ADMIN_CARD_STACK_SPACING}>
        <Box>
          <Button
            component={RouterLink}
            href={paths.admin.reportApprovals}
            startIcon={<Iconify icon="eva:arrow-ios-back-fill" width={18} />}
            sx={{ color: '#5A6273', fontWeight: 600, fontSize: 13, px: 0.5 }}
          >
            Back to Report Approvals
          </Button>
        </Box>

        <AdminApprovalHeaderCard
          title={slip.accountName || `${signUpData.firstName} ${signUpData.lastName}`}
          subtitle={`${label} · ${doc !== 'loanAvailment' ? `PN No. ${amortization.account.promissoryNote}` : signUpData.email}`}
          status={status}
          chips={chips}
        />

        {doc === 'pnDisclosure' ? (
          // Two documents, one decision (2026-12-16): each report in its own card.
          <>
            <Box sx={adminCardSx}>
              <AdminCardHeading title="Promissory Note" subtitle={`PN No. ${amortization.account.promissoryNote} — review it with the Disclosure Statement below.`} />
              <PromissoryNoteContent />
            </Box>
            <Box sx={adminCardSx}>
              <AdminCardHeading title="Disclosure Statement" subtitle={`Net proceeds ${pesoAmount(pn.disclosure.netProceeds)} — the same figures as the Amortization Schedule.`} />
              <DisclosureStatementContent />
            </Box>
          </>
        ) : (
          <Box sx={adminCardSx}>
            <AdminCardHeading
              title={doc === 'releaseRequest' ? RELEASE_REQUEST_TITLE : label}
              subtitle={`Review the ${label} below before ${approving ? 'deciding' : noting ? 'noting it' : 'checking it'}.`}
            />
            {doc === 'loanAvailment' ? <ProcessingSlipReportContent /> : doc === 'releaseRequest' ? <ReleaseRequestContent /> : <AmortizationReportContent />}
          </Box>
        )}

        <AdminDecisionCard
          title={checking ? 'Your Check' : noting ? 'Your Note' : 'Your Decision'}
          subtitle={
            approving
              ? `${lastStep}. Approve the ${label}, or return it to the officer with a reason.`
              : noting
                ? `Checked ${at(approval.checkedAt)}${approval.checkedBy ? ` by ${approval.checkedBy}` : ''}. Mark the ${label} as noted to send it for approval, or return it to the officer with a reason.`
                : checking
                ? `Check the ${label}: mark it as checked to send it ${doc === 'releaseRequest' ? 'for noting' : 'for approval'}, or return it to the officer with a reason.`
                : approval.status === 'approved'
                  ? `${lastStep}, then approved.`
                  : approval.status === 'returned'
                    ? 'Returned to the officer — it comes back here once submitted again.'
                    : 'Nothing to decide yet.'
          }
          primary={
            checking
              ? { label: 'Mark as Checked', tone: 'primary', icon: 'solar:checklist-minimalistic-bold-duotone', onClick: () => checkLoanProcessing(doc, me) }
              : noting
                ? { label: 'Mark as Noted', tone: 'primary', icon: 'solar:check-read-bold-duotone', onClick: () => noteLoanProcessing(doc, me) }
                : approving
                  ? { label: 'Approve', onClick: () => approveLoanProcessing(doc, me) }
                  : undefined
          }
          secondary={checking || noting || approving ? { label: 'Return', icon: 'solar:undo-left-round-bold-duotone', onClick: () => setReturnOpen(true) } : undefined}
          resolved={resolved}
        />
      </Stack>

      <ConfirmDialog
        open={returnOpen}
        onClose={closeReturn}
        title="Reason for returning"
        content={
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            placeholder={`What should the officer fix in the ${label}?`}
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
              returnLoanProcessing(doc, me, reason.trim());
              closeReturn();
            }}
            sx={confirmDialogActionToneSx.default}
          >
            Return
          </Button>
        }
      />
    </Container>
  );
}
