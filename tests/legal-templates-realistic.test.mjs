import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync(new URL('../src/sections/admin/legal/legal-templates.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
}).outputText;
const t = await import(`data:text/javascript,${encodeURIComponent(source)}`);
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

test('amount in words, as the documents state it', () => {
  assert.equal(t.amountInWords(150000), 'ONE HUNDRED FIFTY THOUSAND AND 00/100');
  assert.equal(t.amountInWords(6364949.13), 'SIX MILLION THREE HUNDRED SIXTY-FOUR THOUSAND NINE HUNDRED FORTY-NINE AND 13/100');
  assert.equal(t.amountInWords(1001.5), 'ONE THOUSAND ONE AND 50/100');
});

test('worked-out figures: amortization (diminishing balance), interest, net proceeds', () => {
  const d = t.derivedFields({ amount: '500000', rate: '18', term: '24', charges: '12500' });
  assert.equal(d.amortization, '24,962.05');
  assert.equal(d.total_payments, '599,089.22');
  assert.equal(d.interest_total, '99,089.22');
  assert.equal(d.net_proceeds, '487,500.00');
  assert.deepEqual(t.derivedFields({ amount: '' }), {});
});

test('the instruments read like real ones — parties, WITNESSETH, signatures, witnesses, acknowledgment / jurat', () => {
  const fields = { borrower: 'Maria Santos', spouse: 'Jose Santos', amount: '500000', rate: '18', term: '24', date: '2026-12-03', address: '12 Rizal St., Makati', tct: 'TCT-2024-00981', location: 'Makati City', chattel: 'Toyota Hilux 2022', assigned: 'Receivables', surety: 'Jose Santos', charges: '12500', corporation: 'Santos Trading Corp.', signatory: 'Maria Santos', collateral: 'Real Estate — TCT-2024-00981' };
  const pn = text(t.renderTemplate('promissory-note', fields));
  assert.match(pn, /PESOS: FIVE HUNDRED THOUSAND AND 00\/100 \(PHP 500,000\.00\)/);
  assert.match(pn, /24 equal monthly installments of PHP 24,962\.05/);
  assert.match(pn, /SIGNED IN THE PRESENCE OF/);
  assert.match(pn, /ACKNOWLEDGMENT/);
  assert.match(pn, /Doc\. No\./);
  const rem = text(t.renderTemplate('real-estate-mortgage', fields));
  for (const part of ['KNOW ALL MEN BY THESE PRESENTS', 'WITNESSETH', 'Transfer Certificate of Title No. TCT-2024-00981', 'Act No. 3135', 'WITH MY MARITAL CONSENT']) assert.ok(rem.includes(part), part);
  assert.match(text(t.renderTemplate('chattel-mortgage', fields)), /AFFIDAVIT OF GOOD FAITH/);
  assert.match(text(t.renderTemplate('continuing-suretyship', fields)), /jointly and severally \(solidarily\)/);
  assert.match(text(t.renderTemplate('board-resolution', fields)), /SUBSCRIBED AND SWORN/);
  const ds = text(t.renderTemplate('disclosure-statement', fields));
  assert.match(ds, /Truth in Lending Act, R\.A\. No\. 3765/);
  assert.match(ds, /Net Proceeds of the Loan \(1 less 2\.b\) PHP 487,500\.00/);
  const letter = t.renderTemplate('approval-letter', fields);
  assert.equal(t.DOCUMENT_TEMPLATES['approval-letter'].letter, true);
  // PGFC's own letter (2026-12-04): the terms table and the conditions for all loan facilities.
  for (const part of ['Congratulations! Your application for loan facility with PRIME GLOBAL FINANCE CORPORATION (PGFC) has been approved.', 'Principal repayment', 'LEGAL DOCUMENTS WILL PROVIDE.', 'CONDITIONS FOR ALL LOAN FACILITIES', 'You have 60 days upon receipt of this letter', 'CONFORME'])
    assert.ok(text(letter).includes(part), part);
  // Values are escaped; blanks read as lines to fill.
  assert.match(t.renderTemplate('promissory-note', { ...fields, borrower: '<b>x</b>' }), /&lt;b&gt;x&lt;\/b&gt;/);
  assert.match(t.renderTemplate('promissory-note', { ...fields, spouse: '' }), /__________/);
});

test('preview and PDF / DOCX: no generic signature lines (each document has its own); a letter has no centred title', () => {
  const preview = readFileSync(new URL('../src/sections/admin/legal/legal-preview-dialog.tsx', import.meta.url), 'utf8');
  const exporter = readFileSync(new URL('../src/sections/admin/legal/legal-export.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(preview, /'Borrower \/ Signatory'/);
  assert.doesNotMatch(exporter, /class="signatures"/);
  // An uploaded template (2026-12-04) carries its own title too.
  assert.match(preview, /\{!template\.letter && !template\.source && \(/);
  assert.match(exporter, /\$\{letter \|\| source \? '' : `<h1>\$\{title\}<\/h1>`\}/);
});
