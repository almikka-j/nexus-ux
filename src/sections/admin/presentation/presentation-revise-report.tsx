'use client';

import Button from '@mui/material/Button';

import { paths } from 'src/routes/paths';

import { Iconify } from 'src/components/iconify';
import { outlinedNavyButtonSx } from 'src/components/admin-ui';

// Revise Financial Evaluation Report (docs/215-presentation.md, 2026-11-26): one button —
// opens the Financial Evaluation page in a new tab (the presentation stays open), where the
// Financial Statement, Financial Highlights, Bank Loans and Bank Statement are revised.

export function PresentationReviseReport({ applicantId }: { applicantId: string }) {
  return (
    <Button
      size="small"
      variant="outlined"
      onClick={() => window.open(paths.admin.financialEvaluation(applicantId), '_blank', 'noopener,noreferrer')}
      startIcon={<Iconify icon="solar:pen-new-square-bold-duotone" width={16} />}
      sx={{ ...outlinedNavyButtonSx, px: 1.5, py: 0.5, fontSize: 12.5 }}
    >
      Revise Financial Evaluation Report
    </Button>
  );
}
