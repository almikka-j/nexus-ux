import { escapeHtml } from '../legal/legal-templates';

// The Approval Letter's fields (docs/218-reviews-and-approval.md, 2026-12-04) — PGFC's own letter
// (NEXUS Approval Letter), auto-populated, never typed: the Account Name / Address and the Facility,
// Amount (Final Recommended Amount), Term and legal documents from the Credit Approval; the
// Security — each TCT with its registered owner, location and lot area — from the Appraisal
// Reports (else the Offered Collateral). The officer downloads it to read to the client on the call.

export type LetterSecurity = { tct: string; owner: string; location: string; lotArea: string };

export type ApprovalLetterSource = {
  date: Date;
  accountName: string;
  address: string;
  facility: string;
  amount: string;
  term: string;
  securities: LetterSecurity[];
  legalDocuments: string[];
};

export const clean = (value: string | undefined | null) => {
  const text = (value ?? '').trim();
  return text === '—' ? '' : text;
};

/** "• TCT No. … / • Registered owner: … / • Location: … / • Lot Area: …" per title, as in the template. */
export function securityHtml(securities: LetterSecurity[]): string {
  return securities
    .map(
      (item) =>
        `&bull; TCT No. ${escapeHtml(item.tct)}<div style="padding-left:12px;">&bull; Registered owner: ${escapeHtml(item.owner)}<br/>&bull; Location: ${escapeHtml(item.location)}<br/>&bull; Lot Area: ${escapeHtml(item.lotArea)}</div>`
    )
    .join('<div style="height:6px;"></div>');
}

/** The fields Legal may edit (Legal View, 2026-12-10); everything else stays auto-populated. */
export const LETTER_EDITABLE_FIELDS = [
  { key: 'borrower', label: 'Account Name / Business Name' },
  { key: 'address', label: 'Address / Business Address' },
  { key: 'legal_documents', label: 'Terms and Conditions' },
] as const;

export type LetterEditableKey = (typeof LETTER_EDITABLE_FIELDS)[number]['key'];

/** Legal's edits only — the editable keys stored on the letter (anything else ignored). */
export function letterEdits(stored: Record<string, string> | undefined): Partial<Record<LetterEditableKey, string>> {
  return Object.fromEntries(
    LETTER_EDITABLE_FIELDS.filter(({ key }) => typeof stored?.[key] === 'string').map(({ key }) => [key, stored![key]])
  );
}

export function approvalLetterFields(source: ApprovalLetterSource): Record<string, string> {
  return {
    date: source.date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    borrower: clean(source.accountName),
    address: clean(source.address),
    facility: clean(source.facility),
    amount: clean(source.amount),
    term: clean(source.term),
    security: securityHtml(source.securities),
    legal_documents: source.legalDocuments.join(', '),
  };
}
