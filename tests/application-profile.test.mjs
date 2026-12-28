import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

// The universal co-maker module (2026-12-28) the profile imports.
function loadComaker() {
  const exports = {};
  runInNewContext(ts.transpileModule(read('src/sections/admin/comakers/comaker.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports, crypto });
  return exports;
}

function load() {
  const exports = {};
  runInNewContext(
    ts.transpileModule(read('src/sections/admin/application-profile/application-profile.ts'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    { exports, require: (path) => (path.endsWith('comakers/comaker') ? loadComaker() : {}) }
  );
  return exports;
}

test('a personal, no-collateral application needs the info fields and Work Info', () => {
  const { createApplicationProfile, profileCompleteness } = load();
  const status = profileCompleteness(createApplicationProfile(), { isBusinessLoan: false, hasCollateral: false });
  assert.deepEqual(
    JSON.parse(JSON.stringify(status.missing.map((item) => item.key))),
    ['branch', 'industryType', 'employerName', 'position', 'yearsEmployed', 'aveSalesIncome', 'otherSourceOfFunds']
  );
  assert.equal(status.percent, 0);
});

test('business loans also need business and trade references (no Representative, 2026-11-27); collateral when offered', () => {
  const { createApplicationProfile, profileCompleteness } = load();
  const keys = profileCompleteness(createApplicationProfile(), { isBusinessLoan: true, hasCollateral: true }).missing.map((item) => item.key);
  for (const key of ['businessName', 'businessAddress', 'yearsInOperation', 'tradeReferences', 'collaterals']) assert.ok(keys.includes(key), key);
  assert.ok(!keys.includes('representativeName'));
  assert.ok(!keys.includes('employerName'));
});

test('filled fields count as done', () => {
  const { createApplicationProfile, profileCompleteness } = load();
  const profile = {
    ...createApplicationProfile(),
    branch: 'Head Office',
    industryType: 'Manufacturing',
    aveSalesIncome: '50000',
    otherSourceOfFunds: 'Rental',
    employerName: 'ABC Corp',
    position: 'Analyst',
    yearsEmployed: '3',
  };
  const status = profileCompleteness(profile, { isBusinessLoan: false, hasCollateral: false });
  assert.equal(status.missing.length, 0);
  assert.equal(status.percent, 100);
});

test('every step shows the profile progress; Credit Scoring blocks Set for Approval until complete', () => {
  const card = read('src/sections/admin/application-details-card.tsx');
  // A thin strip at the foot of the card (option 4).
  assert.match(card, /a thin strip at the foot of the card/);
  assert.match(card, /Application Profile\{' '\}/);
  assert.match(card, /title="For this stage, add to the Application Profile"/);
  for (const [file, stage] of [
    ['src/sections/admin/call-report-view.tsx', 'callReport'],
    ['src/sections/admin/financial-evaluation-view.tsx', 'financialEvaluation'],
    ['src/sections/admin/credit-scoring/credit-scoring-view.tsx', 'creditScoring'],
  ]) {
    assert.match(read(file), new RegExp(`profileStage="${stage}"`));
  }
  const scoring = read('src/sections/admin/credit-scoring/credit-scoring-view.tsx');
  assert.match(scoring, /title="Complete the Application Profile before scoring"/);
});

test('the profile page is the report shell with the borrower identity header and editable report tables', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /<ResultPageHeader\s+hideBack[\s\S]*?stamp=\{\{ label: 'Updated'[\s\S]*?title=\{`Application \$\{getLoanNumber\(signUpData\.email\)\}`\}/);
  // Compact header (logo · title); applicant, App No. and Officer sit inside the sheet.
  // Titled by the application number: "Application PGFC-141357".
  assert.match(view, /compact\s+\/\/[^\n]*\n\s+title=\{`Application \$\{getLoanNumber/);
  // Option 2: one compact line — name + current step, then App No. · loan type · officer; no email / mobile.
  assert.match(view, /<b>\{getLoanNumber\(signUpData\.email\)\}<\/b> · \{status\.context\.isBusinessLoan/);
  // The furthest stage reached, through Loan Processing to Loan Release (2026-12-28).
  assert.match(view, /<StatusBadge tone=\{stage\.tone\} label=\{`Currently at \$\{stage\.label\}`\} \/>/);
  assert.match(view, /label: 'Loan Release', tone: 'success'/);
  // The name opens the Applicant Profile.
  assert.match(view, /component=\{RouterLink\}\s+href=\{paths\.admin\.applicantProfile\(id\)\}/);
  assert.doesNotMatch(view.slice(view.indexOf('one compact line'), view.indexOf('Progress and what')), /signUpData\.mobile/);
  // Back sits above the columns so they line up.
  assert.ok(view.indexOf("Back\n      </Button>") < view.indexOf("<AdminSectionNav"));
  // The identity uses the Application Details card's clipboard icon tile.
  assert.match(view, /icon="solar:clipboard-list-bold-duotone"/);
  assert.match(view, /<AdminNumberedSectionHeader\s+title=\{title\}/);
  assert.match(view, /<FieldTableRow labelWidth={labelWidth} pairs=\{\[fInfo\.selectCell\('branch'/);
  assert.match(view, /<FieldColumnTable/);
  const cells = read('src/components/admin-ui/admin-cells.tsx');
  assert.match(cells, /export function AdminCellInput/);
  assert.match(cells, /export function AdminCellSelect/);
});

test('sample profile matches the application: personal / no collateral fills only what applies (plus one sample collateral), and is complete', () => {
  const { buildSampleApplicationProfile, profileCompleteness, isProfileEmpty, createApplicationProfile } = load();
  const context = { isBusinessLoan: false, hasCollateral: false };
  const sample = buildSampleApplicationProfile({ monthlyIncome: 45000, city: 'Makati', ...context });
  assert.equal(sample.branch, 'Makati Branch');
  assert.equal(sample.aveSalesIncome, '45000');
  // Business Information shows on every loan type — the sample fills a personal borrower's own business too.
  assert.equal(sample.businessName, 'Santos Online Store');
  assert.equal(sample.representativeName, 'Elena Santos');
  assert.equal(sample.collaterals.length, 1); // one sample row even when none was offered
  assert.equal(profileCompleteness(sample, context).missing.length, 0);
  assert.equal(isProfileEmpty(createApplicationProfile()), true);
  assert.equal(isProfileEmpty(sample), false);
});

test('a business application with collateral gets business, representative and collateral sample rows', () => {
  const { buildSampleApplicationProfile, profileCompleteness } = load();
  const context = { isBusinessLoan: true, hasCollateral: true };
  const sample = buildSampleApplicationProfile({ monthlyIncome: 0, city: '', ...context });
  assert.ok(sample.businessName && sample.representativeName);
  assert.equal(sample.collaterals.length, 1);
  assert.equal(profileCompleteness(sample, context).missing.length, 0);
});

test('a personal borrower gets the staging Personal Info sections; business keeps the Borrower Profile', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  // One Personal Info section; the staging groups are sub-headings inside it.
  assert.ok(view.includes('title="Personal Information"'));
  // One Edit in the header for all four groups (2026-11-27); each is a sub-heading with its form.
  assert.match(view, /onEdit=\{editing === BORROWER_EDIT \? undefined : \(\) => startGroupsEdit\(BORROWER_EDIT, groups\)\}/);
  for (const group of ['personal', 'contact', 'addresses', 'ids']) assert.ok(view.includes(`{groupFormFields('${group}')}`), group);
  for (const title of ['Contact Details', 'Addresses', 'Presented IDs']) assert.ok(view.includes(`<SubHeading>${title}</SubHeading>`), title);
  assert.match(view, /saveLabel="Save Personal Information"/);
  for (const field of ["'birthplace', 'Birthplace'", "'citizenship', 'Citizenship'", "'mothersMaidenName', \"Mother's Maiden Name\"", "'landlineNo', 'Tel. Number'", "'residentialAddressType', 'Address Type'", "'permanentAddress', 'Permanent Address'", "'secondaryIdExpiry'"])
    assert.ok(view.includes(field), field);
  assert.match(view, /isBusiness \? \(\s*<Section\s+id=\{sectionId\('borrower'\)\}\s+title="Borrower Profile"/);
  assert.match(view, /title="Work Information"/);
  // Spouse Information (2026-11-26): its own section — the spouse's details and work, one Edit in its header.
  const spouse = view.slice(view.indexOf('title="Spouse Information"'), view.indexOf('{isBusiness ? (', view.indexOf('title="Spouse Information"')));
  assert.ok(spouse.length > 100, 'Spouse Information section');
  assert.ok(spouse.includes("startGroupsEdit(SPOUSE_EDIT, ['spouse', 'spouse-work'])"));
  assert.ok(spouse.includes('saveLabel="Save Spouse Information"') && spouse.includes("{groupFormFields('spouse')}") && spouse.includes("{groupFormFields('spouse-work')}"));
  assert.ok(!view.includes("groupHeading('spouse'") && !view.includes("groupHeading('spouse-work'"));
  assert.match(view, /\{ id: sectionId\('spouse'\), label: 'Spouse Information', done: true \}/);
});

function loadActivity() {
  const exports = {};
  runInNewContext(
    ts.transpileModule(read('src/sections/admin/application-profile/application-activity.ts'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    { exports }
  );
  return exports;
}

test('the activity log lists what happened, newest first, with who decided', () => {
  const { buildActivityLog } = loadActivity();
  const log = buildActivityLog({
    submittedAt: '2026-11-01T08:00:00Z',
    stepLabels: { creditChecking: 'Initial Credit Checking', callReport: 'Call Report' },
    stepStarted: { creditChecking: '2026-11-02T08:00:00Z', callReport: '2026-11-04T08:00:00Z' },
    stepCompleted: { creditChecking: '2026-11-03T08:00:00Z' },
    callReport: { submittedAt: '2026-11-05T08:00:00Z', approvedAt: '2026-11-06T08:00:00Z', approvedBy: 'Jaime Reyes' },
    creditScoring: { submittedAt: null, decidedAt: null, decidedBy: null, status: 'draft' },
    creditApproval: { submittedAt: null, decidedAt: null, decidedBy: null, decision: '' },
    decisions: [{ at: '2026-11-02T12:00:00Z', kind: 'sales-reject', step: 'Initial Credit Checking', by: 'Ramon Cruz', remarks: 'Poor credit history' }],
  });
  assert.equal(log[0].title, 'Call Report approved');
  assert.equal(log[0].detail, 'by Jaime Reyes');
  assert.equal(log.at(-1).title, 'Application submitted by the borrower');
  assert.ok(log.some((entry) => entry.title === 'Sales Rejected (Initial Credit Checking)' && entry.detail.includes('Poor credit history')));
});

test('the profile page has Officer Notes, Download, Reports and Activity Log; the download is the printable profile', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, />\s*Officer Notes\s*</);
  // Download sits in the report header, like the report pages' export button.
  assert.match(view, /<Tooltip title="Download PDF">[\s\S]*paths\.admin\.applicationProfilePrint\(id\)/);
  assert.ok(view.indexOf('Download PDF') < view.indexOf('Officer Notes'));
  assert.match(view, /sideCaption\('Reports'\)/);
  assert.match(view, /sideCaption\('Activity Log'\)/);
  // Layout 1 (default) = buttons + dialogs; Layout 2 = the side column.
  assert.match(view, /useState<'buttons' \| 'side'>\('buttons'\)/);
  assert.match(view, /layout === 'buttons' && \(/);
  assert.match(view, /layout === 'side' && \(/);
  // The design system's side panel (Officer Notes' shell), not a plain dialog.
  assert.match(view, /<AdminSidePanel[\s\S]*title="Reports"/);
  // Each report opens on its own (2026-12-28).
  assert.match(view, /<ReportsDialog reportKey=\{reportKey\} onClose=/);
  assert.match(view, /<AdminSidePanel[\s\S]*title="Activity Log"/);
  assert.match(view, /key: 'application-profile-layout'/);
  assert.match(view, /<AdminSectionNav items=\{navItems\} \/>/);
  assert.match(read('src/components/admin-ui/admin-section-nav.tsx'), /flag\?: boolean/);
  const print = read('src/sections/admin/application-profile/application-profile-print-view.tsx');
  for (const bar of ['CLIENT DETAILS', 'LOAN DETAILS', 'SPOUSE INFORMATION', 'CLIENT PRESENTED ID', 'EXISTING LOANS', 'BANK DEPOSITS', 'CREDIT CARD', 'CO-MAKER DETAILS', 'TERMS &amp; CONDITIONS'])
    assert.ok(print.includes(bar), bar);
  assert.match(print, /window\.print\(\)/);
});

test('values from earlier steps show a link icon instead of "from application", and corrections are audited', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.doesNotMatch(view, /AdminCellSource/);
  assert.match(view, /auto\('residential-address', 'Residential Address'/);
  // Loan details are changed at their source, not here.
  assert.match(view, /auto\('desired-loan-amount', 'Desired Loan Amount', [^\n]*'application', false\)/);
  // Saving a section writes each changed field where it belongs, audited:
  // corrections on the borrower, application fields on the application.
  assert.match(view, /overrides\[def\.target\.override\] = next;/);
  assert.match(view, /borrowerAudit\.push\(auditEntry\(def\.target\.override, def\.label, def\.value, next\)\)/);
  assert.match(view, /appAudit\.push\(auditEntry\(def\.target\.app, def\.label, def\.value, next\)\)/);
  const cells = read('src/components/admin-ui/admin-cells.tsx');
  // Changes pile up: the edited mark lists every change — who, when, from → to — newest first.
  assert.match(cells, /Edited \$\{changes\.length\} times/);
  assert.match(cells, /<Box sx=\{\{ fontWeight: 700 \}\}>\{change\.by\}<\/Box>/);
  assert.match(view, /\.sort\(\(a, b\) => b\.at\.localeCompare\(a\.at\)\)[\s\S]{0,80}\.map\(\(\{ by, at, from, to \}\)/);
  assert.match(view, /from: latest\.from, history \}/);
  assert.match(cells, /From the \$\{source\}/);
});

test('field edits appear in the activity log', () => {
  const { buildActivityLog } = loadActivity();
  const log = buildActivityLog({
    submittedAt: null,
    stepLabels: {},
    stepStarted: {},
    stepCompleted: {},
    callReport: { submittedAt: null, approvedAt: null, approvedBy: null },
    creditScoring: { submittedAt: null, decidedAt: null, decidedBy: null, status: 'draft' },
    creditApproval: { submittedAt: null, decidedAt: null, decidedBy: null, decision: '' },
    decisions: [],
    edits: [{ at: '2026-11-13T09:05:00Z', label: 'Residential Address', by: 'Ramon Cruz', from: '45 Aurora Blvd', to: '12 Rizal St' }],
  });
  assert.equal(log[0].title, 'Residential Address edited');
  assert.match(log[0].detail, /Ramon Cruz — “45 Aurora Blvd” → “12 Rizal St”/);
});

test('the application itself flags values corrected on the profile with the same Edited chip', () => {
  const card = read('src/sections/admin/application-details-card.tsx');
  assert.match(card, /\['Address', withCorrection\(personalInfo\.address, corrections\['residential-address'\]\)\]/);
  assert.match(card, /Corrected on the Application Profile by \$\{correction\.by\}/);
  assert.match(card, /<PersonalIdDetailsSection personalInfo=\{personalInfo\} corrections=\{corrections\} \/>/);
  assert.match(read('src/sections/admin/applicant-profile-view.tsx'), /corrections=\{isLive \? corrections : undefined\}/);
  assert.match(read('src/sections/admin/application-profile/use-profile-corrections.ts'), /Object\.keys\(overrides\)/);
});

test('the sample profile includes a corrected residential address with its audit trail', () => {
  const { buildSampleCorrections } = load();
  const sample = buildSampleCorrections({ originalAddress: '45 Aurora Boulevard, Makati', city: 'Makati', officer: 'Ramon Cruz', branch: 'Makati Branch' });
  assert.equal(sample.overrides['residential-address'], '12 Rizal Street, Barangay Poblacion, Makati, Metro Manila, 1200');
  // The corrected address is kept in parts too, for the edit form.
  assert.deepEqual(JSON.parse(JSON.stringify(sample.addressParts['residential-address'])), {
    street: '12 Rizal Street',
    barangay: 'Barangay Poblacion',
    city: 'Makati',
    province: 'Metro Manila',
    zip: '1200',
  });
  const address = sample.audit.find((entry) => entry.field === 'residential-address');
  assert.equal(address.from, '45 Aurora Boulevard, Makati');
  assert.equal(address.by, 'Ramon Cruz');
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /const corrections = buildSampleCorrections\(\{/);
  assert.match(view, /overrides: corrections\.overrides,/);
});

test('addresses are edited in parts (Province, City, Barangay, Street, Zip) and kept whole in the table', () => {
  const { composeAddress, hydrateBorrowerProfile, hydrateApplicationProfile } = load();
  assert.equal(composeAddress({ street: ' 12 Mabini St. ', barangay: '', city: 'Quezon City', province: 'Metro Manila', zip: '1121' }), '12 Mabini St., Quezon City, Metro Manila, 1121');
  // Older saved sessions get an empty parts map.
  assert.deepEqual(JSON.parse(JSON.stringify(hydrateBorrowerProfile({}).addressParts)), {});
  assert.deepEqual(JSON.parse(JSON.stringify(hydrateApplicationProfile({}).addressParts)), {});
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  for (const call of ["residentialAddress, 'application', true, { kind: 'address'", "'permanentAddress', 'Permanent Address', { kind: 'address'", "'businessAddress', 'Business Address', false, { kind: 'address'"])
    assert.ok(view.includes(call), call);
  // Province → City → Barangay from the shared sample lists; a known zip fills Province and City.
  assert.match(view, /pick\('Province', parts\.province, PROVINCES/);
  assert.match(view, /const known = ZIP_LOCATIONS\[zip\]/);
  assert.match(view, /setDraft\(\(current\) => \(\{ \.\.\.current, \[def\.id\]: composeAddress\(next\) \}\)\)/);
  // Saved parts go with the field — on the application or the borrower.
  assert.match(view, /addressParts: \{ \.\.\.current\.addressParts, \.\.\.appParts \}/);
  assert.match(view, /addressParts: \{ \.\.\.borrower\.addressParts, \.\.\.borrowerParts \}/);
});

test('edit forms follow a set order; an address type / insured are edited inside its block', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /personal: \['birthday', 'borrower\.birthplace', 'gender', 'civil-status'/);
  assert.match(view, /borrowerSelect\('residentialAddressType', 'Address Type', ADDRESS_TYPES, \{ partOf: 'residential-address' \}\)/);
  // Looked up in every group, so a section's single Edit (several groups) keeps them.
  assert.match(view, /Object\.values\(registry\)\s*\.flat\(\)\s*\.filter\(\(item\) => item\.partOf === def\.id && !SAME_FLAGS\.includes\(item\.id\)\)/);
});

test('addresses: Permanent first, then Residential with "Same as Permanent Address" (copied on save)', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  const { createBorrowerProfile } = load();
  assert.equal(createBorrowerProfile().residentialSameAsPermanent, '');
  assert.match(view, /addresses: \['borrower\.permanentAddress', 'residential-address'\]/);
  assert.ok(view.indexOf("fAddresses.borrowerCell('permanentAddress'") < view.indexOf("fAddresses.auto('residential-address'"), 'table: permanent first');
  assert.match(view, /options=\{\[\{ value: 'Yes', label: 'Same as Permanent Address' \}\]\}/);
  // Every Residential / Permanent pair — the borrower's and the spouse's (the Representative section was removed).
  for (const pair of ["residential: 'residential-address', permanent: 'borrower.permanentAddress'", "residential: 'spouse-address', permanent: 'borrower.spousePermanentAddress'"])
    assert.ok(view.includes(pair), pair);
  assert.match(view, /\[pair\.residential\]: acc\.values\[pair\.permanent\] \?\? ''/);
  // Applied on every save (group, Personal Information, Spouse Information).
  assert.equal((view.match(/withSameAddress\(draft, draftParts\)/g) ?? []).length, 3);
  // Permanent first in the spouse's table too.
  assert.ok(view.indexOf("fSpouse.borrowerCell('spousePermanentAddress'") < view.indexOf("fSpouse.auto('spouse-address'"));
  const { createApplicationProfile: createApp } = load();
  assert.equal(createApp().representativeResidentialSameAsPermanent, '');
  assert.equal(createBorrowerProfile().spouseResidentialSameAsPermanent, '');
  assert.doesNotMatch(view, /Address Type: sample list until the official one is set/);
});

test('presented IDs show the ID images in the table (View) and use the shared document thumbnail in the edit', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  // In the table: an Image column — View (front / back) opens it full size.
  assert.match(view, /columns=\{\['Category', 'ID Type \/ No\.', 'Expiry', 'Image'\]\}/);
  assert.match(view, /idImageLinks\('primary'\)/);
  // One line per ID; values line up with the column titles.
  assert.match(view, /template="minmax\(0, 1fr\) minmax\(0, 1\.9fr\)/);
  assert.match(view, /const flush = \(node: ReactNode\) => <Box sx=\{\{ mx: -1, minWidth: 0 \}\}>/);
  assert.match(view, /'Selfie with ID',[\s\S]{0,200}selfieLink/);
  // View opens a modal, not a new tab.
  assert.match(view, /onClick=\{\(\) => setImagePreview\(\{ src, name \}\)\}/);
  assert.match(view, /<AdminImagePreviewDialog open=\{!!imagePreview\}/);
  const thumb = read('src/components/admin-ui/admin-document-thumb.tsx');
  assert.match(thumb, /export function AdminDocumentThumb/);
  assert.match(thumb, /export function AdminImagePreviewDialog/);
  assert.match(thumb, /<AdminImagePreviewDialog open=\{previewOpen\}/);
  const card = read('src/sections/admin/application-details-card.tsx');
  assert.doesNotMatch(card, /function DocumentPreview/);
  assert.match(card, /<AdminDocumentThumb/);
});

test('a changed ID gets its new image: upload / replace in the IDs edit, warned when missing, audited on the borrower', () => {
  const { hydrateBorrowerProfile, ID_IMAGE_SLOTS } = load();
  assert.deepEqual(JSON.parse(JSON.stringify(hydrateBorrowerProfile({}).idImages)), {});
  assert.deepEqual(JSON.parse(JSON.stringify(ID_IMAGE_SLOTS.map((item) => item.slot))), ['primaryFront', 'primaryBack', 'secondaryFront', 'secondaryBack']);
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /const idImage = \(slot: IdImageSlot\) => borrower\.idImages\[slot\] \?\? filedIdImage\(slot\)/);
  assert.match(view, /changed\(\['primary-id', 'primary-id-no'\]\) && !draftImages\.primaryFront\?\.length && 'Primary'/);
  assert.match(view, /title=\{`The \$\{stale\.join\(' and '\)\} ID changed`\}/);
  assert.match(view, /auditEntry\(`borrower\.idImage\.\$\{slot\}`/);
  assert.match(view, /idImages: \{ \.\.\.borrower\.idImages, \.\.\.images \}/);
  // Uploads use the admin dropzone (one image per slot), read as data URLs on Save.
  assert.match(view, /<AdminFileDropzone\s+single\s+imagesOnly/);
  assert.match(view, /await fileToDataUrl\(\(files as File\[\]\)\[0\]\)/);
  const dropzone = read('src/components/admin-ui/admin-file-dropzone.tsx');
  assert.match(dropzone, /onChange\(single \? accepted\.slice\(0, 1\) : \[\.\.\.files, \.\.\.accepted\]\)/);
});

test('editing is per group, in place: an Edit per group, one group open at a time, no dialog', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.doesNotMatch(view, /AdminCellInput|AdminCellSelect|AdminEditDialog/);
  // Personal Info: one Edit for its groups (2026-11-27) — no per-group Edit for contact / addresses.
  assert.doesNotMatch(view, /groupHeading\('(contact|addresses|ids|personal)'/);
  assert.doesNotMatch(view, /groupHeading\('(residential|permanent)'/);
  // Application Info has one Edit in its header (2026-11-26): Loan Information; Offered
  // Collateral edits row by row (2026-12-03, G45).
  assert.match(view, /title="Application Information"[\s\S]{0,300}onEdit=\{editing === APP_INFO_EDIT \? undefined : \(\) => startAppInfoEdit\(\)\}/);
  assert.doesNotMatch(view, /groupHeading\('application-info'/);
  assert.match(view, /saveLabel="Save Application Information"[\s\S]*\{groupFormFields\('application-info'\)\}/);
  assert.doesNotMatch(view, /listFormRows/);
  assert.match(view, /\{listHeading\('collaterals', 'Offered Collateral'\)\}/);
  assert.doesNotMatch(view, /<Section id=\{sectionId\('collateral'\)\}/);
  assert.match(view, /action=\{listAddButton\('loans'\)\}/);
  assert.match(view, /useState<string \| null>\(null\)/);
  assert.match(view, /<AdminInlineEdit/);
  const inline = read('src/components/admin-ui/admin-edit-dialog.tsx');
  assert.match(inline, /export function AdminInlineEdit/);
});

test('edit fields take the same format as elsewhere: ₱ NumericFormat, +63 mobile, TIN, dates, shared pick lists', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /<NumericFormat[\s\S]*thousandSeparator=","[\s\S]*TONE_COLORS\.info\.solid/);
  assert.match(view, /startAdornment: <InputAdornment position="start">\+63<\/InputAdornment>/);
  assert.match(view, /placeholder="000-000-000-000"/);
  assert.match(view, /'civil-status'[^\n]*\{ kind: 'select', options: CIVIL_STATUSES \}/);
  assert.match(view, /'birthday'[^\n]*\{ kind: 'date' \}/);
  assert.match(view, /'yearsEmployed'[^\n]*\{ kind: 'integer', suffix: 'years'/);
  // The field name sits on the field's border (outlined label), like the Call Report — not a separate label above.
  assert.match(view, /const common = \{ fullWidth: true, size: 'small' as const, label: fieldLabel/);
  assert.doesNotMatch(view, /AdminLabeledField/);
  // List rows use the same inputs.
  assert.match(view, /field\.options\s*\? \{ kind: 'select', options: field\.options \}\s*: \{ kind: field\.money \? 'money' : \(field\.kind \?\? 'text'\), placeholder, suffix: field\.suffix \}/);
  // One source for the pick lists — borrower onboarding and the profile.
  const options = read('src/utils/borrower-options.ts');
  for (const name of ['ID_TYPES', 'CIVIL_STATUSES', 'GENDERS', 'REFERRAL_SOURCES', 'EMPLOYMENT_STATUSES']) assert.match(options, new RegExp(`export const ${name} =`));
  assert.match(read('src/sections/auth/onboarding/step-personal-info.tsx'), /from 'src\/utils\/borrower-options'/);
  assert.match(read('src/sections/auth/onboarding/step-financial-info.tsx'), /from 'src\/utils\/borrower-options'/);
});

test('an empty profile list uses the shared table empty state with an Add button', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /<AdminTableEmptyState\s+compact\s+icon=\{config\.icon\}\s+title=\{config\.empty\}/);
  // Every empty list's Add opens a new entry in place (2026-12-03).
  assert.match(view, /action=\{<AdminAddEntryButton label=\{`Add \$\{config\.entry\}`\} onClick=\{\(\) => startRowAdd\(key\)\} \/>\}/);
  assert.match(view, /No collateral was offered on this application\. Use Add to record one\./);
});

test('collateral edit: Type is the shared pick list, Location a complete address in parts', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  const model = read('src/sections/admin/application-profile/application-profile.ts');
  assert.match(model, /export const COLLATERAL_TYPES = \['Real Estate', 'Chattel', 'Machineries'\]/);
  assert.match(view, /\{ key: 'type', label: 'Type', options: COLLATERAL_TYPES, width: \d+, inTable: false \}/);
  assert.match(view, /\{ key: 'location', label: 'Location', address: true \}/);
  // Fixed widths for the short columns; Location takes the rest.
  // A list entry's address uses the same parts editor as the profile's addresses; parts saved as locationParts.
  assert.match(view, /addressParts\(listParts\[entry\.id\]\?\.\[field\.key\] \?\? EMPTY_ADDRESS/);
  assert.match(view, /\[`\$\{field\}Parts`, listParts\[entry\.id\]\?\.\[field\] \?\? EMPTY_ADDRESS\]/);
  assert.match(model, /locationParts\?: AddressParts/);
});

test('Application Information comes before Personal Information; the sample-list note is gone', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.ok(view.indexOf('title="Application Information"') < view.indexOf('title="Personal Information"'));
  assert.ok(view.indexOf("label: 'Application Information'") < view.indexOf("'Personal Information', done: true"));
  // Complete sections get a green check in the Sections nav (required: nothing missing; lists: an entry).
  assert.match(view, /listDone\(profile\.loans\.length\)/);
  assert.match(read('src/components/admin-ui/admin-section-nav.tsx'), /item\.done &&/);
  assert.doesNotMatch(view, /sample lists until the official ones are set/);
});

test('Work Info: borrower and spouse work like the staging tab, then References', () => {
  const { createApplicationProfile, hydrateApplicationProfile, buildSampleApplicationProfile, EMPLOYMENT_TYPES } = load();
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  // Work Information: one Edit in its header for the borrower's work; References edit row by row (2026-12-03).
  for (const heading of ['<SubHeading>Borrower&apos;s Work Information</SubHeading>', '<SubHeading>Spouse&apos;s Work Information</SubHeading>', "{listHeading('references', 'References')}", 'saveLabel="Save Work Information"', "onEdit={editing === WORK_EDIT ? undefined : () => startWorkEdit()}"])
    assert.ok(view.includes(heading), heading);
  for (const text of ['Department & Job Title', 'Annual Gross Income', 'Length of Service / Operation', 'Employer / Business Name', 'Office Landline No.', 'Office E-mail', 'Employment Type', 'No. of Reg. Employees', 'No. of Contr. Employees', 'Unionized?', 'Shipname (if seafarer)'])
    assert.ok(view.includes(`'${text}'`), text);
  assert.deepEqual([...EMPLOYMENT_TYPES], ['Direct', 'Agency', 'Self-Employed']);
  assert.match(view, /saveFields\(registry\['work-info'\] \?\? \[\], draft, draftParts, \{\}\);\s*setEditing\(null\);/);
  // Work forms: job → employment → address → office contact → company; a pair fills its row.
  assert.match(view, /'work-info': \['employment-status', 'employmentType', 'position', 'employerName', 'employerContact', 'officeEmail', 'employerAddress'/);
  // The staging form's widths: a 12-track grid, each field a quarter / third / half / whole row.
  assert.match(view, /md: 'repeat\(12, minmax\(0, 1fr\)\)'/);
  assert.match(view, /gridColumn: def\.wide \? '1 \/ -1' : \{ md: `span \$\{def\.span \?\? 4\}` \}/);
  assert.match(view, /'Office E-mail', false, \{ kind: 'email', placeholder: 'name@company\.com', span: 3 \}/);
  // The work address is one plain field, not an address in parts.
  assert.ok(view.includes("fWork.cell('employerAddress', 'Employer / Company Address', false, { wide: true })"));
  assert.ok(view.includes("fSpouseWork.cell('spouseEmployerAddress', 'Employer / Company Address', false, { wide: true })"));
  // New fields and the References list exist on old sessions too.
  assert.equal(createApplicationProfile().spouseShipName, '');
  assert.deepEqual([...hydrateApplicationProfile({}).references], []);
  const sample = buildSampleApplicationProfile({ monthlyIncome: 45000, city: 'Makati', isBusinessLoan: false, hasCollateral: false, hasSpouse: true });
  assert.equal(sample.references.length, 2);
  assert.ok(sample.spouseEmployer && sample.employmentType);
});

test('Loans: the staging form — institution, facility, approved amount, balance, terms, maturity, collateral', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /\{ key: 'institution', label: 'Financial Institution', column: 'Institution \/ Facility', span: 4, sub: \(entry\) => entry\.facility \}/);
  assert.match(view, /\{ key: 'terms', label: 'Loan Terms', column: 'Terms \/ Maturity', kind: 'integer', suffix: 'months', span: 4, width: \d+, sub:/);
  assert.match(view, /\{ key: 'maturityDate', label: 'Maturity Date', column: 'Maturity', kind: 'date', span: 4, inTable: false \}/);
  assert.match(view, /gridColumn: \{ md: `span \$\{field\.span \?\? 12 \/ perRow\}` \}/);
  const { buildSampleApplicationProfile } = load();
  const [loan] = buildSampleApplicationProfile({ monthlyIncome: 45000, city: 'Makati', isBusinessLoan: false, hasCollateral: false }).loans;
  assert.deepEqual(Object.keys(loan), ['id', 'institution', 'facility', 'amount', 'balance', 'terms', 'maturityDate', 'collateral']);
});

test('every empty table / list in the profile uses the shared compact empty state', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.doesNotMatch(view, /color: '#98A1B3', px: 0\.5 \}\}>No /);
  for (const title of ['No spouse on the application'])
    assert.ok(view.includes(`title="${title}"`), title);
  assert.ok((view.match(/<AdminTableEmptyState\s+compact/g) ?? []).length >= 3);
});

test('profile fields use the same pick lists as the other pages', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  const options = read('src/utils/borrower-options.ts');
  assert.match(options, /export const ADDRESS_TYPES = \['Own', 'Rent', 'Rent-free'\]/);
  assert.match(options, /export const INCOME_SOURCE_TYPES = \['Business Income', 'Rental Income', 'Freelance\/Commission', 'Pension', 'Other'\]/);
  assert.match(read('src/sections/admin/credit-investigation/ci-report-consumer-sections.tsx'), /const INCOME_TYPE_OPTIONS = INCOME_SOURCE_TYPES;/);
  assert.match(view, /fInfo\.selectCell\('otherSourceOfFunds', 'Other Source of Funds', INCOME_SOURCE_TYPES[,)]/);
  assert.match(view, /key: 'collateral', label: 'Loan Collateral', column: 'Collateral', options: COLLATERAL_DECLARATION_OPTIONS\.map/);
  assert.match(view, /key: 'bank', label: 'Bank', column: 'Bank \/ Branch', options: \[\.\.\.PHILIPPINE_BANKS\], span: 4, width: \d+/);
  assert.doesNotMatch(view, /SAMPLE_ADDRESS_TYPE_OPTIONS/);
});

test('Credit Cards: the staging fields in the system format — issuer, ₱ limit / balance, expiry date', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /\{ key: 'issuer', label: 'Card Issuer', column: 'Card Issuer \/ Expiry', options: \[\.\.\.PHILIPPINE_BANKS\], span: 12, width: 270, sub:/);
  assert.match(view, /\{ key: 'balance', label: 'Outstanding Balance', money: true, span: 4, width: \d+ \}/);
  assert.match(view, /\{ key: 'expiryDate', label: 'Expiry Date', column: 'Expiry', kind: 'date', span: 4, inTable: false \}/);
  const { buildSampleApplicationProfile } = load();
  const [card] = buildSampleApplicationProfile({ monthlyIncome: 45000, city: 'Makati', isBusinessLoan: false, hasCollateral: false }).creditCards;
  assert.deepEqual(Object.keys(card), ['id', 'issuer', 'creditLimit', 'balance', 'expiryDate']);
});

test('list tables: a column width is a minimum and spare room is shared; an address list gives the address the rest', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /fields\.some\(\(each\) => each\.address\) \? `\$\{field\.width\}px` : `minmax\(\$\{field\.width\}px, 1fr\)`/);
});

test('dates in the profile tables read MM/DD/YYYY', () => {
  const { formatProfileDate } = load();
  assert.equal(formatProfileDate('2027-06-15'), '06/15/2027');
  assert.equal(formatProfileDate(''), '');
  assert.equal(formatProfileDate('June 2027'), 'June 2027');
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /field\.kind === 'date'\s*\? formatProfileDate\(value\)/);
  assert.match(view, /spec\.kind === 'date' \? formatProfileDate\(borrower\[key\]\)/);
});

test('Deposits: the staging fields in the system format', () => {
  const { buildSampleApplicationProfile } = load();
  const [deposit] = buildSampleApplicationProfile({ monthlyIncome: 45000, city: 'Makati', isBusinessLoan: false, hasCollateral: false }).deposits;
  assert.deepEqual(Object.keys(deposit), ['id', 'bank', 'branch', 'accountName', 'accountType', 'accountNumber', 'dateOpened', 'contactPerson', 'contactNumber']);
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /\{ key: 'dateOpened', label: 'Date Opened', kind: 'date', span: 4, inTable: false \}/);
  assert.match(view, /key: 'accountType', label: 'Account Type', column: 'Account Type \/ Opened', placeholder: 'e\.g\. Savings', span: 4, sub: \(entry\) => \(entry\.dateOpened \? `Opened \$\{formatProfileDate\(entry\.dateOpened\)\}`/);
  assert.match(view, /\{ key: 'contactNumber', label: 'Contact Number', placeholder: '\(02\) 8123 4567', span: 6, inTable: false \}/);
});

test('Co-Maker: added on the profile with the staging fields (no Age); Call Report co-makers still shown', () => {
  const { comakerName, buildSampleApplicationProfile, hydrateApplicationProfile } = load();
  assert.equal(comakerName({ prefix: 'Mr.', firstName: 'Jose', middleName: '', lastName: 'Santos', suffix: 'Jr.' }), 'Mr. Jose Santos Jr.');
  assert.deepEqual([...hydrateApplicationProfile({}).comakers], []);
  assert.equal(buildSampleApplicationProfile({ monthlyIncome: 45000, city: 'Makati', isBusinessLoan: false, hasCollateral: false }).comakers.length, 1);
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  // The universal co-maker fields (2026-12-28), three per row.
  assert.match(view, /\{ key: 'prefix', label: 'Prefix', options: PREFIXES, span: 4, inTable: false \}/);
  assert.match(view, /\{ key: 'monthlyIncome', label: 'Monthly Income', money: true, span: 4, inTable: false \}/);
  assert.match(view, /\{ key: 'completeAddress', label: 'Complete Address', span: 12, inTable: false \}/);
  assert.doesNotMatch(view, /key: 'age'/);
  assert.match(view, /\{ key: 'birthday', label: 'Birthdate', kind: 'date', span: 4, width: 110 \}/);
  assert.match(view, /\{ key: 'birthplace', label: 'Birthplace', span: 4 \}/);
  assert.match(view, /\{ key: 'citizenship', label: 'Citizenship', span: 4 \}/);
  assert.match(view, /\{ key: 'civilStatus', label: 'Civil Status', options: CIVIL_STATUSES, span: 4 \}/);
  // Every birthday field is labelled Birthdate.
  assert.doesNotMatch(view, /'Birthday'|'Birth Date'/);
  assert.match(view, /listTable\('comakers', 'Co-Makers'/);
  // The Call Report's co-makers are collated into the one Co-Maker table — no "From the Call Report" label.
  assert.doesNotMatch(view, /From the Call Report/);
  assert.match(view, /const entries = \[\.\.\.stored, \.\.\.\(listExtra\[key\] \?\? \[\]\)\];/);
  assert.match(view, /comakers: review\.callReport\.comakerChanges/);
  // One prefix list for the preliminary application and the profile.
  assert.match(read('src/utils/borrower-options.ts'), /export const PREFIXES = \['Mr\.', 'Ms\.', 'Mrs\.', 'Dr\.', 'Engr\.', 'Atty\.'\]/);
  assert.doesNotMatch(read('src/sections/auth/preliminary-application-view.tsx'), /const PREFIXES = /);
});

test('profile lists edit row by row in place (G45) — Add beside the heading, Edit / Remove per row', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  // An empty list has only its empty state's Add; a list with rows has Add beside its heading.
  assert.match(view, /if \(!hasRows \|\| rowAddId\(key\)\) return null;/);
  for (const key of ['loans', 'creditCards', 'deposits', 'comakers']) assert.ok(view.includes(`action={listAddButton('${key}')}`), key);
  for (const key of ['collaterals', 'references']) assert.ok(view.includes(`{listHeading('${key}'`), key);
  assert.match(view, /\{listHeading\(key, title\)\}\s*\{listTable\(key, title\)\}/);
  // Row Edit opens AdminTableEditPanel right under the row; Remove asks first; both neutral icons.
  assert.match(view, /rowDetail=\{\(index\) =>\s*editId && stored\[index\]\?\.id === editId \? \(\s*<AdminTableEditPanel/);
  assert.match(view, /onClick=\{\(\) => setRowToRemove\(\{ key, id: stored\[index\]\.id \}\)\}\s*sx=\{adminRowIconButtonSx\}/);
  assert.match(view, /solar:pen-bold-duotone[\s\S]*solar:trash-bin-minimalistic-bold-duotone/);
  // The Call Report's co-makers stay read-only — no actions on their rows.
  assert.match(view, /index < stored\.length \? \(/);
  assert.doesNotMatch(view, /listEdit\(|editableList\(/);
});

test('optional sections carry no "Optional" badge', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.doesNotMatch(view, /label="Optional"/);
  assert.match(view, /if \(!required\.length\) return null;/);
});

test('Promissory Notes are a group in Documents (no section of their own); Add Document named Promissory Note joins them', () => {
  const { hydrateApplicationProfile } = load();
  assert.deepEqual([...hydrateApplicationProfile({}).promissoryNotes], []);
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.doesNotMatch(view, /id=\{sectionId\('promissory-notes'\)\}/);
  assert.doesNotMatch(view, /label: 'Promissory Notes'/);
  assert.match(view, /\.\.\.stepDocuments\.map\(\(doc\) => \(\{ \.\.\.doc, added: false \}\)\),\n    \.\.\.promissoryRows,\n  \];/);
  assert.match(view, /step: 'Promissory Notes',/);
  // Delete routes a note to the notes, anything else added to the documents.
  assert.match(view, /promissoryIds\.has\(doc\.id\) \? setNoteToDelete\(doc\.id\) : setDocumentToDelete\(doc\.id\)/);
  assert.match(view, /title="Delete this promissory note\?"/);
  assert.match(view, /if \(\/\^promissory notes\?\$\/i\.test\(added\.name\)\)/);
  assert.match(view, /showToast\('Promissory note added'\);/);
  assert.match(view, /\['Promissory Note', \.\.\.DOCUMENT_NAME_SUGGESTIONS/);
});

function loadDocuments() {
  const exports = {};
  const require = () => ({ APPRAISAL_DOC_META: [], FINANCIAL_EVALUATION_DOC_META: [], CREDIT_INVESTIGATION_DOC_META: [{ key: 'cic-check', label: 'CIC Check' }] });
  runInNewContext(
    ts.transpileModule(read('src/sections/admin/application-profile/application-documents.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText,
    { exports, require }
  );
  return exports;
}

test('Documents collects every file uploaded in the steps, with what can be opened', () => {
  const { collectStepDocuments } = loadDocuments();
  const doc = (over) => ({ key: 'cic-check', status: 'verified', aiNote: '', fileName: null, fileUrl: null, uploadedAt: null, uploadedBy: null, remarks: '', reviewed: false, ...over });
  const payment = (over) => ({ paymentMethod: null, depositedTo: null, orNumber: '', orDate: '', attachmentFileName: null, attachmentFileUrl: null, remarks: '', paidAt: null, ...over });
  const rows = collectStepDocuments(
    { personalInfo: { idFile: 'data:image/png;base64,AA', idFileBack: null }, selfiePhoto: 'data:image/png;base64,BB', financialInfo: null, submittedAt: '2026-11-11T02:00:00Z' },
    {
      creditChecking: { justificationDocument: { fileName: 'why.pdf', fileData: 'data:application/pdf;base64,CC' }, justificationText: 'Cleared' },
      cibiForm: { reportFiles: [{ id: 'cibi-1', fileName: 'cibi.pdf', fileData: 'data:x', uploadedAt: '2026-11-12T00:00:00Z', rows: [] }] },
      loandexFiles: [], cicFiles: [], cmapFiles: [], nfisBapFiles: [], pgfcExposureFiles: [],
      decisionHistory: [{ kind: 'reconsideration', step: 'Initial Credit Checking', at: '2026-11-12T00:00:00Z', by: 'Ramon Cruz', remarks: 'Proof', files: [{ fileName: 'proof.jpg', fileData: 'data:image/jpeg;base64,DD' }] }],
      requirementChecklist: { documents: [doc({ fileName: 'cic.pdf', fileUrl: '/assets/documents/sample-local-pdf.pdf', uploadedAt: new Date(0).toISOString() }), doc({ key: 'unused' })], appraisalGroups: [] },
      creditInvestigation: { documents: [], report: { consumerDocuments: [], commercialDocuments: [], transcriptFileName: 'ci.txt', transcriptUploadedAt: null }, ciFeePayment: payment({ attachmentFileName: 'or.jpg', attachmentFileUrl: 'blob:x', paidAt: '2026-11-13T00:00:00Z' }) },
      appraisal: { reportBundles: [] },
      bankStatements: [{ statementFileName: 'bpi-oct.pdf', statementUploadedAt: '2026-11-13T00:00:00Z' }],
      additionalFinancialFiles: [{ id: 'f1', fileName: 'itr.pdf', fileData: 'data:y', remarks: '2025 ITR', uploadedAt: '2026-11-13T00:00:00Z' }],
    }
  );
  const labels = [...rows].map((row) => `${row.step} | ${row.label}`);
  assert.deepEqual(labels, [
    'Borrower Application | Valid ID — front',
    'Borrower Application | Selfie with ID',
    'Initial Credit Checking | Justification document',
    'Initial Credit Checking | CIBI report',
    'Initial Credit Checking | Decision proof',
    'Requirement Checklist | CIC Check',
    'Credit Investigation | CI transcript',
    'Credit Investigation | CI fee — proof of payment',
    'Financial Evaluation | Bank statement',
    'Financial Evaluation | Additional financial file',
  ]);
  // A name-only file has nothing to open; a placeholder (epoch) time reads as unknown.
  assert.equal(rows.find((row) => row.label === 'Bank statement').href, null);
  assert.equal(rows.find((row) => row.label === 'CIC Check').uploadedAt, null);
  assert.equal(rows.find((row) => row.label === 'Additional financial file').remarks, '2025 ITR');
});

test('Documents section: every file grouped by step, View / Download, Delete for added ones, Add with remarks', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  // The documents view is shared with the Legal page (2026-11-26): step-documents-browser.tsx.
  const browser = read('src/sections/admin/application-profile/step-documents-browser.tsx');
  assert.match(view, /const stepDocuments = collectStepDocuments\(application, review\);/);
  assert.match(view, /<StepDocumentsBrowser\s+documents=\{allDocuments\}\s+openSteps=\{\['Added on the profile', 'Promissory Notes'\]\}/);
  // Option 1 — a file list (not a table): type icon, name, file · date · who, the remark when present.
  assert.match(browser, /<AdminFileTypeBadge fileName=\{doc\.fileName\} href=\{doc\.href\} \/>/);
  // The same badge for a picked file in the upload dropzone.
  assert.match(read('src/components/admin-ui/admin-file-dropzone.tsx'), /<AdminFileTypeBadge fileName=\{file\.name\} \/>/);
  assert.match(browser, /\[doc\.fileName, doc\.uploadedAt \? shortDate\(doc\.uploadedAt\) : null, doc\.uploadedBy/);
  // Option A: one collapsible card per step (closed except the openSteps), groups inside
  // (Main documents / each collateral), and a search that opens the matching groups.
  assert.match(browser, /const open = needle \? true : \(openGroups\[step\] \?\? openSteps\.includes\(step\)\);/);
  assert.match(browser, /<CollapsibleSection\s+title=\{step\}/);
  assert.match(browser, /placeholder="Search a document, file name or remark…"/);
  assert.match(browser, /title="No matching documents"/);
  assert.match(browser, /downloadAdminFile\(doc\.href, doc\.fileName\)/);
  assert.match(browser, /disabled=\{!doc\.added\}/);
  assert.match(view, /title="Delete this document\?"/);
  // Add Document: a header button opens one new document above the list (which stays in view);
  // Save stays disabled until it has a name and a file.
  assert.match(view, /action=\{!newDocument && !!allDocuments\.length && <AddButton label="Add Document" onClick=\{openAddDocument\} \/>\}/);
  assert.match(view, /saveDisabled=\{!newDocument\.name\.trim\(\) \|\| !newDocument\.file\}/);
  assert.match(read('src/components/admin-ui/admin-edit-dialog.tsx'), /disabled=\{saveDisabled\}/);
  assert.match(read('src/components/admin-ui/admin-document-thumb.tsx'), /export function downloadAdminFile\(src: string, fileName: string\)/);
});

test('Requirement Checklist files are grouped: Main documents, then one group per collateral', () => {
  const src = read('src/sections/admin/application-profile/application-documents.ts');
  assert.match(src, /group: 'Main documents'/);
  assert.match(src, /group: `Collateral \$\{group\.tctNumber \|\| group\.id\}`/);
});

test('Add Document: the name suggests the app\'s document names as you type, and any name works', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /<Autocomplete\s+freeSolo/);
  assert.match(view, /options=\{documentNameOptions\}/);
  const { DOCUMENT_NAME_SUGGESTIONS } = loadDocuments();
  assert.deepEqual([...DOCUMENT_NAME_SUGGESTIONS], ['CIC Check']);
});

test('every save / add / delete shows the floating Saved message (AdminToast)', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /const \{ showToast, toastElement \} = useAdminToast\(\);/);
  assert.match(view, /showToast\(`\$\{title\} saved`\);/);
  assert.match(view, /showToast\('Document added'\);/);
  assert.match(view, /showToast\('Document deleted', 'deleted'\);/);
  assert.match(read('src/components/admin-ui/admin-toast.tsx'), /autoHideDuration=\{2500\}/);
});

test('sample data includes a signed promissory note (the app sample PDF)', () => {
  const { buildSampleApplicationProfile } = load();
  const [note] = buildSampleApplicationProfile({ monthlyIncome: 45000, city: 'Makati', isBusinessLoan: false, hasCollateral: false, officer: 'Ramon Cruz' }).promissoryNotes;
  assert.equal(note.file, '/assets/documents/sample-local-pdf.pdf');
  assert.equal(note.uploadedBy, 'Ramon Cruz');
  assert.ok(note.remarks);
});

test('profile tables: no shaded first column, dashed lines between rows', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.equal((view.match(/<FieldColumnTable\s+labelColumn=\{false\}\s+dashed/g) ?? []).length, (view.match(/<FieldColumnTable/g) ?? []).length);
  const field = read('src/components/admin-ui/report-field.tsx');
  assert.match(field, /`1px \$\{dashed \? 'dashed' : 'solid'\} #EEF0F5`/);
  assert.match(field, /bgcolor: labelColumn && cellIndex === 0 \? '#FAFBFD' : 'transparent'/);
});

test('Documents: "Added on the profile" is the first group, newest first', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  const block = view.slice(view.indexOf('const allDocuments'), view.indexOf('const documentMatches'));
  assert.ok(block.indexOf('profile.addedDocuments') < block.indexOf('...stepDocuments'));
  assert.match(block, /\.slice\(\)\s*\.reverse\(\)/);
});

test('the Delete icon in the file lists is the same colour as View / Download (the confirm button stays red)', () => {
  const browser = read('src/sections/admin/application-profile/step-documents-browser.tsx');
  assert.match(browser, /onClick=\{\(\) => onDelete\(doc\)\}>/);
  assert.doesNotMatch(browser, /onDelete\(doc\)\} sx=\{\{ color: '#D92D20' \}\}/);
});

test('Deposits table: bank over branch, contact person over number', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  // Bank with the branch under it; Contact Person with the number under it.
  assert.match(view, /key: 'bank', label: 'Bank', column: 'Bank \/ Branch', options: \[\.\.\.PHILIPPINE_BANKS\], span: 4, width: \d+, sub: \(entry\) => entry\.branch \}/);
  assert.match(view, /\{ key: 'contactPerson', label: 'Contact Person', column: 'Contact Person \/ No\.', span: 6, sub: \(entry\) => entry\.contactNumber \}/);
  assert.match(view, /\{ key: 'branch', label: 'Branch', span: 4, inTable: false \}/);
});

test('tables lead with the field that identifies an entry (tableOrder), separate from the form order', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /tableOrder: \['refNo', 'marketValue', 'location'\]/);
  assert.match(view, /tableOrder: \['bank', 'accountNumber', 'accountName', 'accountType', 'contactPerson'\]/);
  assert.match(view, /tableOrder: \['name', 'birthday', 'birthplace', 'civilStatus', 'citizenship'\]/);
  assert.match(view, /order \? \[\.\.\.shown\]\.sort\(\(a, b\) => order\.indexOf\(a\.key\) - order\.indexOf\(b\.key\)\) : shown/);
});

test('tables pair a detail under what it belongs to (stackedCell), References keep their three columns', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /function stackedCell\(value: ReactNode, sub\?: ReactNode\)/);
  assert.match(view, /return field\.sub \? stackedCell\(shown, subLine\) : shown;/);
  assert.match(view, /column: 'TCT \/ Ref\. No\. · Type'/);
  assert.match(view, /column: 'Account No\.', span: 4 \}/);
  assert.match(view, /\{ key: 'accountName', label: 'Account Name', span: 4 \}/);
  assert.doesNotMatch(view, /'Occupation \/ Employer'/);
  assert.match(view, /\{ key: 'details', label: 'Reference Details' \},\n      \{ key: 'relation', label: 'Relation' \},/);
});

test('Borrower Profile: the current application number opens its Application Profile, which has View Application', () => {
  const applicant = read('src/sections/admin/applicant-profile-view.tsx');
  assert.match(applicant, /currentProfileHref=\{isLive \? paths\.admin\.applicationProfile\(encodeURIComponent\(signUpData\.email\)\) : undefined\}/);
  assert.match(applicant, /entry\.isCurrent && currentProfileHref \?/);
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  assert.match(view, /href=\{stage\.href\(id\)\}/);
  assert.match(view, />\s*View Application\s*</);
});

test('Presented IDs: one View opens Front and Back together in one modal', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  const dialog = read('src/components/admin-ui/admin-document-thumb.tsx');
  assert.match(view, /\.\.\.\(front \? \[\{ src: front, label: 'Front' \}\] : \[\]\),\s*\.\.\.\(back \? \[\{ src: back, label: 'Back' \}\] : \[\]\),/);
  assert.doesNotMatch(view, /viewLink\(back, `\$\{name\} — Back`, 'Back'\)/);
  assert.match(view, /images=\{imagePreview\?\.images\}/);
  assert.match(dialog, /images\?: \{ src: string; label: string \}\[\];/);
});

test('business loan: Business Information like the staging Business tab — three groups, one Edit', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  const { createApplicationProfile, buildSampleApplicationProfile, buildSampleBorrowerProfile } = load();
  assert.match(view, /title="Business Information"/);
  assert.match(view, /\{ id: sectionId\('business'\), label: 'Business Information'/);
  for (const heading of ['<SubHeading>Business Details</SubHeading>', '<SubHeading>Contact Details</SubHeading>', '<SubHeading>Business Address Details</SubHeading>', 'saveLabel="Save Business Information"'])
    assert.ok(view.includes(heading), heading);
  for (const field of ["'Business Owner'", "'Type of Business'", "'SEC / DTI Registration No.'", "'SEC / DTI Date Registered'", "'SEC / DTI Expiry Date'", "'UMID / SSS No.'", "'With Active Check'", "'No. of Reg. Employees'", "'No. of Contr. Employees'", "'Unionized?'", "'Business Website'", "fBusinessContact.cell('businessMobile'", "fBusinessContact.cell('businessEmail'", "{ partOf: 'businessAddress' }"])
    assert.ok(view.includes(field), field);
  // The business details left the business Borrower Profile.
  assert.ok(!view.includes("fBorrowerBiz.borrowerCell('secDtiRegNo'") && !view.includes("fBorrowerBiz.auto('business-type'"));
  for (const key of ['withActiveCheck', 'businessMobile', 'businessTel', 'businessEmail', 'businessAddressType', 'businessAddressInsured']) assert.equal(createApplicationProfile()[key], '', key);
  // Sample data fills them.
  const sample = buildSampleApplicationProfile({ monthlyIncome: 50000, city: 'Makati', isBusinessLoan: true, hasCollateral: false, hasSpouse: false, officer: 'X' });
  for (const key of ['withActiveCheck', 'businessMobile', 'businessTel', 'businessEmail', 'businessAddressType', 'businessAddressInsured', 'businessRegEmployees', 'businessContrEmployees', 'businessUnionized']) assert.ok(sample[key], key);
  // The business's own counts, apart from the employer's (Work Information).
  assert.ok(view.includes("fBusiness.cell('businessRegEmployees'") && view.includes("fBusiness.selectCell('businessUnionized'"));
  assert.ok(buildSampleBorrowerProfile(true, false).companyWebsite);
});

test('personal loan: Work Information, Business Information, then Spouse Information (page and nav)', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  // Business Information on both loan types — one shared builder.
  assert.equal((view.match(/\{businessInformation\(\)\}/g) ?? []).length, 2);
  assert.ok(view.indexOf("label: 'Work Information'") < view.indexOf("label: 'Business Information', done: !!profile.businessName.trim()"));
  assert.ok(view.indexOf("label: 'Business Information', done: !!profile.businessName.trim()") < view.indexOf("label: 'Spouse Information'"));
  assert.ok(view.indexOf('title="Work Information"') < view.indexOf('title="Spouse Information"'));
  assert.ok(view.indexOf("label: 'Work Information'") < view.indexOf("label: 'Spouse Information'"));
});

test('Trade References sit under Business Information; no Representative section (2026-11-27)', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  const { createApplicationProfile, hydrateApplicationProfile, buildSampleApplicationProfile } = load();
  assert.equal((view.match(/\{businessInformation\(\)\}\s*(?:\{\/\*[\s\S]*?\*\/\}\s*)?\{tradeReferencesSection\(\)\}/g) ?? []).length, 2);
  assert.match(view, /\{tradeReferencesSection\(\)\}/);
  assert.doesNotMatch(view, /representativeSection|label: 'Representative'|requiredTabs\.add\('representative'\)/);
  for (const text of ["tradeList('topCustomers', 'Top Customer')", "tradeList('topSuppliers', 'Top Supplier')", "tradeList('tradeReferences', 'Business Reference')", "{ key: 'contactPerson', label: 'Contact Person' }", "{ key: 'designation', label: 'Designation' }"])
    assert.ok(view.includes(text), text);
  assert.deepEqual([...createApplicationProfile().topCustomers], []);
  assert.deepEqual([...hydrateApplicationProfile({}).topSuppliers], []);
  const sample = buildSampleApplicationProfile({ monthlyIncome: 45000, city: 'Makati', isBusinessLoan: false, hasCollateral: false });
  assert.ok(sample.topCustomers.length && sample.topSuppliers.length && sample.tradeReferences.length);
});

test('application list: the loan number opens the Application Profile, the name the Applicant Profile', () => {
  const list = read('src/sections/admin/application-list-view.tsx');
  const cell = read('src/components/admin-ui/admin-table.tsx');
  assert.match(list, /onTitleClick=\{\(event\) => handleNameClick\(row, event\)\}/);
  assert.match(list, /onSubtitleClick=\{row\.isLive \? \(event\) => handleLoanNumberClick\(row, event\) : undefined\}/);
  assert.match(list, /const handleLoanNumberClick = \(row: ListRow, event: React\.MouseEvent\) => \{\s*event\.stopPropagation\(\);\s*router\.push\(paths\.admin\.applicationProfile\(/);
  assert.match(cell, /onSubtitleClick\?: \(event: React\.MouseEvent\) => void;/);
});

test('Loan Information: its four editable fields on one line in the form', () => {
  const view = read('src/sections/admin/application-profile/application-profile-view.tsx');
  for (const field of ["fInfo.selectCell('branch', 'Branch', SAMPLE_BRANCH_OPTIONS, { span: 3 })", "fInfo.selectCell('industryType', 'Industry Type', SAMPLE_INDUSTRY_OPTIONS, { span: 3 })", "fInfo.cell('aveSalesIncome', 'Ave. Sales Income', true, { span: 3 })", "fInfo.selectCell('otherSourceOfFunds', 'Other Source of Funds', INCOME_SOURCE_TYPES, { span: 3 })"])
    assert.ok(view.includes(field), field);
});
