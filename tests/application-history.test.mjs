import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function load(relativePath, modules = {}) {
  const source = readFileSync(new URL(relativePath, import.meta.url), 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  runInNewContext(output, {
    exports,
    require(name) {
      assert.ok(name in modules, `Unexpected import: ${name}`);
      return modules[name];
    },
  });
  return exports;
}

const loanNumber = load('../src/utils/get-loan-number.ts');
const { buildApplicationHistory } = load('../src/sections/admin/application-history.ts', {
  'src/utils/get-loan-number': loanNumber,
});

const NOW = new Date('2026-10-28T00:00:00.000Z');
const current = {
  loanType: 'personal',
  purpose: 'Working Capital',
  amount: 150000,
  appliedOn: '2026-10-20T00:00:00.000Z',
  stepLabel: 'Call Report',
};
// vm-context objects carry another realm's prototypes; compare plain values.
const plain = (value) => JSON.parse(JSON.stringify(value));
const history = (email) => plain(buildApplicationHistory({ email, current, now: NOW }));
const EMAILS = Array.from({ length: 50 }, (_, index) => `borrower${index}@example.com`);

test('current application is first, in review, with no releases', () => {
  const [first] = history('maria@example.com');
  assert.equal(first.isCurrent, true);
  assert.equal(first.applicationNumber, loanNumber.getLoanNumber('maria@example.com'));
  assert.equal(first.status, 'In Review');
  assert.equal(first.statusLabel, 'Call Report');
  assert.equal(first.statusTone, 'info');
  assert.equal(first.approvedAmount, null);
  assert.deepEqual(first.releases, []);
});

test('history is deterministic per email', () => {
  assert.deepEqual(history('maria@example.com'), history('maria@example.com'));
});

test('past applications number 0–2 per borrower and only one is current', () => {
  for (const email of EMAILS) {
    const entries = history(email);
    assert.ok(entries.length >= 1 && entries.length <= 3, email);
    assert.equal(entries.filter((entry) => entry.isCurrent).length, 1, email);
  }
  assert.ok(EMAILS.some((email) => history(email).length > 1), 'some borrower has past applications');
});

test('approved past applications have 1–3 releases that sum within the approved amount', () => {
  let approvedSeen = 0;
  for (const email of EMAILS) {
    for (const entry of history(email).filter((item) => item.status === 'Approved')) {
      approvedSeen += 1;
      assert.ok(entry.releases.length >= 1 && entry.releases.length <= 3, email);
      const total = entry.releases.reduce((sum, release) => sum + release.amount, 0);
      assert.ok(total <= entry.approvedAmount, `${email}: ${total} > ${entry.approvedAmount}`);
      const dates = entry.releases.map((release) => release.releasedOn);
      assert.deepEqual(dates, [...dates].sort(), `${email}: releases oldest-first`);
      for (const release of entry.releases) {
        assert.ok(release.releasedOn > entry.appliedOn, `${email}: release after application`);
        assert.ok([6, 12, 24, 36].includes(release.termMonths));
        assert.ok(['Active', 'Paid Off'].includes(release.status));
      }
    }
  }
  assert.ok(approvedSeen > 0, 'fixture covers at least one approved application');
});

test('cancelled or declined applications have no releases', () => {
  for (const email of EMAILS) {
    for (const entry of history(email).filter((item) => item.status === 'Cancelled' || item.status === 'Declined')) {
      assert.deepEqual(entry.releases, [], email);
      assert.equal(entry.statusTone, entry.status === 'Cancelled' ? 'neutral' : 'error');
    }
  }
});

test('release numbers are the application number plus -R index', () => {
  for (const email of EMAILS) {
    for (const entry of history(email)) {
      entry.releases.forEach((release, index) => {
        assert.equal(release.releaseNumber, `${entry.applicationNumber}-R${index + 1}`);
      });
    }
  }
});
