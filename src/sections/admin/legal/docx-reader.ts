// Reads an uploaded .docx template (Legal Document Management, 2026-12-04) with mammoth, in the
// browser: its HTML (what the document is generated from) and its plain text (what the
// placeholders are read from — Word can split a placeholder across formatting runs in the HTML,
// never in the text).

/** Takes out what a document's HTML must never run: scripts, event handlers, javascript: links. */
export function sanitizeTemplateHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/href="\s*javascript:[^"]*"/gi, 'href="#"');
}

export async function readDocx(file: File): Promise<{ html: string; text: string }> {
  const mammoth = (await import('mammoth')).default;
  const arrayBuffer = await file.arrayBuffer();
  const [html, text] = await Promise.all([mammoth.convertToHtml({ arrayBuffer }), mammoth.extractRawText({ arrayBuffer })]);
  return { html: sanitizeTemplateHtml(html.value), text: text.value };
}
