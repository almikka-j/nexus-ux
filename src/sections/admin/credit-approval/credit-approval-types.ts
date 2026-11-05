import type { CreditScoringReportSnapshot } from '../credit-scoring/credit-scoring-types';

// NEXUS Integrated Credit Approval Report (docs/175-credit-approval.md).
// The draft holds only the two AO free-text parts and the review state;
// every other value is derived live from the earlier steps.

export type CreditApprovalDecision = '' | 'approved' | 'approved-with-conditions' | 'returned' | 'declined';

export type CreditApprovalDraft = {
  otherPreReleaseConditions: string;
  aoJustification: string;
  decision: CreditApprovalDecision;
  decisionRemarks: string;
  decidedAt: string | null;
  decidedBy: string | null;
  // Submit for Review stamps the time and freezes the report as it stood;
  // Report Approvals decides on that snapshot.
  submittedAt: string | null;
  submittedSnapshot: CreditApprovalSnapshot | null;
};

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
  creditScoring: CreditScoringReportSnapshot | null;
  paymentHistory: string;
  riskDrivers: string[];
  keyCondition: string;
};

// An auto-populated value; `notInSystem` marks a default shown until the
// system has a source for it (red asterisk on the report).
export type CreditApprovalAutoValue = { value: string; notInSystem?: boolean };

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
  dosri: CreditApprovalAutoValue;
  loanCycle: CreditApprovalAutoValue;
  creditStrengths: CreditApprovalAutoValue;
  racCompliance: CreditApprovalAutoValue;
  productPolicyCompliance: CreditApprovalAutoValue;
  regulatoryCompliance: CreditApprovalAutoValue;
  policyDeviationReference: CreditApprovalAutoValue;
  riskClassification: CreditApprovalAutoValue;
  classificationBasis: CreditApprovalAutoValue;
  creditConditions: CreditApprovalAutoValue;
  legalDocuments: CreditApprovalAutoValue;
  productStandards: CreditApprovalAutoValue;
  approvalAuthority: CreditApprovalAutoValue;
};

export type CreditApprovalSnapshot = { source: CreditApprovalSource; report: CreditApprovalReport };
