import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });

function transpile(relativePath) {
  const source = readFileSync(new URL(relativePath, import.meta.url), 'utf8');
  return ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
}

function loadCallReportTypes() {
  const output = transpile('../src/sections/admin/call-report/call-report-types.tsx');
  const exports = {};

  runInNewContext(output, {
    exports,
    require(name) {
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      if (name === 'src/components/admin-ui') {
        return {
          adminCardSx: { marker: 'compact-card' },
          adminTypographySx: {
            cardTitle: { marker: 'card-title', fontSize: 16, fontWeight: 800 },
            denseSubtitle: { marker: 'dense-subtitle', fontSize: 12 },
          },
          ADMIN_CARD_HEADING_GAP: 0,
        };
      }
      assert.fail(`Unexpected import: ${name}`);
    },
  });

  return exports;
}

function renderCallReportView() {
  const callReport = {
    interactionType: '',
    identityStatus: '',
    callDisposition: '',
    callReportApprovalStatus: 'not-submitted',
    callReportApprovedBy: null,
  };
  const callReportTypes = loadCallReportTypes();
  const modules = {
    react: {
      useRef: (current) => ({ current }),
      useMemo: (factory) => factory(),
      useState: (initial) => [initial, () => {}],
      useEffect: () => {},
    },
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'next/navigation': { useRouter: () => ({ push: () => {} }) },
    'src/routes/paths': {
      paths: {
        admin: {
          requirementChecklist: () => '/requirements',
          reconsideration: () => '/reconsideration',
        },
      },
    },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review: {
          callReport,
          creditChecking: { decisionReason: '' },
          reconsideration: { decision: 'pending', notes: '' },
          decisionHistory: [],
        },
        hydrated: false,
        setCallReport: () => {},
        setCreditChecking: () => {},
        setDecisionHistory: () => {},
      }),
    },
    'src/auth/registration-context': {
      useRegistration: () => ({
        signUpData: { email: 'maria@example.com', firstName: 'Maria' },
        application: { assignedOfficer: '', financialInfo: {}, personalInfo: {} },
      }),
    },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/custom-dialog': { ConfirmDialog: 'ConfirmDialog', confirmDialogActionToneSx: { default: {} } },
    'src/components/admin-ui': {
      AdminPreviewCard: 'AdminPreviewCard',
      AdminDecisionCard: 'AdminDecisionCard',
      adminPageSx: { marker: 'compact-page' },
      adminTypographySx: {
        cardTitle: { marker: 'card-title', fontSize: 16, fontWeight: 800 },
        denseSubtitle: { marker: 'dense-subtitle', fontSize: 12 },
      },
      ADMIN_CARD_STACK_SPACING: 2,
    },
    'src/layouts/admin/page-actions-context': { useRegisterPageActions: () => {} },
    './application-review-header': { ApplicationReviewHeader: 'ApplicationReviewHeader' },
    './application-details-card': { ApplicationDetailsCard: 'ApplicationDetailsCard' },
    './call-report/call-report-result-modal': { CallReportResultModal: 'CallReportResultModal' },
    './call-report/interaction-record-card': { InteractionRecordCard: 'InteractionRecordCard' },
    './call-report/application-validation-card': { ApplicationValidationCard: 'ApplicationValidationCard' },
    './call-report/aml-kyc-card': { AmlKycCard: 'AmlKycCard' },
    './call-report/customer-understanding-card': { CustomerUnderstandingCard: 'CustomerUnderstandingCard' },
    './call-report/proposed-loan-package-card': { ProposedLoanPackageCard: 'ProposedLoanPackageCard' },
    './call-report/risk-disposition-card': { RiskDispositionCard: 'RiskDispositionCard' },
    './call-report/system-validation-card': { SystemValidationCard: 'SystemValidationCard' },
    './call-report/endorsement-declaration-card': { EndorsementDeclarationDialog: 'EndorsementDeclarationDialog' },
    './call-report/call-report-section-nav': { CallReportSectionNav: 'CallReportSectionNav' },
    './call-report/call-report-types': callReportTypes,
    './call-report/call-report-decline': {
      SALES_REJECT_REASONS: [],
      buildDecisionReason: () => '',
    },
    './call-report/sample-call-report': { buildSampleCallReportFields: () => ({}) },
    './call-report/sample-reconsideration': {
      isSampleDecision: () => false,
      SAMPLE_REJECT_REASON: '',
      buildSampleReconsideration: () => [],
    },
  };
  const exports = {};
  runInNewContext(transpile('../src/sections/admin/call-report-view.tsx'), {
    exports,
    require(name) {
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      assert.ok(name in modules, `Unexpected import: ${name}`);
      return modules[name];
    },
  });
  return exports.CallReportView();
}

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return findAll(node.type(node.props), predicate);
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
}

test('Call Report section heading renders the compact Credit Scoring hierarchy', () => {
  const { CallReportCardHeading } = loadCallReportTypes();
  const tree = CallReportCardHeading({ title: 'Interaction Record', subtitle: 'Helper copy.' });

  const title = findAll(
    tree,
    (node) => node.type === 'Typography' && node.props.children === 'Interaction Record'
  )[0];
  const subtitle = findAll(
    tree,
    (node) => node.type === 'Typography' && node.props.children === 'Helper copy.'
  )[0];

  assert.equal(title.props.sx.marker, 'card-title');
  assert.equal(title.props.sx.fontSize, 16);
  assert.equal(title.props.sx.fontWeight, 800);
  assert.equal(title.props.sx.mb, 0);
  assert.equal(subtitle.props.sx.marker, 'dense-subtitle');
  assert.equal(subtitle.props.sx.fontSize, 12);
  assert.equal(tree.props.sx.mb, 2);
});

test('Call Report fields use the compact 13px and 40px control rhythm', () => {
  const { fieldSx } = loadCallReportTypes();
  assert.equal(fieldSx['& .MuiOutlinedInput-root'].fontSize, 13);
  assert.equal(fieldSx['& .MuiOutlinedInput-root:not(.MuiInputBase-multiline)'].height, 40);
});

test('Call Report choices use compact 13px labels', () => {
  const { RadioRow } = loadCallReportTypes();
  const tree = RadioRow({
    label: 'Interaction Type',
    value: '',
    options: [{ value: 'phone', label: 'Phone Call' }],
    onChange: () => {},
  });
  const fieldLabel = findAll(
    tree,
    (node) => node.type === 'Typography' && node.props.children === 'Interaction Type'
  )[0];
  const optionControl = findAll(tree, (node) => node.type === 'FormControlLabel')[0];
  const optionLabel = optionControl.props.label;
  assert.equal(fieldLabel.props.sx.fontSize, 13);
  assert.equal(optionLabel.props.sx.fontSize, 13);
});

test('Call Report page uses the compact shell and heading rhythm end to end', () => {
  const tree = renderCallReportView();
  assert.equal(tree.props.sx.marker, 'compact-page');

  const workflowStack = findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      Array.isArray(node.props.children) &&
      // The Reconsidered note (when shown) comes before the details card.
      node.props.children.filter(Boolean)[0]?.type === 'ApplicationDetailsCard'
  )[0];
  assert.equal(workflowStack.props.spacing, 2);

  const reviewHeader = findAll(tree, (node) => node.type === 'ApplicationReviewHeader')[0];
  assert.equal(reviewHeader.props.hideApplicationCard, true);

  // The decision heading comes from the shared AdminDecisionCard (cardTitle
  // 16/800, no gap — guarded in tests/admin-cards.test.mjs).
  const decision = findAll(tree, (node) => node.type === 'AdminDecisionCard')[0];
  assert.equal(decision.props.title, 'Proceed application?');
});

test('Call Report page mirrors the Credit Scoring side-section layout', () => {
  const tree = renderCallReportView();
  const sectionNav = findAll(tree, (node) => node.type === 'CallReportSectionNav')[0];
  assert.ok(sectionNav);

  const sideLayout = findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      typeof node.props.direction === 'object' &&
      node.props.direction.md === 'row' &&
      findAll(node, (child) => child.type === 'CallReportSectionNav').length === 1
  )[0];
  assert.equal(sideLayout.props.spacing, 2.5);

  const navColumn = findAll(
    sideLayout,
    (node) => node.type === 'Box' && node.props.sx?.width?.md === 220
  )[0];
  assert.equal(navColumn.props.sx.position.md, 'sticky');
  assert.equal(navColumn.props.sx.top.md, 92);

  const sectionIds = findAll(
    sideLayout,
    (node) => typeof node.props?.id === 'string' && node.props.id.startsWith('call-report-')
  ).map((node) => node.props.id);
  assert.deepEqual(sectionIds, [
    'call-report-interaction',
    'call-report-validation',
    'call-report-aml-kyc',
    'call-report-understanding',
    'call-report-loan-package',
    'call-report-risk-disposition',
    'call-report-system-validation',
    'call-report-preview-submit',
  ]);
});

test('Call Report preview is its own card above the decision', () => {
  const tree = renderCallReportView();
  const anchor = findAll(tree, (node) => node.props?.id === 'call-report-preview-submit')[0];
  const [preview, decision] = [anchor.props.children].flat().filter(Boolean);
  assert.equal(preview.type, 'AdminPreviewCard');
  assert.equal(preview.props.buttonLabel, 'Preview Call Report');
  assert.equal(decision.type, 'AdminDecisionCard');
  assert.equal(decision.props.title, 'Proceed application?');
  assert.equal(anchor.props.sx.scrollMarginTop, 96);
  const validation = findAll(tree, (node) => node.type === 'SystemValidationCard')[0];
  assert.equal(validation.props.onViewResult, undefined);
  const nav = readFileSync(new URL('../src/sections/admin/call-report/call-report-section-nav.tsx', import.meta.url), 'utf8');
  assert.match(nav, /\{ id: 'call-report-preview-submit', label: 'Preview & Submit' \}/);
  assert.doesNotMatch(nav, /Proceed Application/);
});
