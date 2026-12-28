import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const plain = (value) => JSON.parse(JSON.stringify(value));

function load() {
  const source = readFileSync(new URL('../src/sections/admin/call-report/call-report-comakers.ts', import.meta.url), 'utf8');
  const exports = {};
  let n = 0;
  const crypto = { randomUUID: () => `id-${(n += 1)}` };
  // The universal co-maker module (2026-12-28) it builds on.
  const comaker = {};
  const comakerSource = readFileSync(new URL('../src/sections/admin/comakers/comaker.ts', import.meta.url), 'utf8');
  runInNewContext(ts.transpileModule(comakerSource, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: comaker, crypto });
  runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
    exports,
    crypto,
    require: () => comaker,
  });
  return exports;
}

test('a new co-maker is blank with its own id', () => {
  const { createComaker } = load();
  const comaker = plain(createComaker());
  assert.equal(comaker.id, 'id-1');
  assert.deepEqual(Object.values({ ...comaker, id: '' }).filter(Boolean), []);
});

test('every named co-maker feeds CI, keeping the monthly income CI already has', () => {
  const { toCiComakers } = load();
  const list = [
    { id: 'a', completeName: 'Ana Cruz', relationshipToBorrower: 'Sister', completeAddress: 'Makati', contactNumber: '0917', occupationEmployerName: 'ABC' },
    { id: 'b', completeName: '  ', relationshipToBorrower: '', completeAddress: '', contactNumber: '', occupationEmployerName: '' },
    { id: 'c', completeName: 'Ben Cruz', relationshipToBorrower: 'Brother', completeAddress: 'Pasig', contactNumber: '0918', occupationEmployerName: 'XYZ' },
  ];
  const ci = plain(toCiComakers(list, [{ id: 'a', monthlyIncome: '30000' }]));
  assert.deepEqual(ci.map((entry) => [entry.id, entry.name, entry.monthlyIncome]), [['a', 'Ana Cruz', '30000'], ['c', 'Ben Cruz', '']]);
  assert.deepEqual([ci[1].relationshipToBorrower, ci[1].address, ci[1].contactNumber, ci[1].occupation], ['Brother', 'Pasig', '0918', 'XYZ']);
});

test('older call reports with one co-maker become a one-entry list', () => {
  const { hydrateComakers } = load();
  // Stored co-makers gain the universal fields (2026-12-28); a whole name goes into First Name.
  const [stored] = plain(hydrateComakers({ comakerChanges: [{ id: 'x', completeName: 'A' }] }));
  assert.deepEqual([stored.id, stored.completeName, stored.firstName, stored.monthlyIncome], ['x', 'A', 'A', '']);
  const legacy = plain(hydrateComakers({ comakerChange: { completeName: 'Ana Cruz', contactNumber: '0917' } }));
  assert.equal(legacy.length, 1);
  assert.deepEqual([legacy[0].completeName, legacy[0].contactNumber, typeof legacy[0].id], ['Ana Cruz', '0917', 'string']);
  assert.deepEqual(plain(hydrateComakers({ comakerChange: { completeName: '' } })), []);
  assert.deepEqual(plain(hydrateComakers(undefined)), []);
});

test('the Co-maker/Guarantee row lists every co-maker with Remove, plus Add Co-maker', () => {
  const card = readFileSync(new URL('../src/sections/admin/call-report/application-validation-card.tsx', import.meta.url), 'utf8');
  assert.match(card, /callReport\.comakerChanges\.map\(\(comaker, index\) =>[\s\S]*<AdminEntryCard[\s\S]*label=\{`Co-maker \$\{index \+ 1\}`\}[\s\S]*onRemove=\{\(\) => removeCallReportComaker\(comaker\.id\)\}/);
  assert.match(card, /<AdminAddEntryButton label="Add Co-maker" onClick=\{addCallReportComaker\} \/>/);
  assert.match(card, /<ComakerFields value=\{comaker\} onChange=\{\(fields\) => updateCallReportComaker\(comaker\.id, fields\)\} \/>/);
  const report = readFileSync(new URL('../src/sections/admin/call-report/call-report-result-modal.tsx', import.meta.url), 'utf8');
  assert.match(report, /callReport\.comakerChanges[\s\S]*'CO-MAKERS\/GUARANTORS'/);
});
