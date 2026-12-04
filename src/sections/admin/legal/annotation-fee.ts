import type { PaymentDetails } from 'src/auth/admin-context';

// Annotation Fee (docs/220-legal.md, 2026-12-03) — the cost of annotating the mortgage on the
// collateral's titles, prepared on the Legal page in parallel with the legal documents. Create
// Annotation: select the collateral (several, one collateral type at a time; a collateral already
// in an annotation can't be picked again) → Encode: the fixed fees are computed from the loan
// amount, the rest are typed in → Submit for Approval → Fee Approvals (Approve / Decline) →
// Pending Payment → Payment Verification (submit) → Payment Verification (verify) → Paid — the
// same flow as the CI and Appraisal fees. One fee per annotation.

/** The fees the legal team types in (the rest are computed). */
export const ANNOTATION_INPUTS = [
  { key: 'certifiedTrueCopy', label: 'Certified True Copy' },
  { key: 'taxMapping', label: 'Tax Mapping' },
  { key: 'representation', label: 'Representation' },
  { key: 'itEntryFee', label: 'IT Entry Fee' },
  { key: 'legalResearchFund', label: 'Legal Research Fund' },
  { key: 'judicialFormFees', label: 'Judicial Form & Entry Fees' },
  { key: 'cancellationFee', label: 'Cancellation Fee' },
  { key: 'transportation', label: 'Transportation' },
  { key: 'others', label: 'Others' },
] as const;
export type AnnotationInputKey = (typeof ANNOTATION_INPUTS)[number]['key'];

export type MortgageType = 'REM' | 'CM';
export const MORTGAGE_TYPE_OPTIONS: { value: MortgageType; label: string }[] = [
  { value: 'REM', label: 'REM — Real Estate Mortgage' },
  { value: 'CM', label: 'CM — Chattel Mortgage' },
];

export type AnnotationFeeStatus = 'not-submitted' | 'pending-approval' | 'approved' | 'declined';

/** An edit made while the fee was For Approval — what changed, for the approver (2026-12-03). */
export type AnnotationEdit = { at: string; changes: { label: string; from: string; to: string }[] };

export type AnnotationFeeDraft = {
  id: string;
  /** The Offered Collateral annotated — all of one type (Real Estate, Chattel or Machineries). */
  collateralIds: string[];
  collateralType: string;
  propertyOwner: string;
  /** The titles / reference numbers annotated (e.g. "TCT-057-2015030190, TCT-057-2015030191"). */
  propertyDescription: string;
  mortgageType: MortgageType;
  /** The loan amount the fixed fees are computed from (the approved amount, at encoding). */
  loanAmount: string;
  inputs: Record<AnnotationInputKey, string>;
  status: AnnotationFeeStatus;
  declineReason: string;
  submittedAt: string | null;
  approvedAt: string | null;
  payment: PaymentDetails;
  /**
   * Bumped on every save (2026-12-03). Fee Approvals approves / declines only the revision the
   * approver saw — an edit in between stops it (the conflict), so no one approves amounts they
   * did not see.
   */
  revision: number;
  /** The last edit made while For Approval (cleared when it is resubmitted after a decline). */
  lastEdit: AnnotationEdit | null;
};

const emptyPayment = (): PaymentDetails => ({
  paymentMethod: null,
  depositedTo: null,
  orNumber: '',
  orDate: '',
  attachmentFileName: null,
  attachmentFileUrl: null,
  remarks: '',
  submittedAt: null,
  submittedBy: null,
  paidAt: null,
});

const emptyInputs = () => Object.fromEntries(ANNOTATION_INPUTS.map(({ key }) => [key, ''])) as Record<AnnotationInputKey, string>;

export function createAnnotationFee(id = 'annotation-1'): AnnotationFeeDraft {
  return {
    id,
    collateralIds: [],
    collateralType: '',
    propertyOwner: '',
    propertyDescription: '',
    mortgageType: 'REM',
    loanAmount: '',
    inputs: emptyInputs(),
    status: 'not-submitted',
    declineReason: '',
    submittedAt: null,
    approvedAt: null,
    payment: emptyPayment(),
    revision: 1,
    lastEdit: null,
  };
}

export function hydrateAnnotationFee(value: Partial<AnnotationFeeDraft> | null | undefined, index = 0): AnnotationFeeDraft {
  const initial = createAnnotationFee(`annotation-${index + 1}`);
  if (!value || typeof value !== 'object') return initial;
  return {
    ...initial,
    ...value,
    collateralIds: Array.isArray(value.collateralIds) ? value.collateralIds : [],
    inputs: { ...initial.inputs, ...(value.inputs ?? {}) },
    payment: { ...initial.payment, ...(value.payment ?? {}) },
    revision: Number(value.revision) > 0 ? Number(value.revision) : 1,
    lastEdit: value.lastEdit && Array.isArray(value.lastEdit.changes) ? value.lastEdit : null,
  };
}

/** Every annotation on the application; an older single fee (before 2026-12-03) carries over. */
export function hydrateAnnotationFees(list: unknown, single: unknown): AnnotationFeeDraft[] {
  if (Array.isArray(list)) return list.map((item, index) => hydrateAnnotationFee(item as Partial<AnnotationFeeDraft>, index));
  const old = single as Partial<AnnotationFeeDraft> | null | undefined;
  return old && old.status && old.status !== 'not-submitted' ? [hydrateAnnotationFee(old)] : [];
}

/** The collateral already in an annotation (it can't be picked again). */
export const annotatedCollateralIds = (fees: AnnotationFeeDraft[]) => new Set(fees.flatMap((fee) => fee.collateralIds));

/** What still keeps the annotation fees from being done (2026-12-04) — Docs in Order waits for it:
 * every title of the Offered Collateral annotated and every annotation fee Paid. '' once done (or
 * when there is no collateral to annotate). */
export function annotationPending(fees: AnnotationFeeDraft[], collateralIds: string[]): string {
  if (!collateralIds.length) return '';
  const annotated = annotatedCollateralIds(fees);
  const free = collateralIds.filter((id) => !annotated.has(id)).length;
  const titles = (n: number) => `${n} ${n === 1 ? 'title' : 'titles'}`;
  if (free) return `${free} of ${titles(collateralIds.length)} not yet annotated`;
  const unpaid = fees.filter((fee) => fee.collateralIds.some((id) => collateralIds.includes(id)) && !(fee.status === 'approved' && fee.payment.paidAt)).length;
  return unpaid ? `${unpaid} annotation ${unpaid === 1 ? 'fee' : 'fees'} not yet paid` : '';
}

/** Sample fees typed in (Fill with Sample Data — the page's and the modal's, 2026-12-04). */
export const SAMPLE_ANNOTATION_INPUTS: Record<AnnotationInputKey, string> = {
  certifiedTrueCopy: '500',
  taxMapping: '300',
  representation: '1500',
  itEntryFee: '50',
  legalResearchFund: '60',
  judicialFormFees: '330',
  cancellationFee: '0',
  transportation: '800',
  others: '0',
};

/** Real Estate → REM; Chattel and Machineries → CM. */
export const mortgageTypeFor = (collateralType: string): MortgageType => (collateralType === 'Real Estate' ? 'REM' : 'CM');

export const newAnnotationId = () =>
  typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : `annotation-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

// The fixed fees, computed from the loan amount. SAMPLE RATES (prototype) — they reproduce the
// staging screen's figures and must be confirmed by Legal / Finance before use:
// - Notarial: 0.1% of the loan amount.
// - DST: ₱40 on the first ₱5,000 and ₱20 for each ₱5,000 after (pro-rated, as on staging).
// - Entry Fee: 0.468% of the loan amount (stand-in for the Registry of Deeds' fee schedule).
const round2 = (value: number) => Math.round(value * 100) / 100;
export const ANNOTATION_RATES_NOTE = 'Entry Fee, DST and Notarial use sample rates until Legal / Finance confirm them.';

export function computedFees(loanAmount: number) {
  const amount = Number.isFinite(loanAmount) && loanAmount > 0 ? loanAmount : 0;
  return {
    entryFee: round2(amount * 0.00468),
    dst: amount ? round2(40 + (Math.max(amount - 5000, 0) / 5000) * 20) : 0,
    notarial: round2(amount * 0.001),
  };
}

const num = (value: string) => {
  const parsed = Number(String(value).replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
};

/** Computed + typed fees. */
export function annotationTotal(draft: Pick<AnnotationFeeDraft, 'inputs' | 'loanAmount'>) {
  const fixed = computedFees(num(draft.loanAmount));
  const typed = ANNOTATION_INPUTS.reduce((sum, { key }) => sum + num(draft.inputs[key]), 0);
  return round2(fixed.entryFee + fixed.dst + fixed.notarial + typed);
}

/** Encodable while not yet submitted, or after a decline (fix and resubmit). */
export const canEncodeAnnotation = (draft: AnnotationFeeDraft) => draft.status === 'not-submitted' || draft.status === 'declined';

const pesoText = (value: number) => `₱${value.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** What an edit changed — the owner, the loan amount, each typed fee and the total (for the approver). */
export function annotationChanges(before: AnnotationFeeDraft, after: Pick<AnnotationFeeDraft, 'propertyOwner' | 'loanAmount' | 'inputs'>): AnnotationEdit['changes'] {
  const changes: AnnotationEdit['changes'] = [];
  if (before.propertyOwner.trim() !== after.propertyOwner.trim()) changes.push({ label: 'Property Owner', from: before.propertyOwner || '—', to: after.propertyOwner || '—' });
  if (num(before.loanAmount) !== num(after.loanAmount)) changes.push({ label: 'Loan Amount', from: pesoText(num(before.loanAmount)), to: pesoText(num(after.loanAmount)) });
  ANNOTATION_INPUTS.forEach(({ key, label }) => {
    if (num(before.inputs[key]) !== num(after.inputs[key])) changes.push({ label, from: pesoText(num(before.inputs[key])), to: pesoText(num(after.inputs[key])) });
  });
  const total = { from: annotationTotal(before), to: annotationTotal(after) };
  if (changes.length && total.from !== total.to) changes.push({ label: 'Total', from: pesoText(total.from), to: pesoText(total.to) });
  return changes;
}
