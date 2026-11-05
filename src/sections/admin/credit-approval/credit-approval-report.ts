import type {
  CreditApprovalReport,
  CreditApprovalSource,
  CreditApprovalStepKey,
  CreditApprovalAutoValue,
} from './credit-approval-types';

const EMPTY = '—';

const ASSESSMENT_ROWS: { key: CreditApprovalStepKey; source: string; covers: string }[] = [
  { key: 'initialChecking', source: '1. Initial Checking', covers: 'Report status, key findings and summary' },
  { key: 'callReport', source: '2. Call Report Validation', covers: 'Identity, loan purpose, repayment source, AML/KYC' },
  {
    key: 'creditInvestigation',
    source: '3. Credit Investigation',
    covers: 'Character, verification of source of income, payment history and adverse findings',
  },
  {
    key: 'appraisal',
    source: '4. Appraisal Reports',
    covers: 'Collateral value, ownership, LTV, title, saleability or quick-sale value',
  },
  { key: 'financialEvaluation', source: '5. Financial Evaluation', covers: 'Verified cash flow, obligations, repayment capacity' },
  { key: 'creditScoring', source: '6. Credit Scoring', covers: 'Score, risk grade, principal risk drivers' },
];

function peso(value: number | null | undefined) {
  return value == null ? EMPTY : `₱${value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const text = (value: string | null | undefined) => (value && value.trim() ? value : EMPTY);

const auto = (value: string | null | undefined): CreditApprovalAutoValue => ({ value: text(value) });
// Default shown until the system has a source for it (red asterisk).
const notInSystem = (value: string): CreditApprovalAutoValue => ({ value, notInSystem: true });

const RISK_CLASSIFICATION = {
  Acceptable: 'Standard Risk',
  'Acceptable with Conditions': 'Elevated Risk',
  'High-Risk Endorsable': 'High Risk – Endorsable',
  Unacceptable: 'Unacceptable Risk',
} as const;

const RAC_COMPLIANCE = {
  '': EMPTY,
  None: 'Compliant',
  'Administrative / Curable': 'Pending Verification',
  'Bounded RAC Exception': 'Deviation',
  'Material Policy Deviation': 'Deviation',
} as const;

export function buildCreditApprovalReport(source: CreditApprovalSource): CreditApprovalReport {
  const scoring = source.creditScoring?.computed ?? null;
  const loanAmount = peso(source.proposedAmount ?? source.requestedAmount);
  const pricing = scoring?.finalAssessment.riskBasedPricing;
  const interestRate = pricing != null ? `${pricing}% p.a.` : text(source.interestRate);
  const term = source.loanTermMonths ? `${source.loanTermMonths} months` : EMPTY;
  const appraised = source.creditScoring?.draft.criteria['appraised-collateral-value']?.value;
  const ltv = scoring?.actualLtv;
  const racException = scoring?.finalAssessment.policyRacException ?? '';
  const conditions = scoring?.finalAssessment.keyConditionsMitigants || source.keyCondition;
  const hasCollateral = typeof appraised === 'number' || source.steps.appraisal.status !== 'not-started';

  const strengths = [
    source.steps.initialChecking.summary.includes('Bureau: Clean') && 'Clean credit bureau findings',
    source.steps.creditInvestigation.status === 'complete' && 'Credit investigation completed',
    source.dscr != null && source.dscr >= 1 && `DSCR of ${source.dscr.toFixed(2)}x covers debt service`,
    source.steps.appraisal.status === 'complete' && typeof appraised === 'number' && `Collateral appraised at ${peso(appraised)}`,
    scoring && `Credit score ${scoring.totalScore.toFixed(2)} (${scoring.preliminaryGrade})`,
  ].filter(Boolean);

  return {
    facilitySummary: [
      ['Loan Purpose', text(source.loanPurpose)],
      ['Loan Type', text(source.loanType)],
      ['Final Recommended Amount', loanAmount],
      ['Interest Rate', interestRate],
      ['Loan Term', term],
      ['Mode of Payments', 'Post Dated Check'],
    ],
    assessment: ASSESSMENT_ROWS.map((row) => ({
      ...row,
      status: source.steps[row.key].status,
      summary: text(source.steps[row.key].summary),
    })),
    indicators: [
      {
        label: 'DSCR',
        result: source.dscr == null ? EMPTY : `${source.dscr.toFixed(2)}x`,
        policy: 'Cash flow available for debt service vs. combined monthly debt service (Regular accounts)',
      },
      {
        label: 'Appraised Collateral Value',
        result: typeof appraised === 'number' ? peso(appraised) : EMPTY,
        policy: 'Collateral value basis and security coverage (Appraisal Reports)',
      },
      {
        label: 'Total Secured Exposure / LTV',
        result: scoring
          ? `${peso(scoring.aggregateExposure)}${ltv == null ? '' : ` · LTV ${ltv.toFixed(2)}%`}`
          : EMPTY,
        policy: 'Exposure amount and LTV, including existing PGFC loans',
      },
      {
        label: 'Payment History',
        result: text(source.paymentHistory),
        policy: 'External and internal payment history, including existing PGFC loans',
      },
      {
        label: 'Overall Credit Risk',
        result: text(scoring?.finalAssessment.residualRisk.selected),
        policy: 'Low / Moderate / Elevated / High (Credit Scoring)',
      },
    ],
    recommendation: { loanAmount, interestRate, term },
    risks: source.riskDrivers.length ? source.riskDrivers.join(', ') : EMPTY,
    mitigants: text(conditions),
    dosri: notInSystem('No'),
    loanCycle: notInSystem('1'),
    creditStrengths: auto(strengths.join('; ')),
    racCompliance: auto(RAC_COMPLIANCE[racException]),
    productPolicyCompliance: notInSystem(
      scoring ? (scoring.hardStop ? 'Deviation' : RAC_COMPLIANCE[racException]) : 'Pending Verification'
    ),
    regulatoryCompliance: auto(
      source.pep === 'No' && source.steps.callReport.status === 'complete'
        ? 'Compliant'
        : source.pep || source.steps.callReport.status !== 'not-started'
        ? 'Pending Verification'
        : ''
    ),
    policyDeviationReference: auto(scoring ? (racException && racException !== 'None' ? racException : 'None') : ''),
    riskClassification: auto(scoring && RISK_CLASSIFICATION[scoring.finalAssessment.finalClassification.selected]),
    classificationBasis: auto(
      [
        source.riskDrivers.length > 0 && `Risk drivers: ${source.riskDrivers.join(', ')}`,
        scoring && `Residual risk ${scoring.finalAssessment.residualRisk.selected}`,
        scoring && `Recommendation: ${scoring.finalAssessment.creditRecommendation.selected}`,
        racException && racException !== 'None' && `Policy exception: ${racException}`,
      ]
        .filter(Boolean)
        .join(' · ')
    ),
    creditConditions: auto(conditions),
    legalDocuments: notInSystem(
      ['Promissory Note', 'Disclosure Statement', hasCollateral && 'Real Estate Mortgage'].filter(Boolean).join(', ')
    ),
    productStandards: notInSystem('Pending from Credit Policy'),
    approvalAuthority: scoring ? notInSystem(scoring.approvalLane) : notInSystem('Pending approval matrix'),
  };
}
