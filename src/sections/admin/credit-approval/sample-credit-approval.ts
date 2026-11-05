import type { CreditApprovalDraft } from './credit-approval-types';

// Officer inputs for a quick demo. Sample data never submits or decides a
// report (the context only fills an unlocked one).
export function buildSampleCreditApproval(prev: CreditApprovalDraft): CreditApprovalDraft {
  return {
    ...prev,
    dosri: 'no',
    loanCycle: 'new',
    creditStrengths: 'Stable business operations for 8 years; verified bank deposits support declared income; clean bureau and CMAP results.',
    racCompliance: 'compliant',
    productPolicyCompliance: 'compliant',
    regulatoryCompliance: 'compliant',
    policyDeviationReference: '',
    riskClassification: 'standard',
    classificationBasis: 'Score and DSCR within product thresholds; no hard stops or material overlays.',
    creditConditions: 'Submit post-dated checks covering the full term before release.',
    legalDocuments: 'Promissory Note, Disclosure Statement, Real Estate Mortgage, Board/Spousal Consent (if applicable).',
    otherPreReleaseConditions: 'Annotation of the mortgage on the title; fire insurance endorsed to PGFC.',
    aoJustification: 'Repayment capacity is supported by verified cash flow and the collateral comfortably covers the exposure. Recommend approval as proposed.',
    approvalAuthority: 'crecom',
  };
}
