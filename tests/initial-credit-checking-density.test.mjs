import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function transpile(relativePath) {
  const source = readFileSync(new URL(relativePath, import.meta.url), 'utf8');
  return ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
}

const jsx = (type, props) => ({ type, props: props ?? {} });
const layoutTokens = {
  adminCardSx: { marker: 'compact-card' },
  adminPageSx: { marker: 'compact-page' },
  ADMIN_CARD_STACK_SPACING: 2,
  ADMIN_CARD_HEADING_GAP: 0,
  adminTypographySx: {
    cardTitle: { marker: 'card-title', fontSize: 16, fontWeight: 800 },
    cardSubtitle: { marker: 'card-subtitle' },
    denseSubtitle: { marker: 'dense-subtitle', fontSize: 12 },
    fieldLabel: { marker: 'field-label' },
    body: { marker: 'body' },
    meta: { marker: 'meta' },
  },
  outlinedNavyButtonSx: {},
};

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
}

function textContent(node) {
  if (Array.isArray(node)) return node.map(textContent).join('');
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node !== 'object') return String(node);
  return textContent(node.props?.children);
}

function renderInitialCreditChecking({ splitLayout = false } = {}) {
  const review = {
    creditChecking: {
      bureauFindingStatus: 'pending',
      bureauFindingBureau: null,
      bureauFindingReason: null,
      notes: '',
    },
    callReport: { callReportApprovalStatus: 'not-submitted', revisionReason: '' },
    cibiForm: { reportFiles: [] },
    loandexFiles: [],
    cicFiles: [],
    cmapFiles: [],
    nfisBapFiles: [],
    pgfcExposureFiles: [],
  };
  let stateIndex = 0;
  const modules = {
    react: {
      useRef: (current) => ({ current }),
      useMemo: (factory) => factory(),
      useState: (initial) => {
        // isSplitLayout is the page's 10th useState.
        const value = splitLayout && stateIndex === 9 ? true : initial;
        stateIndex += 1;
        return [value, () => {}];
      },
      useEffect: () => {},
    },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'react-dropzone': { useDropzone: () => ({ getRootProps: () => ({}), getInputProps: () => ({}) }) },
    'next/navigation': { useRouter: () => ({ push: () => {} }) },
    'src/routes/paths': {
      paths: { admin: { callReport: () => '/call-report', reconsideration: () => '/reconsideration' } },
    },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review,
        adminUser: null,
        setCreditChecking: () => {},
        setCibiForm: () => {},
        addBureauReportFiles: () => {},
        removeBureauReportFile: () => {},
        resetNegativeCreditReport: () => {},
        bureauResultRows: {
          cmapCases: [],
          bapNfisRecords: [],
          cibiResults: [],
          cicContracts: [],
          loandexRecords: [],
          pgfcExposureRecords: [],
        },
      }),
    },
    'src/auth/registration-context': {
      useRegistration: () => ({
        signUpData: { email: 'maria@example.com', firstName: 'Maria', lastName: 'Santos', mobile: '' },
        application: {
          personalInfo: {},
          financialInfo: {
            desiredLoanAmount: 100000,
            loanTermMonths: 12,
            monthlyIncome: 50000,
            employmentStatus: 'Employed',
            loanPurpose: 'Personal',
          },
          loanType: 'personal',
        },
      }),
    },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/utils/file-to-data-url': { fileToDataUrl: async () => '' },
    'src/components/custom-dialog': { ConfirmDialog: 'ConfirmDialog' },
    'src/components/file-thumbnail': { FileThumbnail: 'FileThumbnail' },
    'src/components/admin-ui': {
      AiReviewCard: 'AiReviewCard',
      AdminPreviewCard: 'AdminPreviewCard',
      AdminDecisionCard: 'AdminDecisionCard',
      ...layoutTokens,
    },
    'src/layouts/admin/page-actions-context': { useRegisterPageActions: () => {} },
    './application-review-header': { ApplicationReviewHeader: 'ApplicationReviewHeader' },
    './application-details-card': { ApplicationDetailsCard: 'ApplicationDetailsCard' },
    './officer-notes-history': {
      OfficerNotesDialog: 'OfficerNotesDialog',
      buildOfficerNoteEntry: () => '',
    },
    './cibi-form-card': { computeInstallment: () => '' },
    './bureau-reports-card': { BureauReportsCard: 'BureauReportsCard' },
    './call-report/credit-checking-result-modal': { CreditCheckingResultModal: 'CreditCheckingResultModal' },
    './simulate-bureau-finding': { simulateBureauFinding: () => ({ status: 'clean' }) },
    './initial-credit-checking-risk': { buildInitialCreditCheckingResult: () => ({}) },
  };
  const exports = {};
  runInNewContext(transpile('../src/sections/admin/initial-credit-checking-view.tsx'), {
    exports,
    require(name) {
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      assert.ok(name in modules, `Unexpected import: ${name}`);
      return modules[name];
    },
  });
  return exports.InitialCreditCheckingView();
}

test('Initial Credit Checking uses the compact page and card-stack rhythm', () => {
  const tree = renderInitialCreditChecking();
  assert.equal(tree.props.sx.marker, 'compact-page');

  const reviewHeader = findAll(
    tree,
    (node) => node.type === 'ApplicationReviewHeader'
  )[0];
  assert.equal(reviewHeader.props.hideApplicationCard, true);
  assert.equal(reviewHeader.props.applicationSummaryStyle, undefined);

  const applicationStack = findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      Array.isArray(node.props.children) &&
      node.props.children[0]?.type === 'ApplicationDetailsCard'
  )[0];
  assert.equal(applicationStack.props.spacing, 2);
  assert.equal(applicationStack.props.children[0].props.collapsible, true);
  assert.equal(
    applicationStack.props.children[0].props.officerNotesProcess,
    'Initial Credit Checking'
  );

  const workflowStack = findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      Array.isArray(node.props.children) &&
      node.props.children[0]?.type === 'BureauReportsCard'
  )[0];
  assert.equal(workflowStack.props.spacing, 2);
});

test('Initial Credit Checking applies compact hierarchy to its local cards', () => {
  const tree = renderInitialCreditChecking();
  const aiReview = findAll(tree, (node) => node.type === 'AiReviewCard')[0];
  assert.equal(aiReview.props.sx.marker, 'compact-card');
  assert.equal(aiReview.props.title, 'AI Review, Summary & Recommendation');

  const officerNotes = findAll(
    tree,
    (node) => node.type === 'Typography' && node.props.children === 'Officer Notes'
  )[0];
  const decision = findAll(tree, (node) => node.type === 'AdminDecisionCard')[0];
  assert.equal(officerNotes.props.sx.marker, 'card-title');
  assert.equal(officerNotes.props.sx.fontSize, 16);
  assert.equal(officerNotes.props.sx.fontWeight, 800);
  // Heading roles come from the shared AdminDecisionCard (tests/admin-cards.test.mjs).
  assert.equal(decision.props.title, 'Approved?');
  assert.ok(textContent(decision.props.subtitle).startsWith('Based on the AI review above'));
  assert.equal(decision.props.primary.label, 'Proceed to Call Report');
  assert.equal(decision.props.secondary.label, 'Sales Reject');

  const officerSubtitle = findAll(
    tree,
    (node) =>
      node.type === 'Typography' &&
      textContent(node).startsWith('Add observations about this application.')
  )[0];
  assert.equal(officerSubtitle.props.sx.marker, 'dense-subtitle');
  assert.equal(officerSubtitle.props.sx.fontSize, 12);
  assert.equal(officerSubtitle.props.sx.mt, 0);
});

test('Initial Credit Checking keeps the compact rhythm in 2-column layout', () => {
  const tree = renderInitialCreditChecking({ splitLayout: true });
  assert.equal(tree.props.maxWidth, 'xl');

  const splitStack = findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      typeof node.props.direction === 'object' &&
      node.props.direction.md === 'row'
  )[0];
  assert.equal(splitStack.props.spacing, 2);

  const applicationDetails = findAll(
    splitStack,
    (node) => node.type === 'ApplicationDetailsCard'
  )[0];
  assert.equal(applicationDetails.props.collapsible, true);
  assert.equal(applicationDetails.props.officerNotesProcess, 'Initial Credit Checking');
});

test('AiReviewCard accepts a scoped shell override without changing its default consumers', () => {
  const modules = {
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/collapsible-section': { CollapsibleSection: 'CollapsibleSection' },
    './ai-review-tokens': { AI_CONTROL_STATEMENT: '', AI_REVIEW_RISK_STYLES: {} },
    './ai-review-box': { AiReviewBox: 'AiReviewBox', AiControlStatement: 'AiControlStatement' },
    './ai-recommendation-summary': { AiRecommendationSummary: 'AiRecommendationSummary' },
    './admin-tokens': { ADMIN_CARD_HEADING_GAP: 0 },
  };
  const exports = {};
  runInNewContext(transpile('../src/components/admin-ui/ai-review-card.tsx'), {
    exports,
    require(name) {
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      assert.ok(name in modules, `Unexpected import: ${name}`);
      return modules[name];
    },
  });

  const override = { marker: 'compact-card' };
  const tree = exports.AiReviewCard({
    title: 'Review',
    sx: override,
    density: 'compact',
    richResult: {},
  });
  assert.equal(tree.props.sx.at(-1).marker, 'compact-card');
  const content = tree.props.children.props.children;
  assert.equal(tree.props.children.props.bodySx.pt, 1.5);
  assert.equal(tree.props.children.props.titleFontWeight, 800);
  assert.equal(tree.props.children.props.subtitleSx.fontSize, 12);
  assert.equal(tree.props.children.props.subtitleSx.mt, 0);
  assert.equal(content.props.spacing, 1.5);
  assert.equal(content.props.children[0].props.compact, true);
});

test('Bureau Reports renders all six bureau headers with compact row padding', () => {
  const review = {
    creditChecking: { bureauFindingStatus: 'pending' },
    cibiForm: {
      submitted: true,
      reportFiles: [],
      firstName: '',
      middleName: '',
      lastName: '',
      dateOfBirth: '',
      gender: '',
      contactType: 'Mobile',
      contactNumber: '',
      addressRegion: '',
      addressProvince: '',
      addressCity: '',
      addressStreet: '',
      idType: '',
      idNumber: '',
      creditPurpose: '',
      creditType: '',
      financedAmount: '',
      terms: '',
      installment: '',
    },
    loandexFiles: [],
    cicFiles: [],
    cmapFiles: [],
    nfisBapFiles: [],
    pgfcExposureFiles: [],
  };
  const modules = {
    react: {
      useRef: (current) => ({ current }),
      useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
      useEffect: () => {},
    },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review,
        setCibiForm: () => {},
        addBureauReportFiles: () => {},
        replaceBureauReportFile: () => {},
        removeBureauReportFile: () => {},
      }),
    },
    'src/auth/registration-context': {
      useRegistration: () => ({
        signUpData: { firstName: 'Maria', lastName: 'Santos', mobile: '' },
        application: { financialInfo: {}, personalInfo: {}, loanType: 'personal' },
      }),
    },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/utils/file-to-data-url': { fileToDataUrl: async () => '' },
    'src/components/admin-ui': {
      StatusBadge: 'StatusBadge',
      TONE_COLORS: { error: { bg: '#fff' } },
      adminCardSx: {},
      adminTypographySx: {
        cardTitle: { fontSize: 16, fontWeight: 800 },
        denseSubtitle: {},
      },
      ADMIN_CARD_HEADING_GAP: 0,
      outlinedNavyButtonSx: {},
      iconButtonBorderedSx: {},
    },
    './cibi-form-card': { computeInstallment: () => '' },
    './bureau-file-summary': {
      deriveBureauFileSummary: () => ({
        riskLevel: 'Low',
        summary: '',
        recommendation: '',
        documentMatch: '',
      }),
    },
    './bureau-results-tables': {
      CmapCasesTable: 'CmapCasesTable',
      BapNfisRecordsTable: 'BapNfisRecordsTable',
      CibiResultsTable: 'CibiResultsTable',
      CicContractsTable: 'CicContractsTable',
      LoandexRecordsTable: 'LoandexRecordsTable',
      PgfcExposureTable: 'PgfcExposureTable',
    },
  };
  const exports = {};
  runInNewContext(transpile('../src/sections/admin/bureau-reports-card.tsx'), {
    exports,
    require(name) {
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      assert.ok(name in modules, `Unexpected import: ${name}`);
      return modules[name];
    },
  });

  function expand(node) {
    if (Array.isArray(node)) return node.map(expand);
    if (!node || typeof node !== 'object') return node;
    if (typeof node.type === 'function') return expand(node.type(node.props));
    return { ...node, props: { ...node.props, children: expand(node.props?.children) } };
  }

  const tree = expand(exports.BureauReportsCard());
  const bureauReportsTitle = findAll(
    tree,
    (node) => node.type === 'Typography' && node.props.children === 'Bureau Reports'
  )[0];
  assert.equal(bureauReportsTitle.props.sx.fontSize, 16);
  assert.equal(bureauReportsTitle.props.sx.fontWeight, 800);
  assert.equal(bureauReportsTitle.props.sx.mb, 0);

  for (const title of ['CIBI', 'LOANDEX', 'CIC', 'CMAP', 'NFIS / BAP', 'PGFC Existing Exposure']) {
    const rowTitle = findAll(
      tree,
      (node) => node.type === 'Typography' && node.props.children === title
    )[0];
    assert.equal(rowTitle.props.sx.fontSize, 13);
    assert.equal(rowTitle.props.sx.fontWeight, 700);
  }

  const bureauHeaders = findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      typeof node.props.direction === 'object' &&
      node.props.direction.sm === 'row' &&
      node.props.sx?.cursor !== 'pointer' &&
      (node.props.sx?.p === 2 || node.props.sx?.px === 1.5)
  );
  assert.equal(bureauHeaders.length, 6);
  for (const header of bureauHeaders) {
    assert.equal(header.props.sx.px, 1.5);
    assert.equal(header.props.sx.py, 1.25);
  }
});

test('compact AI findings use the same dense body type as Credit Scoring rows', () => {
  const modules = {
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'src/components/iconify': { Iconify: 'Iconify' },
    './status-badge': { StatusBadge: 'StatusBadge' },
    './admin-tokens': {
      TONE_COLORS: {
        success: { bg: '#fff', text: '#111' },
        info: { bg: '#fff', text: '#111' },
        warning: { bg: '#fff', text: '#111' },
        neutral: { bg: '#fff', text: '#111' },
        error: { bg: '#fff', text: '#111' },
      },
    },
    './ai-review-tokens': {
      SCREENING_RISK_STYLES: {
        low: { bg: '#fff', color: '#111', icon: 'icon', label: 'Low' },
      },
    },
    './ai-review-box': {
      AiReviewBox: ({ children }) => jsx('Box', { children }),
      AiControlStatement: 'AiControlStatement',
      aiReviewLabelSx: {},
      aiReviewTextSx: { fontSize: 12.5, lineHeight: 1.5 },
    },
    '../../sections/admin/initial-credit-checking-risk': {
      REVIEW_BASIS_LABELS: { application: 'Application' },
      RECOMMENDED_ACTION_LABELS: { 'clear-to-proceed': 'Clear to proceed' },
    },
  };
  const exports = {};
  runInNewContext(transpile('../src/components/admin-ui/ai-recommendation-summary.tsx'), {
    exports,
    require(name) {
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      assert.ok(name in modules, `Unexpected import: ${name}`);
      return modules[name];
    },
  });

  function expand(node) {
    if (Array.isArray(node)) return node.map(expand);
    if (!node || typeof node !== 'object') return node;
    if (typeof node.type === 'function') return expand(node.type(node.props));
    return { ...node, props: { ...node.props, children: expand(node.props?.children) } };
  }

  const tree = expand(
    exports.AiRecommendationSummary({
      compact: true,
      result: {
        riskLevel: 'low',
        recommendedAction: 'clear-to-proceed',
        overallAssessment: 'Low risk.',
        favorableFindings: ['Verified employment and identity.'],
        adverseFindings: [],
        discrepancies: [],
        missingInformation: [],
        reasonForRecommendation: 'No adverse findings.',
        reviewBasis: ['application'],
        requiredVerification: [],
      },
    })
  );
  const finding = findAll(
    tree,
    (node) =>
      node.type === 'Typography' && node.props.children === 'Verified employment and identity.'
  )[0];
  assert.equal(finding.props.sx.fontSize, 12.5);
  assert.equal(finding.props.sx.lineHeight, 1.5);
});

test('Initial Credit Checking preview is its own card above the decision', () => {
  const tree = renderInitialCreditChecking();
  const aiReview = findAll(tree, (node) => node.type === 'AiReviewCard')[0];
  assert.equal(aiReview.props.footer, undefined);
  const stack = findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      Array.isArray(node.props.children) &&
      node.props.children.some((child) => child?.type === 'AdminDecisionCard')
  )[0];
  const children = stack.props.children.filter(Boolean);
  const previewIndex = children.findIndex((child) => child.type === 'AdminPreviewCard');
  const decisionIndex = children.findIndex((child) => child.type === 'AdminDecisionCard');
  assert.equal(children[previewIndex].props.buttonLabel, 'Preview Result');
  assert.equal(previewIndex, decisionIndex - 1);
});
