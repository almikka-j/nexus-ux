import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const plain = (value) => JSON.parse(JSON.stringify(value));
const cache = new Map();
// credit-approval-options imports call-report-types.tsx (MUI / JSX) for two option lists it
// re-exports — stubbed here, as tests/credit-approval-view.test.mjs stubs its own imports.
const STUBS = { '../call-report/call-report-types': { LOAN_PURPOSE_OPTIONS: [], PROPOSAL_COMPUTATION_TYPE_OPTIONS: [] } };
function loadTsModule(path) {
  const absolute = resolve(path);
  if (cache.has(absolute)) return cache.get(absolute);
  const { outputText } = ts.transpileModule(readFileSync(absolute, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const exports = {};
  cache.set(absolute, exports);
  runInNewContext(outputText, {
    exports,
    module: { exports },
    require(specifier) {
      if (STUBS[specifier]) return STUBS[specifier];
      const base = resolve(dirname(absolute), specifier);
      const target = [base, `${base}.ts`].find(existsSync);
      assert.ok(target, `Cannot resolve ${specifier} from ${absolute}`);
      return loadTsModule(target);
    },
  });
  return exports;
}

const root = fileURLToPath(new URL('../src/sections/admin/legal/', import.meta.url));
const state = loadTsModule(resolve(root, 'legal-state.ts'));
const templates = loadTsModule(resolve(root, 'legal-templates.ts'));
const sample = loadTsModule(resolve(root, 'sample-legal.ts'));
const options = loadTsModule(fileURLToPath(new URL('../src/sections/admin/credit-approval/credit-approval-options.ts', import.meta.url)));

const ctx = { borrower: 'Maria Santos', address: '12 Rizal St, Makati', amount: '500000', term: '24', rate: '18', collateral: 'Real Estate', tct: 'TCT-2024-00981', spouse: 'Jose Santos', date: '2026-11-26' };

test('legalRows: only the requested documents, in the options order, each starting Requested', () => {
  const rows = state.legalRows(state.createInitialLegal(), ['spousal-consent', 'promissory-note']);
  assert.deepEqual(plain(rows.map((row) => [row.key, row.status])), [['promissory-note', 'requested'], ['spousal-consent', 'requested']]);
});

test('legalRows: a stored draft is kept; a document no longer requested drops out (Review Focus 1)', () => {
  const draft = state.createInitialLegal();
  draft.documents['promissory-note'] = { ...state.legalRows(draft, ['promissory-note'])[0], status: 'generated', generatedAt: 'x' };
  draft.documents['chattel-mortgage'] = { ...state.legalRows(draft, ['chattel-mortgage'])[0], status: 'generated' };
  const rows = state.legalRows(draft, ['promissory-note', 'disclosure-statement']);
  assert.deepEqual(plain(rows.map((row) => [row.key, row.status])), [['promissory-note', 'generated'], ['disclosure-statement', 'requested']]);
});

test('canDecide: Docs in Order needs every document Signed; the others need remarks; nothing requested → no Docs in Order (Review Focus 2)', () => {
  const draft = state.createInitialLegal();
  const rows = state.legalRows(draft, ['promissory-note', 'spousal-consent']);
  assert.equal(state.canDecide('docs-in-order', rows, 'ok'), false);
  const signed = rows.map((row) => ({ ...row, status: 'signed' }));
  assert.equal(state.canDecide('docs-in-order', signed, ''), true);
  assert.equal(state.canDecide('incomplete', rows, ''), false);
  assert.equal(state.canDecide('incomplete', rows, 'Missing title'), true);
  assert.equal(state.canDecide('for-deviation', rows, 'x'), true);
  assert.equal(state.canDecide('docs-in-order', [], 'x'), false);
  assert.equal(state.canDecide('', signed, 'x'), false);
  assert.equal(state.allGenerated(rows), false);
  assert.equal(state.allGenerated(rows.map((row) => ({ ...row, status: 'generated' }))), true);
  assert.equal(state.allGenerated([]), false);
  assert.equal(state.allSigned(signed), true);
  // Docs in Order also waits for the annotation fees (2026-12-04).
  assert.equal(state.canDecide('docs-in-order', signed, '', '7 of 9 titles not yet annotated'), false);
  assert.equal(state.canDecide('incomplete', rows, 'x', '7 of 9 titles not yet annotated'), true);
});

test('hydrateLegal: missing state → a fresh draft; unknown keys dropped (Review Focus 5)', () => {
  assert.deepEqual(plain(state.hydrateLegal(undefined)), plain(state.createInitialLegal()));
  const hydrated = state.hydrateLegal({ remarks: 'r', bogus: 1, documents: null });
  assert.equal(hydrated.remarks, 'r');
  assert.equal('bogus' in hydrated, false);
  assert.deepEqual(plain(hydrated.documents), {});
});

test('templates: one per legal document; prefill + render leave no placeholder; values are escaped', () => {
  for (const { value } of options.LEGAL_DOCUMENT_OPTIONS) {
    const template = templates.LEGAL_TEMPLATES[value];
    assert.ok(template && template.title && template.fields.length && template.body, value);
    const html = templates.renderTemplate(value, templates.prefillFields(value, ctx));
    assert.doesNotMatch(html, /\{\{/, value);
  }
  const html = templates.renderTemplate('promissory-note', { ...templates.prefillFields('promissory-note', ctx), borrower: '<b>x</b>' });
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
});

test('sample: in progress — every requested document generated but the last (still Requested), none signed; no decision (2026-12-03)', () => {
  const draft = sample.buildSampleLegal(['promissory-note', 'disclosure-statement', 'real-estate-mortgage'], ctx, 'Ramon Cruz');
  const rows = state.legalRows(draft, ['promissory-note', 'disclosure-statement', 'real-estate-mortgage']);
  assert.deepEqual(plain(rows.map((row) => row.status)), ['generated', 'generated', 'requested']);
  assert.ok(rows.slice(0, 2).every((row) => row.generatedAt && Object.keys(row.fields).length && !row.signedFileData));
  assert.equal(draft.decision, '');
  assert.equal(state.allGenerated(rows), false);
  assert.equal(state.canDecide('docs-in-order', rows, ''), false);
  assert.ok(draft.sampleData);
});

test('templates: a money field reads with separators and centavos', () => {
  const html = templates.renderTemplate('promissory-note', { ...templates.prefillFields('promissory-note', ctx), amount: '150000' });
  assert.match(html, /PHP 150,000\.00/);
});
