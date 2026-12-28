'use client';

import { CreditScoringReport } from './credit-scoring-report';
import { ReportPreviewDialog } from '../report-preview-dialog';

import type { LiveCreditScoringReport } from './credit-scoring-report';
import type { CreditScoringReportSnapshot } from './credit-scoring-types';

type Props = { open: boolean; onClose: () => void; report: LiveCreditScoringReport | CreditScoringReportSnapshot };

// The shared report preview (blue header, 2026-12-29); the product shows after App No.
export function CreditScoringPreviewDialog({ open, onClose, report }: Props) {
  const submittedAt = 'submittedAt' in report ? report.submittedAt : null;
  const product = report.draft.profile.product;
  return (
    <ReportPreviewDialog
      open={open}
      onClose={onClose}
      title="Credit Scoring Report"
      submittedAt={submittedAt}
      meta={product ? product.charAt(0).toUpperCase() + product.slice(1) : 'Product not set'}
    >
      <CreditScoringReport report={report} />
    </ReportPreviewDialog>
  );
}
