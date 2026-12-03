import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Source-level guards for the admin design consistency migration
// (docs/226-admin-design-consistency-migration.md). Cheaper than render
// harnesses: each migrated file must use the shared tokens and must not
// reintroduce the pre-migration literals.

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

const OLD_PAGE_SHELL = /py: \{ xs: 4, md: 6 \}/;
const OLD_CARD_TITLE = /fontSize: 1[5-8](\.5)?, fontWeight: 700/;

function assertNoMatch(source, pattern, label) {
  const match = source.match(pattern);
  assert.equal(match, null, `${label}: found legacy "${match?.[0]}"`);
}

test('ApplicationDetailsCard uses the compact heading roles', () => {
  const source = read('sections/admin/application-details-card.tsx');
  assertNoMatch(source, OLD_CARD_TITLE, 'application-details-card');
  assertNoMatch(source, /\.\.\.adminCardSx, p: \{ xs: 2\.5, md: 3 \}/, 'application-details-card padding override');
  assert.match(source, /adminTypographySx\.cardTitle/);
  assert.match(source, /adminTypographySx\.denseSubtitle/);
});

test('ApplicationReviewHeader uses the compact heading roles', () => {
  const source = read('sections/admin/application-review-header.tsx');
  assertNoMatch(source, OLD_CARD_TITLE, 'application-review-header');
  assertNoMatch(source, /p: \{ xs: 2\.5, md: 3 \}/, 'application-review-header padding');
  assert.match(source, /adminTypographySx\.cardTitle/);
});

const MIGRATED_FILES = [
  'sections/admin/admin-dashboard-view.tsx',
  'sections/admin/applicant-profile-view.tsx',
  'sections/admin/application-list-view.tsx',
  'sections/admin/appraisal-appraiser-bundle-view.tsx',
  'sections/admin/appraisal-appraiser-view.tsx',
  'sections/admin/appraisal-approver-bundle-view.tsx',
  'sections/admin/appraisal-fee-approval-bundle-view.tsx',
  'sections/admin/appraisal-view.tsx',
  'sections/admin/call-report-approval-bundle-view.tsx',
  'sections/admin/call-report-result-view.tsx',
  'sections/admin/ci-fee-approval-bundle-view.tsx',
  'sections/admin/credit-checking-result-view.tsx',
  'sections/admin/fee-approvals-view.tsx',
  'sections/admin/full-application-view.tsx',
  'sections/admin/negative-list-view.tsx',
  'sections/admin/payment-detail-view.tsx',
  'sections/admin/payment-view.tsx',
  'sections/admin/reconsideration-view.tsx',
  'sections/admin/report-approvals-view.tsx',
  'sections/admin/appraisal/appraisal-report-result-view.tsx',
  'sections/admin/credit-scoring/credit-scoring-view.tsx',
  'sections/admin/credit-scoring/credit-scoring-approval-detail-view.tsx',
];

test('every migrated admin page uses the shared page shell', () => {
  for (const file of MIGRATED_FILES) {
    const source = read(file);
    assertNoMatch(source, OLD_PAGE_SHELL, file);
    assertNoMatch(source, /sx=\{\{ py: \{ xs: 3, md: 5 \} \}\}/, `${file} literal shell`);
    assert.match(source, /adminPageSx/, file);
  }
});

const MIGRATED_CARD_FILES = [
  ...MIGRATED_FILES,
  'sections/admin/appraisal/pass-fail-card.tsx',
  'sections/admin/appraisal/assigned-appraiser-card.tsx',
  'sections/admin/appraisal/head-approval-card.tsx',
  'sections/admin/appraisal/appraisal-report-view.tsx',
  'sections/admin/appraisal/appraiser-assignment-card.tsx',
  'sections/admin/appraisal/appraisal-tct-table.tsx',
];

test('migrated pages and cards use the 16px/800 card title role', () => {
  for (const file of MIGRATED_CARD_FILES) {
    assertNoMatch(read(file), /sx=\{\{ fontSize: (?:15|16|16\.5|17|18), fontWeight: 700, color: '#14172A'(?:, mb: 0\.5)? \}\}/, file);
  }
});

// Compact row and control density, admin-wide: 13px/700 row labels and 13px
// input text (docs/226-admin-design-consistency-migration.md §13).
test('no admin file keeps the legacy 13.5px row label or 14px input text', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('../src/sections/admin/', import.meta.url));
  const walk = (dir) =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : path.endsWith('.tsx') ? [path] : [];
    });
  const offenders = walk(root).filter((path) => {
    const source = readFileSync(path, 'utf8');
    return (
      /fontSize: 13\.5, fontWeight: 700, color: '#14172A'/.test(source) ||
      /'& \.MuiOutlinedInput-root': \{ borderRadius: '10px', fontSize: 14/.test(source)
    );
  });
  assert.deepEqual(offenders.map((path) => path.slice(root.length)), []);
});

// Financial Evaluation modal and report headers use the same compact roles as
// the CI Fee and CI Report preview dialogs.
test('Financial Evaluation modals use the compact header roles', () => {
  const files = [
    'cash-flow-statement-card.tsx',
    'bank-statement-modal.tsx',
    'bank-loans-modal.tsx',
    'bank-loan-report.tsx',
    'financial-highlights-modal.tsx',
    'financial-highlights-report.tsx',
    'financial-statement-modal.tsx',
    'financial-statement-report.tsx',
  ];
  for (const file of files) {
    const source = read(`sections/admin/${file}`);
    assertNoMatch(source, /fontSize: 18, fontWeight: 800, color: '#14172A'/, file);
    assertNoMatch(source, /fontSize: 13, color: '#8891A6', mt: 0\.25/, file);
    assertNoMatch(source, /borderRadius: '9px', fontSize: 13\.5/, file);
    assert.match(source, /adminTypographySx\.cardTitle/, file);
  }
});

// Applicant Profile renders Personal & ID information and Uploaded documents
// with the same report sections as the Full Application report.
test('Applicant Profile reuses the Full Application report sections', () => {
  const details = read('sections/admin/application-details-card.tsx');
  const profile = read('sections/admin/applicant-profile-view.tsx');
  assert.match(details, /export function PersonalIdDetailsSection/);
  assert.match(details, /export function UploadedDocumentsSection/);
  for (const source of [details, profile]) {
    assert.match(source, /<PersonalIdDetailsSection/);
    assert.match(source, /<UploadedDocumentsSection/);
  }
  assert.doesNotMatch(profile, /<DetailField label="Gender"/);
  assert.doesNotMatch(profile, /<SectionLabel>Uploaded documents<\/SectionLabel>/);
});

test('Account Solicitation uses the global table primitives', () => {
  const source = read('sections/admin/application-list-view.tsx');
  for (const pattern of [
    /<AdminTableCard/,
    /adminTableHeadRowSx/,
    /adminTableBodyRowSx\(\{ clickable: true \}\)/,
    /<AdminTablePrimaryCell/,
    /<AdminTypePill/,
    /<AdminTableEmptyState/,
    /adminTableToolbarSx/,
  ]) {
    assert.match(source, pattern);
  }
  assert.doesNotMatch(source, /bgcolor: '#FBFBFD'/);
  assert.doesNotMatch(source, /function getAvatarPalette/);
});

test('no admin file hand-rolls the table header or avatar palette', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('../src/sections/admin/', import.meta.url));
  const walk = (dir) =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : path.endsWith('.tsx') ? [path] : [];
    });
  const offenders = walk(root).filter((path) => {
    const source = readFileSync(path, 'utf8');
    return /'& th': \{\s*bgcolor: '#FBFBFD'/.test(source) || /function getAvatarPalette/.test(source);
  });
  assert.deepEqual(offenders.map((path) => path.slice(root.length)), []);
});

test('Applicant Profile shows Application History with expandable loan releases', () => {
  const source = read('sections/admin/applicant-profile-view.tsx');
  assert.match(source, /Application history/);
  assert.match(source, /buildApplicationHistory\(/);
  assert.match(source, /<AdminTableExpandableRow/);
  assert.match(source, /<AdminTableCard/);
  assert.match(source, /No loan releases yet/);
  assert.doesNotMatch(source, /Loan history|LoanHistoryTable|buildPastLoans/);
});

test('Applicant Profile identity card uses the card design', () => {
  const source = read('sections/admin/applicant-profile-view.tsx');
  assert.match(source, /<AdminAvatar[^>]*size=\{52\}/);
  assert.match(source, /StatusBadge tone="neutral" label="Sample"/);
  assert.match(source, /label=\{`Currently at \$\{STEP_LABELS\[currentStep\]\}`\}/);
  assert.doesNotMatch(source, /fontSize: 19, fontWeight: 800/);
  assert.doesNotMatch(source, /const SAMPLE_CHIP/);
  assert.doesNotMatch(source, /getAdminAvatarPalette/);
});

// Request-menu list pages match the Application pages' full-width layout
// (a page-level choice, not a global rule).
test('Request menu list pages use the Application pages full-width container', () => {
  for (const file of ['fee-approvals-view.tsx', 'report-approvals-view.tsx', 'appraisal-appraiser-view.tsx', 'payment-view.tsx']) {
    const source = read(`sections/admin/${file}`);
    assert.match(source, /<Container disableGutters maxWidth=\{false\} sx=\{\{ \.\.\.adminPageSx, px: \{ xs: 2, md: 5 \} \}\}>/, file);
  }
});

// Bottom preview/action cards sit in the form's content column (beside the
// side nav), like Credit Scoring's Preview and Draft actions.
test('bottom preview and action cards follow the form column', () => {
  const ciCard = read('sections/admin/credit-investigation/ci-report-card.tsx');
  const ciForm = read('sections/admin/credit-investigation/ci-report-form-view.tsx');
  assert.match(ciCard, /export function CiReportCard\(\{ type, footer \}/);
  assert.match(ciCard, /\{footer\}/);
  assert.match(ciForm, /<CiReportCard\s+type=\{type\}\s+footer=\{/);

  const appraiserCard = read('sections/admin/appraisal/appraiser-assignment-card.tsx');
  const bundleView = read('sections/admin/appraisal-appraiser-bundle-view.tsx');
  assert.match(appraiserCard, /\{footer\}/);
  assert.match(bundleView, /footer=\{<AppraisalReportSubmitCard bundleId=\{bundle\.id\} \/>\}/);
});

// The bottom preview/action area has its own "Preview & Submit" side-nav
// entry, the same label Credit Scoring's nav uses.
test('CI Report and Appraiser navs end with a Preview & Submit entry', () => {
  const ciCard = read('sections/admin/credit-investigation/ci-report-card.tsx');
  // CI Report pages have no decision (it stays on Credit Investigation).
  assert.match(ciCard, /label: 'Preview Report'/);
  assert.match(ciCard, /sectionRefs\.current\.set\(PREVIEW_SUBMIT_KEY, el\)/);
  const appraiserCard = read('sections/admin/appraisal/appraiser-assignment-card.tsx');
  assert.match(appraiserCard, /label: 'Preview & Submit'/);
  assert.equal((appraiserCard.match(/\.current\.set\(PREVIEW_SUBMIT_KEY, el\)/g) ?? []).length, 3);
  assert.match(read('sections/admin/credit-scoring/credit-scoring-section-nav.tsx'), /label: 'Preview & Submit'/);
});

// CI Fee approval can open the same CI Report preview the Credit
// Investigation page uses, from its header card.
test('CI Fee approval header card has a View CI Report button', () => {
  const dialog = read('sections/admin/credit-investigation/ci-report-preview-dialog.tsx');
  assert.match(dialog, /export function CiReportPreviewDialog/);
  assert.match(dialog, /<CiReportPreview/);
  const feeView = read('sections/admin/ci-fee-approval-bundle-view.tsx');
  assert.match(feeView, />\s*View CI Report\s*</);
  assert.match(feeView, /<CiReportPreviewDialog/);
  const ciActions = read('sections/admin/credit-investigation/ci-report-actions.tsx');
  assert.match(ciActions, /<CiReportPreviewDialog/);
  assert.doesNotMatch(ciActions, /<CiReportPreview\s/);
});

// The applicant's name on every process page's Application details card
// links to their profile, like the name in the Account Solicitation table.
test('Application details card name links to the applicant profile', () => {
  const source = read('sections/admin/application-details-card.tsx');
  assert.match(source, /paths\.admin\.applicantProfile\(encodeURIComponent\(signUpData\.email\)\)/);
  assert.match(source, /component=\{RouterLink\}/);
});

// "CI Fee" reads as "Credit Investigation Fee" everywhere a user sees it;
// identifiers (ciFee*, CiFeeCard, 'ci-fee') and comments keep "CI".
test('no user-visible "CI Fee" copy remains', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('../src/', import.meta.url));
  const walk = (dir) =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : /\.tsx?$/.test(path) ? [path] : [];
    });
  const offenders = walk(root).filter((path) => {
    const code = readFileSync(path, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .filter((line) => !/^\s*(\/\/|\{\s*\/\*)/.test(line))
      .map((line) => line.replace(/\s\/\/.*$/, ''))
      .join('\n');
    return /\bCI Fee\b/.test(code);
  });
  assert.deepEqual(offenders.map((path) => path.slice(root.length)), []);
});

test('delete / remove is never red (icons, Remove buttons, delete confirms)', () => {
  const files = [
    'src/components/admin-ui/admin-cards.tsx',
    'src/sections/admin/negative-credit-report-card.tsx',
    'src/sections/admin/credit-investigation/ci-report-card.tsx',
    'src/sections/admin/bank-statement-modal.tsx',
    'src/sections/admin/bureau-reports-card.tsx',
    'src/sections/admin/bank-statement-card.tsx',
    'src/sections/admin/additional-financial-files-card.tsx',
    'src/sections/admin/application-profile/application-profile-view.tsx',
  ];
  for (const file of files) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /onClick=\{onRemove\}[\s\S]{0,200}TONE_COLORS\.error/, file);
    assert.doesNotMatch(source, /trash-bin[^\n]*\n[^\n]*color: '#(F04438|D92D20|B32C22)'/, file);
  }
  for (const file of ['src/sections/admin/bank-statement-card.tsx', 'src/sections/admin/additional-financial-files-card.tsx', 'src/sections/admin/application-profile/application-profile-view.tsx'])
    assert.doesNotMatch(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), /confirmDialogActionToneSx\.destructive/, file);
});

test('admin UI dates use the one formatter (MM/DD/YYYY)', () => {
  const format = readFileSync(new URL('../src/components/admin-ui/admin-format.ts', import.meta.url), 'utf8');
  assert.match(format, /export function formatAdminDate/);
  for (const file of ['bureau-reports-card.tsx', 'requirement-checklist-view.tsx', 'bank-statement-modal.tsx', 'requirement-doc-row.tsx', 'credit-investigation/ci-report-card.tsx'])
    assert.doesNotMatch(readFileSync(new URL(`../src/sections/admin/${file}`, import.meta.url), 'utf8'), /toLocaleDateString\('en-PH'/, file);
});

test('empty lists use the shared AdminTableEmptyState, not a hand-made dashed box', () => {
  for (const file of ['bureau-results-tables.tsx', 'additional-financial-files-card.tsx', 'requirement-checklist-view.tsx', 'bank-statement-card.tsx']) {
    const source = readFileSync(new URL(`../src/sections/admin/${file}`, import.meta.url), 'utf8');
    assert.match(source, /<AdminTableEmptyState/, file);
  }
});

test('the primary navy button is one token (primaryNavyButtonSx), not hand-repeated', () => {
  const tokens = readFileSync(new URL('../src/components/admin-ui/admin-tokens.ts', import.meta.url), 'utf8');
  assert.match(tokens, /export const primaryNavyButtonSx = \{\s*bgcolor: '#1C2A6E',\s*borderRadius: '10px',\s*boxShadow: 'none',/);
  for (const file of ['requirement-checklist-view.tsx', 'bank-statement-card.tsx', 'credit-investigation-view.tsx', 'initial-credit-checking-view.tsx'])
    assert.match(readFileSync(new URL(`../src/sections/admin/${file}`, import.meta.url), 'utf8'), /\.\.\.primaryNavyButtonSx/, file);
});

test('greys and radii use the admin scale (no #98A1B3 / #A0A7B5 / #667085 / #344054, no 9 / 11 / 14px radius)', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const roots = ['../src/sections/admin/', '../src/components/admin-ui/'].map((p) => fileURLToPath(new URL(p, import.meta.url)));
  const walk = (dir) => readdirSync(dir).flatMap((name) => { const path = join(dir, name); return statSync(path).isDirectory() ? walk(path) : /\.tsx?$/.test(path) ? [path] : []; });
  // admin-tokens.ts names the retired values in a comment.
  const offenders = roots.flatMap(walk).filter((path) => !path.endsWith('design-system-view.tsx') && !path.endsWith('admin-tokens.ts')).filter((path) => {
    const source = readFileSync(path, 'utf8');
    return /#(98A1B3|A0A7B5|667085|344054)\b/i.test(source) || /borderRadius: '(9|11|14)px'/.test(source);
  });
  assert.deepEqual(offenders, []);
});

test('icons are duotone: every Solar icon is the bold-duotone variant (2026-11-19)', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('../src/', import.meta.url));
  const walk = (dir) => readdirSync(dir).flatMap((name) => { const path = join(dir, name); return statSync(path).isDirectory() ? walk(path) : /\.tsx?$/.test(path) ? [path] : []; });
  const offenders = walk(root).flatMap((path) =>
    [...readFileSync(path, 'utf8').matchAll(/solar:[a-z0-9-]+/g)].map((m) => m[0]).filter((name) => !name.endsWith('-bold-duotone')).map((name) => `${path.split('/src/')[1]}: ${name}`)
  );
  assert.deepEqual(offenders, []);
});
