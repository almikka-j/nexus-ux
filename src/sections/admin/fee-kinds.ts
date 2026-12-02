import type { SemanticTone } from 'src/components/admin-ui';

// The fees that go through Fee Approvals → Payment Verification (2026-12-03: the Annotation Fee
// joined the CI and Appraisal fees) — one place for their names and type-pill tones.

export type FeeKind = 'ci-fee' | 'appraisal-fee' | 'annotation-fee';

export const FEE_KINDS: { value: FeeKind; label: string; noun: string; tone: SemanticTone }[] = [
  { value: 'ci-fee', label: 'Credit Investigation Fee', noun: 'Credit Investigation fee', tone: 'info' },
  { value: 'appraisal-fee', label: 'Appraisal Fee', noun: 'Appraisal fee', tone: 'warning' },
  { value: 'annotation-fee', label: 'Annotation Fee', noun: 'Annotation fee', tone: 'success' },
];

const find = (kind: FeeKind) => FEE_KINDS.find((item) => item.value === kind) ?? FEE_KINDS[0];
export const feeTypeLabel = (kind: FeeKind) => find(kind).label;
export const feeNoun = (kind: FeeKind) => find(kind).noun;
export const feeTypeTone = (kind: FeeKind) => find(kind).tone;
