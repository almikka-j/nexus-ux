import { createInitialCreditScoring } from './credit-scoring-state';

import type { CreditScoringCollateralType, CreditScoringDraft, CreditScoringProduct } from './credit-scoring-types';

type BankStatementSource = {
  statementFileName: string | null;
  monthFrom: string;
  monthTo: string;
};

type FinancialPeriodSource = {
  period: string;
  populated: boolean;
  currentRatio: number | null;
  debtToEquity: number | null;
  netIncome: number | null;
  netWorth: number | null;
};

type AppraisalSource = {
  submitted: boolean;
  value: number;
  kind: 'real-estate' | 'chattel' | 'machineries';
};

export type CreditScoringPrefillInput = {
  borrowerName?: string;
  product?: Exclude<CreditScoringProduct, ''>;
  employmentStatus?: string;
  hasCollateral?: 'yes' | 'no';
  desiredLoanAmount?: number;
  proposedLoanAmount?: number | null;
  evaluationDate?: string;
  bureau?: {
    allReportsUploaded: boolean;
    hasAdverseFinding: boolean;
    cmapUploaded: boolean;
    cmapStatuses: string[];
    pgfcPaymentStatuses: string[];
    pgfcExposure: number;
  };
  bankStatements?: BankStatementSource[];
  financialPeriods?: FinancialPeriodSource[];
  dscr?: number | null;
  appraisalReports?: AppraisalSource[];
  narrativeOnly?: Record<string, string>;
};

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function incomeSource(status = ''): CreditScoringDraft['profile']['incomeSource'] {
  const normalized = status.trim().toLowerCase();
  if (!normalized) return '';
  if (normalized.includes('business')) return 'business';
  if (normalized.includes('self')) return 'professional-self-employed';
  if (normalized.includes('employ')) return 'employment-salary';
  if (normalized.includes('pension')) return 'pension';
  if (normalized.includes('rental')) return 'rental';
  if (normalized.includes('remittance')) return 'remittance';
  return 'other';
}

function statementCoverage(statement: BankStatementSource) {
  if (!statement.statementFileName) return 0;
  const from = MONTHS.indexOf(statement.monthFrom);
  const to = MONTHS.indexOf(statement.monthTo);
  if (from < 0 || to < from) return 0;
  return to - from + 1;
}

function collateralType(input: CreditScoringPrefillInput): CreditScoringCollateralType {
  const kinds = new Set((input.appraisalReports ?? []).filter((item) => item.submitted).map((item) => item.kind));
  if (kinds.size > 1) return 'mixed';
  if (kinds.has('real-estate')) return 'real-estate';
  if (kinds.has('chattel')) return 'chattel-vehicle';
  if (kinds.has('machineries')) return 'machineries-equipment';
  return input.hasCollateral === 'no' ? 'none-unsecured' : '';
}

export function buildCreditScoringPrefill(input: CreditScoringPrefillInput): CreditScoringDraft {
  const draft = createInitialCreditScoring();
  draft.profile = {
    ...draft.profile,
    product: input.product ?? '',
    borrowerName: input.borrowerName ?? '',
    incomeSource: incomeSource(input.employmentStatus),
    collateralType: collateralType(input),
    requestedAmount: input.proposedLoanAmount ?? input.desiredLoanAmount ?? null,
    existingPgfcExposure: input.bureau?.pgfcExposure ?? null,
    evaluationDate: input.evaluationDate ?? '',
  };
  draft.profileOriginal = { ...draft.profile };

  if (input.bureau) {
    draft.criteria['credit-bureau'] = {
      value: !input.bureau.allReportsUploaded
        ? 'adverse-pending'
        : input.bureau.hasAdverseFinding ? 'adverse-pending' : 'clean',
      evidenceBasis: 'Initial Credit Checking',
    };
    const hasCmapCase = input.bureau.cmapStatuses.some(
      (status) => status.trim().toLowerCase() !== 'no record found'
    );
    draft.criteria['cmap-checking'] = {
      value: !input.bureau.cmapUploaded || hasCmapCase ? 'active-pending' : 'clear',
      evidenceBasis: 'Initial Credit Checking',
    };
    const normalizedStatuses = input.bureau.pgfcPaymentStatuses.map((status) => status.trim().toLowerCase());
    if (
      normalizedStatuses.length > 0 &&
      normalizedStatuses.every((status) => status === 'current' || status === 'no existing exposure')
    ) {
      draft.criteria['pgfc-conduct'] = { value: 0, evidenceBasis: 'PGFC account data' };
    }
  }

  const coverages = (input.bankStatements ?? []).map(statementCoverage).filter((months) => months > 0);
  if (coverages.length > 0) {
    draft.criteria['verified-bank-statements'] = {
      value: Math.max(...coverages) >= 6 ? 'verified-six-months' : 'partial',
      evidenceBasis: 'Bank Statement',
    };
  }

  const populatedPeriods = (input.financialPeriods ?? []).filter((period) => period.populated);
  const current = populatedPeriods.at(-1);
  const prior = populatedPeriods.at(-2);
  if (current) {
    draft.criteria['current-ratio'] = { value: current.currentRatio, evidenceBasis: 'Financial statements' };
    draft.criteria['debt-to-equity'] = { value: current.debtToEquity, evidenceBasis: 'Financial statements' };
    draft.criteria['current-net-income'] = { value: current.netIncome, evidenceBasis: 'Financial statements' };
    draft.criteria['current-net-worth'] = { value: current.netWorth, evidenceBasis: 'Financial statements' };
  }
  if (prior) draft.criteria['prior-net-income'] = { value: prior.netIncome, evidenceBasis: 'Financial statements' };
  if (input.dscr !== undefined && input.dscr !== null) {
    draft.criteria.dscr = { value: input.dscr, evidenceBasis: 'Financial Evaluation' };
  }

  const submittedAppraisalValue = (input.appraisalReports ?? [])
    .filter((item) => item.submitted)
    .reduce((sum, item) => sum + item.value, 0);
  if (submittedAppraisalValue > 0) {
    draft.criteria['appraised-collateral-value'] = {
      value: submittedAppraisalValue,
      evidenceBasis: 'Approved Appraisal',
    };
  }
  return draft;
}
