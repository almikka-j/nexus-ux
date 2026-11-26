import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../src/sections/admin/legal/${path}`, import.meta.url), 'utf8');

test('Generate modal: the template fields, three per row, Generate disabled until every required field is filled (Review Focus 4)', () => {
  const dialog = read('legal-generate-dialog.tsx');
  assert.match(dialog, /export function LegalGenerateDialog/);
  assert.match(dialog, /const missing = template\.fields\.some\(\(field\) => field\.required && !values\[field\.key\]\?\.trim\(\)\);/);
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
