import type { AnnotationFeeDraft } from './annotation-fee';
import type { LegalDocument } from '../credit-approval/credit-approval-types';

// Legal (Application → Legal, after Presentation) — docs/220-legal.md and
// docs/superpowers/specs/2026-11-26-legal-design.md. The legal team prepares the legal
// documents the Credit Approval asked for: generate each from a template, send them out for
// signing, upload the signed copies, then decide.

/** A document the shared generator makes (2026-12-03): the Credit Approval's legal documents, and
 * the Approval Letter on Reviews and Approval — the same templates, Generate, signing and export. */
export type GeneratedDocKey = LegalDocument | 'approval-letter';

/** Requested → Generated → For Signing → Signed. */
export type LegalDocStatus = 'requested' | 'generated' | 'for-signing' | 'signed';

export type LegalDocDraft = {
  key: GeneratedDocKey;
  status: LegalDocStatus;
  /** The template's fields as filled in the Generate modal. */
  fields: Record<string, string>;
  generatedAt: string | null;
  signedFileName: string | null;
  /** Data URL (or the sample PDF's path). */
  signedFileData: string | null;
  signedAt: string | null;
  updatedAt: string | null;
};

export type LegalDecision = '' | 'docs-in-order' | 'for-deviation' | 'incomplete';

export type LegalDraft = {
  /** The Annotation Fees (2026-12-03) — one per annotation (collateral of one type), prepared
   * beside the legal documents and paid like the other fees. */
  annotationFees: AnnotationFeeDraft[];
  /** By document — only the ones the Credit Approval requests are shown (legalRows). */
  documents: Partial<Record<LegalDocument, LegalDocDraft>>;
  decision: LegalDecision;
  remarks: string;
  decidedAt: string | null;
  decidedBy: string | null;
  sampleData: boolean;
};
