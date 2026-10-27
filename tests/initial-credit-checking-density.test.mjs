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
  adminTypographySx: {
    cardTitle: { marker: 'card-title' },
    cardSubtitle: { marker: 'card-subtitle' },
    denseSubtitle: { marker: 'dense-subtitle' },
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

function renderInitialCreditChecking() {
  const review = {
    creditChecking: {
      bureauFindingStatus: 'pending',
      bureauFindingBureau: null,
      bureauFindingReason: null,
      notes: '',
    },
    cibiForm: { reportFiles: [] },
    loandexFiles: [],
    cicFiles: [],
    cmapFiles: [],
    nfisBapFiles: [],
    pgfcExposureFiles: [],
  };
  const modules = {
    react: {
      useRef: (current) => ({ current }),
      useMemo: (factory) => factory(),
      useState: (initial) => [initial, () => {}],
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
    'src/components/admin-ui': { AiReviewCard: 'AiReviewCard', ...layoutTokens },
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

  const applicationStack = findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      Array.isArray(node.props.children) &&
      node.props.children[0]?.type === 'ApplicationDetailsCard'
  )[0];
  assert.equal(applicationStack.props.spacing, 2);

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

  const officerNotes = findAll(
    tree,
    (node) => node.type === 'Typography' && node.props.children === 'Officer notes'
  )[0];
  const decision = findAll(
    tree,
    (node) => node.type === 'Typography' && node.props.children === 'Approved?'
  )[0];
  assert.equal(officerNotes.props.sx.marker, 'card-title');
  assert.equal(decision.props.sx.marker, 'card-title');
});

test('AiReviewCard accepts a scoped shell override without changing its default consumers', () => {
  const modules = {
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/collapsible-section': { CollapsibleSection: 'CollapsibleSection' },
    './ai-review-tokens': { AI_CONTROL_STATEMENT: '', AI_REVIEW_RISK_STYLES: {} },
    './ai-recommendation-summary': { AiRecommendationSummary: 'AiRecommendationSummary' },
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
  const tree = exports.AiReviewCard({ title: 'Review', sx: override });
  assert.equal(tree.props.sx.at(-1).marker, 'compact-card');
});
