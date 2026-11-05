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
  const scoring = source.creditScoring?.computed ?? null;
  const loanAmount = peso(source.proposedAmount ?? source.requestedAmount);
  const pricing = scoring?.finalAssessment.riskBasedPricing;
  const interestRate = pricing != null ? `${pricing}% p.a.` : text(source.interestRate);
  const term = source.loanTermMonths ? `${source.loanTermMonths} months` : EMPTY;
  const appraised = source.creditScoring?.draft.criteria['appraised-collateral-value']?.value;
  const ltv = scoring?.actualLtv;
  const racException = scoring?.finalAssessment.policyRacException ?? '';
  const exception = racException && racException !== 'None' ? racException : '';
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
    mitigants: text(scoring?.finalAssessment.keyConditionsMitigants || source.keyCondition),
    // Financial Evaluation has no conditions field yet; the scorecard's key
    // conditions (else the Call Report's) stand in.
    creditConditions: text(scoring?.finalAssessment.keyConditionsMitigants || source.keyCondition),
    // Auto-display parts of IV: verified strengths, the cited deviation (if
    // applicable) and the basis for the classification.
    creditStrengths: text(strengths.join('; ')),
    policyDeviationReference: scoring ? exception || 'None' : EMPTY,
    // The mitigants column beside the IV policy rows ('' when not available).
    complianceNotes: {
      rac: scoring ? `Policy / RAC exception: ${racException || 'None'}${scoring.hardStop ? '; hard stop triggered' : ''}` : '',
      productPolicy: scoring
        ? `${scoring.finalAssessment.creditRecommendation.selected}${
            scoring.overlayCount ? ` — ${scoring.overlayCount} risk overlay${scoring.overlayCount > 1 ? 's' : ''}` : ''
          }`
        : '',
      regulatory: source.pep ? `PEP: ${source.pep} (Call Report AML / KYC)` : '',
      deviation: exception ? `Cited deviation: ${exception}` : scoring ? 'No deviation cited' : '',
    },
    authorityBasis: text(
      [
        scoring?.approvalLane,
        scoring && `Recommendation: ${scoring.finalAssessment.creditRecommendation.selected}`,
        source.dscr != null && `DSCR ${source.dscr.toFixed(2)}x`,
      ]
        .filter(Boolean)
        .join(' · ')
    ),
    classificationBasis: text(
      [
        source.riskDrivers.length > 0 && `Risk drivers: ${source.riskDrivers.join(', ')}`,
        scoring && `Residual risk ${scoring.finalAssessment.residualRisk.selected}`,
        scoring && `Recommendation: ${scoring.finalAssessment.creditRecommendation.selected}`,
        exception && `Policy exception: ${exception}`,
      ]
        .filter(Boolean)
        .join(' · ')
    ),
  };
}
