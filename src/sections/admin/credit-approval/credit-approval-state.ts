import type {
  CreditApprovalDraft,
  CreditApprovalStatus,
  CreditApprovalDecision,
  CreditApprovalSnapshot,
} from './credit-approval-types';

export function createInitialCreditApproval(): CreditApprovalDraft {
  return {
    otherPreReleaseConditions: '',
    aoJustification: '',
    decision: '',
    decisionRemarks: '',
    decidedAt: null,
    decidedBy: null,
    submittedAt: null,
    submittedSnapshot: null,
  };
}

export function hydrateCreditApproval(value: Partial<CreditApprovalDraft> | null | undefined): CreditApprovalDraft {
  const initial = createInitialCreditApproval();
  const stored = value ?? {};
  // A submission saved before the report became fully auto-populated has no
  // auto values to show, so it starts over as not submitted.
  if (stored.submittedSnapshot && !stored.submittedSnapshot.report?.approvalAuthority) {
    return {
      ...initial,
      otherPreReleaseConditions: stored.otherPreReleaseConditions ?? '',
      aoJustification: stored.aoJustification ?? '',
    };
  }
  return {
    ...initial,
    ...Object.fromEntries(Object.entries(stored).filter(([key]) => key in initial)),
  } as CreditApprovalDraft;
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
