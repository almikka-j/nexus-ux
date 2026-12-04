import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../src/sections/admin/legal/${path}`, import.meta.url), 'utf8');

test('Generate modal: the template fields, three per row, Generate disabled until every required field is filled (Review Focus 4)', () => {
  const dialog = read('legal-generate-dialog.tsx');
  assert.match(dialog, /export function LegalGenerateDialog/);
  // An image field counts as filled once it has a picture (uploaded templates, 2026-12-04).
  assert.match(dialog, /const missing = template\.fields\.some\(\(field\) => field\.required && !filled\(field\)\);/);
  assert.match(dialog, /disabled=\{missing\}/);
  assert.match(dialog, /md: 'repeat\(3, minmax\(0, 1fr\)\)'/);
});

test('Export: PDF by printing the rendered document, DOCX as a Word-readable file — no new dependency', () => {
  const exporter = read('legal-export.ts');
  assert.match(exporter, /export function downloadLegalPdf/);
  assert.match(exporter, /export function downloadLegalDocx/);
  assert.match(exporter, /\.print\(\)/);
  assert.match(exporter, /application\/msword/);
  assert.match(exporter, /renderTemplate\(key, fields\)/);
  const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
  assert.doesNotMatch(pkg, /"docx"|"jspdf"|"pdf-lib"/);
});

test('the Legal page: one page of cards — Report List, Documents, Presented IDs, Legal Documents, Legal Decision', () => {
  const sections = read('legal-sections.tsx');
  const view = read('legal-view.tsx');
  for (const title of ['Report List', 'Documents', 'Presented IDs', 'Legal Decision'])
    assert.ok(sections.includes(`title="${title}"`), title);
  // Legal Documents is the table's default title (the same table makes the Approval Letter, 2026-12-03).
  assert.match(sections, /title = 'Legal Documents',/);
  assert.match(view, /<AdminSectionNav items=\{LEGAL_SECTIONS\} \/>/);
  assert.match(view, /legalRows\(review\.legal, review\.creditApproval\.legalDocuments\)/);
  assert.match(view, /useRegisterPageActions/);
  assert.match(sections, /collectStepDocuments\(application, review\)|documents: StepDocument\[\]/);
  assert.match(sections, /<PresentationPresenterDialog/);
  assert.match(sections, /<AdminImagePreviewDialog/);
});

test('Legal Documents: actions by status, For Document Signing once all are generated, an empty state', () => {
  const sections = read('legal-sections.tsx');
  assert.match(sections, /row\.status === 'requested'[\s\S]*Generate/);
  // Regenerate only while Generated (Review Focus 3).
  assert.match(sections, /row\.status === 'generated' && \(/);
  assert.match(sections, /row\.status === 'for-signing' && \(/);
  assert.match(sections, /Upload Signed/);
  assert.match(sections, /row\.status === 'signed' && \(/);
  assert.match(sections, /disabled=\{!allGenerated\(rows\) \|\| !rows\.some\(\(row\) => row\.status === 'generated'\)\}/);
  assert.match(sections, /No legal documents were requested in the Credit Approval/);
});

test('Legal Decision: Docs in Order / For Deviation / Incomplete; Save only when it can be decided', () => {
  const sections = read('legal-sections.tsx');
  // The standard decision card (docs/225 G10, 2026-12-02): buttons, a reason dialog for the other two.
  assert.doesNotMatch(sections, /AdminSegmentedControl/);
  assert.match(sections, /primary=\{\{ label: 'Docs in Order', onClick: \(\) => onSave\('docs-in-order', ''\), disabled: !canDecide\('docs-in-order', rows, '', annotationPending\) \}\}/);
  assert.match(sections, /label: 'For Deviation'[\s\S]{0,140}onClick: \(\) => setAsking\('for-deviation'\)/);
  assert.match(sections, /label: 'Incomplete'[\s\S]{0,80}onClick: \(\) => setAsking\('incomplete'\)/);
  assert.match(sections, /disabled=\{!asking \|\| !canDecide\(asking, rows, reason\)\}/);
});

test('the Legal page always has Legal Documents: no picks in the Credit Approval → its sample picks (on open and on Fill with Sample Data)', () => {
  const view = read('legal-view.tsx');
  const context = readFileSync(new URL('../src/auth/admin-context.tsx', import.meta.url), 'utf8');
  const caSample = readFileSync(new URL('../src/sections/admin/credit-approval/sample-credit-approval.ts', import.meta.url), 'utf8');
  assert.match(caSample, /export const SAMPLE_LEGAL_DOCUMENTS: LegalDocument\[\] = \[\s*'real-estate-mortgage',\s*'chattel-mortgage',\s*'spousal-consent',\s*'continuing-suretyship',\s*\];/);
  assert.match(view, /if \(signUpData && !review\.creditApproval\.legalDocuments\.length\) setCreditApproval\(\{ legalDocuments: SAMPLE_LEGAL_DOCUMENTS \}\);/);
  assert.match(context, /const requested = \[\.\.\.SAMPLE_LEGAL_DOCUMENTS\];/);
  assert.doesNotMatch(caSample, /SAMPLE_LEGAL_DOCUMENTS[^;]*'promissory-note'/);
});

test('Documents on the Legal page: displayed as the Application Profile does (the shared browser, no Delete)', () => {
  const sections = read('legal-sections.tsx');
  assert.match(sections, /<StepDocumentsBrowser documents=\{documents\} \/>/);
});

test('Legal Documents: View on every row opens the document itself (template + fields), Signed carries a stamp', () => {
  const sections = read('legal-sections.tsx');
  const preview = read('legal-preview-dialog.tsx');
  assert.match(sections, /onClick=\{\(\) => setViewing\(row\)\}/);
  assert.match(sections, /<LegalPreviewDialog/);
  assert.match(preview, /renderTemplate\(doc\.key, fields\)/);
  assert.match(preview, /const signed = doc\.status === 'signed';/);
});
