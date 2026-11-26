import type { LegalDocument } from '../credit-approval/credit-approval-types';

// Legal (Application → Legal, after Presentation) — docs/220-legal.md and
// docs/superpowers/specs/2026-11-26-legal-design.md. The legal team prepares the legal
// documents the Credit Approval asked for: generate each from a template, send them out for
// signing, upload the signed copies, then decide.

/** Requested → Generated → For Signing → Signed. */
export type LegalDocStatus = 'requested' | 'generated' | 'for-signing' | 'signed';

export type LegalDocDraft = {
  key: LegalDocument;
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
  /** By document — only the ones the Credit Approval requests are shown (legalRows). */
  documents: Partial<Record<LegalDocument, LegalDocDraft>>;
  decision: LegalDecision;
  remarks: string;
  decidedAt: string | null;
  decidedBy: string | null;
  sampleData: boolean;
};
