import type { CreditScoringReportSnapshot } from '../credit-scoring/credit-scoring-types';

// NEXUS Integrated Credit Approval Report (docs/175-credit-approval.md).
// The draft holds only what the officer/approver enters; every
// auto-populated value is derived live from the earlier steps.

export type ComplianceStatus = '' | 'compliant' | 'deviation' | 'pending-verification';
export type RiskClassification = '' | 'standard' | 'elevated' | 'high-endorsable' | 'unacceptable';
/** A committee that must approve — several can be required (multi-select, 2026-12-03). */
export type ApprovalAuthority = 'smt' | 'crecom' | 'execom';
export type LegalDocument =
  | 'promissory-note'
  | 'disclosure-statement'
  | 'real-estate-mortgage'
  | 'chattel-mortgage'
  | 'deed-of-assignment'
  | 'continuing-suretyship'
  | 'spousal-consent'
  | 'board-resolution';
export type LoanCycle = '' | 'new' | 'renewal' | 'restructured';
export type CreditApprovalComplianceNotes = { rac: string; productPolicy: string; regulatory: string; deviation: string };
export type CreditApprovalDecision = '' | 'approved' | 'approved-with-conditions' | 'returned' | 'declined';

export type CreditApprovalDraft = {
  dosri: '' | 'yes' | 'no';
  // Empty → the Call Report's AML / KYC answer.
  pep: '' | 'yes' | 'no';
  loanCycle: LoanCycle;
  racCompliance: ComplianceStatus;
  productPolicyCompliance: ComplianceStatus;
  regulatoryCompliance: ComplianceStatus;
  riskClassification: RiskClassification;
  legalDocuments: LegalDocument[];
  /** Legal documents added by a name outside the standard templates (2026-12-04 — added by typing,
   * not picked); listed on the report and the Approval Letter, not generated on the Legal page. */
  otherLegalDocuments: string[];
  // The officer's edits to the auto-filled Credit Facility Summary, by label.
  facilityEdits: Record<string, string>;
  otherPreReleaseConditions: string;
  // Collateral Offered: the picked collaterals (CreditApprovalCollateral ids)
  // and the officer's Collateral Description (rich text, HTML).
  collateralIds: string[];
  collateralDescription: string;
  aoJustification: string;
  approvalAuthority: ApprovalAuthority[];
  // Fill with Sample Data also previews every blank auto value (UI demo).
  sampleData: boolean;
  // The officer's recommended decision (VII's Decision on the form, 2026-11-19);
  // Report Approvals starts from it and makes the final `decision`.
  recommendedDecision: CreditApprovalDecision;
  decision: CreditApprovalDecision;
  decisionRemarks: string;
  decidedAt: string | null;
  decidedBy: string | null;
  // Submit for Review stamps the time and freezes the report as it stood;
  // Report Approvals decides on that snapshot.
  submittedAt: string | null;
  submittedSnapshot: CreditApprovalSnapshot | null;
};

/** A collateral of the application: the Application Profile's Offered Collateral
 * and the Requirement Checklist's TCTs (one row per Ref. No.), with the appraised
 * value from the appraisal report covering it. */
export type CreditApprovalCollateral = {
  id: string;
  type: string;
  refNo: string;
  appraisedValue: number | null;
  /** The appraisal report covers more than this collateral (its value is the report's total). */
  sharedReport: boolean;
  location: string;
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
  // The first appraisal report (bundle) — the assessment's Appraisal View opens it.
  appraisalReportId: string | null;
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
  interestType: string;
  loanTermMonths: number | null;
  steps: Record<CreditApprovalStepKey, { status: CreditApprovalStepStatus; summary: string }>;
  dscr: number | null;
  // The application's collaterals the officer can pick for Collateral Offered.
  collaterals: CreditApprovalCollateral[];
  // The appraisal reports' total appraised value (Key Credit Indicators fall back to it).
  appraisalTotal: number | null;
  creditScoring: CreditScoringReportSnapshot | null;
  paymentHistory: string;
  riskDrivers: string[];
  keyCondition: string;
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
  creditConditions: string;
  // Auto-display parts of IV (shown as values, never fields).
  creditStrengths: string;
  policyDeviationReference: string;
  classificationBasis: string;
  complianceNotes: CreditApprovalComplianceNotes;
  // VII: the Financial Evaluation / Credit Review basis beside the approval authority.
  authorityBasis: string;
};

export type CreditApprovalSnapshot = { source: CreditApprovalSource; report: CreditApprovalReport };
