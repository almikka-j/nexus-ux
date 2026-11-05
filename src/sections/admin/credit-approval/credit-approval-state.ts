import type {
  CreditApprovalDraft,
  CreditApprovalStatus,
  CreditApprovalDecision,
  CreditApprovalSnapshot,
} from './credit-approval-types';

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
    submittedAt: null,
    submittedSnapshot: null,
  };
}

const LOAN_CYCLES = ['new', 'renewal', 'restructured'];

export function hydrateCreditApproval(value: Partial<CreditApprovalDraft> | null | undefined): CreditApprovalDraft {
  const draft = { ...createInitialCreditApproval(), ...(value ?? {}) };
  // Loan Cycle used to be free text ("1", "2"); only the dropdown's values carry over.
  return LOAN_CYCLES.includes(draft.loanCycle) ? draft : { ...draft, loanCycle: '' };
}

export function creditApprovalStatus(draft: CreditApprovalDraft): CreditApprovalStatus {
  if (draft.decision) return draft.decision;
  return draft.submittedAt ? 'for-review' : 'not-submitted';
}

/** Locked while For Review or approved; Returned / Declined reopen for revision. */
export function isCreditApprovalLocked(draft: CreditApprovalDraft) {
  const status = creditApprovalStatus(draft);
  return status !== 'not-submitted' && status !== 'returned' && status !== 'declined';
}

/** Submit (or resubmit) for review; clears any earlier decision. */
export function submitCreditApprovalDraft(
  draft: CreditApprovalDraft,
  snapshot: CreditApprovalSnapshot,
  submittedAt: string
): CreditApprovalDraft {
  if (isCreditApprovalLocked(draft)) return draft;
  return {
    ...draft,
    submittedAt,
    submittedSnapshot: snapshot,
    decision: '',
    decisionRemarks: '',
    decidedAt: null,
    decidedBy: null,
  };
}

/** Only a report For Review can be decided; only Approved may skip remarks. */
export function decideCreditApprovalDraft(
  draft: CreditApprovalDraft,
  decision: CreditApprovalDecision,
  remarks: string,
  decidedBy: string,
  decidedAt: string
): CreditApprovalDraft {
  const trimmed = remarks.trim();
  if (creditApprovalStatus(draft) !== 'for-review') return draft;
  if (!decision || (decision !== 'approved' && !trimmed)) return draft;
  return { ...draft, decision, decisionRemarks: trimmed, decidedBy, decidedAt };
}
