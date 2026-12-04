import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

// Legal Document Management (2026-12-04, docs/220-legal.md): the placeholders an uploaded .docx
// may use, and the generator rendering an uploaded template.

const cache = new Map();
// The store imports React (useSyncExternalStore) and reads localStorage — stubbed.
const STUBS = { react: { useSyncExternalStore: () => [] } };
const storage = new Map();
const window = { localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) } };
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
    window,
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
const ph = loadTsModule(resolve(root, 'template-placeholders.ts'));
const templates = loadTsModule(resolve(root, 'legal-templates.ts'));
const plain = (value) => JSON.parse(JSON.stringify(value));
const eq = (actual, expected) => assert.deepEqual(plain(actual), expected);
const byName = (found) => Object.fromEntries(found.map((item) => [item.name, item.category]));

test('system fields are only the listed names — a dotted name not in the list is unknown, with the closest match', () => {
  const found = ph.parsePlaceholders('No. ${application.no} for ${borrower.name}; ${aplication.no}; ${foo.bar}');
  eq(byName(found), { 'application.no': 'system', 'borrower.name': 'system', 'aplication.no': 'unknown', 'foo.bar': 'unknown' });
  assert.equal(found.find((item) => item.name === 'aplication.no').suggestion, 'application.no');
  assert.equal(found.find((item) => item.name === 'foo.bar').suggestion, undefined);
});

test('typed, list and automatic forms — on typed and on system fields', () => {
  const found = ph.parsePlaceholders(
    '${spouse_name} ${loan_amount} ${loan_amount_words} ${loan.amount_words} ${date.today_month_year} ${collateral.list} ${mortgagee_signatory} ${mortgagee_signatory_position} ${title_screenshot:15cm:10cm}'
  );
  eq(byName(found), {
    spouse_name: 'typed',
    loan_amount: 'typed',
    loan_amount_words: 'automatic',
    'loan.amount_words': 'automatic',
    'date.today_month_year': 'automatic',
    'collateral.list': 'list',
    mortgagee_signatory: 'typed',
    mortgagee_signatory_position: 'automatic',
    title_screenshot: 'typed',
  });
  // A suffix on a system field of the wrong kind is flagged.
  assert.equal(byName(ph.parsePlaceholders('${borrower.name_words}'))['borrower.name_words'], 'unknown');
  // Each placeholder once, in order.
  eq(ph.parsePlaceholders('${a} ${b} ${a}').map((item) => item.name), ['a', 'b']);
});

test('wrongly written placeholders are flagged: spaces, empty, the old {{name}}, a missing }', () => {
  const found = ph.parsePlaceholders('${spouse name} ${} {{borrower}} ${unclosed and more text');
  eq(found.map((item) => item.category), ['invalid', 'invalid', 'invalid', 'invalid']);
  assert.match(found.find((item) => item.raw === '{{borrower}}').message, /Old format/);
  assert.match(found.find((item) => item.raw.startsWith('${unclosed')).message, /closing \}/);
});

test('typed fields start from their names; the set-up of fields still in the template is kept', () => {
  const found = ph.parsePlaceholders('${spouse_name} ${loan_amount} ${release_date} ${title_photo} ${witness_signatory}');
  const fields = ph.typedFieldsFor(found);
  eq(fields.map((field) => [field.name, field.type, field.label]), [
    ['spouse_name', 'text', 'Spouse Name'],
    ['loan_amount', 'amount', 'Loan Amount'],
    ['release_date', 'date', 'Release Date'],
    ['title_photo', 'image', 'Title Photo'],
    ['witness_signatory', 'signatory', 'Witness Signatory'],
  ]);
  const kept = ph.typedFieldsFor(ph.parsePlaceholders('${spouse_name}'), [{ ...fields[0], label: 'Name of Spouse' }]);
  assert.equal(kept[0].label, 'Name of Spouse');
});

test('templateProblems: unknown / invalid placeholders, missing labels, an automatic form on the wrong type', () => {
  const found = ph.parsePlaceholders('${aplication.no} ${x y} ${fee} ${fee_day}');
  const fields = ph.typedFieldsFor(found);
  const problems = ph.templateProblems(found, fields);
  assert.ok(problems.some((p) => /1 unknown system field/.test(p)));
  assert.ok(problems.some((p) => /1 placeholder written wrong/.test(p)));
  assert.ok(problems.some((p) => /fee_day/.test(p)));
  eq(ph.templateProblems(ph.parsePlaceholders('${application.no}'), []), []);
});

test('Word runs splitting a placeholder are joined back', () => {
  assert.equal(ph.joinSplitPlaceholders('<p>$<strong>{spouse</strong>_name}</p>'), '<p>${spouse_name}</p>');
});

test('an uploaded template renders: system fields prefilled, automatic forms, signatory position, images, pinned version', () => {
  const managed = {
    id: 'tpl-1',
    docKey: 'promissory-note',
    title: 'Promissory Note',
    status: 'active',
    createdAt: '',
    updatedAt: '',
    versions: [],
  };
  const text = 'App ${application.no}. PHP ${loan.amount} (${loan.amount_words}). Fee ${fee} ${fee_words}. Signed ${release_date_words} by ${lender_signatory}, ${lender_signatory_position}. ${title_scan:10cm}';
  const version = {
    version: 1,
    fileName: 'pn.docx',
    fileSize: 1,
    uploadedAt: '',
    uploadedBy: '',
    html: `<p>${text}</p>`,
    text,
    remarks: '',
    fields: ph.typedFieldsFor(ph.parsePlaceholders(text)).map((field) => (field.name === 'lender_signatory' ? { ...field, defaultValue: 'Juan Dela Cruz' } : field)),
  };
  managed.versions.push(version);
  const template = ph.toLegalTemplate(managed, version);
  assert.equal(template.source, 'tpl-1@1');
  eq(plain(template.fields.map((field) => field.key)), ['application.no', 'loan.amount', 'fee', 'release_date', 'lender_signatory', 'title_scan']);

  templates.setManagedTemplates({ 'promissory-note': template }, { 'tpl-1@1': template });
  const ctx = { borrower: 'Maria Santos', address: '', amount: '500000', term: '24', rate: '18', collateral: '', tct: '', spouse: '', date: '2026-12-04', applicationNo: 'LN-1' };
  const prefilled = templates.prefillFields('promissory-note', ctx);
  assert.equal(prefilled.__template, 'tpl-1@1');
  assert.equal(prefilled.lender_signatory, 'Juan Dela Cruz');
  const pixel = 'data:image/png;base64,iVBORw0KGgo=';
  const html = templates.renderTemplate('promissory-note', { ...prefilled, fee: '1250', release_date: '2026-11-30', title_scan: JSON.stringify([pixel, 'javascript:alert(1)']) });
  assert.match(html, /App LN-1\. PHP 500,000\.00 \(FIVE HUNDRED THOUSAND AND 00\/100\)/);
  assert.match(html, /Fee 1,250\.00 ONE THOUSAND TWO HUNDRED FIFTY AND 00\/100/);
  assert.match(html, /Signed 30th day of November 2026 by Juan Dela Cruz, President\./);
  assert.equal((html.match(/<img /g) ?? []).length, 1);
  assert.match(html, /width:10cm/);
  assert.doesNotMatch(html, /javascript/);

  // Documents made before (no pin, or the sample's) keep the sample.
  assert.equal(templates.templateFor('promissory-note', { borrower: 'x' }).source, undefined);
  assert.equal(templates.templateFor('promissory-note', { __template: 'sample' }).source, undefined);
  // An archived version still renders what was generated from it.
  templates.setManagedTemplates({}, { 'tpl-1@1': template });
  assert.equal(templates.templateFor('promissory-note', { __template: 'tpl-1@1' }).source, 'tpl-1@1');
  assert.equal(templates.templateFor('promissory-note').source, undefined);
});

test('date forms and numbers in words', () => {
  eq(plain(templates.dateForms('2026-11-30')), { day: '30th', month_year: 'November 2026', words: '30th day of November 2026' });
  assert.equal(templates.dateForms('2026-12-01').day, '1st');
  assert.equal(templates.dateForms('2026-12-12').day, '12th');
  assert.equal(templates.numberInWords(24), 'TWENTY-FOUR');
});

test('Save as Draft / Publish: a draft is not used; publishing makes it the version the Legal step uses; a new draft keeps the published one in use', () => {
  const store = loadTsModule(resolve(root, 'legal-template-store.ts'));
  const text = 'Borrower ${borrower.name} ${witness_name}';
  const content = { fileName: 'rem.docx', fileSize: 10, html: `<p>${text}</p>`, text, fields: ph.typedFieldsFor(ph.parsePlaceholders(text)), remarks: '', uploadedBy: 'Legal' };
  const key = 'real-estate-mortgage';

  const first = store.saveTemplate({ docKey: key, title: 'Real Estate Mortgage' }, content, 'draft');
  assert.equal(first.ok, true);
  assert.equal(templates.templateFor(key).source, undefined, 'a draft alone leaves the sample in use');

  const stored = () => JSON.parse(storage.get('lms-legal-templates-v1')).find((item) => item.docKey === key);
  const id = stored().id;
  assert.equal(store.saveTemplate({ id }, { ...content, remarks: 'still working' }, 'draft').version, 1, 'a draft is updated in place');
  assert.equal(stored().versions.length, 1);

  assert.equal(store.saveTemplate({ id }, content, 'published').version, 1);
  assert.equal(templates.templateFor(key).source, `${id}@1`);

  assert.equal(store.saveTemplate({ id }, { ...content, remarks: 'v2 wording' }, 'draft').version, 2);
  assert.equal(templates.templateFor(key).source, `${id}@1`, 'the published version stays in use while v2 is a draft');
  assert.equal(store.draftOf(stored()).version, 2);

  store.saveTemplate({ id }, { ...content, remarks: 'v2 wording' }, 'published');
  assert.equal(templates.templateFor(key).source, `${id}@2`);
  assert.equal(stored().versions.length, 2);
  assert.equal(store.draftOf(stored()), null);
});

test('the table Publish / Unpublish: unpublishing falls back to the previous published version (else the sample) and keeps it pinned', () => {
  const store = loadTsModule(resolve(root, 'legal-template-store.ts'));
  const text = 'Consent of ${borrower.spouse}';
  const content = { fileName: 'sc.docx', fileSize: 10, html: `<p>${text}</p>`, text, fields: [], remarks: 'r', uploadedBy: 'Legal' };
  const key = 'spousal-consent';
  store.saveTemplate({ docKey: key, title: 'Spousal Consent' }, content, 'published');
  const stored = () => JSON.parse(storage.get('lms-legal-templates-v1')).find((item) => item.docKey === key && item.status === 'active');
  const id = stored().id;
  store.saveTemplate({ id }, content, 'draft');
  assert.equal(templates.templateFor(key).source, `${id}@1`);
  store.setVersionStatus(id, 2, 'published');
  assert.equal(templates.templateFor(key).source, `${id}@2`);
  store.setVersionStatus(id, 2, 'unpublished');
  assert.equal(templates.templateFor(key).source, `${id}@1`, 'back to v1');
  assert.equal(templates.templateFor(key, { __template: `${id}@2` }).source, `${id}@2`, 'generated from v2 keeps v2');
  store.setVersionStatus(id, 1, 'unpublished');
  assert.equal(templates.templateFor(key).source, undefined, 'nothing published — the sample');
  // Editing after an unpublish starts a new draft (v3); the unpublished v2 is never changed.
  assert.equal(store.saveTemplate({ id }, content, 'draft').version, 3);
});

test('Fill with Sample Data: a template for all eight documents, every status shows; only the Secretary’s Certificate draft has something to fix', () => {
  const samples = loadTsModule(resolve(root, 'sample-legal-templates.ts')).buildSampleTemplates(Date.parse('2026-12-04T00:00:00Z'));
  assert.equal(samples.length, 8);
  const last = (template) => template.versions.at(-1);
  const statuses = new Set(samples.map((template) => last(template).status));
  eq([...statuses].sort(), ['draft', 'published', 'unpublished']);
  // Draft over a published version, and draft / unpublished with nothing published.
  const byKey = Object.fromEntries(samples.map((template) => [template.docKey, template]));
  eq(byKey['real-estate-mortgage'].versions.map((v) => v.status), ['published', 'draft']);
  eq(byKey['deed-of-assignment'].versions.map((v) => v.status), ['published', 'unpublished']);
  eq(byKey['chattel-mortgage'].versions.map((v) => v.status), ['draft']);
  eq(byKey['continuing-suretyship'].versions.map((v) => v.status), ['unpublished']);
  samples.forEach((template) => {
    const version = last(template);
    const problems = ph.templateProblems(ph.parsePlaceholders(version.text), version.fields);
    if (template.docKey === 'board-resolution') assert.ok(problems.some((p) => /unknown system field/.test(p)));
    else eq(problems, []);
    assert.ok(version.remarks && version.fileName && version.uploadedBy, 'nothing blank');
  });

  const store = loadTsModule(resolve(root, 'legal-template-store.ts'));
  store.fillSampleTemplates();
  const stored = JSON.parse(storage.get('lms-legal-templates-v1'));
  // The user's own active templates (from the tests above) are kept; samples fill the rest.
  assert.ok(stored.some((template) => !template.sample));
  store.clearSampleTemplates();
  assert.ok(JSON.parse(storage.get('lms-legal-templates-v1')).every((template) => !template.sample));
});
