import type { CreditApprovalDraft } from './credit-approval-types';

// Officer inputs for a quick demo. Sample data never submits or decides a
// report (the context only fills an unlocked one).
export function buildSampleCreditApproval(prev: CreditApprovalDraft): CreditApprovalDraft {
  return {
    ...prev,
    dosri: 'no',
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
