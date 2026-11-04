import type {
  CreditApprovalDraft,
  CreditApprovalSource,
  CreditApprovalSampleProfile,
} from './credit-approval-types';

// Floating-settings demo data for a positive or a negative application.
// The officer inputs are filled and the upstream figures are replaced by a
// complete sample (the applicant's own name, App No. and contact are kept).
// Sample data never submits or decides a report, and the justification is
// left for Submit for Review.

const OFFICER_INPUTS: Record<CreditApprovalSampleProfile, Partial<CreditApprovalDraft>> = {
  positive: {
    dosri: 'no',
    loanCycle: '2',
    creditStrengths: 'Stable business for 8 years; verified bank deposits support declared income; clean bureau and CMAP results; prompt payer on the previous PGFC loan.',
    racCompliance: 'compliant',
    productPolicyCompliance: 'compliant',
    regulatoryCompliance: 'compliant',
    policyDeviationReference: '',
    riskClassification: 'standard',
    classificationBasis: 'Score and DSCR within product thresholds; no hard stops or material overlays.',
    creditConditions: 'Submit post-dated checks covering the full term before release.',
    legalDocuments: 'Promissory Note, Disclosure Statement, Real Estate Mortgage, Spousal Consent.',
    otherPreReleaseConditions: 'Annotation of the mortgage on the title; fire insurance endorsed to PGFC.',
    approvalAuthority: 'smt',
  },
  negative: {
    dosri: 'no',
    loanCycle: '1',
    creditStrengths: 'Collateral value is more than twice the exposure; borrower has 6 years in the same line of business.',
    racCompliance: 'deviation',
    productPolicyCompliance: 'compliant',
    regulatoryCompliance: 'pending-verification',
    policyDeviationReference: 'RAC 4.2 — DSCR below the 1.20x minimum for SME loans.',
    riskClassification: 'high-endorsable',
    classificationBasis: 'Negative bureau finding and DSCR below 1.00x, mitigated by strong collateral cover and a co-maker.',
    creditConditions: 'Reduce the loan to ₱1,200,000; add the spouse as co-maker; monthly post-dated checks.',
    legalDocuments: 'Promissory Note, Disclosure Statement, Real Estate Mortgage, Continuing Suretyship.',
    otherPreReleaseConditions: 'Clearance of the CMAP case before release; updated ITR for 2025.',
    approvalAuthority: 'crecom',
  },
};

const STEPS: Record<CreditApprovalSampleProfile, CreditApprovalSource['steps']> = {
  positive: {
    initialChecking: { status: 'complete', summary: 'Approved · Bureau: Clean' },
    callReport: { status: 'complete', summary: 'Purpose: Additional Working Capital · PEP: No' },
    creditInvestigation: { status: 'complete', summary: 'Approved · Recommendation: proceed as requested' },
    appraisal: { status: 'complete', summary: 'Head approved · Appraised value ₱3,200,000.00' },
    financialEvaluation: { status: 'complete', summary: 'DSCR 1.85x · 3/3 reports approved' },
    creditScoring: { status: 'complete', summary: 'Score 82.40 · Low · Approve' },
  },
  negative: {
    initialChecking: { status: 'declined', summary: 'Bureau: Negative findings (CMAP court case)' },
    callReport: { status: 'complete', summary: 'Purpose: Additional Working Capital · PEP: No' },
    creditInvestigation: { status: 'declined', summary: 'Recommendation: needs additional verification' },
    appraisal: { status: 'complete', summary: 'Head approved · Appraised value ₱2,800,000.00' },
    financialEvaluation: { status: 'in-progress', summary: 'DSCR 0.86x · 2/3 reports approved' },
    creditScoring: { status: 'in-progress', summary: 'Score 48.75 · High · Endorse' },
  },
};

export function buildSampleCreditApproval(
  prev: CreditApprovalDraft,
  profile: CreditApprovalSampleProfile
): CreditApprovalDraft {
  return { ...prev, ...OFFICER_INPUTS[profile], sampleProfile: profile };
}

export function buildSampleCreditApprovalSource(
  profile: CreditApprovalSampleProfile,
  base: CreditApprovalSource
): CreditApprovalSource {
  const positive = profile === 'positive';
  return {
    ...base,
    loanProduct: base.loanProduct || 'Business Loan',
    subLoanFacility: 'SME/Business Loan',
    facilityType: 'Term Loan',
    pep: 'No',
    natureOfWork: base.natureOfWork || 'Business Owner · Wholesale and Retail Trade',
    loanType: base.loanType || 'Business',
    loanPurpose: 'Additional Working Capital',
    repaymentSource: 'Business Income',
    requestedAmount: 1500000,
    proposedAmount: positive ? 1500000 : 1200000,
    interestRate: positive ? '1.5% monthly' : '2% monthly',
    loanTermMonths: positive ? 36 : 24,
    steps: STEPS[profile],
    dscr: positive ? 1.85 : 0.86,
    scoring: {
      riskBasedPricing: positive ? 18 : 24,
      appraisedValue: positive ? 3200000 : 2800000,
      aggregateExposure: positive ? 1500000 : 1950000,
      ltv: positive ? 46.88 : 69.64,
      residualRisk: positive ? 'Low' : 'High',
      mitigants: positive
        ? 'REM on TCT No. 123-456; post-dated checks for the full term.'
        : 'REM on TCT No. 789-012; spouse as co-maker; reduced loan amount.',
    },
    paymentHistory: positive ? 'On Time' : 'Major Delays',
    riskDrivers: positive ? [] : ['Character', 'Capacity'],
    keyCondition: positive ? '' : 'Clear the CMAP case before release.',
  };
}
