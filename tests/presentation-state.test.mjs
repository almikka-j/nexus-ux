import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const plain = (value) => JSON.parse(JSON.stringify(value));
const cache = new Map();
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
      const base = resolve(dirname(absolute), specifier);
      const target = [base, `${base}.ts`].find(existsSync);
      assert.ok(target, `Cannot resolve ${specifier} from ${absolute}`);
      return loadTsModule(target);
    },
  });
  return exports;
}

const root = fileURLToPath(new URL('../src/sections/admin/presentation/', import.meta.url));
const state = loadTsModule(resolve(root, 'presentation-state.ts'));
const sample = loadTsModule(resolve(root, 'sample-presentation.ts'));

const roles = (draft, committee) => plain(draft.attendees[committee].map((a) => a.role));

test('the initial presentation: the reference roles per committee, nothing set', () => {
  const draft = state.createInitialPresentation();
  assert.deepEqual(roles(draft, 'smt'), ['AMD Head', 'General Manager']);
  assert.deepEqual(roles(draft, 'crecom'), ['Credit Head']);
  assert.deepEqual(roles(draft, 'execom'), ['General Manager', 'Legal Head']);
  for (const committee of ['smt', 'crecom', 'execom'])
    assert.ok(draft.attendees[committee].every((a) => a.availability === '' && a.vote === '' && a.id));
  assert.deepEqual([draft.file, draft.presentedAt, draft.minutes, draft.directives], [null, null, '', '']);
});

test('status follows the Credit Approval, then Mark as presented (no outcome rule)', () => {
  const draft = state.createInitialPresentation();
  assert.equal(state.presentationStatus(draft, 'for-review'), 'not-ready');
  assert.equal(state.presentationStatus(draft, 'returned'), 'not-ready');
  assert.equal(state.presentationStatus(draft, 'approved'), 'preparing');
  assert.equal(state.presentationStatus({ ...draft, presentedAt: 't' }, 'approved-with-conditions'), 'for-approval');
  // Returned after presenting: not ready again (read-only), data kept.
  assert.equal(state.presentationStatus({ ...draft, presentedAt: 't' }, 'returned'), 'not-ready');
});

test('Approved n/m counts the required committee\'s Present attendees only', () => {
  const draft = state.createInitialPresentation();
  const [head] = draft.attendees.crecom;
  const absent = { ...head, id: 'x', role: 'Extra', availability: 'absent', vote: 'approved' };
  const next = { ...draft, attendees: { ...draft.attendees, crecom: [{ ...head, availability: 'present', vote: 'approved' }, absent] } };
  assert.deepEqual(plain(state.approvedCount(next, 'crecom')), { approved: 1, present: 1 });
  assert.deepEqual(plain(state.approvedCount(next, '')), { approved: 0, present: 0 });
  assert.deepEqual(plain(state.approvedCount(next, 'smt')), { approved: 0, present: 0 });
});

test('what is still missing before Mark as presented', () => {
  const draft = state.createInitialPresentation();
  assert.deepEqual(plain(state.missingToPresent(draft, 'crecom')), ['Presentation file', 'Minutes', 'A present attendee in the required committee']);
  const file = { fileName: 'deck.pdf', fileData: 'data:x', uploadedAt: 't', uploadedBy: null };
  const ready = {
    ...draft,
    file,
    minutes: '<p>Discussed</p>',
    attendees: { ...draft.attendees, crecom: draft.attendees.crecom.map((a) => ({ ...a, availability: 'present' })) },
  };
  assert.deepEqual(plain(state.missingToPresent(ready, 'crecom')), []);
  assert.deepEqual(plain(state.missingToPresent({ ...ready, minutes: '<p></p>' }, 'crecom')), ['Minutes']);
  // No required committee (no approval authority) → a present attendee can't be met.
  assert.ok(state.missingToPresent(ready, '').includes('A present attendee in the required committee'));
});

test('hydrate keeps a stored presentation and repairs a broken one', () => {
  const stored = state.createInitialPresentation();
  const kept = state.hydratePresentation({ ...stored, minutes: '<p>m</p>', unknown: 1 });
  assert.equal(kept.minutes, '<p>m</p>');
  assert.equal('unknown' in kept, false);
  const repaired = state.hydratePresentation({ attendees: { smt: 'x' } });
  assert.deepEqual(roles(repaired, 'smt'), ['AMD Head', 'General Manager']);
  assert.deepEqual(roles(repaired, 'crecom'), ['Credit Head']);
  assert.equal(state.hydratePresentation(null).file, null);
});

test('sample data fills everything for the required committee', () => {
  const filled = sample.buildSamplePresentation(state.createInitialPresentation(), 'smt', 'Ramon Cruz');
  assert.ok(filled.file && filled.file.fileName && filled.file.fileData);
  assert.equal(filled.file.uploadedBy, 'Ramon Cruz');
  assert.ok(filled.minutes.replace(/<[^>]*>/g, '').trim());
  assert.ok(filled.directives.replace(/<[^>]*>/g, '').trim());
  assert.ok(filled.attendees.smt.every((a) => a.availability === 'present'));
  // Not marked as presented (2026-11-26, "wag muna presented yung status"): it stays Preparing, no votes yet.
  assert.equal(filled.presentedAt, null);
  assert.equal(filled.sampleData, true);
  assert.ok(filled.attendees.smt.every((a) => a.vote === ''));
  assert.deepEqual(plain(state.missingToPresent(filled, 'smt')), []);
});

test('review fix: sample with no required committee is not marked presented; every attendee is filled', () => {
  const none = sample.buildSamplePresentation(state.createInitialPresentation(), '', 'Ramon Cruz');
  assert.equal(none.presentedAt, null);
  const filled = sample.buildSamplePresentation(state.createInitialPresentation(), 'smt', 'Ramon Cruz');
  for (const committee of ['smt', 'crecom', 'execom']) assert.ok(filled.attendees[committee].every((a) => a.availability), committee);
  // The required committee is present; nobody has voted (votes come after Mark as presented).
  assert.ok(filled.attendees.smt.every((a) => a.availability === 'present' && a.vote === ''));
});

test('an older stored sample (marked presented, sample votes) loads back as Preparing; a real one is untouched', () => {
  const initial = state.createInitialPresentation();
  const voted = initial.attendees.crecom.map((a) => ({ ...a, availability: 'present', vote: 'approved', remarks: 'ok', updatedAt: 't' }));
  const oldSample = { ...initial, sampleData: true, presentedAt: 't', attendees: { ...initial.attendees, crecom: voted } };
  const loaded = state.hydratePresentation(oldSample);
  assert.equal(loaded.presentedAt, null);
  assert.ok(loaded.attendees.crecom.every((a) => a.vote === '' && a.remarks === '' && a.availability === 'present'));
  assert.equal(loaded.sampleVersion, 2);
  const real = state.hydratePresentation({ ...oldSample, sampleData: false });
  assert.equal(real.presentedAt, 't');
  assert.equal(real.attendees.crecom[0].vote, 'approved');
  // A current sample (version 2) that the manager then marked presented keeps it.
  assert.equal(state.hydratePresentation({ ...oldSample, sampleVersion: 2 }).presentedAt, 't');
  assert.equal(sample.buildSamplePresentation(initial, 'crecom', 'R').sampleVersion, 2);
});
