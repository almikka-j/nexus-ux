import type { CreditApprovalReport, CreditApprovalSource, CreditApprovalStepKey } from './credit-approval-types';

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

export function buildCreditApprovalReport(source: CreditApprovalSource): CreditApprovalReport {
  const { scoring } = source;
  const loanAmount = peso(source.proposedAmount ?? source.requestedAmount);
  const pricing = scoring?.riskBasedPricing;
  const interestRate = pricing != null ? `${pricing}% p.a.` : text(source.interestRate);
  const term = source.loanTermMonths ? `${source.loanTermMonths} months` : EMPTY;
  const ltv = scoring?.ltv;
  const residualRisk = scoring?.residualRisk ?? '';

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
        result: peso(scoring?.appraisedValue),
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
        result: text(residualRisk),
        policy: 'Low / Moderate / Elevated / High (Credit Scoring)',
      },
    ],
    recommendation: { loanAmount, interestRate, term },
    risks: source.riskDrivers.length ? source.riskDrivers.join(', ') : EMPTY,
    mitigants: text(scoring?.mitigants || source.keyCondition),
    negativeFindings: [
      ...ASSESSMENT_ROWS.filter((row) => source.steps[row.key].status === 'declined').map(
        (row) => `${row.source.replace(/^\d+\.\s*/, '')}: ${text(source.steps[row.key].summary)}`
      ),
      ...(source.dscr != null && source.dscr < 1 ? [`DSCR ${source.dscr.toFixed(2)}x is below 1.00x`] : []),
      ...(/delay/i.test(source.paymentHistory) ? [`Payment history: ${source.paymentHistory}`] : []),
      ...(['Elevated', 'High'].includes(residualRisk) ? [`Overall credit risk: ${residualRisk}`] : []),
      ...(source.pep === 'Yes' ? ['Politically exposed person (PEP)'] : []),
    ],
  };
}
