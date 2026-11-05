import type { CreditApprovalDraft, CreditApprovalSnapshot, CreditApprovalStepKey } from './credit-approval-types';

// Officer inputs for a quick demo. Sample data never submits or decides a
// report (the context only fills an unlocked one).
export function buildSampleCreditApproval(prev: CreditApprovalDraft): CreditApprovalDraft {
  return {
    ...prev,
    sampleData: true,
    facilityEdits: { ...prev.facilityEdits, Facility: 'SME Loan' },
    dosri: 'no',
    pep: 'no',
    loanCycle: 'new',
    racCompliance: 'compliant',
    productPolicyCompliance: 'compliant',
    regulatoryCompliance: 'compliant',
    riskClassification: 'standard',
    legalDocuments: ['promissory-note', 'disclosure-statement', 'real-estate-mortgage', 'spousal-consent'],
    otherPreReleaseConditions: 'Annotation of the mortgage on the title; fire insurance endorsed to PGFC.',
    aoJustification: 'Repayment capacity is supported by verified cash flow and the collateral comfortably covers the exposure. Recommend approval as proposed.',
    approvalAuthority: 'crecom',
  };
}

// ----------------------------------------------------------------------
// Sample values for every auto-populated part, shown only while sample
// data is on and only where the application has no value yet — so the
// whole report can be seen filled in. Real values always win.
// ----------------------------------------------------------------------

const EMPTY = '—';
const blank = (value: string | null | undefined) => !value || !value.trim() || value === EMPTY;
const or = (value: string, fallback: string) => (blank(value) ? fallback : value);

const SAMPLE_SOURCE = {
  date: 'Nov 5, 2026',
  accountName: 'Juan Dela Cruz',
  address: '123 Rizal St., Brgy. San Antonio, Makati City, Metro Manila',
  contactNo: '0917 123 4567',
  natureOfWork: 'Self-employed · Retail trading',
  loanProduct: 'Business Loan',
  subLoanFacility: 'Regular SME',
  facilityType: 'Business Loan',
  pep: 'No',
};

const SAMPLE_FACILITY: Record<string, string> = {
  'Loan Purpose': 'Additional Working Capital',
  'Loan Facility': 'Business',
  'Interest Type': 'Diminishing Balance',
  'Agent Commission': '1%',
  'Final Recommended Amount': '₱500,000.00',
  'Interest Rate': '18% p.a.',
  'Loan Term': '24 months',
};

const SAMPLE_ASSESSMENT: Record<CreditApprovalStepKey, string> = {
  initialChecking: 'Approved · Bureau: Clean',
  callReport: 'Approved · Identity: Juan Dela Cruz · Purpose: Additional Working Capital · PEP: No · Payment history: On time',
  creditInvestigation:
    'Approved · Recommendation: proceed as requested · Income: Dela Cruz Trading · Owner · No adverse findings (CMAP / NFIS)',
  appraisal: 'Head approved · 1 appraisal report · Appraiser: R. Santos · Appraised value ₱1,200,000.00 · LTV 41.67%',
  financialEvaluation: 'DSCR 1.45x · 3/3 reports approved',
  creditScoring: 'Score 82.50 · Low · Approve · Risk drivers: Capacity, Collateral',
};

const SAMPLE_INDICATORS: Record<string, string> = {
  DSCR: '1.45x',
  'Appraised Collateral Value': '₱1,200,000.00',
  'Total Secured Exposure / LTV': '₱500,000.00 · LTV 41.67%',
  'Payment History': 'On time',
  'Overall Credit Risk': 'Low',
};

export function withSampleValues(on: boolean, live: CreditApprovalSnapshot): CreditApprovalSnapshot {
  if (!on) return live;
  const { source, report } = live;
  const notes = report.complianceNotes;
  return {
    source: {
      ...source,
      ...Object.fromEntries(
        Object.entries(SAMPLE_SOURCE).map(([key, value]) => [key, or(source[key as keyof typeof SAMPLE_SOURCE], value)])
      ),
    },
    report: {
      ...report,
      facilitySummary: report.facilitySummary.map(([label, value]) => [label, or(value, SAMPLE_FACILITY[label] ?? value)]),
      assessment: report.assessment.map((row) =>
        blank(row.summary) ? { ...row, status: 'complete', summary: SAMPLE_ASSESSMENT[row.key] } : row
      ),
      indicators: report.indicators.map((row) => ({ ...row, result: or(row.result, SAMPLE_INDICATORS[row.label] ?? row.result) })),
      recommendation: {
        loanAmount: or(report.recommendation.loanAmount, '₱500,000.00'),
        interestRate: or(report.recommendation.interestRate, '18% p.a.'),
        term: or(report.recommendation.term, '24 months'),
      },
      risks: or(
        report.risks,
        'Capacity — seasonal dips in monthly sales; Collateral — a single property secures the whole exposure'
      ),
      mitigants: or(
        report.mitigants,
        'Capacity — post-dated checks for the full term and a 3-month cash buffer in the operating account; Collateral — real estate mortgage at 41.67% LTV, annotated on the title, fire insurance endorsed to PGFC'
      ),
      creditConditions: or(report.creditConditions, 'Real estate mortgage annotated on the title before release.'),
      creditStrengths: or(
        report.creditStrengths,
        'Clean credit bureau findings; Credit investigation completed; DSCR of 1.45x covers debt service; Collateral appraised at ₱1,200,000.00'
      ),
      policyDeviationReference: or(report.policyDeviationReference, 'None'),
      classificationBasis: or(
        report.classificationBasis,
        'Risk drivers: Capacity, Collateral · Residual risk Low · Recommendation: Approve'
      ),
      authorityBasis: or(report.authorityBasis, 'Standard credit approval · Recommendation: Approve · DSCR 1.45x'),
      complianceNotes: {
        rac: or(notes.rac, 'Policy / RAC exception: None'),
        productPolicy: or(notes.productPolicy, 'Approve'),
        regulatory: or(notes.regulatory, 'PEP: No (Call Report AML / KYC)'),
        deviation: or(notes.deviation, 'No deviation cited'),
      },
    },
  };
}
