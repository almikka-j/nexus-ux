// src/sections/admin/financial-overview/financial-overview-types.ts
//
// Financial Evaluation Overview — the 4th Financial Summary work product
// (docs/120-financial-evaluation.md, "Financial Evaluation Overview").
// Only what the credit analyst decides is stored here (2026-12-10: every
// other field is display-only). Auto values — bureau and verification
// results, the Bank Summary credits / ADB, the bank analysis, cash flow,
// collateral, weighted score — and the system's NEXUS reads (assessment,
// risk flag, principal basis, validation) are derived on render.

export type FiveC = 'character' | 'capacity' | 'capital' | 'collateral' | 'conditions';

export type RiskFlag = '' | 'red-flag' | 'standard' | 'elevated';

export type ApprovalRouting = '' | 'crecom' | 'execom';

export type OverallDisposition = '' | 'endorsable' | 'endorsable-with-conditions' | 'not-endorsable';

export type AnalystRecommendation = '' | 'approve' | 'approve-with-conditions' | 'decline';

export type CharacterCheckKey =
  | 'cmap'
  | 'nfisBap'
  | 'cibiCrif'
  | 'cibiExposure'
  | 'cic'
  | 'loandex'
  | 'pgfcPastDue'
  | 'residenceVerification'
  | 'businessVerification'
  | 'reputation';

export type BankSummaryMonth = { month: string; credits: string; debits: string; adb: string };

export type CapacityBasis = { bankAnalysis: boolean; constructedCashflow: boolean; fsIncome: boolean };

export type CapitalCheckKey =
  | 'fs'
  | 'itr'
  | 'auditedFs'
  | 'bankCert'
  | 'bankAuthorization'
  | 'businessPermit'
  | 'dtiSec'
  | 'gis'
  | 'supplierRefs'
  | 'customerRefs';

export type ConditionCheckKey =
  | 'kyc'
  | 'aml'
  | 'loanDocs'
  | 'committeeApproval'
  | 'insurance'
  | 'pdcs'
  | 'crossDefault'
  | 'dacionEnPago'
  | 'noticeOfDishonor'
  | 'jointSuretyship'
  | 'secretaryCert'
  | 'cenomar'
  | 'familyHome'
  | 'others';

export type ChecklistItem = { checked: boolean; remarks: string };

export type AssessmentKey = 'dashboard' | 'character' | 'capacity' | 'collateral' | 'capital' | 'conditions';

export type AnalystDecision = {
  recommendation: AnalystRecommendation;
  /** Blank = the auto value (Cash Flow principal, else the applied amount). */
  recommendedAmount: string;
  tenorStructure: string;
  interestRate: string;
  rationale: string;
};

export type FinancialEvaluationOverview = {
  approvalRouting: ApprovalRouting;
  overallDisposition: OverallDisposition;
  capacityBasis: CapacityBasis;
  /** Bank Summary debits (P'000), one per month row — the Bank Statement has no debits. */
  bankDebits: string[];
  collateralRelationship: string;
  /** Appraisal Credit Conditions — one per line, shown as bullets. */
  collateralConditions: string;
  capital: Record<CapitalCheckKey, ChecklistItem>;
  conditions: Record<ConditionCheckKey, ChecklistItem>;
  assessments: Record<AssessmentKey, string>;
  decision: AnalystDecision;
};
