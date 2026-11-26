import { LEGAL_DOCUMENT_OPTIONS } from '../credit-approval/credit-approval-options';

import type { LegalDocument } from '../credit-approval/credit-approval-types';
import type { LegalDraft, LegalDocDraft, LegalDecision, LegalDocStatus } from './legal-types';

// Pure helpers for review.legal (AdminContext) — docs/220-legal.md.

export function createInitialLegal(): LegalDraft {
  return { documents: {}, decision: '', remarks: '', decidedAt: null, decidedBy: null, sampleData: false };
}

export function hydrateLegal(value: Partial<LegalDraft> | null | undefined): LegalDraft {
  const initial = createInitialLegal();
  const stored = Object.fromEntries(Object.entries(value ?? {}).filter(([key]) => key in initial)) as Partial<LegalDraft>;
  const documents = stored.documents && typeof stored.documents === 'object' ? stored.documents : {};
  return { ...initial, ...stored, documents };
}

export function createLegalDoc(key: LegalDocument): LegalDocDraft {
  return { key, status: 'requested', fields: {}, generatedAt: null, signedFileName: null, signedFileData: null, signedAt: null, updatedAt: null };
}

/** One row per document the Credit Approval requests, in the options' order; a fresh Requested draft when none is stored. */
export function legalRows(draft: LegalDraft, requested: LegalDocument[]): LegalDocDraft[] {
  return LEGAL_DOCUMENT_OPTIONS.filter((option) => requested.includes(option.value)).map(
    ({ value }) => draft.documents[value] ?? createLegalDoc(value)
  );
}

export const allGenerated = (rows: LegalDocDraft[]) => rows.length > 0 && rows.every((row) => row.status !== 'requested');
export const allSigned = (rows: LegalDocDraft[]) => rows.length > 0 && rows.every((row) => row.status === 'signed');

/** Docs in Order needs every document Signed; For Deviation / Incomplete need remarks. */
export function canDecide(decision: LegalDecision, rows: LegalDocDraft[], remarks: string): boolean {
  if (decision === 'docs-in-order') return allSigned(rows);
  if (decision === 'for-deviation' || decision === 'incomplete') return !!remarks.trim();
  return false;
}

export const LEGAL_DOC_STATUS_COPY: Record<LegalDocStatus, { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' }> = {
  requested: { label: 'Requested', tone: 'neutral' },
  generated: { label: 'Generated', tone: 'info' },
  'for-signing': { label: 'For Signing', tone: 'warning' },
  signed: { label: 'Signed', tone: 'success' },
};

export const LEGAL_DECISION_OPTIONS: { value: Exclude<LegalDecision, ''>; label: string }[] = [
  { value: 'docs-in-order', label: 'Docs in Order' },
  { value: 'for-deviation', label: 'For Deviation' },
  { value: 'incomplete', label: 'Incomplete' },
];

export const legalDocLabel = (key: LegalDocument) => LEGAL_DOCUMENT_OPTIONS.find((option) => option.value === key)?.label ?? key;
