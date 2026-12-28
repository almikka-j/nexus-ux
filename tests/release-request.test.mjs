import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const dir = 'src/sections/admin/release-request';

// The state module, with its two imports stubbed (approval helpers, round2).
function loadState() {
  const exports = {};
  const approval = { createInitialApproval: () => ({ status: 'not-submitted' }), hydrateApproval: (value, submitted) => value ?? { status: submitted ? 'for-checking' : 'not-submitted' }, LOAN_PROCESSING_APPROVAL_COPY: { 'for-checking': { label: 'For Checking' } } };
  const round2 = (value) => Math.round(value * 100) / 100;
  runInNewContext(ts.transpileModule(read(`${dir}/release-request-state.ts`), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, {
    exports,
    require: (path) => (path.includes('loan-processing-approval') ? approval : { round2 }),
  });
  return exports;
}

test('Request Release: in the nav after PN & Disclosure, its own list and page', () => {
  const nav = read('src/layouts/admin/config-nav-admin.tsx');
  assert.match(nav, /\{ title: 'PN & Disclosure'[^\n]*\n[^\n]*\n\s*\{ title: 'Request Release', step: null, path: paths\.admin\.releaseRequest \}/);
  assert.match(read('src/routes/paths.ts'), /releaseRequest: '\/admin\/request-release'/);
  assert.match(read('src/app/admin/request-release/page.tsx'), /<ReleaseRequestListView \/>/);
  assert.match(read('src/app/admin/request-release/[id]/page.tsx'), /<ReleaseRequestDetailView \/>/);
});

test('The whole form is on the page — plain group labels, Preview at the bottom, no edit modal', () => {
  const view = read(`${dir}/release-request-detail-view.tsx`);
  assert.match(view, /<ReleaseRequestContent onEdit=\{submitted \? undefined : \(fields\) => setReleaseRequest\(fields, officer\)\} \/>/);
  assert.match(view, /<AdminPreviewCard[\s\S]*buttonLabel="Preview Request for Loan Release"/);
  assert.doesNotMatch(view, /ReleaseRequestEditDialog/);
  const report = read(`${dir}/release-request-report.tsx`);
  const order = ['Borrower Details', 'Facility for Release', 'Manner of Release', 'Instructions', 'Approved Credit Facilities', 'Check Payable To', 'Remarks / Requirements'].map((title) => report.indexOf(`title="${title}"`));
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'sections in the current form\'s order');
  for (const title of ['Borrower Details', 'Facility for Release', 'Manner of Release', 'Instructions', 'Approved Credit Facilities', 'Check Payable To', 'Remarks / Requirements']) {
    assert.ok(report.includes(`title="${title}"`), title);
  }
  assert.match(report, /approvalSignOff\(draft, \{ withSubmitted: false, withNoting: true \}\)/);
  assert.match(report, /label: 'Processed By'/);
  // On the form, plain group labels (no blue pill); the pill header only on the report.
  assert.match(report, /form \? <AdminFormGroupLabel title=\{title\} \/> : <AdminNumberedSectionHeader/);
});

test('Submit needs the request type, the payee, the remarks, and the deficiencies when With Exception', () => {
  const { releaseRequestMissing, createInitialReleaseRequest, creditFacility } = loadState();
  const draft = createInitialReleaseRequest();
  assert.equal(releaseRequestMissing(draft, []), 'Fill in Request Type, Check Payable To, Remarks');
  assert.equal(releaseRequestMissing({ ...draft, requestType: 'New Release', remarks: 'with-exception' }, ['Maria']), 'Fill in Exception / Deficiencies');
  assert.equal(releaseRequestMissing({ ...draft, requestType: 'New Release', remarks: 'in-order' }, ['Maria', 'PGFC']), '');
  assert.equal(releaseRequestMissing({ ...draft, requestType: 'New Release', remarks: 'in-order' }, ['Maria', ' ']), 'Fill in Check Payable To');
  // The credit line against this release.
  assert.deepEqual({ ...creditFacility({ creditLine: 150000, outstanding: 27050.5, availment: 150000 }) }, { creditLine: 150000, outstanding: 27050.5, available: 122949.5, availment: 150000, lineAvailable: 0 });
});

test('Check → Note → Approve in Report Approvals; its approval moves the application to Loan Release', () => {
  assert.match(read('src/sections/admin/report-approvals-view.tsx'), /kind: 'release-request' as const/);
  assert.match(read('src/app/admin/report-approvals/[kind]/page.tsx'), /params\.kind === 'release-request'\) return <LoanProcessingApprovalDetailView doc="releaseRequest"/);
  const detail = read('src/sections/admin/loan-processing/loan-processing-approval-detail-view.tsx');
  assert.match(detail, /label: 'Mark as Noted'/);
  assert.match(read('src/auth/admin-context.tsx'), /checkedApproval\(current\.approval, by, NOTED_DOCS\.includes\(doc\)\)/);
  assert.match(read('src/sections/admin/application-profile/application-profile-view.tsx'), /releaseRequest\.approval\.status === 'approved'\) return \{ label: 'Loan Release'/);
});

test('Officer fields: Check Payable To beside Request Type, Add Payable button, added payees one per line, Remarks below', () => {
  const report = read(`${dir}/release-request-report.tsx`);
  assert.match(report, /<FacilityField label="Request Type \*" kind="select"/);
  assert.ok(report.includes("gridColumn: index === 0 ? { sm: 'span 1', md: 'span 2' } : '1 / -1'"));
  assert.match(report, /<AdminAddEntryButton label="Add Payable"/);
  assert.ok(report.indexOf('label="Instructions"') < report.indexOf('label="Remarks *"'));
  assert.ok(report.indexOf('label="Remarks *"') < report.indexOf('label="Exception / Deficiencies *"'));
  assert.match(report, /\{exception && <TextInput outlined multiline label="Exception \/ Deficiencies \*"/);
  assert.match(report, /<AdminFormGroupLabel title="Check Payable To" action=\{<AdminAddEntryButton label="Add Payable"/);
  assert.doesNotMatch(report, /AdminChoiceRow/);
  const state = read(`${dir}/release-request-state.ts`);
  assert.match(state, /checkPayees: string\[\];/);
  assert.ok(state.includes("payees.some((payee) => !payee.trim())) && 'Check Payable To'"));
});

test('Every report preview uses the shared ReportPreviewDialog — blue header, "Preview only" until submitted, Close only', () => {
  const shared = read('src/sections/admin/report-preview-dialog.tsx');
  assert.match(shared, /<ResultPageHeader/);
  assert.match(shared, /stamp=\{submittedAt \? \{ label: 'Submitted', at: submittedAt \} : \{ text: 'Preview only' \}\}/);
  assert.match(shared, /icon="mingcute:close-line"/);
  assert.doesNotMatch(shared, /printer|file-download/);
  assert.match(read('src/sections/admin/result-page-header.tsx'), /\| \{ text: string \}/);
  for (const file of [
    'release-request/release-request-report.tsx',
    'amortization-schedule/amortization-report.tsx',
    'loan-availment/loan-availment-report.tsx',
    'pn-disclosure/pn-disclosure-reports.tsx',
    'call-report/call-report-result-modal.tsx',
    'call-report/credit-checking-result-modal.tsx',
    'credit-approval/credit-approval-preview-dialog.tsx',
    'credit-investigation/ci-report-preview-dialog.tsx',
    'credit-scoring/credit-scoring-preview-dialog.tsx',
  ]) {
    const source = read(`src/sections/admin/${file}`);
    assert.match(source, /<ReportPreviewDialog/, file);
    assert.doesNotMatch(source, /PDF export coming soon|solar:printer/, file);
  }
});
