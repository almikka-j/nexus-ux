import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });

const TONE_COLORS = {
  success: { bg: '#E7F8F0', text: '#0C8A4F' },
  warning: { bg: '#FEF0D6', text: '#B36A05' },
  error: { bg: '#FDE2DF', text: '#B32C22' },
  neutral: { bg: '#F5F6FA', text: '#8891A6' },
  info: { bg: '#EEF1FE', text: '#3448B0' },
};

function loadCards() {
  const source = readFileSync(new URL('../src/components/admin-ui/admin-cards.tsx', import.meta.url), 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  runInNewContext(output, {
    exports,
    require(name) {
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
      if (name === 'react') return { cloneElement: (element, props) => ({ ...element, props: { ...element.props, ...props } }), isValidElement: (value) => !!value && typeof value === 'object' && 'type' in value };
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      if (name === 'src/components/iconify') return { Iconify: 'Iconify' };
      if (name === './admin-tokens') {
        return {
          TONE_COLORS,
          adminCardSx: { marker: 'compact-card' },
          outlinedNavyButtonSx: { marker: 'outlined-navy' },
          adminTypographySx: {
            cardTitle: { marker: 'card-title' },
            denseSubtitle: { marker: 'dense-subtitle' },
            fieldLabel: { marker: 'field-label' },
          },
        };
      }
      if (name === './status-badge') return { StatusBadge: 'StatusBadge' };
      assert.fail(`Unexpected import: ${name}`);
    },
  });
  return exports;
}

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return findAll(node.type(node.props), predicate);
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
}
const textOf = (node) =>
  Array.isArray(node)
    ? node.map(textOf).join('')
    : node && typeof node === 'object'
      ? textOf(node.props?.children)
      : node == null || typeof node === 'boolean'
        ? ''
        : String(node);
const buttons = (tree) => findAll(tree, (node) => node.type === 'Button');

test('AdminPreviewCard shows text, button, and disabled text', () => {
  const { AdminPreviewCard } = loadCards();
  let clicks = 0;
  const tree = AdminPreviewCard({ text: 'View it.', buttonLabel: 'Preview Report', onClick: () => { clicks += 1; } });
  assert.equal(tree.props.sx.marker, 'compact-card');
  assert.ok(textOf(tree).includes('View it.'));
  const [button] = buttons(tree);
  assert.equal(textOf(button), 'Preview Report');
  assert.equal(button.props.sx.marker, 'outlined-navy');
  button.props.onClick();
  assert.equal(clicks, 1);

  const disabled = AdminPreviewCard({ text: 'View it.', disabledText: 'Pick a type first.', buttonLabel: 'Preview', onClick: () => {}, disabled: true });
  assert.equal(buttons(disabled)[0].props.disabled, true);
  assert.ok(textOf(disabled).includes('Pick a type first.'));
  assert.ok(!textOf(disabled).includes('View it.'));
});

test('AdminDecisionCard renders heading, actions, and resolved state', () => {
  const { AdminDecisionCard } = loadCards();
  const fired = [];
  const tree = AdminDecisionCard({
    title: 'Your Decision',
    subtitle: 'Decide.',
    primary: { label: 'Approve', onClick: () => fired.push('a'), tone: 'success' },
    secondary: { label: 'Decline', onClick: () => fired.push('d'), tone: 'destructive' },
    notice: 'NOTICE',
  });
  const title = findAll(tree, (node) => node.type === 'Typography' && textOf(node) === 'Your Decision')[0];
  assert.equal(title.props.sx.marker, 'card-title');
  const actionsRow = findAll(tree, (node) => node.type === 'Stack' && buttons(node).length === 2).at(-1);
  assert.equal(actionsRow.props.sx.mt, 2);
  buttons(tree).forEach((button) => button.props.onClick());
  assert.deepEqual(fired, ['a', 'd']);
  assert.ok(textOf(tree).includes('NOTICE'));

  const resolved = AdminDecisionCard({ title: 'Your Decision', subtitle: 'Done.', resolved: { tone: 'success', message: 'Approved.' } });
  assert.equal(buttons(resolved).length, 0);
  assert.ok(textOf(resolved).includes('Approved.'));
});

test('AdminFactChipRow uses the FactChip recipe values', () => {
  const { AdminFactChip, AdminFactChipRow } = loadCards();
  const chip = AdminFactChip({ label: 'Report', value: 'Cash Flow' });
  const [label, value] = chip.props.children;
  assert.equal(label.props.sx.fontSize, 11);
  assert.equal(label.props.sx.fontWeight, 700);
  assert.equal(label.props.sx.textTransform, 'uppercase');
  assert.equal(label.props.sx.color, '#9AA2B4');
  assert.equal(value.props.sx.fontSize, 13.5);
  assert.equal(value.props.sx.fontWeight, 700);
  assert.equal(chip.props.sx.flex, '1 1 128px');
  assert.equal(chip.props.sx.px, 1.75);
  const row = AdminFactChipRow({ children: [chip] });
  assert.equal(row.props.sx.borderRadius, '12px');
  assert.equal(row.props.sx.bgcolor, '#FAFBFD');
  assert.equal(row.props.sx.border, '1px solid #EEF0F5');
});

test('AdminNotice uses tone colours', () => {
  const { AdminNotice } = loadCards();
  const tree = AdminNotice({ tone: 'warning', title: 'Heads up', children: 'Body text' });
  assert.equal(tree.props.sx.bgcolor, TONE_COLORS.warning.bg);
  assert.ok(textOf(tree).includes('Heads up'));
  assert.ok(textOf(tree).includes('Body text'));
});

test('APPROVAL_STATUS_COPY maps all four statuses', () => {
  const { APPROVAL_STATUS_COPY } = loadCards();
  assert.deepEqual(JSON.parse(JSON.stringify(APPROVAL_STATUS_COPY)), {
    'not-submitted': { label: 'Not Submitted', tone: 'neutral' },
    'pending-approval': { label: 'For Approval', tone: 'warning' },
    approved: { label: 'Approved', tone: 'success' },
    declined: { label: 'Declined', tone: 'error' },
  });
});

test('AdminDecisionCard renders extra outlined navy actions after the primary pair', () => {
  const { AdminDecisionCard } = loadCards();
  const tree = AdminDecisionCard({
    title: 'Draft actions',
    subtitle: 'Save or submit.',
    primary: { label: 'Set for Approval', onClick: () => {} },
    more: [{ label: 'Reload from Source', onClick: () => {} }, { label: 'Save All', onClick: () => {} }],
  });
  const labels = buttons(tree).map(textOf);
  assert.deepEqual(labels, ['Set for Approval', 'Reload from Source', 'Save All']);
  assert.equal(buttons(tree)[1].props.sx.marker, 'outlined-navy');
});

test('AdminApprovalHeaderCard renders the shared approval header', () => {
  const { AdminApprovalHeaderCard } = loadCards();
  const tree = AdminApprovalHeaderCard({
    icon: 'solar:document-text-bold-duotone',
    title: 'Maria Santos',
    subtitle: 'App No. PGFC-1 · maria@example.com',
    status: { tone: 'warning', label: 'For Approval' },
    chips: [{ label: 'Report', value: 'Call Report' }, { label: 'Submitted On', value: 'Oct 28, 2026' }],
  });
  assert.equal(tree.props.sx.marker, 'compact-card');
  const title = findAll(tree, (node) => node.type === 'Typography' && textOf(node) === 'Maria Santos')[0];
  assert.equal(title.props.sx.marker, 'card-title');
  assert.ok(findAll(tree, (node) => node.type === 'Iconify' && node.props.icon === 'solar:document-text-bold-duotone').length);
  const badge = findAll(tree, (node) => node.type === 'StatusBadge')[0];
  assert.equal(badge.props.label, 'For Approval');
  const chips = findAll(tree, (node) => node.type === 'Stack' && node.props.sx?.flex === '1 1 128px');
  assert.deepEqual(chips.map((chip) => textOf(chip.props.children[0])), ['Report', 'Submitted On']);
});

test('AdminSignOff renders each sign-off with a pending state', () => {
  const { AdminSignOff } = loadCards();
  const tree = AdminSignOff({
    entries: [
      { label: 'Prepared By', name: 'Credit Officer', meta: 'Oct 28, 2026, 4:23 PM' },
      { label: 'Noted By', name: '', pending: true },
    ],
  });
  const text = textOf(tree);
  assert.ok(text.includes('Prepared By'));
  assert.ok(text.includes('Credit Officer'));
  assert.ok(text.includes('Oct 28, 2026, 4:23 PM'));
  assert.ok(text.includes('Noted By'));
  assert.ok(text.includes('Pending review'));
});

test('AdminSegmentedControl renders one toggle per option with its count and ignores a null change', () => {
  const { AdminSegmentedControl } = loadCards();
  const changes = [];
  const tree = AdminSegmentedControl({
    value: 'all',
    onChange: (value) => changes.push(value),
    options: [{ value: 'all', label: 'All', count: 3 }, { value: 'bank', label: 'Bank Loans', count: 2 }],
  });
  assert.equal(tree.type, 'ToggleButtonGroup');
  assert.equal(tree.props.value, 'all');
  const toggles = findAll(tree, (node) => node.type === 'ToggleButton');
  assert.deepEqual(toggles.map((toggle) => toggle.props.value), ['all', 'bank']);
  assert.deepEqual(toggles.map(textOf), ['All3', 'Bank Loans2']);
  tree.props.onChange({}, null);
  tree.props.onChange({}, 'bank');
  assert.deepEqual(changes, ['bank']);
});

test('AdminFormGroupLabel numbers a form group with an optional hint', () => {
  const { AdminFormGroupLabel } = loadCards();
  const text = textOf(AdminFormGroupLabel({ index: 1, title: 'Loan', hint: 'who & what' }));
  assert.ok(text.includes('1'));
  assert.ok(text.includes('Loan'));
  assert.ok(text.includes('who & what'));
  assert.ok(!textOf(AdminFormGroupLabel({ index: 2, title: 'Terms' })).includes('—'));
});

test('AdminEntryCard heads a repeatable entry with its badge, title and Remove', () => {
  const { AdminEntryCard } = loadCards();
  let removed = 0;
  const tree = AdminEntryCard({ label: 'Bank Loan 1', title: 'BDO — Term Loan', onRemove: () => { removed += 1; }, children: 'fields' });
  assert.equal(findAll(tree, (node) => node.type === 'StatusBadge')[0].props.label, 'Bank Loan 1');
  assert.ok(textOf(tree).includes('BDO — Term Loan'));
  assert.ok(textOf(tree).includes('fields'));
  findAll(tree, (node) => node.type === 'Button' && textOf(node).includes('Remove'))[0].props.onClick();
  assert.equal(removed, 1);
});

test('AdminAddEntryButton is the outlined add button under a list of entries', () => {
  const { AdminAddEntryButton } = loadCards();
  const tree = AdminAddEntryButton({ label: 'Add Bank Loan', onClick: () => {} });
  assert.equal(tree.type, 'Button');
  assert.equal(textOf(tree), 'Add Bank Loan');
  assert.equal(tree.props.sx.marker, 'outlined-navy');
  assert.equal(tree.props.sx.alignSelf, 'flex-start');
});

test('AdminFormGroupLabel without an index shows no number', () => {
  const { AdminFormGroupLabel } = loadCards();
  assert.equal(textOf(AdminFormGroupLabel({ title: 'Loan', hint: 'who & what' })), 'Loan— who & what');
});

test('AdminNumberedSectionHeader is the pill report section header with an optional numeral', () => {
  const { AdminNumberedSectionHeader } = loadCards();
  const tree = AdminNumberedSectionHeader({ index: 'I', title: 'Credit Facility Summary' });
  assert.equal(textOf(tree), 'I. Credit Facility Summary');
  assert.equal(tree.props.sx.bgcolor, '#EEF1FE');
  assert.equal(textOf(AdminNumberedSectionHeader({ title: 'Header' })), 'Header');
});

test('AdminChoiceRow is the Call Report validation row: label left, one line of tab buttons right, divider below', () => {
  const { AdminChoiceRow } = loadCards();
  const changes = [];
  const options = [{ value: 'compliant', label: 'Compliant' }, { value: 'deviation', label: 'Deviation' }];
  const tree = AdminChoiceRow({ label: 'Risk Acceptance Criteria (RAC)', value: 'compliant', options, onChange: (v) => changes.push(v) });
  assert.equal(tree.props.sx.borderBottom, '1px solid #EEF0F5');
  const group = findAll(tree, (node) => node.type === 'ButtonGroup')[0];
  const buttons = findAll(group, (node) => node.type === 'Button');
  assert.deepEqual(buttons.map((b) => b.props.variant), ['contained', 'outlined']);
  assert.equal(buttons[0].props.sx.bgcolor, '#1C2A6E');
  buttons[1].props.onClick();
  assert.deepEqual(changes, ['deviation']);
  assert.ok(textOf(tree).includes('Risk Acceptance Criteria (RAC)'));
});

test('AdminChecklist ticks and unticks items from a two-column checkbox list', () => {
  const { AdminChecklist } = loadCards();
  const changes = [];
  const options = [{ value: 'pn', label: 'Promissory Note' }, { value: 'rem', label: 'Real Estate Mortgage' }];
  const tree = AdminChecklist({ options, selected: ['pn'], onChange: (v) => changes.push(v) });
  const boxes = findAll(tree, (node) => node.type === 'FormControlLabel');
  assert.deepEqual(boxes.map((b) => b.props.control.props.checked), [true, false]);
  boxes[1].props.control.props.onChange();
  boxes[0].props.control.props.onChange();
  assert.deepEqual(changes, [['pn', 'rem'], []]);
});

test('AdminFieldRow puts the label and its field on one line, divider below', () => {
  const { AdminFieldRow } = loadCards();
  const tree = AdminFieldRow({ label: 'Credit Strengths', children: 'FIELD' });
  assert.equal(tree.props.sx.borderBottom, '1px solid #EEF0F5');
  const stack = findAll(tree, (node) => node.type === 'Stack')[0];
  assert.deepEqual(JSON.parse(JSON.stringify(stack.props.direction)), { xs: 'column', sm: 'row' });
  assert.ok(textOf(tree).includes('Credit Strengths'));
  assert.ok(textOf(tree).includes('FIELD'));
});

test('AdminChoiceTabs is the tab-button group on its own (AdminChoiceRow uses it)', () => {
  const { AdminChoiceTabs, AdminChoiceRow } = loadCards();
  const changes = [];
  const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
  const tabs = AdminChoiceTabs({ value: 'b', options, onChange: (v) => changes.push(v) });
  assert.equal(tabs.type, 'ButtonGroup');
  const buttons = findAll(tabs, (node) => node.type === 'Button');
  assert.deepEqual(buttons.map((b) => b.props.variant), ['outlined', 'contained']);
  buttons[0].props.onClick();
  assert.deepEqual(changes, ['a']);
  const row = AdminChoiceRow({ label: 'X', value: 'a', options, onChange: () => {} });
  assert.equal(findAll(row, (node) => node.type === 'ButtonGroup').length, 1);
});

test('AdminChecklist read-only (disabled) draws clear sheet-style marks, not greyed-out checkboxes', () => {
  const { AdminChecklist } = loadCards();
  const options = [{ value: 'a', label: 'Approved' }, { value: 'b', label: 'Declined' }];
  const tree = AdminChecklist({ options, selected: ['b'], disabled: true, onChange: () => assert.fail('read-only') });
  assert.equal(findAll(tree, (node) => node.type === 'Checkbox').length, 0);
  const marks = findAll(tree, (node) => node.props?.['data-checked'] !== undefined);
  assert.deepEqual(marks.map((mark) => mark.props['data-checked']), [false, true]);
  assert.equal(marks[1].props.sx.bgcolor, '#1C2A6E');
  assert.equal(marks[0].props.sx.bgcolor, 'common.white');
  assert.equal(textOf(tree), 'Approved✓Declined');
});


test('AdminChecklist row mode lays the boxes out on one wrapping line', () => {
  const { AdminChecklist } = loadCards();
  const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
  const grid = AdminChecklist({ options, selected: [], onChange: () => {} });
  assert.equal(grid.props.sx.display, 'grid');
  const row = AdminChecklist({ options, selected: [], row: true, onChange: () => {} });
  assert.deepEqual(JSON.parse(JSON.stringify(row.props.sx)), { display: 'flex', flexWrap: 'wrap', columnGap: 3 });
});

test('formatSignOffDate reads "Nov 5, 2026 · 09:05 AM"; AdminReportSignOff is the Sign-off header + AdminSignOff', () => {
  const { formatSignOffDate, AdminReportSignOff } = loadCards();
  assert.match(formatSignOffDate('2026-11-05T01:05:00Z'), /^[A-Z][a-z]{2} \d{1,2}, \d{4} · \d{2}:\d{2} (AM|PM)$/);
  assert.equal(formatSignOffDate(null), '—');
  const entries = [{ label: 'Prepared by', name: 'Ramon Cruz', meta: 'Credit Officer' }];
  const tree = AdminReportSignOff({ entries });
  // Function components expand here: the header renders "Sign-off", the sign-off its entry.
  assert.equal(textOf(findAll(tree, (node) => node.type === 'Typography')), 'Sign-offPrepared byRamon CruzCredit Officer');
});

test('AdminLabeledField is the normal form field: label above, then the field', () => {
  const { AdminLabeledField } = loadCards();
  const tree = AdminLabeledField({ label: 'Proposed Loan Amount', children: 'FIELD' });
  assert.equal(textOf(tree), 'Proposed Loan AmountFIELD');
  const label = findAll(tree, (node) => node.type === 'Typography')[0];
  assert.equal(label.props.sx.marker, 'field-label');
});
