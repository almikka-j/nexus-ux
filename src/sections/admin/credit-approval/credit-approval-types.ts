// NEXUS Integrated Credit Approval Report (docs/175-credit-approval.md).
// The draft holds only what the officer/approver enters; every
// auto-populated value is derived live from the earlier steps.

export type ComplianceStatus = '' | 'compliant' | 'deviation' | 'pending-verification';
export type RiskClassification = '' | 'standard' | 'elevated' | 'high-endorsable' | 'unacceptable';
export type ApprovalAuthority = '' | 'smt' | 'crecom' | 'execom';
export type CreditApprovalDecision = '' | 'approved' | 'approved-with-conditions' | 'returned' | 'declined';

export type CreditApprovalDraft = {
  dosri: '' | 'yes' | 'no';
  loanCycle: string;
  creditStrengths: string;
  racCompliance: ComplianceStatus;
  productPolicyCompliance: ComplianceStatus;
  regulatoryCompliance: ComplianceStatus;
  policyDeviationReference: string;
  riskClassification: RiskClassification;
  classificationBasis: string;
  creditConditions: string;
  legalDocuments: string;
  otherPreReleaseConditions: string;
  aoJustification: string;
  approvalAuthority: ApprovalAuthority;
  decision: CreditApprovalDecision;
  decisionRemarks: string;
  decidedAt: string | null;
  decidedBy: string | null;
  // Submit for Review stamps the time and freezes the report as it stood;
  // Report Approvals decides on that snapshot.
  submittedAt: string | null;
  submittedSnapshot: CreditApprovalSnapshot | null;
  // Floating-settings demo data: replaces the upstream figures with a
  // positive or negative sample application.
  sampleProfile: '' | CreditApprovalSampleProfile;
};

export type CreditApprovalSampleProfile = 'positive' | 'negative';

export type CreditApprovalStatus = 'not-submitted' | 'for-review' | Exclude<CreditApprovalDecision, ''>;

export type CreditApprovalStepKey =
  | 'initialChecking'
  | 'callReport'
  | 'creditInvestigation'
  | 'appraisal'
  | 'financialEvaluation'
  | 'creditScoring';

export type CreditApprovalStepStatus = 'complete' | 'declined' | 'in-progress' | 'not-started';

// Plain values the view collects from the application and earlier steps.
export type CreditApprovalSource = {
  applicationNo: string;
  date: string;
  accountName: string;
  address: string;
  contactNo: string;
  natureOfWork: string;
  loanProduct: string;
  subLoanFacility: string;
  facilityType: string;
  pep: string;
  loanType: string;
  loanPurpose: string;
  repaymentSource: string;
  requestedAmount: number | null;
  proposedAmount: number | null;
  interestRate: string;
  loanTermMonths: number | null;
  steps: Record<CreditApprovalStepKey, { status: CreditApprovalStepStatus; summary: string }>;
  dscr: number | null;
  // From a Credit Scoring scorecard that is For Approval or Approved.
  scoring: CreditApprovalScoring | null;
  paymentHistory: string;
  riskDrivers: string[];
  keyCondition: string;
};

export type CreditApprovalScoring = {
  riskBasedPricing: number | null;
  appraisedValue: number | null;
  aggregateExposure: number;
  ltv: number | null;
  residualRisk: string;
  mitigants: string;
};

export type CreditApprovalReport = {
  facilitySummary: [string, string][];
  assessment: {
    key: CreditApprovalStepKey;
    source: string;
    covers: string;
    status: CreditApprovalStepStatus;
    summary: string;
  }[];
  indicators: { label: string; result: string; policy: string }[];
  recommendation: { loanAmount: string; interestRate: string; term: string };
  risks: string;
  mitigants: string;
  // Anything adverse — proceeding with any of these needs a justification.
  negativeFindings: string[];
};

export type CreditApprovalSnapshot = { source: CreditApprovalSource; report: CreditApprovalReport };
