import { templateFor, renderTemplate } from './legal-templates';

import type { GeneratedDocKey } from './legal-types';

// PDF / DOCX of a generated legal document (2026-11-26) — no new dependency: the PDF is the
// rendered document in a print window (Save as PDF), like the Application Profile's Download;
// the DOCX is the same HTML saved as a Word-readable file.

// The print window and the Word file have no page address: the letterhead's /logo/… needs the site's.
const absoluteImages = (html: string) => (typeof window === 'undefined' ? html : html.replace(/src="\//g, `src="${window.location.origin}/`));

// The Approval Letter is PGFC's own template (2026-12-04) — no "sample template" footer; nor an
// uploaded template (Legal Document Management), which also carries its own title.
const page = (key: GeneratedDocKey, fields: Record<string, string>) => {
  const { title, letter, source } = templateFor(key, fields);
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
  body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.6; color: #111; margin: 48px; }
  h1 { font-size: 16pt; text-align: center; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 24px; }
  .footer { margin-top: 48px; font-size: 8pt; color: #888; text-align: center; }
  @page { margin: 20mm; }
  ${letter ? 'body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; line-height: 1.4; }' : ''}
</style></head><body>
${letter || source ? '' : `<h1>${title}</h1>`}
${absoluteImages(renderTemplate(key, fields))}
${key === 'approval-letter' || source ? '' : `<div class="footer">Sample template for legal review — to be replaced by the legal team's template.</div>`}
</body></html>`;
};

/** Opens the document in a print window — the browser's Save as PDF. */
export function downloadLegalPdf(key: GeneratedDocKey, fields: Record<string, string>) {
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(page(key, fields));
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
}

/** Saves the document as a Word-readable file (.doc). */
export function downloadLegalDocx(key: GeneratedDocKey, fields: Record<string, string>) {
  const blob = new Blob(['﻿', page(key, fields)], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${templateFor(key, fields).title}.doc`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
