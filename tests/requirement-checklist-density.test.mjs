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
      // admin-cards now imports react (cloneElement for the outlined-label field).
      if (name === 'react' && !(name in modules)) return { cloneElement: (element, props) => ({ ...element, props: { ...element.props, ...props } }), isValidElement: (value) => !!value && typeof value === 'object' && 'type' in value };
      assert.ok(name in modules, `Unexpected import: ${name}`);
      return modules[name];
    },
  });
  return exports;
}

// Real document metadata and risk logic — pure modules, so the tests
// exercise the same counts and gates the page uses in production.
const creditInvestigationDocs = loadModule('../src/sections/admin/credit-investigation-docs.ts', {});
const financialEvaluationDocs = loadModule('../src/sections/admin/financial-evaluation-docs.ts', {});
const requirementDocs = loadModule('../src/sections/admin/requirement-checklist-docs.ts', {
  './credit-investigation-docs': creditInvestigationDocs,
  './financial-evaluation-docs': financialEvaluationDocs,
});
const requirementRisk = loadModule('../src/sections/admin/requirement-checklist-risk.ts', {});

// The real shared AdminDecisionCard, so decision-gate tests can find its buttons.
function loadAdminCards(tokens) {
  return loadModule('../src/components/admin-ui/admin-cards.tsx', {
    'react/jsx-runtime': jsxRuntime,
    'src/components/iconify': { Iconify: 'Iconify' },
    './admin-tokens': tokens,
    './status-badge': { StatusBadge: 'StatusBadge' },
  });
}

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
  TONE_COLORS: {
    success: { bg: '#E7F8F0', text: '#0C8A4F', solid: '#12B76A' },
    warning: { bg: '#FEF0D6', text: '#B36A05', solid: '#F79009' },
    error: { bg: '#FDE2DF', text: '#B32C22', solid: '#F04438' },
    neutral: { bg: '#F5F6FA', text: '#8891A6', solid: '#8891A6' },
    info: { bg: '#EEF1FE', text: '#3448B0', solid: '#1C2A6E' },
  },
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

function makeGroup(tctNumber, status) {
  return {
    id: `group-${tctNumber}`,
    tctNumber,
    collateralType: 'real-estate',
    documents: requirementDocs.APPRAISAL_DOC_META.map((meta) => makeDoc(meta.key, status)),
    reportId: null,
  };
}

function makeChecklist(kind) {
  const fixedStatus = kind === 'incomplete' ? 'missing' : 'verified';
  return {
    documents: requirementDocs.REQUIREMENT_DOC_META.map((meta) => makeDoc(meta.key, fixedStatus)),
    appraisalGroups:
      kind === 'notApplicable' ? [makeGroup('TCT-1', 'missing')] : [makeGroup('TCT-1', fixedStatus)],
    appraisalNotApplicable: kind === 'notApplicable',
    outreachMessages: [],
    endorsed: false,
    rejected: false,
  };
}

// useState call order inside RequirementChecklistView, so a test can seed a
// specific piece of local state without a real React renderer.
const STATE = {
  disapproveDialogOpen: 0,
  reasonCategory: 1,
  reasonRemarks: 2,
  appraisalNotApplicableConfirmOpen: 3,
  newTctNumber: 4,
  newCollateralType: 5,
  requestDrawerOpen: 6,
  creditInvestigationCollapsed: 7,
  financialEvaluationCollapsed: 8,
  appraisalCollapsed: 9,
  aiReviewExpanded: 10,
  collapsedAppraisalGroups: 11,
};

function renderView({ kind = 'complete', state = {}, checklist } = {}) {
  const requirementChecklist = checklist ?? makeChecklist(kind);
  const setterCalls = [];
  const frames = [];
  const activeSectionCalls = [];
  let stateIndex = 0;
  const modules = {
    react: {
      useRef: (current) => ({ current }),
      useMemo: (factory) => factory(),
      useState: (initial) => {
        const index = stateIndex;
        stateIndex += 1;
        const value = index in state ? state[index] : initial;
        return [value, (next) => setterCalls.push({ index, next })];
      },
      useEffect: () => {},
    },
    'react/jsx-runtime': jsxRuntime,
    'next/navigation': { useRouter: () => ({ push: () => {} }) },
    'src/routes/paths': {
      paths: {
        admin: {
          accountSolicitation: '/admin',
          creditInvestigation: () => '/credit-investigation',
          reconsideration: () => '/reconsideration',
        },
      },
    },
    'src/auth/admin-context': {
      useAdmin: () => ({
        review: { requirementChecklist },
        adminUser: null,
        hydrated: true,
        setRequirementChecklist: () => {},
        addAppraisalGroup: () => {},
        removeAppraisalGroup: () => {},
        updateAppraisalGroupDoc: () => {},
        addOutreachMessage: () => {},
      }),
    },
    'src/auth/registration-context': {
      useRegistration: () => ({
        signUpData: { email: 'maria@example.com', firstName: 'Maria', lastName: 'Santos' },
        application: { financialInfo: { monthlyIncome: 50000, desiredLoanAmount: 100000 } },
      }),
    },
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/admin-ui': {
      AiReviewCard: 'AiReviewCard',
      StatusBadge: 'StatusBadge',
      AdminDecisionCard: loadAdminCards(layoutTokens).AdminDecisionCard,
      ...layoutTokens,
    },
    'src/components/custom-dialog': {
      ConfirmDialog: 'ConfirmDialog',
      confirmDialogActionToneSx: { default: {}, destructive: {} },
    },
    'src/components/collapsible-section': {
      CollapsibleSection: 'CollapsibleSection',
      CollapsibleSectionBadge: 'CollapsibleSectionBadge',
    },
    'src/layouts/admin/page-actions-context': { useRegisterPageActions: () => {} },
    './application-review-header': { ApplicationReviewHeader: 'ApplicationReviewHeader' },
    './application-details-card': { ApplicationDetailsCard: 'ApplicationDetailsCard' },
    './requirement-doc-row': { RequirementDocRow: 'RequirementDocRow' },
    './request-documents-drawer': { RequestDocumentsDrawer: 'RequestDocumentsDrawer' },
    './requirement-checklist-section-nav': {
      RequirementChecklistSectionNav: 'RequirementChecklistSectionNav',
      useActiveSection: (...args) => {
        activeSectionCalls.push(args);
        return args[1][0] ?? null;
      },
    },
    './requirement-checklist-risk': requirementRisk,
    './requirement-checklist-docs': requirementDocs,
  };
  const { RequirementChecklistView } = loadModule(
    '../src/sections/admin/requirement-checklist-view.tsx',
    modules,
    { requestAnimationFrame: (callback) => frames.push(callback) }
  );
  return { tree: RequirementChecklistView(), setterCalls, frames, requirementChecklist, activeSectionCalls };
}

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return findAll(node.type(node.props), predicate);
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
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

function renderDocRow(doc, props = {}) {
  const modules = {
    react: {
      useRef: (current) => ({ current }),
      useState: (initial) => [initial, () => {}],
    },
    'react/jsx-runtime': jsxRuntime,
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/admin-ui': { StatusBadge: 'StatusBadge', ...layoutTokens },
  };
  const { RequirementDocRow } = loadModule('../src/sections/admin/requirement-doc-row.tsx', modules);
  return RequirementDocRow({
    meta: { label: 'Valid ID', required: true, freshStatus: 'verified', freshNote: 'OK' },
    doc,
    applicantName: 'Maria Santos',
    onUpload: () => {},
    onRemove: () => {},
    onToggleReviewed: () => {},
    onRemarksChange: () => {},
    ...props,
  });
}

function loadSectionNav() {
  const modules = {
    react: { useState: (initial) => [initial, () => {}], useEffect: () => {} },
    'react/jsx-runtime': jsxRuntime,
    'src/components/admin-ui': layoutTokens,
  };
  return loadModule('../src/sections/admin/requirement-checklist-section-nav.tsx', modules);
}

// ----------------------------------------------------------------------
// Workflow guardrails — behavior that must survive the visual migration.

test('document rows keep their upload, view, and reviewed affordances', () => {
  const missingRow = renderDocRow(makeDoc('validId', 'missing'));
  const uploadedRow = renderDocRow(makeDoc('validId', 'verified'));
  const reviewedRow = renderDocRow({ ...makeDoc('validId', 'verified'), reviewed: true });

  const missingRowHasUpload = !!findButton(missingRow, 'Upload');
  const uploadedRowHasView = !!findButton(uploadedRow, 'View');
  const reviewedRowHasReviewedBadge = findAll(
    reviewedRow,
    (node) => node.type === 'StatusBadge' && node.props.label === 'Reviewed'
  ).length === 1;

  assert.equal(missingRowHasUpload, true);
  assert.equal(uploadedRowHasView, true);
  assert.equal(reviewedRowHasReviewedBadge, true);
  assert.equal(findButton(missingRow, 'View'), undefined);
  assert.equal(findButton(uploadedRow, 'Upload'), undefined);
});

test('Endorse is gated on every required document being on file', () => {
  const incomplete = renderView({ kind: 'incomplete' }).tree;
  const complete = renderView({ kind: 'complete' }).tree;

  assert.equal(findButton(incomplete, 'Endorse').props.disabled, true);
  assert.equal(findButton(complete, 'Endorse').props.disabled, false);
  assert.ok(findButton(incomplete, 'Sales Reject'));
});

test('Appraisal Not Applicable excludes its requirement count and keeps Endorse reachable', () => {
  const requiredFixed = requirementDocs.REQUIREMENT_DOC_META.filter((meta) => meta.required).length;
  const requiredAppraisal = requirementDocs.APPRAISAL_DOC_META.filter((meta) => meta.required).length;

  const notApplicable = renderView({ kind: 'notApplicable' }).tree;
  const complete = renderView({ kind: 'complete' }).tree;

  assert.ok(findText(notApplicable, `of ${requiredFixed}`));
  assert.ok(findText(complete, `of ${requiredFixed + requiredAppraisal}`));
  assert.equal(findButton(notApplicable, 'Endorse').props.disabled, false);
  assert.equal(findButton(notApplicable, 'Add Collateral'), undefined);
});

test('a duplicate collateral number disables Add Collateral', () => {
  const unique = renderView({ kind: 'complete', state: { [STATE.newTctNumber]: 'TCT-2' } }).tree;
  const duplicate = renderView({ kind: 'complete', state: { [STATE.newTctNumber]: ' tct-1 ' } }).tree;

  assert.equal(findButton(unique, 'Add Collateral').props.disabled, false);
  assert.equal(findButton(duplicate, 'Add Collateral').props.disabled, true);
  const field = findAll(duplicate, (node) => node.type === 'TextField' && node.props.label === 'Collateral No.')[0];
  assert.equal(field.props.error, true);
});

test('the endorsed state renders the success screen', () => {
  const checklist = { ...makeChecklist('complete'), endorsed: true };
  const { tree } = renderView({ checklist });
  assert.ok(findText(tree, 'Endorsed for comprehensive process'));
  assert.ok(findButton(tree, 'Continue to Credit Investigation'));
});

test('section navigator reports progress, status labels, active item, and jumps', () => {
  const { RequirementChecklistSectionNav } = loadSectionNav();
  const jumps = [];
  const tree = RequirementChecklistSectionNav({
    items: [
      { key: 'o', label: 'Overview', icon: 'x', status: { kind: 'label', label: '40%', tone: 'info' } },
      { key: 'a', label: 'Credit Investigation', icon: 'x', status: { kind: 'count', received: 3, total: 3 } },
      { key: 'b', label: 'Appraisal', icon: 'x', status: { kind: 'count', received: 0, total: 0 } },
      { key: 'c', label: 'Financial Evaluation', icon: 'x', status: { kind: 'count', received: 1, total: 3 } },
      { key: 'r', label: 'AI Review', icon: 'x', status: { kind: 'label', label: 'Not ready', tone: 'error' } },
      { key: 'd', label: 'Decision', icon: 'x', status: { kind: 'label', label: 'Blocked', tone: 'warning' } },
    ],
    activeKey: 'c',
    onJump: (key) => jumps.push(key),
  });

  // Label-only entries never enter the overall progress: (3 + 0 + 1) / (3 + 0 + 3).
  assert.ok(findText(tree, '67%'));
  assert.ok(findText(tree, 'Complete'));
  assert.ok(findText(tree, 'N/A'));
  assert.ok(findText(tree, '2 to do'));
  assert.ok(findText(tree, 'Not ready'));
  assert.ok(findText(tree, 'Blocked'));
  assert.ok(findText(tree, '40%'));
  assert.equal(findAll(tree, (node) => node.type === 'Typography' && /NaN/.test(textContent(node))).length, 0);

  const entries = findAll(tree, (node) => node.type === 'ButtonBase');
  assert.equal(entries.length, 6);
  assert.equal(entries[3].props.sx.bgcolor, '#F5F7FF');
  assert.equal(entries[0].props.sx.bgcolor, 'transparent');
  entries[2].props.onClick();
  assert.deepEqual(jumps, ['b']);
});

test('section navigator hides overall progress when no entry has a document count', () => {
  const { RequirementChecklistSectionNav } = loadSectionNav();
  const tree = RequirementChecklistSectionNav({
    items: [
      { key: 'b', label: 'Appraisal', icon: 'x', status: { kind: 'count', received: 0, total: 0 } },
      { key: 'd', label: 'Decision', icon: 'x', status: { kind: 'label', label: 'Ready', tone: 'success' } },
    ],
    onJump: () => {},
  });
  assert.equal(findAll(tree, (node) => node.type === 'Typography' && /%$/.test(textContent(node))).length, 0);
  assert.equal(findAll(tree, (node) => /NaN/.test(textContent(node))).length, 0);
});

// ----------------------------------------------------------------------
// Page shell and side-section layout.

const SECTION_IDS = [
  'requirement-overview',
  'requirement-credit-investigation',
  'requirement-appraisal',
  'requirement-financial-evaluation',
  'requirement-ai-review',
  'requirement-preview-submit',
];

function findSideLayout(tree) {
  return findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      typeof node.props.direction === 'object' &&
      node.props.direction.md === 'row' &&
      findAll(node, (child) => child.type === 'RequirementChecklistSectionNav').length === 1
  )[0];
}

test('Requirement Checklist uses the compact admin page shell', () => {
  const { tree } = renderView();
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

  const sideLayout = findSideLayout(tree);
  const applicationDetailsIsBeforeSideLayout = workflowStack.props.children.indexOf(sideLayout) > 0;
  assert.equal(applicationDetailsIsBeforeSideLayout, true);

  const details = workflowStack.props.children[0];
  assert.equal(details.props.collapsible, true);
  assert.equal(details.props.showCreditCheckingResultAction, true);
  assert.equal(details.props.showCallReportAction, true);
  assert.equal(details.props.officerNotesProcess, 'Requirement Checklist');
  assert.equal(
    findAll(sideLayout, (node) => node.type === 'ApplicationDetailsCard').length,
    0
  );
});

test('Requirement Checklist mirrors the Credit Scoring side-section layout', () => {
  const { tree } = renderView();
  const sideLayout = findSideLayout(tree);
  assert.equal(sideLayout.props.direction.md, 'row');
  assert.equal(sideLayout.props.spacing, 2.5);

  const navColumn = findAll(
    sideLayout,
    (node) => node.type === 'Box' && node.props.sx?.width?.md === 220
  )[0];
  assert.equal(navColumn.props.sx.width.md, 220);
  assert.equal(navColumn.props.sx.position.md, 'sticky');
  assert.equal(navColumn.props.sx.top.md, 92);
  assert.equal(navColumn.props.sx.order.xs, -1);

  const contentStack = findAll(
    sideLayout,
    (node) => node.type === 'Stack' && node.props.sx?.flex === 1
  )[0];
  assert.equal(contentStack.props.spacing, 2);
  assert.equal(contentStack.props.sx.minWidth, 0);

  const anchors = findAll(
    sideLayout,
    (node) => typeof node.props?.id === 'string' && node.props.id.startsWith('requirement-')
  );
  assert.deepEqual(anchors.map((node) => node.props.id), SECTION_IDS);
  for (const anchor of anchors) assert.equal(anchor.props.sx.scrollMarginTop, 96);
});

test('the endorsed success state uses the shared page shell', () => {
  const checklist = { ...makeChecklist('complete'), endorsed: true };
  const { tree } = renderView({ checklist });
  const shell = findAll(tree, (node) => node.type === 'Container')[0];
  assert.equal(shell.props.maxWidth, 'lg');
  assert.equal(shell.props.sx.marker, 'compact-page');
  const detailsWrapper = findAll(
    shell,
    (node) => node.type === 'Box' && node.props.children?.type === 'ApplicationDetailsCard'
  )[0];
  assert.equal(detailsWrapper.props.sx.mb, 2);
});

// ----------------------------------------------------------------------
// Six-entry section navigation.

// JSON round-trip strips the vm-context prototypes so deepEqual compares values.
const navItemsOf = (tree) =>
  JSON.parse(
    JSON.stringify(findAll(tree, (node) => node.type === 'RequirementChecklistSectionNav')[0].props.items)
  );

test('the navigator covers all six page sections in order', () => {
  const items = navItemsOf(renderView({ kind: 'incomplete' }).tree);
  assert.deepEqual(items.map((item) => item.key), SECTION_IDS);
  assert.deepEqual(
    items.map((item) => item.label),
    ['Overview', 'Credit Investigation', 'Appraisal', 'Financial Evaluation', 'AI Review', 'Preview & Submit']
  );
  assert.deepEqual(
    items.map((item) => item.status.kind),
    ['label', 'count', 'count', 'count', 'label', 'label']
  );
  assert.deepEqual(items[0].status, { kind: 'label', label: '0%', tone: 'info' });
  assert.equal(items[4].status.label, 'Not ready');
  assert.equal(items[4].status.tone, 'error');
  assert.deepEqual(items[5].status, { kind: 'label', label: 'Blocked', tone: 'warning' });
  assert.equal(items[1].status.received, 0);
  assert.ok(items[1].status.total > 0);
});

test('navigator statuses reflect complete and Not Applicable checklists', () => {
  const complete = navItemsOf(renderView({ kind: 'complete' }).tree);
  assert.deepEqual(complete[0].status, { kind: 'label', label: '100%', tone: 'success' });
  assert.equal(complete[4].status.label, 'Ready');
  assert.equal(complete[4].status.tone, 'success');
  assert.deepEqual(complete[5].status, { kind: 'label', label: 'Ready', tone: 'success' });

  const notApplicable = navItemsOf(renderView({ kind: 'notApplicable' }).tree);
  assert.deepEqual(notApplicable[2].status, { kind: 'count', received: 0, total: 0 });
  assert.deepEqual(notApplicable[5].status, { kind: 'label', label: 'Ready', tone: 'success' });
});

test('jumping expands a collapsed document section before scrolling to it', () => {
  const { tree, setterCalls, frames } = renderView({
    kind: 'complete',
    state: { [STATE.appraisalCollapsed]: true },
  });
  const scrolled = [];
  for (const id of SECTION_IDS) {
    const anchor = findAll(tree, (node) => node.props?.id === id)[0];
    anchor.props.ref({ scrollIntoView: () => scrolled.push(id) });
  }
  const nav = findAll(tree, (node) => node.type === 'RequirementChecklistSectionNav')[0];

  nav.props.onJump('requirement-appraisal');
  assert.deepEqual(setterCalls, [{ index: STATE.appraisalCollapsed, next: false }]);
  assert.deepEqual(scrolled, []);
  frames.splice(0).forEach((frame) => frame());
  assert.deepEqual(scrolled, ['requirement-appraisal']);

  nav.props.onJump('requirement-ai-review');
  nav.props.onJump('requirement-overview');
  assert.equal(setterCalls.length, 1);
  frames.splice(0).forEach((frame) => frame());
  assert.deepEqual(scrolled, ['requirement-appraisal', 'requirement-ai-review', 'requirement-overview']);
});

// ----------------------------------------------------------------------
// Card heading hierarchy.

function assertCompactHeading(tree, titleText, subtitleStart) {
  const title = findText(tree, titleText);
  assert.equal(title.props.sx.marker, 'card-title');
  assert.equal(title.props.sx.fontSize, 16);
  assert.equal(title.props.sx.fontWeight, 800);
  assert.equal(title.props.sx.mb ?? 0, 0);
  const subtitle = findAll(
    tree,
    (node) => node.type === 'Typography' && textContent(node).startsWith(subtitleStart)
  )[0];
  assert.equal(subtitle.props.sx.marker, 'dense-subtitle');
  assert.equal(subtitle.props.sx.fontSize, 12);
  assert.equal(subtitle.props.sx.mt ?? 0, 0);
}

test('Overview card uses the compact heading and 16px content offset', () => {
  const { tree } = renderView({ kind: 'incomplete' });
  assertCompactHeading(tree, 'Requirement Checklist', 'Track required documents');
  const overview = findAll(tree, (node) => node.props?.id === 'requirement-overview')[0];
  const progressPanel = findAll(
    overview,
    (node) => node.type === 'Box' && node.props.sx?.bgcolor === '#F9FAFC'
  )[0];
  assert.equal(progressPanel.props.sx.mt, 2);
  assert.equal(progressPanel.props.sx.p, 1.75);
  assert.ok(findButton(overview, 'Request Documents'));
});

test('document sections use 800-weight titles and a 16px body offset', () => {
  const { tree } = renderView({ kind: 'incomplete' });
  const sections = findAll(tree, (node) => node.type === 'CollapsibleSection');
  assert.deepEqual(
    sections.map((node) => node.props.title),
    ['Credit Investigation', 'Appraisal', 'Financial Evaluation']
  );
  for (const section of sections) {
    assert.equal(section.props.titleFontWeight, 800);
    assert.equal(section.props.bodySx.pt, 2);
  }
});

test('AI Review renders in compact density with the shared card shell', () => {
  const { tree } = renderView({ kind: 'incomplete' });
  const aiReview = findAll(tree, (node) => node.type === 'AiReviewCard')[0];
  assert.equal(aiReview.props.sx.marker, 'compact-card');
  assert.equal(aiReview.props.density, 'compact');
  assert.equal(aiReview.props.title, 'AI Review, Summary & Recommendation');
  assert.equal(aiReview.props.expanded, true);
  assert.equal(typeof aiReview.props.onToggle, 'function');
  assert.ok(aiReview.props.summary);
  assert.ok(aiReview.props.recommendation);
});

test('Decision card uses the compact heading and a 16px gap before actions', () => {
  const { tree } = renderView({ kind: 'incomplete' });
  assertCompactHeading(tree, 'Ready to endorse?', 'Clear the ');
  const decision = findAll(tree, (node) => node.props?.id === 'requirement-preview-submit')[0];
  const actions = findAll(
    decision,
    (node) => node.type === 'Stack' && findAll(node, (child) => child.type === 'Button').length === 2
  )[0];
  assert.equal(actions.props.sx.mt, 2);
});

// ----------------------------------------------------------------------
// Document row and list density.

const ROW_FIXTURES = {
  missing: makeDoc('validId', 'missing'),
  needsReview: makeDoc('validId', 'needs-review'),
  verified: makeDoc('validId', 'verified'),
  reviewed: { ...makeDoc('validId', 'needs-review'), reviewed: true, remarks: 'Checked.' },
};

const statusBadgeLabels = (tree) =>
  findAll(tree, (node) => node.type === 'StatusBadge').map((node) => node.props.label);

test('document rows use the compact 13px label and 12/10px shell rhythm', () => {
  for (const [name, doc] of Object.entries(ROW_FIXTURES)) {
    const row = renderDocRow(doc);
    const label = findText(row, 'Valid ID');
    assert.equal(label.props.sx.fontSize, 13, name);
    assert.equal(label.props.sx.fontWeight, 700, name);

    const shell = findAll(
      row,
      (node) => node.type === 'Stack' && node.props.direction?.sm === 'row'
    )[0];
    assert.equal(shell.props.sx.px, 1.5, name);
    assert.equal(shell.props.sx.py, 1.25, name);
  }

  const verified = renderDocRow(ROW_FIXTURES.verified);
  const aiCopy = findAll(
    verified,
    (node) => node.type === 'Typography' && textContent(node).startsWith('The Valid ID for Maria Santos')
  )[0];
  assert.equal(aiCopy.props.sx.fontSize, 12);
  const meta = findAll(
    verified,
    (node) => node.type === 'Typography' && textContent(node).startsWith('sample.pdf')
  )[0];
  assert.equal(meta.props.sx.fontSize, 11.5);
  const remarks = findAll(
    renderDocRow(ROW_FIXTURES.reviewed),
    (node) => node.type === 'Typography' && textContent(node).startsWith('Remarks:')
  )[0];
  assert.equal(remarks.props.sx.fontSize, 11.5);
});

test('document row badges and actions are unchanged by the density pass', () => {
  assert.deepEqual(statusBadgeLabels(renderDocRow(ROW_FIXTURES.missing)), ['Missing']);
  assert.deepEqual(statusBadgeLabels(renderDocRow(ROW_FIXTURES.needsReview)), ['Needs review']);
  assert.deepEqual(statusBadgeLabels(renderDocRow(ROW_FIXTURES.verified)), []);
  assert.deepEqual(statusBadgeLabels(renderDocRow(ROW_FIXTURES.reviewed)), ['Reviewed']);

  const reviewedCalls = [];
  const needsReview = renderDocRow(ROW_FIXTURES.needsReview, {
    onToggleReviewed: (value) => reviewedCalls.push(value),
  });
  findAll(needsReview, (node) => node.type === 'Checkbox')[0].props.onChange({ target: { checked: true } });
  assert.deepEqual(reviewedCalls, [true]);
  assert.ok(findAll(needsReview, (node) => node.type === 'IconButton').length === 1);
});

test('the remarks dialog field uses 13px text and the 10px control radius', () => {
  const row = renderDocRow(ROW_FIXTURES.verified);
  const field = findAll(row, (node) => node.type === 'TextField' && node.props.multiline)[0];
  assert.equal(field.props.sx['& .MuiOutlinedInput-root'].fontSize, 13);
  assert.equal(field.props.sx['& .MuiOutlinedInput-root'].borderRadius, '10px');
  assert.equal(field.props.minRows, 4);
});

function rowStacks(tree) {
  return findAll(
    tree,
    (node) =>
      node.type === 'Stack' &&
      [node.props.children].flat(2).some((child) => child?.props?.children?.type === 'RequirementDocRow')
  );
}

test('document sections use 16px group spacing and 8px row spacing', () => {
  const { tree } = renderView({ kind: 'incomplete' });
  const [ci, appraisal, fe] = findAll(tree, (node) => node.type === 'CollapsibleSection');

  const ciGroups = ci.props.children;
  assert.equal(ciGroups.props.spacing, 2);
  for (const stack of rowStacks(ci)) assert.equal(stack.props.spacing, 1);
  for (const subgroup of [ciGroups.props.children].flat()) assert.equal(subgroup.props.spacing, 1);

  const propertyStack = findAll(
    appraisal,
    (node) =>
      node.type === 'Stack' &&
      [node.props.children].flat().some((child) => child?.props?.sx?.border === '1px solid #DDE2EE')
  )[0];
  assert.equal(propertyStack.props.spacing, 2);
  const propertyCard = [propertyStack.props.children].flat()[0];
  assert.equal(propertyCard.props.sx.p, 2);
  for (const stack of rowStacks(appraisal)) assert.equal(stack.props.spacing, 1);

  const feRows = rowStacks(fe);
  assert.equal(feRows.length, 1);
  assert.equal(feRows[0].props.spacing, 1);
});

// ----------------------------------------------------------------------
// Appraisal controls, request drawer, and dialogs.

function findAppraisal(tree) {
  return findAll(tree, (node) => node.type === 'CollapsibleSection' && node.props.title === 'Appraisal')[0];
}

const propertyCards = (tree) =>
  findAll(tree, (node) => node.type === 'Box' && node.props.sx?.border === '1px solid #DDE2EE');

test('Add Collateral controls use the 40px / 13px control rhythm', () => {
  const { tree } = renderView({ kind: 'complete' });
  const panel = findAll(tree, (node) => node.type === 'Box' && node.props.sx?.bgcolor === '#F8F9FC')[0];
  assert.equal(panel.props.sx.p, 2);
  assert.equal(panel.props.sx.mb, 2);

  const select = findAll(panel, (node) => node.type === 'Select')[0];
  assert.equal(select.props.sx.minHeight, 40);
  assert.equal(select.props.sx.fontSize, 13);
  assert.equal(findAll(select, (node) => node.type === 'MenuItem').length, 3);

  const field = findAll(panel, (node) => node.type === 'TextField')[0];
  assert.equal(field.props.sx['& .MuiOutlinedInput-root'].minHeight, 40);
  assert.equal(field.props.sx['& .MuiOutlinedInput-root'].fontSize, 13);
  assert.equal(typeof field.props.onKeyDown, 'function');

  const button = findButton(panel, 'Add Collateral');
  assert.equal(button.props.sx.minHeight, 40);
  assert.equal(button.props.sx.fontSize, 13);
});

test('dynamic Appraisal states survive the layout wrappers', () => {
  const noGroups = { ...makeChecklist('complete'), appraisalGroups: [] };
  const empty = findAppraisal(renderView({ checklist: noGroups }).tree);
  // The empty state is the shared AdminTableEmptyState (title prop).
  assert.ok(JSON.stringify(empty).includes('No collateral added yet'));
  assert.equal(propertyCards(empty).length, 0);

  const oneGroup = findAppraisal(renderView({ kind: 'complete' }).tree);
  assert.equal(propertyCards(oneGroup).length, 1);
  assert.equal(rowStacks(oneGroup).length, 1);

  const collapsed = findAppraisal(
    renderView({ kind: 'complete', state: { [STATE.collapsedAppraisalGroups]: { 'group-TCT-1': true } } }).tree
  );
  assert.equal(propertyCards(collapsed).length, 1);
  assert.equal(rowStacks(collapsed).length, 0);

  const notApplicable = findAppraisal(renderView({ kind: 'notApplicable' }).tree);
  assert.equal(propertyCards(notApplicable).length, 0);
  assert.ok(
    findAll(notApplicable, (node) => node.type === 'Typography' && textContent(node).includes('preserved')).length
  );
});

function renderDrawer({ draft = '' } = {}) {
  let stateIndex = 0;
  const sent = [];
  const modules = {
    react: {
      useRef: (current) => ({ current }),
      useState: (initial) => {
        const value = stateIndex === 1 ? draft : initial;
        stateIndex += 1;
        return [value, () => {}];
      },
      useEffect: () => {},
    },
    'react/jsx-runtime': jsxRuntime,
    'src/components/iconify': { Iconify: 'Iconify' },
    'src/components/admin-ui': layoutTokens,
  };
  const { RequestDocumentsDrawer } = loadModule('../src/sections/admin/request-documents-drawer.tsx', modules);
  const tree = RequestDocumentsDrawer({
    open: true,
    onClose: () => {},
    applicantName: 'Maria Santos',
    missingDocLabels: ['Valid ID'],
    history: [{ id: 'm1', channel: 'email', text: 'Earlier request.', sentAt: '2026-10-28T00:00:00.000Z' }],
    onSend: (message) => sent.push(message),
  });
  return { tree, sent };
}

test('Request Documents drawer uses the compact heading and composer roles', () => {
  const { tree } = renderDrawer();
  const title = findText(tree, 'Request Documents');
  assert.equal(title.props.sx.fontSize, 16);
  assert.equal(title.props.sx.fontWeight, 800);
  const applicant = findText(tree, 'Maria Santos');
  assert.equal(applicant.props.sx.fontSize, 12);

  const message = findText(tree, 'Earlier request.');
  assert.equal(message.props.sx.fontSize, 13);

  const composer = findAll(tree, (node) => node.type === 'TextField')[0];
  assert.equal(composer.props.sx['& .MuiOutlinedInput-root'].fontSize, 13);
  assert.equal(composer.props.multiline, true);
  const send = findAll(tree, (node) => node.type === 'IconButton' && node.props['aria-label'] === 'Send document request')[0];
  assert.equal(send.props.sx.width, 40);
  assert.equal(send.props.sx.height, 40);
  assert.ok(findText(tree, 'Prototype outreach only. No real message is sent.'));
});

test('Request Documents drawer keeps Enter-to-send and Shift+Enter behavior', () => {
  const { tree, sent } = renderDrawer({ draft: 'Please send your ID.' });
  const composer = findAll(tree, (node) => node.type === 'TextField')[0];
  composer.props.onKeyDown({ key: 'Enter', shiftKey: true, preventDefault: () => {} });
  assert.equal(sent.length, 0);
  composer.props.onKeyDown({ key: 'Enter', shiftKey: false, preventDefault: () => {} });
  assert.deepEqual(JSON.parse(JSON.stringify(sent)), [{ channel: 'email', text: 'Please send your ID.' }]);
});

test('Sales Reject and Not Applicable dialogs use compact field and copy roles', () => {
  const { tree } = renderView({ kind: 'incomplete' });
  const dialogs = findAll(tree, (node) => node.type === 'ConfirmDialog');
  const reject = dialogs.find((node) => node.props.title === 'Reason for sales reject');
  const fields = findAll(reject.props.content, (node) => node.type === 'TextField');
  assert.equal(fields.length, 2);
  for (const field of fields) {
    assert.equal(field.props.sx['& .MuiOutlinedInput-root'].fontSize, 13);
    assert.equal(field.props.sx['& .MuiOutlinedInput-root:not(.MuiInputBase-multiline)'].height, 40);
  }
  assert.equal(fields[1].props.multiline, true);
  assert.equal(findButton(reject.props.action, 'Confirm').props.disabled, true);

  const notApplicable = dialogs.find((node) => node.props.title === 'Mark Appraisal as not applicable?');
  assert.equal(notApplicable.props.content.props.sx.fontSize, 13);
});

// ----------------------------------------------------------------------
// Final review fix: active-section tracking must re-attach once the page
// content mounts (signUpData hydrates after the first render).

test('useActiveSection re-runs its observer effect when the remount key changes', () => {
  const effects = [];
  const modules = {
    react: {
      useState: (initial) => [initial, () => {}],
      useEffect: (_effect, deps) => effects.push(deps),
    },
    'react/jsx-runtime': jsxRuntime,
    'src/components/admin-ui': layoutTokens,
  };
  const { useActiveSection } = loadModule('../src/sections/admin/requirement-checklist-section-nav.tsx', modules);
  useActiveSection({ current: new Map() }, ['a', 'b'], false);
  useActiveSection({ current: new Map() }, ['a', 'b'], true);
  assert.notDeepEqual(JSON.parse(JSON.stringify(effects[0])), JSON.parse(JSON.stringify(effects[1])));
});

test('the view keys active-section tracking on the hydrated application', () => {
  const { activeSectionCalls } = renderView({ kind: 'complete' });
  assert.equal(activeSectionCalls.length, 1);
  assert.equal(activeSectionCalls[0][2], true);
});
