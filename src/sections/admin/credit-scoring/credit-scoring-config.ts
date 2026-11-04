import type {
  CreditRecommendation,
  CreditScoringCriterionDefinition,
  CreditScoringCriterionId,
  CreditScoringDraft,
  CreditScoringFactorDefinition,
  CreditScoringProfile,
  FinalCreditClassification,
  PreliminaryRiskGrade,
  ResidualRiskRating,
} from './credit-scoring-types';

const option = (value: string, label = value) => ({ value, label });
const BOTH = ['personal', 'business'] as const;
const BUSINESS = ['business'] as const;

export const RED_FLAG_DEFINITIONS = [
  'AML/CFT, sanctions, prohibited-party, or unverifiable beneficial owner / identity concern',
  'Confirmed/suspected fraud, forged documents, or deliberate material misrepresentation',
  'No credible and verifiable source of repayment',
  'Unlawful/prohibited loan purpose, illegal repayment source, or property outside commerce',
  'Collateral cannot be legally mortgaged / materially disputed / unsaleable where security is required',
  'Material identity conflict or differing signatures unresolved after standard verification',
  'Borrower / contracting party lacks legal capacity or authority',
  'Final conviction for a crime involving moral turpitude',
  'Title / tax declaration refers to a different property or cannot be verified by public record',
  'Expected negative profitability under performing or default/ROPA scenario',
  'Non-curable legal, DOSRI/RPT, SBL, or regulatory breach',
  'Other non-mitigable Red Flag under Legal Pre-Screening / applicable RAC',
].map((label, index) => ({ id: `red-flag-${index + 1}`, label }));

export const OVERLAY_DEFINITIONS = [
  'Material RAC exception',
  'Material policy deviation',
  'Capacity below applicable product minimum',
  'Material adverse credit bureau / account finding',
  'Material collateral weakness / LTV exception',
  'Significant borrower / group / industry concentration',
  'Related-party / DOSRI / SBL concern',
  'Special or unusual repayment structure',
  'Prior default / restructuring / cured serious delinquency',
  'Material legal / documentation issue',
  'Strategic / precedent-setting transaction',
  'Unresolved Yellow Flag from Legal Pre-Screening',
].map((label, index) => ({ id: `overlay-${index + 1}`, label }));

const definitions: CreditScoringCriterionDefinition[] = [
  { id: 'credit-bureau', factor: 'character', label: 'Credit Bureau', help: 'Clean=7; minor cured/explained=4; adverse/pending=0', max: 7, kind: 'select', options: [option('clean', 'Clean'), option('minor-cured', 'Minor cured / explained'), option('adverse-pending', 'Adverse / pending')], applicable: BOTH, evidenceLabel: 'Initial Credit Checking' },
  { id: 'cmap-checking', factor: 'character', label: 'CMAP / case checking', help: 'Clear=3; active/pending=0', max: 3, kind: 'select', options: [option('clear', 'Clear'), option('active-pending', 'Active / pending')], applicable: BOTH, evidenceLabel: 'Initial Credit Checking' },
  { id: 'pgfc-conduct', factor: 'character', label: 'Existing PGFC conduct — max DPD in last 12 months', help: 'New=2; 0 DPD=4; 1–7=3; 8–30=2; >30=0', max: 4, kind: 'number', applicable: BOTH, evidenceLabel: 'PGFC account data' },
  { id: 'trade-checking', factor: 'character', label: 'Trade checking', help: 'Positive=2; Mixed=1; Negative/Pending=0', max: 2, kind: 'select', options: [option('positive', 'Positive'), option('mixed', 'Mixed'), option('negative-pending', 'Negative / pending')], applicable: BUSINESS, evidenceLabel: 'Supplier / customer checking' },
  { id: 'residence-verification', factor: 'character', label: 'Residence verification', help: 'Positive=1; Negative/Pending=0', max: 1, kind: 'select', options: [option('positive', 'Positive'), option('negative-pending', 'Negative / pending')], applicable: BOTH, evidenceLabel: 'CI residence verification' },
  { id: 'business-verification', factor: 'character', label: 'Business verification', help: 'Positive=1; Negative/Pending=0', max: 1, kind: 'select', options: [option('positive', 'Positive'), option('negative-pending', 'Negative / pending')], applicable: BUSINESS, evidenceLabel: 'CI business verification' },
  { id: 'borrower-reputation', factor: 'character', label: 'Borrower reputation', help: 'No material adverse=2; minor contextual=1; material/pending=0', max: 2, kind: 'select', options: [option('no-material-adverse', 'No material adverse'), option('minor-contextual', 'Minor contextual'), option('material-pending', 'Material / pending')], applicable: BOTH, evidenceLabel: 'Supplier / customer / CI' },

  { id: 'dscr', factor: 'capacity', label: 'DSCR', help: '≥2.00x=15; 1.50–1.99x=12; 1.25–1.49x=9; 1.00–1.24x=6; <1.00x=0', max: 15, kind: 'number', applicable: BOTH, evidenceLabel: 'Financial Evaluation' },
  { id: 'verified-bank-statements', factor: 'capacity', label: 'Verified bank statements', help: 'Verified latest 6 months=5; partial=2; incomplete/not verified=0', max: 5, kind: 'select', options: [option('verified-six-months', 'Verified latest 6 months'), option('partial', 'Partial'), option('not-verified', 'Incomplete / not verified')], applicable: BOTH, evidenceLabel: 'Bank Statement' },
  { id: 'cash-flow-trend', factor: 'capacity', label: '6-month cash-flow / income trend %', help: '≥0%=5; 0% to -10%=3; below -10%=1', max: 5, kind: 'number', applicable: BOTH, evidenceLabel: 'Bank Statements' },
  { id: 'income-stability', factor: 'capacity', label: 'Income stability / source verification', help: 'Stable/verified=5; moderate=3; volatile=1; not verified=0', max: 5, kind: 'select', options: [option('stable-verified', 'Stable / fully verified'), option('moderate', 'Moderate'), option('volatile', 'Volatile'), option('not-verified', 'Not verified')], applicable: BOTH, evidenceLabel: 'ITR / FS / COE / bank' },
  { id: 'salary-amortization', factor: 'capacity', label: 'Salary loan amortization ÷ net income', help: '≤20%=15; ≤25%=12; ≤30%=9; >30%=0', max: 15, kind: 'number', applicable: [], evidenceLabel: 'Payslip / COE' },
  { id: 'salary-payroll-deductions', factor: 'capacity', label: 'Salary loan total payroll deductions ÷ basic salary', help: '≤35%=10; ≤40%=8; ≤50%=5; >50%=0', max: 10, kind: 'number', applicable: [], evidenceLabel: 'Payslip' },
  { id: 'employment-tenure', factor: 'capacity', label: 'Employment tenure — years', help: '≥3y=5; ≥2y=4; ≥1y=3; <1y=0', max: 5, kind: 'number', applicable: [], evidenceLabel: 'COE' },

  { id: 'current-ratio', factor: 'capital', label: 'Current Ratio', help: '≥2=5; ≥1.5=4; ≥1=3; ≥0.8=1; <0.8=0', max: 5, kind: 'number', applicable: BUSINESS, evidenceLabel: 'Financial statements' },
  { id: 'debt-to-equity', factor: 'capital', label: 'Debt-to-Equity Ratio', help: '≤1=5; ≤2=4; ≤3=3; ≤4=1; >4=0', max: 5, kind: 'number', applicable: BUSINESS, evidenceLabel: 'Financial statements' },
  { id: 'current-net-income', factor: 'capital', label: 'Current-period Net Income (₱)', help: 'Latest financial statements', max: 0, kind: 'supporting', applicable: BUSINESS, evidenceLabel: 'Financial statements' },
  { id: 'prior-net-income', factor: 'capital', label: 'Prior-period Net Income (₱)', help: 'Prior comparable financial statements', max: 0, kind: 'supporting', applicable: BUSINESS, evidenceLabel: 'Financial statements' },
  { id: 'current-net-worth', factor: 'capital', label: 'Current Net Worth (₱)', help: 'Latest financial statements', max: 0, kind: 'supporting', applicable: BUSINESS, evidenceLabel: 'Financial statements' },
  { id: 'profitability-net-worth', factor: 'capital', label: 'Profitability / Net Worth Score', help: 'Computed from current/prior NI and net worth', max: 5, kind: 'computed', applicable: BUSINESS, evidenceLabel: 'Financial statements' },

  { id: 'appraised-collateral-value', factor: 'collateral', label: 'Appraised / eligible collateral value (₱)', help: 'Approved appraisal value', max: 0, kind: 'supporting', applicable: BOTH, evidenceLabel: 'Approved Appraisal' },
  { id: 'actual-ltv', factor: 'collateral', label: 'Actual LTV', help: '≤70%=8; ≤80%=7; ≤90%=5; ≤100%=3; >100%=0', max: 8, kind: 'computed', applicable: BOTH, evidenceLabel: 'Computed' },
  { id: 'saleability', factor: 'collateral', label: 'Saleability', help: 'Positive=2; Limited=1; Negative/Pending=0', max: 2, kind: 'select', options: [option('positive', 'Positive'), option('limited', 'Limited'), option('negative-pending', 'Negative / pending')], applicable: BOTH, evidenceLabel: 'Appraisal report' },
  { id: 'marketability', factor: 'collateral', label: 'Marketability', help: 'Positive=2; Limited=1; Negative/Pending=0', max: 2, kind: 'select', options: [option('positive', 'Positive'), option('limited', 'Limited'), option('negative-pending', 'Negative / pending')], applicable: BOTH, evidenceLabel: 'Appraisal report' },
  { id: 'ownership-enforceability', factor: 'collateral', label: 'Ownership / enforceability', help: 'Clean/valid=1; Curable=0.5; Disputed/Pending=0', max: 1, kind: 'select', options: [option('clean-valid', 'Clean / valid'), option('curable', 'Curable'), option('disputed-pending', 'Disputed / pending')], applicable: BOTH, evidenceLabel: 'Title / legal review' },
  { id: 'transferability', factor: 'collateral', label: 'Transferability', help: 'Yes=1; Conditional=0.5; No/Pending=0', max: 1, kind: 'select', options: [option('yes', 'Yes'), option('conditional', 'Conditional'), option('no-pending', 'No / pending')], applicable: BOTH, evidenceLabel: 'Title / legal review' },
  { id: 'independent-valuation', factor: 'collateral', label: 'Independent valuation compliance', help: 'Completed/compliant=1; otherwise=0', max: 1, kind: 'select', options: [option('compliant', 'Completed / compliant'), option('not-compliant', 'Not compliant / pending')], applicable: BOTH, evidenceLabel: 'Appraisal report' },

  { id: 'operating-history', factor: 'business', label: 'Operating history — years', help: '≥5y=4; ≥3y=3; ≥2y=2; ≥1y=1; <1y=0', max: 4, kind: 'number', applicable: BUSINESS, evidenceLabel: 'Business registration' },
  { id: 'revenue-change', factor: 'business', label: 'Revenue / income YoY change', help: '≥0%=3; down to -10%=2; down to -20%=1; worse=0', max: 3, kind: 'number', applicable: BUSINESS, evidenceLabel: 'Financial statements' },
  { id: 'customer-concentration', factor: 'business', label: 'Largest customer or supplier concentration', help: '≤25%=3; ≤40%=2; ≤60%=1; >60%=0', max: 3, kind: 'number', applicable: BUSINESS, evidenceLabel: 'Customer / supplier list' },

  { id: 'relationship-conduct', factor: 'relationship', label: 'Relationship / account conduct score', help: 'Computed from tenure and max DPD', max: 5, kind: 'computed', applicable: BOTH, evidenceLabel: 'PGFC relationship data' },
  { id: 'administrative-exceptions', factor: 'rac', label: 'Administrative / curable exception count', help: 'Input only', max: 0, kind: 'supporting', applicable: BOTH, evidenceLabel: 'Credit evaluation' },
  { id: 'bounded-rac-exceptions', factor: 'rac', label: 'Bounded RAC exception count', help: 'Input only', max: 0, kind: 'supporting', applicable: BOTH, evidenceLabel: 'Credit evaluation' },
  { id: 'material-policy-deviations', factor: 'rac', label: 'Material policy deviation count', help: 'Input only', max: 0, kind: 'supporting', applicable: BOTH, evidenceLabel: 'Credit evaluation' },
  { id: 'rac-policy', factor: 'rac', label: 'RAC & Policy Compliance Score', help: '0 exceptions=5; admin only=4; 1 bounded=3; ≥2 bounded or material=0', max: 5, kind: 'computed', applicable: BOTH, evidenceLabel: 'Computed' },
];

export const CREDIT_SCORING_CRITERIA = Object.fromEntries(
  definitions.map((definition) => [definition.id, definition])
) as Record<CreditScoringCriterionId, CreditScoringCriterionDefinition>;

export const CREDIT_SCORING_FACTORS: CreditScoringFactorDefinition[] = [
  { id: 'character', label: 'Character & Credit Behavior', weight: 20, applicable: BOTH, criteria: definitions.filter((d) => d.factor === 'character').map((d) => d.id) },
  { id: 'capacity', label: 'Capacity / Repayment Ability', weight: 30, applicable: BOTH, criteria: definitions.filter((d) => d.factor === 'capacity').map((d) => d.id) },
  { id: 'capital', label: 'Capital & Financial Condition', weight: 15, applicable: BUSINESS, criteria: definitions.filter((d) => d.factor === 'capital').map((d) => d.id) },
  { id: 'collateral', label: 'Collateral / Security', weight: 15, applicable: BOTH, criteria: definitions.filter((d) => d.factor === 'collateral').map((d) => d.id) },
  { id: 'business', label: 'Business / Industry / Stability', weight: 10, applicable: BUSINESS, criteria: definitions.filter((d) => d.factor === 'business').map((d) => d.id) },
  { id: 'relationship', label: 'Relationship / Account Conduct', weight: 5, applicable: BOTH, criteria: ['relationship-conduct'] },
  { id: 'rac', label: 'RAC & Policy Compliance', weight: 5, applicable: BOTH, criteria: ['administrative-exceptions', 'bounded-rac-exceptions', 'material-policy-deviations', 'rac-policy'] },
];

export const CREDIT_SCORE_BANDS: readonly {
  min: number;
  preliminaryGrade: PreliminaryRiskGrade;
  residualRisk: ResidualRiskRating;
  finalClassification: FinalCreditClassification;
  creditRecommendation: CreditRecommendation;
}[] = [
  { min: 80, preliminaryGrade: 'Low', residualRisk: 'Low', finalClassification: 'Acceptable', creditRecommendation: 'Approve' },
  { min: 70, preliminaryGrade: 'Moderate', residualRisk: 'Moderate', finalClassification: 'Acceptable with Conditions', creditRecommendation: 'Approve with Conditions' },
  { min: 60, preliminaryGrade: 'High', residualRisk: 'Elevated', finalClassification: 'High-Risk Endorsable', creditRecommendation: 'Endorse' },
  { min: 50, preliminaryGrade: 'Very High', residualRisk: 'High', finalClassification: 'High-Risk Endorsable', creditRecommendation: 'Endorse' },
  { min: 0, preliminaryGrade: 'Very High / Presumptive Decline', residualRisk: 'High', finalClassification: 'Unacceptable', creditRecommendation: 'Decline' },
];

export const RESIDUAL_RISK_OPTIONS = ['Low', 'Moderate', 'Elevated', 'High'] as const;
export const FINAL_CLASSIFICATION_OPTIONS = ['Acceptable', 'Acceptable with Conditions', 'High-Risk Endorsable', 'Unacceptable'] as const;
export const CREDIT_RECOMMENDATION_OPTIONS = ['Approve', 'Approve with Conditions', 'Endorse', 'Decline'] as const;
export const RISK_ADJUSTED_PROFITABILITY_OPTIONS = ['Positive', 'Marginal', 'Negative', 'Not assessed'] as const;
export const POLICY_RAC_EXCEPTION_OPTIONS = ['None', 'Administrative / Curable', 'Bounded RAC Exception', 'Material Policy Deviation'] as const;

const EMPTY_PROFILE: CreditScoringProfile = {
  product: '', accountType: '', incomeSource: '', collateralType: '', dscrBasis: '',
  requestedAmount: null, existingPgfcExposure: null, relationshipMonths: null,
  evaluationDate: '', borrowerName: '',
};

export function createBlankCreditScoringDraft(): CreditScoringDraft {
  const profile = { ...EMPTY_PROFILE };
  return {
    profile,
    profileOriginal: { ...profile },
    redFlags: RED_FLAG_DEFINITIONS.map(({ id }) => ({ id, result: 'pending', comments: '' })),
    criteria: Object.fromEntries(definitions.map(({ id }) => [id, { value: null, evidenceBasis: '' }])) as CreditScoringDraft['criteria'],
    overlays: OVERLAY_DEFINITIONS.map(({ id }) => ({ id, answer: false, details: '' })),
    finalAssessment: {
      residualRisk: { suggested: 'High', selected: 'High', overridden: false },
      finalClassification: { suggested: 'Unacceptable', selected: 'Unacceptable', overridden: false },
      creditRecommendation: { suggested: 'Decline', selected: 'Decline', overridden: false },
      riskBasedPricing: null,
      riskAdjustedProfitability: '',
      policyRacException: '',
      highRiskWatchlistRequired: '',
      keyConditionsMitigants: '',
      attested: false,
    },
    approvalStatus: 'not-submitted',
    submittedAt: null,
    submittedSnapshot: null,
    decidedAt: null,
    decidedBy: null,
    declineReason: null,
  };
}
