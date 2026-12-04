import type {
  CreditApprovalDraft,
  CreditApprovalStatus,
  CreditApprovalDecision,
  CreditApprovalSnapshot,
} from './credit-approval-types';

export function createInitialCreditApproval(): CreditApprovalDraft {
  return {
    dosri: '',
    pep: '',
    loanCycle: '',
    racCompliance: '',
    productPolicyCompliance: '',
    regulatoryCompliance: '',
    riskClassification: '',
    legalDocuments: [],
    otherLegalDocuments: [],
    facilityEdits: {},
    otherPreReleaseConditions: '',
    collateralIds: [],
    collateralDescription: '',
    aoJustification: '',
    approvalAuthority: [],
    sampleData: false,
    recommendedDecision: '',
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
  const initial = createInitialCreditApproval();
  // Parts that are now auto-populated (Credit Conditions, Credit Strengths,
  // …) are dropped from old storage.
  const stored = Object.fromEntries(Object.entries(value ?? {}).filter(([key]) => key in initial));
  const draft = { ...initial, ...stored } as CreditApprovalDraft;
  return {
    ...draft,
    // Loan Cycle and Legal Documents used to be free text; only the
    // dropdown's / checklist's values carry over.
    loanCycle: LOAN_CYCLES.includes(draft.loanCycle) ? draft.loanCycle : '',
    legalDocuments: Array.isArray(draft.legalDocuments) ? draft.legalDocuments : [],
    otherLegalDocuments: Array.isArray(draft.otherLegalDocuments) ? draft.otherLegalDocuments.filter((name) => typeof name === 'string' && name.trim()) : [],
    collateralIds: Array.isArray(draft.collateralIds) ? draft.collateralIds : [],
    // Required Approval Authority was one committee; now several can be picked (2026-12-03).
    approvalAuthority: Array.isArray(draft.approvalAuthority)
      ? draft.approvalAuthority
      : typeof draft.approvalAuthority === 'string' && draft.approvalAuthority
        ? [draft.approvalAuthority]
        : [],
    facilityEdits:
      draft.facilityEdits && typeof draft.facilityEdits === 'object' && !Array.isArray(draft.facilityEdits)
        ? draft.facilityEdits
        : {},
  };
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
