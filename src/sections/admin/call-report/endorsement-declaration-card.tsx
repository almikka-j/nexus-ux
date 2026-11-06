'use client';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { AdminScrollAcceptDialog } from 'src/components/admin-ui';

// ----------------------------------------------------------------------
// PDF section 8 (second occurrence — the source PDF numbers both this
// and NEXUS System Validation as "8"): Account Officer Endorsement
// Declaration. The declaration paragraphs are the PDF's own fixed
// attestation text, rendered read-only — not something an officer edits.
// Shown as a terms-style dialog when the officer clicks Submit for
// Approval: they scroll to the end, then "I Accept & Submit" submits.
// The green "Endorsed" signature box (Account Officer, Date / Time, and
// Approved By once approved) shows on the report view only
// (call-report-result-modal.tsx), not on this form.
// ----------------------------------------------------------------------

const DECLARATION_PARAGRAPHS = [
  'I hereby confirm that I have conducted the required pre-screening of the borrower/applicant in accordance with the Company’s established policies and procedures, including full compliance with Know Your Customer (KYC) requirements and applicable regulatory standards.',
  'I attest that all information, documents, and representations submitted in support of this application have been obtained through appropriate due diligence/KYC and are, to the best of my knowledge, complete, accurate, and truthful. I confirm that no material information has been knowingly omitted, withheld, or misrepresented.',
  'I further declare that I have not engaged in, and will not engage in, any form of connivance, collusion, or undisclosed arrangement with the borrower/applicant or any related party that may influence, circumvent, or compromise the integrity of the application or the Company’s policies.',
  'I affirm that this application has been prepared and endorsed in good faith, in accordance with Company policies, and within the scope of my responsibilities.',
  'I understand that any false declaration, material omission, or breach of this statement may subject me to disciplinary action, up to and including termination, and may expose me to legal liability.',
];

export function EndorsementDeclarationDialog({
  open,
  onAccept,
  onClose,
}: {
  open: boolean;
  onAccept: () => void;
  onClose: () => void;
}) {
  return (
    <AdminScrollAcceptDialog
      open={open}
      title="Account Officer Endorsement Declaration"
      acceptLabel="I Accept & Submit"
      onAccept={onAccept}
      onClose={onClose}
    >
      <Stack spacing={1.5}>
        {DECLARATION_PARAGRAPHS.map((paragraph) => (
          <Typography key={paragraph.slice(0, 24)} sx={{ fontSize: 13, color: '#3B4256', lineHeight: 1.65 }}>
            {paragraph}
          </Typography>
        ))}
      </Stack>
    </AdminScrollAcceptDialog>
  );
}
