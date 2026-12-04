import type { LegalDocument, CreditApprovalDraft, CreditApprovalSnapshot, CreditApprovalStepKey } from './credit-approval-types';

// Officer inputs for a quick demo. Sample data never submits or decides a
// report (the context only fills an unlocked one). The Facility follows the
// application's loan type (business → SME Loan, personal → Housing Loan).
/** The sample collateral shown when the application has none (see withSampleValues). */
export const SAMPLE_COLLATERAL_ID = 'sample:collateral';

/** The sample's legal documents — also what the Legal step falls back to when none were picked (2026-11-26). */
// Fitting the sample application while it is still in loan processing (2026-12-04): a secured
// business loan over Real Estate titles and vehicles (Chattel), a married borrower — a mortgage for
// each collateral type, the spouse's consent and the spouse as surety. No Promissory Note /
// Disclosure Statement: those are signed at release / booking, not yet.
export const SAMPLE_LEGAL_DOCUMENTS: LegalDocument[] = [
  'real-estate-mortgage',
  'chattel-mortgage',
  'spousal-consent',
  'continuing-suretyship',
];

export function buildSampleCreditApproval(
  prev: CreditApprovalDraft,
  loanType?: 'business' | 'personal' | null,
  /** The application's collaterals to pick (none → the sample collateral). */
  collateralIds: string[] = []
): CreditApprovalDraft {
  const personal = loanType === 'personal';
  return {
    ...prev,
    sampleData: true,
    facilityEdits: { ...prev.facilityEdits, Facility: personal ? 'Housing Loan' : 'SME Loan' },
    dosri: 'no',
    pep: 'no',
    loanCycle: 'new',
    racCompliance: 'compliant',
    productPolicyCompliance: 'compliant',
    regulatoryCompliance: 'compliant',
    riskClassification: 'standard',
    legalDocuments: [...SAMPLE_LEGAL_DOCUMENTS],
    otherPreReleaseConditions: 'Annotation of the mortgage on the title; fire insurance endorsed to PGFC.',
    collateralIds: collateralIds.length ? collateralIds : [SAMPLE_COLLATERAL_ID],
    collateralDescription:
      '<p><strong>Residential house and lot</strong>, covered by the title(s) above, registered in the borrower’s name.</p><ul><li>Two-storey concrete house, about 120 sq m floor area, on a 150 sq m lot</li><li>Well maintained; road access and utilities in place</li><li>No encumbrances on the title other than the proposed PGFC mortgage</li></ul>',
    aoJustification: 'Repayment capacity is supported by verified cash flow and the collateral comfortably covers the exposure. Recommend approval as proposed.',
    approvalAuthority: ['crecom'],
    recommendedDecision: 'approved',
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

const SAMPLE_APPRAISED = '₱1,200,000.00';
// Sample appraised values for collaterals other than real estate.
const SAMPLE_COLLATERAL_VALUE: Record<string, number> = { Chattel: 350000, Machineries: 500000 };

const pesoNumber = (value: string) => {
  const parsed = Number(value.replace(/[^0-9.]/g, ''));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

// The sample copy is written from the values the page actually shows (the
// application's own where it has them, the samples above where it does not),
// so the name, amount, DSCR, LTV and loan type agree everywhere.
// The NEXUS sheet's lists: the sample Sub-Loan Facility and Facility Type that
// go with each Loan Product (Facility).
const SAMPLE_BY_FACILITY: Record<string, { subLoanFacility: string; facilityType: string }> = {
  'SME Loan': { subLoanFacility: 'Regular SME', facilityType: 'Business Loan' },
  'Housing Loan': { subLoanFacility: 'Housing Loan', facilityType: 'Housing Loan' },
  'Group Salary Loan (GSL)': { subLoanFacility: 'Clubshare Direct Loan', facilityType: 'Multi-Purpose Loan' },
  'Finance Lease': { subLoanFacility: 'ROPA Financing Lease', facilityType: 'ROPA Financing Lease' },
};

export function withSampleValues(on: boolean, live: CreditApprovalSnapshot, facilityPick = ''): CreditApprovalSnapshot {
  if (!on) return live;
  const { source, report } = live;
  const notes = report.complianceNotes;
  const samples: Record<string, string> = { ...SAMPLE_SOURCE, ...SAMPLE_BY_FACILITY[facilityPick] };
  if (source.loanType === 'Personal') samples.natureOfWork = 'Employed';
  const shownSource = {
    ...source,
    ...Object.fromEntries(
      Object.entries(samples).map(([key, value]) => [key, or(source[key as keyof typeof SAMPLE_SOURCE], value)])
    ),
  };
  // No collateral on the application yet → one sample, valued like the indicators.
  if (!(source.collaterals ?? []).length) {
    shownSource.collaterals = [
      {
        id: SAMPLE_COLLATERAL_ID,
        type: 'Real Estate',
        refNo: 'TCT-2024-00981',
        appraisedValue: source.appraisalTotal ?? pesoNumber(SAMPLE_APPRAISED),
        sharedReport: false,
        location: shownSource.address,
      },
    ];
  }
  const facilitySummary = report.facilitySummary.map(
    ([label, value]) => [label, or(value, SAMPLE_FACILITY[label] ?? value)] as [string, string]
  );
  const facility = Object.fromEntries(facilitySummary);
  const indicator = (label: string) => report.indicators.find((row) => row.label === label)?.result ?? EMPTY;

  const name = shownSource.accountName;
  const purpose = facility['Loan Purpose'];
  const personal = facility['Loan Facility'] === 'Personal';
  const loanAmount = or(report.recommendation.loanAmount, facility['Final Recommended Amount']);
  const appraised = or(indicator('Appraised Collateral Value'), SAMPLE_APPRAISED);
  const amountValue = pesoNumber(loanAmount);
  const appraisedValue = pesoNumber(appraised);
  const ltv = amountValue && appraisedValue ? `${((amountValue / appraisedValue) * 100).toFixed(2)}%` : '41.67%';

  // Collateral Offered: a collateral not appraised yet gets a sample value — the real
  // estate ones share the appraised value shown above (so the total and LTV agree), chattel
  // and machineries their own — and the borrower's address where it has no location.
  const unvaluedRealEstate = shownSource.collaterals.filter((item) => item.appraisedValue == null && item.type === 'Real Estate').length;
  shownSource.collaterals = shownSource.collaterals.map((item) => ({
    ...item,
    appraisedValue:
      item.appraisedValue ??
      (item.type === 'Real Estate'
        ? Math.round((appraisedValue ?? pesoNumber(SAMPLE_APPRAISED) ?? 0) / Math.max(unvaluedRealEstate, 1))
        : (SAMPLE_COLLATERAL_VALUE[item.type] ?? 350000)),
    location: item.location || shownSource.address,
  }));
  const dscr = or(indicator('DSCR'), '1.45x');
  const paymentHistory = or(indicator('Payment History'), 'On time');
  const risk = or(indicator('Overall Credit Risk'), 'Low');
  const exposure = indicator('Total Secured Exposure / LTV');
  const income = personal ? 'Salary from current employer' : `${name.split(' ').slice(-1)[0]} Trading · Owner`;

  const sampleAssessment: Record<CreditApprovalStepKey, string> = {
    initialChecking: 'Approved · Bureau: Clean',
    callReport: `Approved · Identity: ${name} · Purpose: ${purpose} · PEP: ${shownSource.pep} · Payment history: ${paymentHistory}`,
    creditInvestigation: `Approved · Recommendation: proceed as requested · Income: ${income} · No adverse findings (CMAP / NFIS)`,
    appraisal: `Head approved · 1 appraisal report · Appraiser: R. Santos · Appraised value ${appraised} · LTV ${ltv}`,
    financialEvaluation: `DSCR ${dscr} · 3/3 reports approved`,
    creditScoring: `Score 82.50 · ${risk} · Approve · Risk drivers: Capacity, Collateral`,
  };
  const sampleIndicators: Record<string, string> = {
    DSCR: dscr,
    'Appraised Collateral Value': appraised,
    // The loan amount alone (no appraisal yet) gets the sample LTV too.
    'Total Secured Exposure / LTV': blank(exposure) ? `${loanAmount} · LTV ${ltv}` : exposure.includes('LTV') ? exposure : `${exposure} · LTV ${ltv}`,
    'Payment History': paymentHistory,
    'Overall Credit Risk': risk,
  };

  return {
    source: shownSource,
    report: {
      ...report,
      facilitySummary,
      assessment: report.assessment.map((row) =>
        blank(row.summary) ? { ...row, status: 'complete', summary: sampleAssessment[row.key] } : row
      ),
      indicators: report.indicators.map((row) => ({ ...row, result: sampleIndicators[row.label] ?? row.result })),
      recommendation: {
        loanAmount,
        interestRate: or(report.recommendation.interestRate, facility['Interest Rate']),
        term: or(report.recommendation.term, facility['Loan Term']),
      },
      risks: or(
        report.risks,
        personal
          ? 'Capacity — one salary is the only repayment source; Collateral — a single property secures the whole exposure'
          : 'Capacity — seasonal dips in monthly sales; Collateral — a single property secures the whole exposure'
      ),
      mitigants: or(
        report.mitigants,
        personal
          ? `Capacity — post-dated checks for the full term and a verified certificate of employment; Collateral — real estate mortgage at ${ltv} LTV, annotated on the title, fire insurance endorsed to PGFC`
          : `Capacity — post-dated checks for the full term and a 3-month cash buffer in the operating account; Collateral — real estate mortgage at ${ltv} LTV, annotated on the title, fire insurance endorsed to PGFC`
      ),
      creditConditions: or(report.creditConditions, 'Real estate mortgage annotated on the title before release.'),
      creditStrengths: or(
        report.creditStrengths,
        `Clean credit bureau findings; Credit investigation completed; DSCR of ${dscr} covers debt service; Collateral appraised at ${appraised}`
      ),
      policyDeviationReference: or(report.policyDeviationReference, 'None'),
      classificationBasis: or(
        report.classificationBasis,
        `Risk drivers: Capacity, Collateral · Residual risk ${risk} · Recommendation: Approve`
      ),
      authorityBasis: or(report.authorityBasis, `Standard credit approval · Recommendation: Approve · DSCR ${dscr}`),
      complianceNotes: {
        rac: or(notes.rac, 'Policy / RAC exception: None'),
        productPolicy: or(notes.productPolicy, 'Approve'),
        regulatory: or(notes.regulatory, `PEP: ${shownSource.pep} (Call Report AML / KYC)`),
        deviation: or(notes.deviation, 'No deviation cited'),
      },
    },
  };
}
