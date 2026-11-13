import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });
const jsxRuntime = { jsx, jsxs: jsx, Fragment: 'Fragment' };

function transpile(relativePath) {
  const source = readFileSync(new URL(relativePath, import.meta.url), 'utf8');
  return ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
}

function loadModule(relativePath, modules, globals = {}) {
  const exports = {};
  runInNewContext(transpile(relativePath), {
    exports,
    ...globals,
    require(name) {
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      assert.ok(name in modules, `Unexpected import: ${name}`);
      return modules[name];
    },
  });
  return exports;
}

const creditInvestigationDocs = loadModule('../src/sections/admin/credit-investigation-docs.ts', {});

const layoutTokens = {
  formatAdminDate: (value) => value ?? '',
  adminCardSx: { marker: 'compact-card' },
  adminPageSx: { marker: 'compact-page' },
  ADMIN_CARD_STACK_SPACING: 2,
  ADMIN_CARD_HEADING_GAP: 0,
  adminTypographySx: {
    cardTitle: { marker: 'card-title', fontSize: 16, fontWeight: 800 },
    cardSubtitle: { marker: 'card-subtitle', fontSize: 13.5 },
    denseSubtitle: { marker: 'dense-subtitle', fontSize: 12 },
  },
  outlinedNavyButtonSx: {},
  iconButtonBorderedSx: {},
  AI_REVIEW_RISK_STYLES: {
    good: { label: 'Ready' },
    watch: { label: 'Almost ready' },
    high: { label: 'Not ready' },
  },
};

function makeDoc(key, status) {
  const missing = status === 'missing';
  return {
    key,
    status,
    aiNote: missing ? '' : 'Looks consistent.',
    fileName: missing ? null : 'sample.pdf',
    fileUrl: missing ? null : '/sample.pdf',
    uploadedAt: missing ? null : '2026-10-28T00:00:00.000Z',
    uploadedBy: missing ? null : 'Officer',
    remarks: '',
    reviewed: false,
  };
}

function makeReview({ ciFeeStatus = 'approved', reportType = '', customDocs = [] } = {}) {
  return {
    requirementChecklist: {
      documents: creditInvestigationDocs.CREDIT_INVESTIGATION_DOC_META.map((meta) => makeDoc(meta.key, 'verified')),
    },
    creditInvestigation: {
      documents: customDocs,
      ciFeeStatus,
      outreachMessages: [],
      report: { type: reportType, transcriptFileName: null },
    },
    callReport: { comakers: [] },
  };
}

// useState call order inside CreditInvestigationView.
const STATE = { addDocOpen: 1 };

function renderView({ review = makeReview(), state = {} } = {}) {
  let stateIndex = 0;
  const modules = {
    react: {
      useRef: (current) => ({ current }),
      useMemo: (factory) => factory(),
      useState: (initial) => {
        const index = stateIndex;
        stateIndex += 1;
        const value = index in state ? state[index] : typeof initial === 'function' ? initial() : initial;
        return [value, () => {}];
      },
      useEffect: () => {},
    },
    'react/jsx-runtime': jsxRuntime,
    'next/navigation': { useRouter: () => ({ push: () => {} }) },
    'react-dropzone': { useDropzone: () => ({ getRootProps: () => ({}), getInputProps: () => ({}) }) },
    'src/routes/paths': {
      paths: { admin: { appraisal: () => '/appraisal', reconsideration: () => '/reconsideration' } },
    },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review,
        adminUser: null,
        setCreditInvestigation: () => {},
        setCiReport: () => {},
        addCreditInvestigationDocument: () => {},
        removeCreditInvestigationDocument: () => {},
        addCiOutreachMessage: () => {},
      }),
      createEmptyPaymentDetails: () => ({}),
    },
    'src/auth/registration-context': {
      useRegistration: () => ({
        signUpData: { email: 'maria@example.com', firstName: 'Maria', lastName: 'Santos' },
        application: { personalInfo: {}, financialInfo: {}, loanType: 'personal' },
      }),
    },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/file-thumbnail': { FileThumbnail: 'FileThumbnail' },
    'src/components/custom-dialog': {
      ConfirmDialog: 'ConfirmDialog',
      confirmDialogActionToneSx: { default: {}, destructive: {} },
    },
    'src/components/collapsible-section': {
      CollapsibleSection: 'CollapsibleSection',
      CollapsibleSectionBadge: 'CollapsibleSectionBadge',
    },
    'src/components/admin-ui': { AiReviewCard: 'AiReviewCard', ...layoutTokens },
    'src/layouts/admin/page-actions-context': { useRegisterPageActions: () => {} },
    './application-review-header': { ApplicationReviewHeader: 'ApplicationReviewHeader' },
    './application-details-card': { ApplicationDetailsCard: 'ApplicationDetailsCard' },
    './requirement-doc-row': { RequirementDocRow: 'RequirementDocRow' },
    './request-documents-drawer': { RequestDocumentsDrawer: 'RequestDocumentsDrawer' },
    './credit-investigation/ci-fee-card': { CiFeeCard: 'CiFeeCard' },
    './credit-investigation/ci-report-card': { CiReportCard: 'CiReportCard' },
    './credit-investigation/ci-report-preview-dialog': { CiReportPreviewDialog: 'CiReportPreviewDialog' },
    './credit-investigation/sample-ci-report': {
      buildSampleCiReportFields: () => ({}),
      buildClearedSampleCiReportFields: () => ({}),
      SAMPLE_CI_TRANSCRIPT_FILE_NAME: 'sample.txt',
    },
    './credit-investigation/credit-investigation-doc-row': {
      ReadOnlyRequirementDocRow: 'ReadOnlyRequirementDocRow',
    },
    './credit-investigation-risk': {
      buildCreditInvestigationSummary: () => ({ level: 'watch', summary: 'Summary.', recommendation: 'Do it.' }),
    },
    './credit-investigation-docs': creditInvestigationDocs,
  };
  const { CreditInvestigationView } = loadModule('../src/sections/admin/credit-investigation-view.tsx', modules);
  return CreditInvestigationView();
}

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return findAll(node.type(node.props), predicate);
  // CiReportCard is mocked, so also walk its `footer` slot (Preview + decision).
  return [
    ...(predicate(node) ? [node] : []),
    ...findAll(node.props?.children, predicate),
    ...findAll(node.props?.footer, predicate),
  ];
}

function textContent(node) {
  if (Array.isArray(node)) return node.map(textContent).join('');
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node !== 'object') return String(node);
  return textContent(node.props?.children);
}

const findButton = (tree, label) =>
  findAll(tree, (node) => node.type === 'Button' && textContent(node.props.children) === label)[0];
const findText = (tree, text) =>
  findAll(tree, (node) => node.type === 'Typography' && textContent(node) === text)[0];

function assertCompactHeading(tree, titleText, subtitleStart) {
  const title = findText(tree, titleText);
  assert.equal(title.props.sx.marker, 'card-title', titleText);
  assert.equal(title.props.sx.fontWeight, 800, titleText);
  assert.equal(title.props.sx.mb ?? 0, 0, titleText);
  const subtitle = findAll(
    tree,
    (node) => node.type === 'Typography' && textContent(node).startsWith(subtitleStart)
  )[0];
  assert.equal(subtitle.props.sx.marker, 'dense-subtitle', titleText);
  assert.equal(subtitle.props.sx.mt ?? 0, 0, titleText);
}

// ----------------------------------------------------------------------
// Page view.

test('Credit Investigation uses the compact admin page shell', () => {
  const tree = renderView();
  assert.equal(tree.type, 'Container');
  assert.equal(tree.props.maxWidth, 'lg');
  assert.equal(tree.props.sx.marker, 'compact-page');

  const reviewHeader = findAll(tree, (node) => node.type === 'ApplicationReviewHeader')[0];
  assert.equal(reviewHeader.props.hideApplicationCard, true);

  const workflowStack = findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      Array.isArray(node.props.children) &&
      node.props.children[0]?.type === 'ApplicationDetailsCard'
  )[0];
  assert.equal(workflowStack.props.spacing, 2);
  const details = workflowStack.props.children[0];
  assert.equal(details.props.collapsible, true);
  assert.equal(details.props.officerNotesProcess, 'Credit Investigation');
});

test('Document Checklist uses the compact section heading and row rhythm', () => {
  const customDocs = [{ ...makeDoc('custom-1', 'verified'), isCustom: true, label: 'Barangay Clearance' }];
  const tree = renderView({ review: makeReview({ customDocs }) });
  const section = findAll(tree, (node) => node.type === 'CollapsibleSection')[0];
  assert.equal(section.props.title, 'Document Checklist');
  assert.equal(section.props.titleFontWeight, 800);
  assert.equal(section.props.bodySx.pt, 2);
  assert.ok(findButton(section.props.headerAction, 'Request Documents'));

  const groups = section.props.children;
  assert.equal(groups.props.spacing, 2);
  const rowStacks = findAll(
    groups,
    (node) =>
      node.type === 'Stack' &&
      [node.props.children]
        .flat(2)
        .some((child) => child?.type === 'ReadOnlyRequirementDocRow' || child?.type === 'RequirementDocRow')
  );
  assert.ok(rowStacks.length >= 2);
  for (const stack of rowStacks) assert.equal(stack.props.spacing, 1);
});

test('the Add document form uses compact 13px roles', () => {
  const tree = renderView({ state: { [STATE.addDocOpen]: true } });
  const title = findText(tree, 'Add document');
  assert.equal(title.props.sx.fontSize, 13);
  assert.equal(title.props.sx.fontWeight, 700);
  const subtitle = findAll(
    tree,
    (node) => node.type === 'Typography' && textContent(node).startsWith('Attach a document')
  )[0];
  assert.equal(subtitle.props.sx.fontSize, 12);
  const field = findAll(tree, (node) => node.type === 'TextField' && node.props.placeholder === 'e.g. Barangay Clearance')[0];
  assert.equal(field.props.sx['& .MuiOutlinedInput-root'].fontSize, 13);
  assert.equal(findButton(tree, 'Add').props.disabled, true);
});

test('AI Review renders in compact density with the shared card shell', () => {
  const tree = renderView();
  const aiReview = findAll(tree, (node) => node.type === 'AiReviewCard')[0];
  assert.equal(aiReview.props.sx.marker, 'compact-card');
  assert.equal(aiReview.props.density, 'compact');
  assert.equal(aiReview.props.title, 'AI Review, Summary & Recommendation');
  assert.equal(aiReview.props.summary, 'Summary.');
  assert.equal(aiReview.props.recommendation, 'Do it.');
});

test('the CI Report locks until the CI Fee is resolved', () => {
  const locked = renderView({ review: makeReview({ ciFeeStatus: 'not-requested' }) });
  assert.equal(findAll(locked, (node) => node.type === 'CiReportCard').length, 0);
  const notice = findAll(
    locked,
    (node) => node.type === 'Typography' && textContent(node).startsWith('Resolve the Credit Investigation Fee above')
  )[0];
  assert.equal(notice.props.sx.fontSize, 13);

  const unlocked = renderView({ review: makeReview({ ciFeeStatus: 'not-applicable' }) });
  assert.equal(findAll(unlocked, (node) => node.type === 'CiReportCard').length, 1);
  // Preview and the decision card live in the CI Report's column (footer).
  const footer = findAll(unlocked, (node) => node.type === 'CiReportCard')[0].props.footer;
  assert.ok(findButton(footer, 'Preview Report'));
  assert.ok(findButton(footer, 'Proceed'));
  assert.ok(findButton(locked, 'Proceed'), 'decision card still shows while locked');
  assert.equal(findButton(unlocked, 'Preview Report').props.disabled, true);
  const typed = renderView({ review: makeReview({ reportType: 'consumer' }) });
  assert.equal(findButton(typed, 'Preview Report').props.disabled, false);
});

test('Decision card uses the compact heading and a 16px gap before actions', () => {
  const tree = renderView();
  assertCompactHeading(tree, 'Proceed application?', 'Decide whether to proceed');
  const actions = findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      !!findButton(node, 'Proceed') &&
      !!findButton(node, 'Disapprove') &&
      findAll(node, (child) => child.type === 'Button').length === 2
  )[0];
  assert.equal(actions.props.sx.mt, 2);
});

test('dialogs use compact field and heading roles', () => {
  const tree = renderView({ review: makeReview({ reportType: 'consumer' }) });
  const dialogs = findAll(tree, (node) => node.type === 'ConfirmDialog');
  assert.equal(dialogs.length, 2);
  for (const dialog of dialogs) {
    const field = dialog.props.content;
    assert.equal(field.props.multiline, true);
    assert.equal(field.props.sx['& .MuiOutlinedInput-root'].fontSize, 13);
  }
  // The preview dialog is the shared CiReportPreviewDialog (also used by
  // the CI Fee approval page); its 16/800 cardTitle is guarded at source level.
  assert.equal(findAll(tree, (node) => node.type === 'CiReportPreviewDialog').length, 1);
});

// ----------------------------------------------------------------------
// Child cards.

test('read-only document rows use the compact 13px label and 12/10px shell', () => {
  const modules = {
    'react/jsx-runtime': jsxRuntime,
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/admin-ui': { StatusBadge: 'StatusBadge', ...layoutTokens },
  };
  const { ReadOnlyRequirementDocRow } = loadModule(
    '../src/sections/admin/credit-investigation/credit-investigation-doc-row.tsx',
    modules
  );
  for (const status of ['missing', 'needs-review', 'verified']) {
    const row = ReadOnlyRequirementDocRow({ label: 'CIC Check', doc: makeDoc('cicCheck', status), applicantName: 'Maria' });
    const label = findText(row, 'CIC Check');
    assert.equal(label.props.sx.fontSize, 13, status);
    const shell = findAll(row, (node) => node.type === 'Stack' && node.props.direction?.sm === 'row')[0];
    assert.equal(shell.props.sx.px, 1.5, status);
    assert.equal(shell.props.sx.py, 1.25, status);
    assert.ok(findButton(row, 'View'), status);
  }
});

function renderCiFeeCard(ciFeeStatus) {
  const modules = {
    react: { useState: (initial) => [initial, () => {}] },
    'react/jsx-runtime': jsxRuntime,
    'react-number-format': { NumericFormat: 'NumericFormat' },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review: {
          creditInvestigation: {
            ciFeeStatus,
            ciFeeAmount: '2500',
            ciFeeAmountDescription: '',
            ciFeeRemarks: '',
            ciFeeDeclineReason: '',
          },
        },
        setCreditInvestigation: () => {},
      }),
    },
    'src/utils/format-number': { fCurrency: (value) => `₱${value}` },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/admin-ui': { StatusBadge: 'StatusBadge', ...layoutTokens },
  };
  const { CiFeeCard } = loadModule('../src/sections/admin/credit-investigation/ci-fee-card.tsx', modules);
  return CiFeeCard();
}

test('CI Fee card uses the compact heading hierarchy', () => {
  const tree = renderCiFeeCard('approved');
  assertCompactHeading(tree, 'Credit Investigation Fee', '₱2500 requested');
  const dialogTitle = findAll(
    findAll(tree, (node) => node.type === 'DialogTitle')[0],
    (node) => node.type === 'Typography' && textContent(node) === 'Credit Investigation Fee'
  )[0];
  assert.equal(dialogTitle.props.sx.fontSize, 16);
  assert.equal(dialogTitle.props.sx.fontWeight, 800);
  assert.ok(findButton(tree, 'View Credit Investigation Fee'));
  assert.ok(findButton(renderCiFeeCard('not-requested'), 'Request Credit Investigation Fee'));
});

function loadCiReportCard(reportType = '') {
  const modules = {
    react: {
      useRef: (current) => ({ current }),
      useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
      useEffect: () => {},
    },
    'react/jsx-runtime': jsxRuntime,
    'src/routes/paths': { paths: { admin: {} } },
    'src/routes/components': { RouterLink: 'RouterLink' },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review: {
          creditInvestigation: { report: { type: reportType, transcriptFileName: null, visitDate: '', subjectAsOf: '' } },
          callReport: { comakers: [] },
        },
        setCiReport: () => {},
      }),
    },
    'src/auth/registration-context': {
      useRegistration: () => ({
        signUpData: { email: 'maria@example.com', firstName: 'Maria', lastName: 'Santos' },
        application: { personalInfo: {}, financialInfo: {}, loanType: 'personal' },
      }),
    },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/rich-text-field': { RichTextField: 'RichTextField' },
    'src/components/admin-ui': layoutTokens,
    '../credit-investigation-transcript': { buildTranscriptAutoFill: () => ({ aiSummary: '' }) },
    './ci-report-commercial-sections': {
      CommercialReportSections: 'CommercialReportSections',
      CommercialInfoChips: 'CommercialInfoChips',
      COMMERCIAL_SECTION_NAV_ITEMS: [],
      COMMERCIAL_SECTION_KEYS: [],
    },
    './ci-report-consumer-sections': {
      ConsumerReportSections: 'ConsumerReportSections',
      ConsumerInfoHeader: 'ConsumerInfoHeader',
      CONSUMER_SECTION_NAV_ITEMS: [],
      CONSUMER_SECTION_KEYS: [],
    },
  };
  return loadModule('../src/sections/admin/credit-investigation/ci-report-card.tsx', modules, {
    window: { addEventListener: () => {}, removeEventListener: () => {} },
  });
}

test('CI Report card uses the compact heading and 13px fields', () => {
  const { CiReportCard, fieldSx } = loadCiReportCard();
  assert.equal(fieldSx['& .MuiOutlinedInput-root'].fontSize, 13);
  const tree = CiReportCard();
  assertCompactHeading(tree, 'CI Report', 'Upload the site-visit transcript');
  const prompt = findText(tree, 'Select a report type to continue.');
  assert.equal(prompt.props.sx.fontSize, 13);
});
