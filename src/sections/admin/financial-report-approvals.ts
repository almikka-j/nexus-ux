// src/sections/admin/financial-report-approvals.ts
//
// Financial Evaluation's financial reports — Financial Statement, Financial
// Highlights, Cash Flow Statement — are each approved separately through
// Request → Report Approvals. At least one must be filled in, and every
// filled-in report must be approved before the application can be
// endorsed to Credit Scoring (docs/120-financial-evaluation.md, "Decision
// Gate"). Pure helpers only; AdminContext owns the state.

import type { ApprovalStatus } from 'src/components/admin-ui/admin-cards';
import type {
  FinancialStatement,
  CashFlowStatement,
  FinancialHighlights,
} from 'src/auth/admin-context';

export type FinancialReportPart = 'financial-statement' | 'financial-highlights' | 'cash-flow';

export const FINANCIAL_REPORT_PARTS: { key: FinancialReportPart; label: string }[] = [
  { key: 'financial-statement', label: 'Financial Statement' },
  { key: 'financial-highlights', label: 'Financial Highlights' },
  { key: 'cash-flow', label: 'Cash Flow Statement' },
];

export const FINANCIAL_REPORT_PART_LABEL: Record<FinancialReportPart, string> = {
  'financial-statement': 'Financial Statement',
  'financial-highlights': 'Financial Highlights',
  'cash-flow': 'Cash Flow Statement',
};

export type FinancialReportApproval = {
  status: ApprovalStatus;
  submittedAt: string | null;
  decidedAt: string | null;
  decidedBy: string | null;
  declineReason: string | null;
};

export type FinancialReportApprovals = Record<FinancialReportPart, FinancialReportApproval>;

const APPROVAL_STATUSES: ApprovalStatus[] = ['not-submitted', 'pending-approval', 'approved', 'declined'];

function createInitialApproval(): FinancialReportApproval {
  return { status: 'not-submitted', submittedAt: null, decidedAt: null, decidedBy: null, declineReason: null };
}

export function createInitialFinancialReportApprovals(): FinancialReportApprovals {
  return {
    'financial-statement': createInitialApproval(),
    'financial-highlights': createInitialApproval(),
    'cash-flow': createInitialApproval(),
  };
}

const stringOrNull = (value: unknown) => (typeof value === 'string' ? value : null);

// Older sessions have no approvals at all; a part with an unknown status is
// treated as never submitted rather than trusted.
export function hydrateFinancialReportApprovals(stored: unknown): FinancialReportApprovals {
  const result = createInitialFinancialReportApprovals();
  if (!stored || typeof stored !== 'object') return result;
  FINANCIAL_REPORT_PARTS.forEach(({ key }) => {
    const entry = (stored as Record<string, unknown>)[key] as Record<string, unknown> | undefined;
    if (!entry || !APPROVAL_STATUSES.includes(entry.status as ApprovalStatus)) return;
    result[key] = {
      status: entry.status as ApprovalStatus,
      submittedAt: stringOrNull(entry.submittedAt),
      decidedAt: stringOrNull(entry.decidedAt),
      decidedBy: stringOrNull(entry.decidedBy),
      declineReason: stringOrNull(entry.declineReason),
    };
  });
  return result;
}

type FinancialReportSources = {
  financialStatement: FinancialStatement;
  financialHighlights: FinancialHighlights;
  cashFlowStatement: Pick<CashFlowStatement, 'savedAt'>;
};

const hasText = (value: unknown) => typeof value === 'string' && value.trim() !== '';

/** A part counts as filled in once any of its data is non-empty. */
export function isFinancialReportPartFilled(part: FinancialReportPart, review: FinancialReportSources): boolean {
  if (part === 'cash-flow') return review.cashFlowStatement.savedAt !== null;
  const periods = Object.values(
    part === 'financial-statement' ? review.financialStatement : review.financialHighlights
  ) as Record<string, unknown>[];
  // Strings are inputs; the Balance Sheet is a nested record of row values.
  const anyText = (value: unknown): boolean =>
    value && typeof value === 'object' ? Object.values(value).some(anyText) : hasText(value);
  return periods.some((period) => Object.values(period).some(anyText));
}

export type FinancialEndorsementGate = {
  canEndorse: boolean;
  filledParts: FinancialReportPart[];
  blockingParts: FinancialReportPart[];
  reason: 'none-filled' | 'awaiting-approval' | null;
};

/** At least one part filled, and every filled part approved. */
export function getFinancialEndorsementGate(
  review: FinancialReportSources & { financialReportApprovals: FinancialReportApprovals }
): FinancialEndorsementGate {
  const filledParts = FINANCIAL_REPORT_PARTS.map(({ key }) => key).filter((part) =>
    isFinancialReportPartFilled(part, review)
  );
  const blockingParts = filledParts.filter((part) => review.financialReportApprovals[part].status !== 'approved');
  let reason: FinancialEndorsementGate['reason'] = null;
  if (filledParts.length === 0) reason = 'none-filled';
  else if (blockingParts.length > 0) reason = 'awaiting-approval';
  return { canEndorse: reason === null, filledParts, blockingParts, reason };
}
