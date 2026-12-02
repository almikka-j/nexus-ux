import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function loadAdminTable(state = {}) {
  const source = readFileSync(new URL('../src/components/admin-ui/admin-table.tsx', import.meta.url), 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  runInNewContext(output, {
    exports,
    require(name) {
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      if (name === 'src/components/iconify') return { Iconify: 'Iconify' };
      if (name === './admin-tokens') {
        return {
          TONE_COLORS,
          adminCardSx: { marker: 'compact-card' },
          adminTypographySx: { cardTitle: { marker: 'card-title' } },
        };
      }
      assert.fail(`Unexpected import: ${name}`);
    },
  });
  return exports;
}

const TONE_COLORS = {
  success: { bg: '#E7F8F0', text: '#0C8A4F' },
  warning: { bg: '#FEF0D6', text: '#B36A05' },
  error: { bg: '#FDE2DF', text: '#B32C22' },
  neutral: { bg: '#F5F6FA', text: '#8891A6' },
  info: { bg: '#EEF1FE', text: '#3448B0' },
};

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return findAll(node.type(node.props), predicate);
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
}

const textOf = (node) =>
  Array.isArray(node) ? node.map(textOf).join('') : node && typeof node === 'object' ? textOf(node.props?.children) : node == null || typeof node === 'boolean' ? '' : String(node);

test('head row uses the global header values', () => {
  const th = loadAdminTable().adminTableHeadRowSx['& th'];
  assert.equal(th.bgcolor, '#FBFBFD');
  assert.equal(th.borderBottom, '1px solid #E1E4ED');
  assert.equal(th.fontSize, 11);
  assert.equal(th.fontWeight, 700);
  assert.equal(th.color, '#8891A6');
  assert.equal(th.textTransform, 'uppercase');
  assert.equal(th.letterSpacing, '0.05em');
  assert.equal(th.py, 1.5);
  assert.equal(th.px, 2);
});

test('clickable body row gets hover and pointer; static row gets neither', () => {
  const { adminTableBodyRowSx } = loadAdminTable();
  const clickable = adminTableBodyRowSx({ clickable: true });
  const staticRow = adminTableBodyRowSx();
  assert.equal(clickable.cursor, 'pointer');
  assert.equal(clickable['&:hover'].bgcolor, '#FAFBFF');
  assert.equal(staticRow.cursor, 'default');
  assert.equal(staticRow['&:hover'], undefined);
  for (const row of [clickable, staticRow]) {
    assert.equal(row['& td'].py, 1.375);
    assert.equal(row['& td'].px, 2);
    assert.equal(row['& td'].borderBottom, '1px dashed #EEF0F5');
    assert.equal(row['&:last-of-type td'].borderBottom, 0);
  }
});

test('AdminTableCard wraps a fixed-layout table that scrolls inside its card', () => {
  const { AdminTableCard } = loadAdminTable();
  const tree = AdminTableCard({ minWidth: 900, children: 'rows' });
  assert.equal(tree.type, 'TableContainer');
  assert.equal(tree.props.sx.marker, 'compact-card');
  assert.equal(tree.props.sx.p, 0);
  assert.equal(tree.props.sx.overflowX, 'auto');
  const table = tree.props.children;
  assert.equal(table.type, 'Table');
  assert.equal(table.props.sx.tableLayout, 'fixed');
  assert.equal(table.props.sx.minWidth, 900);
});

test('avatar palette is deterministic and matches the Account Solicitation palette', () => {
  const { getAdminAvatarPalette } = loadAdminTable();
  const first = getAdminAvatarPalette('maria@example.com');
  assert.deepEqual(getAdminAvatarPalette('maria@example.com'), first);
  // Same hash as the original getAvatarPalette: (hash * 31 + code) >>> 0, mod 6.
  let hash = 0;
  for (const char of 'maria@example.com') hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const palettes = ['#EEF1FE', '#E7F8F0', '#FEF0D6', '#FDE2DF', '#F3E8FD', '#E0F7FA'];
  assert.equal(first.bg, palettes[hash % 6]);
});

test('AdminAvatar renders the initial at the requested size', () => {
  const { AdminAvatar } = loadAdminTable();
  const avatar = AdminAvatar({ seed: 'a@b.com', name: 'maria', size: 52 });
  assert.equal(avatar.props.sx.width, 52);
  assert.equal(avatar.props.children, 'M');
});

test('AdminTablePrimaryCell shows avatar, title, subtitle, and badge', () => {
  const { AdminTablePrimaryCell } = loadAdminTable();
  const tree = AdminTablePrimaryCell({ seed: 'a@b.com', title: 'Maria Santos', subtitle: 'PGFC-1', badge: 'SAMPLE' });
  const title = findAll(tree, (node) => node.type === 'Typography' && textOf(node) === 'Maria Santos')[0];
  assert.equal(title.props.sx.fontSize, 13.5);
  assert.equal(title.props.sx.fontWeight, 600);
  assert.ok(findAll(tree, (node) => node.type === 'Typography' && textOf(node) === 'PGFC-1').length);
  assert.ok(textOf(tree).includes('SAMPLE'));
});

test('AdminTypePill uses TONE_COLORS and defaults to neutral', () => {
  const { AdminTypePill } = loadAdminTable();
  const info = AdminTypePill({ label: 'CI Fee', tone: 'info' });
  assert.equal(info.props.sx.bgcolor, TONE_COLORS.info.bg);
  assert.equal(info.props.sx.color, TONE_COLORS.info.text);
  assert.equal(info.props.children, 'CI Fee');
  assert.equal(AdminTypePill({ label: 'Personal' }).props.sx.bgcolor, TONE_COLORS.neutral.bg);
});

test('AdminTableEmptyState renders icon, title, description, and action', () => {
  const { AdminTableEmptyState } = loadAdminTable();
  const tree = AdminTableEmptyState({ icon: 'x', title: 'Nothing here', description: 'Try later.', action: 'CTA' });
  assert.equal(tree.props.sx.marker, 'compact-card');
  assert.ok(findAll(tree, (node) => node.type === 'Iconify').length);
  assert.ok(textOf(tree).includes('Nothing here'));
  assert.ok(textOf(tree).includes('Try later.'));
  assert.ok(textOf(tree).includes('CTA'));
});

test('AdminTableExpandableRow toggles and hides the chevron when disabled', () => {
  const { AdminTableExpandableRow } = loadAdminTable();
  let toggles = 0;
  const open = AdminTableExpandableRow({ cells: 'cells', colSpan: 5, expanded: true, onToggle: () => { toggles += 1; }, detail: 'detail' });
  const [row, detailRow] = open.props.children;
  row.props.onClick();
  assert.equal(toggles, 1);
  assert.equal(row.props.sx.cursor, 'pointer');
  assert.equal(findAll(row, (node) => node.type === 'Iconify').length, 1);
  assert.equal(findAll(detailRow, (node) => node.type === 'TableCell')[0].props.colSpan, 5);
  assert.equal(findAll(detailRow, (node) => node.type === 'Collapse')[0].props.in, true);

  const disabled = AdminTableExpandableRow({ cells: 'cells', colSpan: 5, expanded: false, onToggle: () => { toggles += 1; }, detail: 'detail', disabled: true });
  const [disabledRow] = disabled.props.children;
  assert.equal(disabledRow.props.onClick, undefined);
  assert.equal(findAll(disabledRow, (node) => node.type === 'Iconify').length, 0);
});

test('AdminTableEditRow (G45): a row edits in place — a full-width row under the line, inside the table', () => {
  const table = read('src/components/admin-ui/admin-table.tsx');
  assert.match(table, /export function AdminTableEditRow\(/);
  // A full-width grey band (no white edges, no card); the edited row takes the same grey.
  assert.match(table, /const EDITING_GREY = '#F5F6FA';/);
  assert.match(table, /export const adminTableEditingRowSx = \{ '& td': \{ borderBottom: 0, bgcolor: EDITING_GREY \} \}/);
  // A very subtle dashed line, edge to edge, between the row and its form.
  assert.match(table, /<Box sx=\{\{ \.\.\.adminGridEditingRowSx, borderTop: '1px dashed #EEF0F5', px: 1\.5, pt: 2, pb: 1\.5 \}\}>/);
  assert.doesNotMatch(table, /EDITING_BAR|#F7F8FE/);
  assert.doesNotMatch(table, /AdminInlineEdit/);
  assert.match(table, /'& > td\.MuiTableCell-root': \{ p: 0, borderBottom: '1px dashed #EEF0F5' \}/);
  assert.match(table, /<TableCell colSpan=\{colSpan\}>\s*<AdminTableEditPanel \{\.\.\.panel\} \/>/);
  assert.match(table, /saveLabel = 'Save Changes'/);
  assert.match(table, /export const adminRowIconButtonSx = \{ color: '#A0A7B5', '&:hover': \{ color: '#1C2A6E', bgcolor: '#F1F3F8' \} \}/);
  assert.match(read('docs/225-admin-design-system.md'), /AdminTableEditRow[\s\S]{0,40}G45/);
  assert.match(read('src/sections/admin/design-system-view.tsx'), /g: "G45",\s*name: "AdminTableEditRow"/);
});
