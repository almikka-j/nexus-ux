import { LEGAL_DOCUMENT_OPTIONS } from '../credit-approval/credit-approval-options';

import type { LegalDocument } from '../credit-approval/credit-approval-types';
import { DOCUMENT_TEMPLATES } from './legal-templates';
import { hydrateAnnotationFees } from './annotation-fee';

import type { LegalDraft, LegalDocDraft, LegalDecision, LegalDocStatus, GeneratedDocKey } from './legal-types';

// Pure helpers for review.legal (AdminContext) — docs/220-legal.md.

export function createInitialLegal(): LegalDraft {
  return { documents: {}, annotationFees: [], decision: '', remarks: '', decidedAt: null, decidedBy: null, sampleData: false };
}

export function hydrateLegal(value: Partial<LegalDraft> | null | undefined): LegalDraft {
  const initial = createInitialLegal();
  const stored = Object.fromEntries(Object.entries(value ?? {}).filter(([key]) => key in initial)) as Partial<LegalDraft>;
  const documents = stored.documents && typeof stored.documents === 'object' ? stored.documents : {};
  // The single annotationFee of 2026-12-03 (morning) carries over into the list.
  const old = (value as { annotationFee?: unknown } | null | undefined)?.annotationFee;
  return { ...initial, ...stored, documents, annotationFees: hydrateAnnotationFees(stored.annotationFees, old) };
}

export function createLegalDoc(key: GeneratedDocKey): LegalDocDraft {
  return { key, status: 'requested', fields: {}, generatedAt: null, signedFileName: null, signedFileData: null, signedAt: null, updatedAt: null };
}

/** One row per document the Credit Approval requests, in the options' order; a fresh Requested draft when none is stored. */
export function legalRows(draft: LegalDraft, requested: LegalDocument[]): LegalDocDraft[] {
  return LEGAL_DOCUMENT_OPTIONS.filter((option) => requested.includes(option.value)).map(
    ({ value }) => draft.documents[value] ?? createLegalDoc(value)
  );
}

// The shared generator's steps (2026-12-03) — the Legal page and the Approval Letter (Reviews and
// Approval) both use these, so a change to the process applies to both. Each returns the document
// unchanged when the step does not apply.

/** Generate (or regenerate while Generated; not once it is out for signing). */
export function generateDoc(doc: LegalDocDraft, fields: Record<string, string>, now: string): LegalDocDraft {
  if (doc.status !== 'requested' && doc.status !== 'generated') return doc;
  return { ...doc, status: 'generated', fields, generatedAt: now, updatedAt: now };
}

/** For Document Signing — a Generated document goes out for signing. */
export function sendDocForSigning(doc: LegalDocDraft, now: string): LegalDocDraft {
  return doc.status === 'generated' ? { ...doc, status: 'for-signing', updatedAt: now } : doc;
}

/** Upload Signed — only while For Signing. */
export function uploadSignedDoc(doc: LegalDocDraft, fileName: string, fileData: string, now: string): LegalDocDraft {
  if (doc.status !== 'for-signing') return doc;
  return { ...doc, status: 'signed', signedFileName: fileName, signedFileData: fileData, signedAt: now, updatedAt: now };
}

export const allGenerated = (rows: LegalDocDraft[]) => rows.length > 0 && rows.every((row) => row.status !== 'requested');
export const allSigned = (rows: LegalDocDraft[]) => rows.length > 0 && rows.every((row) => row.status === 'signed');

/** Docs in Order needs every document Signed and the annotation fees done (2026-12-04 — every title
 * annotated, every fee Paid: `annotationPending` is ''); For Deviation / Incomplete need remarks. */
export function canDecide(decision: LegalDecision, rows: LegalDocDraft[], remarks: string, annotationPendingReason = ''): boolean {
  if (decision === 'docs-in-order') return allSigned(rows) && !annotationPendingReason;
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

export const legalDocLabel = (key: GeneratedDocKey) => LEGAL_DOCUMENT_OPTIONS.find((option) => option.value === key)?.label ?? DOCUMENT_TEMPLATES[key]?.title ?? key;
