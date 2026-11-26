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
  assert.deepEqual([draft.minutes, draft.directives, 'presentedAt' in draft], ['', '', false]);
});

test('status: always For Approval — no Credit Approval gate, no "presented" step, no outcome rule', () => {
  const draft = state.createInitialPresentation();
  for (const ca of ['not-submitted', 'for-review', 'returned', 'approved', 'approved-with-conditions'])
    assert.equal(state.presentationStatus(draft, ca), 'for-approval', ca);
  assert.equal('missingToPresent' in state, false);
});

test('Approved n/m counts every attendee, across committees (no Availability — all of them vote)', () => {
  const draft = state.createInitialPresentation();
  const [head] = draft.attendees.crecom;
  const [amd] = draft.attendees.smt;
  const absent = { ...head, id: 'x', role: 'Extra', availability: 'absent', vote: 'approved' };
  const next = {
    ...draft,
    attendees: { ...draft.attendees, crecom: [{ ...head, availability: 'present', vote: 'approved' }, absent], smt: [{ ...amd, availability: 'present', vote: '' }] },
  };
  const total = ['smt', 'crecom', 'execom'].reduce((n, c) => n + next.attendees[c].length, 0);
  assert.deepEqual(plain(state.approvedCount(next)), { approved: 2, present: total });
  assert.equal(state.presentVoters(next).length, total);
  // Proceed needs every attendee's vote.
  assert.equal(state.allVoted(next), false);
  const everyone = Object.fromEntries(['smt', 'crecom', 'execom'].map((c) => [c, next.attendees[c].map((a) => ({ ...a, vote: 'approved' }))]));
  assert.equal(state.allVoted({ ...next, attendees: everyone }), true);
});

test('hydrate keeps a stored presentation and repairs a broken one', () => {
  const stored = state.createInitialPresentation();
  const kept = state.hydratePresentation({ ...stored, minutes: '<p>m</p>', unknown: 1, presentedAt: 't' });
  assert.equal(kept.minutes, '<p>m</p>');
  assert.equal('unknown' in kept, false);
  assert.equal('presentedAt' in kept, false);
  const repaired = state.hydratePresentation({ attendees: { smt: 'x' } });
  assert.deepEqual(roles(repaired, 'smt'), ['AMD Head', 'General Manager']);
  assert.deepEqual(roles(repaired, 'crecom'), ['Credit Head']);
});

test('sample data: minutes, directives, every attendee present-or-set, no votes', () => {
  const filled = sample.buildSamplePresentation(state.createInitialPresentation(), 'smt', 'Ramon Cruz');
  assert.ok(filled.minutes.replace(/<[^>]*>/g, '').trim());
  assert.ok(filled.directives.replace(/<[^>]*>/g, '').trim());
  for (const committee of ['smt', 'crecom', 'execom']) assert.ok(filled.attendees[committee].every((a) => a.availability), committee);
  assert.ok(filled.attendees.smt.every((a) => a.availability === 'present' && a.vote === ''));
  assert.deepEqual([filled.sampleData, filled.sampleVersion, 'file' in filled && !!filled.file], [true, 2, false]);
});

test('an older stored sample (with sample votes) loads back without them; a real one is untouched', () => {
  const initial = state.createInitialPresentation();
  const voted = initial.attendees.crecom.map((a) => ({ ...a, availability: 'present', vote: 'approved', remarks: 'ok', updatedAt: 't' }));
  const oldSample = { ...initial, sampleData: true, attendees: { ...initial.attendees, crecom: voted } };
  const loaded = state.hydratePresentation(oldSample);
  assert.ok(loaded.attendees.crecom.every((a) => a.vote === '' && a.remarks === '' && a.availability === 'present'));
  assert.equal(loaded.sampleVersion, 2);
  assert.equal(state.hydratePresentation({ ...oldSample, sampleData: false }).attendees.crecom[0].vote, 'approved');
  assert.equal(state.hydratePresentation({ ...oldSample, sampleVersion: 2 }).attendees.crecom[0].vote, 'approved');
});

test('attendees have a name and a position; defaults carry prototype names, stored blanks are filled', () => {
  const draft = state.createInitialPresentation();
  assert.deepEqual(plain(draft.attendees.crecom.map((a) => [a.name, a.role])), [['Jaime Reyes', 'Credit Head']]);
  assert.equal(state.attendeeName({ name: '', role: 'Credit Head' }), 'Credit Head');
  const stored = state.hydratePresentation({ attendees: { smt: [{ id: 'a', role: 'AMD Head', availability: '', vote: '', remarks: '', updatedAt: null }], crecom: [], execom: [] } });
  assert.equal(stored.attendees.smt[0].name, 'Ana Dizon');
  const added = state.hydratePresentation({ attendees: { smt: [{ id: 'b', role: 'Treasury Head', added: true, availability: '', vote: '', remarks: '', updatedAt: null }], crecom: [], execom: [] } });
  assert.equal(added.attendees.smt[0].name, undefined);
});

test('sample votes: every attendee present and voted (approved, one deferred, one declined with remarks), minutes filled', () => {
  const voted = sample.buildSampleVotes(state.createInitialPresentation(), 'crecom', 'Ramon Cruz');
  const all = ['smt', 'crecom', 'execom'].flatMap((c) => voted.attendees[c]);
  assert.ok(all.every((a) => a.availability === 'present' && a.vote && a.remarks && a.updatedAt));
  assert.equal(all.filter((a) => a.vote === 'declined').length, 1);
  assert.equal(all.filter((a) => a.vote === 'deferred').length, 1);
  assert.ok(voted.minutes && voted.directives && voted.sampleData);
  assert.deepEqual(plain(state.approvedCount(voted)), { approved: all.length - 2, present: all.length });
});

test('approver votes as themselves: approverVoter finds the fixed approver on the list', () => {
  const draft = state.createInitialPresentation();
  const me = state.approverVoter(draft);
  assert.equal(me.committee, 'crecom');
  assert.equal(me.attendee.name, state.PRESENTATION_APPROVER);
  assert.equal(state.approverVoter(draft, 'Nobody Here'), null);
});

test('attachments: empty by default, kept on hydrate, sample attaches files', () => {
  assert.deepEqual(plain(state.createInitialPresentation().attachments), []);
  assert.deepEqual(plain(state.hydratePresentation({ minutes: 'x' }).attachments), []);
  const file = { id: 'f1', fileName: 'deck.pdf', fileData: 'data:application/pdf;base64,AA', uploadedAt: '2026-11-26T00:00:00.000Z', uploadedBy: 'Ramon Cruz' };
  assert.deepEqual(plain(state.hydratePresentation({ attachments: [file] }).attachments), [file]);
  const filled = sample.buildSamplePresentation(state.createInitialPresentation(), 'crecom', 'Ramon Cruz');
  assert.ok(filled.attachments.length >= 1 && filled.attachments.every((f) => f.documentName && f.fileName && f.fileData && f.uploadedBy === 'Ramon Cruz'));
});
