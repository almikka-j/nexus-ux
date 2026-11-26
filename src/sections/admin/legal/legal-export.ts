import { renderTemplate, LEGAL_TEMPLATES } from './legal-templates';

import type { LegalDocument } from '../credit-approval/credit-approval-types';

// PDF / DOCX of a generated legal document (2026-11-26) — no new dependency: the PDF is the
// rendered document in a print window (Save as PDF), like the Application Profile's Download;
// the DOCX is the same HTML saved as a Word-readable file.

const page = (key: LegalDocument, fields: Record<string, string>) => {
  const { title } = LEGAL_TEMPLATES[key];
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
  body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.6; color: #111; margin: 48px; }
  h1 { font-size: 16pt; text-align: center; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 24px; }
  .signatures { display: flex; gap: 48px; margin-top: 64px; }
  .signatures div { flex: 1; border-top: 1px solid #111; padding-top: 4px; text-align: center; font-size: 10pt; }
  .footer { margin-top: 48px; font-size: 8pt; color: #888; text-align: center; }
  @page { margin: 20mm; }
</style></head><body>
<h1>${title}</h1>
${renderTemplate(key, fields)}
<div class="signatures"><div>Borrower / Signatory</div><div>For Prime Global Finance Corp.</div></div>
<div class="footer">Sample template — to be replaced by the legal team's template.</div>
</body></html>`;
};

/** Opens the document in a print window — the browser's Save as PDF. */
export function downloadLegalPdf(key: LegalDocument, fields: Record<string, string>) {
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(page(key, fields));
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
}

/** Saves the document as a Word-readable file (.doc). */
export function downloadLegalDocx(key: LegalDocument, fields: Record<string, string>) {
  const blob = new Blob(['﻿', page(key, fields)], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${LEGAL_TEMPLATES[key].title}.doc`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
