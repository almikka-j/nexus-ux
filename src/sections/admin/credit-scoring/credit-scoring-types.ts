export type CreditScoringProduct = '' | 'personal' | 'business';
export type CreditScoringAccountType = '' | 'new' | 'existing';
export type CreditScoringIncomeSource =
  | ''
  | 'employment-salary'
  | 'business'
  | 'professional-self-employed'
  | 'rental'
  | 'remittance'
  | 'pension'
  | 'other';
export type CreditScoringCollateralType =
  | ''
  | 'none-unsecured'
  | 'real-estate'
  | 'chattel-vehicle'
  | 'machineries-equipment'
  | 'mixed';
export type CreditScoringDscrBasis = '' | 'bank-based' | 'reconstructed';

export type CreditScoringProfile = {
  product: CreditScoringProduct;
  accountType: CreditScoringAccountType;
  incomeSource: CreditScoringIncomeSource;
  collateralType: CreditScoringCollateralType;
  dscrBasis: CreditScoringDscrBasis;
  requestedAmount: number | null;
  existingPgfcExposure: number | null;
  relationshipMonths: number | null;
  evaluationDate: string;
  borrowerName: string;
};

export type CreditScoringFactorId =
  | 'character'
  | 'capacity'
  | 'capital'
  | 'collateral'
  | 'business'
  | 'relationship'
  | 'rac';

export type CreditScoringCriterionId =
  | 'credit-bureau'
  | 'cmap-checking'
  | 'pgfc-conduct'
  | 'trade-checking'
  | 'residence-verification'
  | 'business-verification'
  | 'borrower-reputation'
  | 'dscr'
  | 'verified-bank-statements'
  | 'cash-flow-trend'
  | 'income-stability'
  | 'salary-amortization'
  | 'salary-payroll-deductions'
  | 'employment-tenure'
  | 'current-ratio'
  | 'debt-to-equity'
  | 'current-net-income'
  | 'prior-net-income'
  | 'current-net-worth'
  | 'profitability-net-worth'
  | 'appraised-collateral-value'
  | 'actual-ltv'
  | 'saleability'
  | 'marketability'
  | 'ownership-enforceability'
  | 'transferability'
  | 'independent-valuation'
  | 'operating-history'
  | 'revenue-change'
  | 'customer-concentration'
  | 'relationship-conduct'
  | 'administrative-exceptions'
  | 'bounded-rac-exceptions'
  | 'material-policy-deviations'
  | 'rac-policy';

export type CreditScoringCriterionValue = string | number | Record<string, number | null> | null;

export type CreditScoringCriterionEntry = {
  value: CreditScoringCriterionValue;
  evidenceBasis: string;
};

export type CreditScoringRedFlagResult = 'no' | 'yes' | 'pending';
export type CreditScoringRedFlagAnswer = {
  id: string;
  result: CreditScoringRedFlagResult;
  comments: string;
};

export type CreditScoringOverlayAnswer = {
  id: string;
  answer: boolean;
  details: string;
};

export type ResidualRiskRating = 'Low' | 'Moderate' | 'Elevated' | 'High';
export type FinalCreditClassification =
  | 'Acceptable'
  | 'Acceptable with Conditions'
  | 'High-Risk Endorsable'
  | 'Unacceptable';
export type CreditRecommendation = 'Approve' | 'Approve with Conditions' | 'Endorse' | 'Decline';
export type RiskAdjustedProfitability = '' | 'Positive' | 'Marginal' | 'Negative' | 'Not assessed';
export type PolicyRacException =
  | ''
  | 'None'
  | 'Administrative / Curable'
  | 'Bounded RAC Exception'
  | 'Material Policy Deviation';
export type YesNoSelection = '' | 'No' | 'Yes';

export type SuggestedSelection<T extends string> = {
  suggested: T;
  selected: T;
  overridden: boolean;
};

export type CreditScoringFinalAssessment = {
  residualRisk: SuggestedSelection<ResidualRiskRating>;
  finalClassification: SuggestedSelection<FinalCreditClassification>;
  creditRecommendation: SuggestedSelection<CreditRecommendation>;
  riskBasedPricing: number | null;
  riskAdjustedProfitability: RiskAdjustedProfitability;
  policyRacException: PolicyRacException;
  highRiskWatchlistRequired: YesNoSelection;
  keyConditionsMitigants: string;
  attested: boolean;
};

// Same four stages as every Report Approvals request (APPROVAL_STATUS_COPY).
export type CreditScoringApprovalStatus = 'not-submitted' | 'pending-approval' | 'approved' | 'declined';

export type CreditScoringDraft = {
  profile: CreditScoringProfile;
  profileOriginal: CreditScoringProfile;
  redFlags: CreditScoringRedFlagAnswer[];
  criteria: Record<CreditScoringCriterionId, CreditScoringCriterionEntry>;
  overlays: CreditScoringOverlayAnswer[];
  finalAssessment: CreditScoringFinalAssessment;
  approvalStatus: CreditScoringApprovalStatus;
  submittedAt: string | null;
  submittedSnapshot: CreditScoringReportSnapshot | null;
  // The approver's decision in Report Approvals (null until decided).
  decidedAt: string | null;
  decidedBy: string | null;
  declineReason: string | null;
};

export type CreditCriterionStatus = 'clear' | 'missing' | 'hold' | 'na' | 'input-only';
export type CreditCriterionResult = {
  id: CreditScoringCriterionId;
  score: number;
  max: number;
  status: CreditCriterionStatus;
  applicable: boolean;
};

export type CreditFactorResult = {
  id: CreditScoringFactorId;
  score: number;
  weight: number;
  applicable: boolean;
  status: 'clear' | 'incomplete' | 'hold' | 'na';
};

export type PreliminaryRiskGrade = 'Low' | 'Moderate' | 'High' | 'Very High' | 'Very High / Presumptive Decline';

export type AutomaticAssessment = {
  preliminaryGrade: PreliminaryRiskGrade;
  residualRisk: ResidualRiskRating;
  finalClassification: FinalCreditClassification;
  creditRecommendation: CreditRecommendation;
  approvalLane: string;
};

export type CreditScoringComputedResult = AutomaticAssessment & {
  criteria: Record<CreditScoringCriterionId, CreditCriterionResult>;
  factors: Record<CreditScoringFactorId, CreditFactorResult>;
  applicableMax: number;
  earnedPoints: number;
  totalScore: number;
  aggregateExposure: number;
  actualLtv: number | null;
  overlayCount: number;
  hardStop: boolean;
  finalAssessment: CreditScoringFinalAssessment;
};

export type CreditScoringReportSnapshot = {
  draft: Omit<CreditScoringDraft, 'submittedSnapshot'> & { submittedSnapshot: null };
  computed: CreditScoringComputedResult;
  submittedAt: string;
};

export type CreditScoringCriterionDefinition = {
  id: CreditScoringCriterionId;
  factor: CreditScoringFactorId;
  label: string;
  help: string;
  max: number;
  kind: 'number' | 'select' | 'computed' | 'supporting';
  options?: readonly { value: string; label: string }[];
  applicable: readonly Exclude<CreditScoringProduct, ''>[];
  evidenceLabel: string;
};

export type CreditScoringFactorDefinition = {
  id: CreditScoringFactorId;
  label: string;
  weight: number;
  applicable: readonly Exclude<CreditScoringProduct, ''>[];
  criteria: readonly CreditScoringCriterionId[];
};
