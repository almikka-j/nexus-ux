'use client';

import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';

import { paths } from 'src/routes/paths';
import { useAdmin } from 'src/auth/admin-context';
import { useRegistration } from 'src/auth/registration-context';

import { Iconify } from 'src/components/iconify';

import { CreditApprovalDocument } from './credit-approval-document';
import { ReportPreviewDialog, reportHeaderButtonSx } from '../report-preview-dialog';

// Preview of the Credit Approval report — the shared report preview (blue header, 2026-12-29); the full
// report page opens in a new tab like the other result pages.
export function CreditApprovalPreviewDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { signUpData } = useRegistration();
  const { review } = useAdmin();

  return (
    <ReportPreviewDialog
      open={open}
      onClose={onClose}
      title="Credit Approval Report"
      submittedAt={review.creditApproval.submittedAt}
      actions={
        signUpData && (
          <Tooltip title="Open the report page">
            <IconButton
              aria-label="Open the report page"
              onClick={() => window.open(paths.admin.creditApprovalResult(encodeURIComponent(signUpData.email)), '_blank', 'noopener,noreferrer')}
              sx={reportHeaderButtonSx}
            >
              <Iconify icon="solar:square-top-down-bold-duotone" width={18} />
            </IconButton>
          </Tooltip>
        )
      }
    >
      <CreditApprovalDocument />
    </ReportPreviewDialog>
  );
}
