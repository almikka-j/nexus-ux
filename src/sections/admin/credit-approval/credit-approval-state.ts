import type { CreditApprovalDecision, CreditApprovalDraft } from './credit-approval-types';

export function createInitialCreditApproval(): CreditApprovalDraft {
  return {
    dosri: '',
    loanCycle: '',
    creditStrengths: '',
    racCompliance: '',
    productPolicyCompliance: '',
    regulatoryCompliance: '',
    policyDeviationReference: '',
    riskClassification: '',
    classificationBasis: '',
    creditConditions: '',
    legalDocuments: '',
    otherPreReleaseConditions: '',
    aoJustification: '',
    approvalAuthority: '',
    decision: '',
    decisionRemarks: '',
    decidedAt: null,
    decidedBy: null,
  };
}

export function hydrateCreditApproval(value: Partial<CreditApprovalDraft> | null | undefined): CreditApprovalDraft {
  return { ...createInitialCreditApproval(), ...(value ?? {}) };
}

export function isCreditApprovalLocked(draft: CreditApprovalDraft) {
  return draft.decision !== '';
}

/** Only Approved may be saved without remarks. Invalid input returns the draft unchanged. */
export function decideCreditApprovalDraft(
  draft: CreditApprovalDraft,
  decision: CreditApprovalDecision,
  remarks: string,
  decidedBy: string,
  decidedAt: string
): CreditApprovalDraft {
  const trimmed = remarks.trim();
  if (!decision || (decision !== 'approved' && !trimmed)) return draft;
  return { ...draft, decision, decisionRemarks: trimmed, decidedBy, decidedAt };
}

export function reopenCreditApprovalDraft(draft: CreditApprovalDraft): CreditApprovalDraft {
  return { ...draft, decision: '', decisionRemarks: '', decidedAt: null, decidedBy: null };
}
