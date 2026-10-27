import { createBlankCreditScoringDraft } from './credit-scoring-config';

import type {
  CreditScoringCriterionEntry,
  CreditScoringCriterionId,
  CreditScoringDraft,
  CreditScoringFinalAssessment,
  CreditScoringProfile,
  CreditScoringReportSnapshot,
  CreditScoringRedFlagAnswer,
  CreditScoringOverlayAnswer,
} from './credit-scoring-types';

type PartialDraft = Partial<CreditScoringDraft> & {
  profile?: Partial<CreditScoringProfile>;
  profileOriginal?: Partial<CreditScoringProfile>;
  criteria?: Partial<Record<CreditScoringCriterionId, Partial<CreditScoringCriterionEntry>>>;
  finalAssessment?: Partial<CreditScoringFinalAssessment>;
};

export function createInitialCreditScoring(): CreditScoringDraft {
  return createBlankCreditScoringDraft();
}

export function hydrateCreditScoring(value: PartialDraft | null | undefined): CreditScoringDraft {
  const initial = createInitialCreditScoring();
  if (!value) return initial;

  const redFlagById = new Map((value.redFlags ?? []).map((item) => [item.id, item]));
  const overlayById = new Map((value.overlays ?? []).map((item) => [item.id, item]));
  const criteria = { ...initial.criteria };
  for (const id of Object.keys(criteria) as CreditScoringCriterionId[]) {
    criteria[id] = { ...criteria[id], ...(value.criteria?.[id] ?? {}) };
  }

  return {
    ...initial,
    ...value,
    profile: { ...initial.profile, ...(value.profile ?? {}) },
    profileOriginal: { ...initial.profileOriginal, ...(value.profileOriginal ?? {}) },
    redFlags: initial.redFlags.map((item) => ({ ...item, ...(redFlagById.get(item.id) ?? {}) })),
    criteria,
    overlays: initial.overlays.map((item) => ({ ...item, ...(overlayById.get(item.id) ?? {}) })),
    finalAssessment: {
      ...initial.finalAssessment,
      ...(value.finalAssessment ?? {}),
      residualRisk: {
        ...initial.finalAssessment.residualRisk,
        ...(value.finalAssessment?.residualRisk ?? {}),
      },
      finalClassification: {
        ...initial.finalAssessment.finalClassification,
        ...(value.finalAssessment?.finalClassification ?? {}),
      },
      creditRecommendation: {
        ...initial.finalAssessment.creditRecommendation,
        ...(value.finalAssessment?.creditRecommendation ?? {}),
      },
    },
  } as CreditScoringDraft;
}

function editable(draft: CreditScoringDraft) {
  return draft.approvalStatus === 'not-submitted';
}

export function patchCreditScoringProfile(
  draft: CreditScoringDraft,
  patch: Partial<CreditScoringProfile>
): CreditScoringDraft {
  return editable(draft) ? { ...draft, profile: { ...draft.profile, ...patch } } : draft;
}

export function patchCreditScoringCriterion(
  draft: CreditScoringDraft,
  id: CreditScoringCriterionId,
  patch: Partial<CreditScoringCriterionEntry>
): CreditScoringDraft {
  return editable(draft)
    ? { ...draft, criteria: { ...draft.criteria, [id]: { ...draft.criteria[id], ...patch } } }
    : draft;
}

export function patchCreditScoringRedFlag(
  draft: CreditScoringDraft,
  id: string,
  patch: Partial<Omit<CreditScoringRedFlagAnswer, 'id'>>
): CreditScoringDraft {
  return editable(draft)
    ? { ...draft, redFlags: draft.redFlags.map((item) => item.id === id ? { ...item, ...patch } : item) }
    : draft;
}

export function patchCreditScoringOverlay(
  draft: CreditScoringDraft,
  id: string,
  patch: Partial<Omit<CreditScoringOverlayAnswer, 'id'>>
): CreditScoringDraft {
  return editable(draft)
    ? { ...draft, overlays: draft.overlays.map((item) => item.id === id ? { ...item, ...patch } : item) }
    : draft;
}

export function patchCreditScoringFinalAssessment(
  draft: CreditScoringDraft,
  patch: Partial<CreditScoringFinalAssessment>
): CreditScoringDraft {
  return editable(draft) ? { ...draft, finalAssessment: { ...draft.finalAssessment, ...patch } } : draft;
}

export function submitCreditScoringDraft(
  draft: CreditScoringDraft,
  snapshot: CreditScoringReportSnapshot
): CreditScoringDraft {
  if (!editable(draft)) return draft;
  const detached = JSON.parse(JSON.stringify(snapshot)) as CreditScoringReportSnapshot;
  return {
    ...draft,
    approvalStatus: 'pending-approval',
    submittedAt: snapshot.submittedAt,
    submittedSnapshot: detached,
  };
}
