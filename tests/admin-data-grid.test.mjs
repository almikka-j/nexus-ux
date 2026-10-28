import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });

function load(state = {}) {
  const source = readFileSync(new URL('../src/components/admin-ui/admin-data-grid.tsx', import.meta.url), 'utf8');
  const exports = {};
  runInNewContext(
    ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    {
      exports,
      require(name) {
        if (name === 'react') {
          return {
            useState: (initial) => [state.draft ?? initial, (next) => { state.draft = next; }],
            useEffect: () => {},
          };
        }
        if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
        if (name === 'react-number-format') return { NumericFormat: 'NumericFormat' };
        if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
        if (name === './status-badge') return { StatusBadge: 'StatusBadge' };
        if (name === './admin-table') return { adminTableHeadRowSx: { '& th': { marker: 'head' } } };
        assert.fail(`Unexpected import: ${name}`);
      },
    }
  );
  return exports;
}

function findAll(node, predicate) {
  if (Array.isArray(node)) return node.flatMap((child) => findAll(child, predicate));
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function') return findAll(node.type(node.props), predicate);
  return [...(predicate(node) ? [node] : []), ...findAll(node.props?.children, predicate)];
}
const textOf = (node) =>
  Array.isArray(node) ? node.map(textOf).join('') : node && typeof node === 'object' ? textOf(node.props?.children) : node == null || typeof node === 'boolean' ? '' : String(node);

const COLUMNS = [
  { key: '2024', label: '2024', sublabel: '12 Mos.' },
  { key: 'interim', label: 'Interim', sublabel: '12 Mos.' },
];

test('the grid header shows column labels and sublabels with a sticky label column', () => {
  const { AdminDataGrid } = load();
  const tree = AdminDataGrid({ columns: COLUMNS, children: 'rows' });
  assert.equal(tree.type, 'TableContainer');
  assert.equal(tree.props.sx.overflowX, 'auto');
  const headCells = findAll(tree, (node) => node.type === 'TableCell');
  assert.equal(headCells[0].props.sx.position, 'sticky');
  assert.equal(headCells[0].props.sx.left, 0);
  assert.ok(textOf(headCells[1]).includes('2024'));
  assert.ok(textOf(headCells[1]).includes('12 Mos.'));
  assert.ok(textOf(headCells[2]).includes('Interim'));
});

test('an input row commits a changed value on blur only', () => {
  const state = { draft: '1500' };
  const { AdminDataGridInputRow } = load(state);
  const commits = [];
  const row = AdminDataGridInputRow({
    label: 'Cash',
    columns: COLUMNS,
    values: { 2024: '1000', interim: '' },
    onCommit: (key, value) => commits.push([key, value]),
  });
  const inputs = findAll(row, (node) => node.type === 'NumericFormat');
  assert.equal(inputs.length, 2);
  inputs[0].props.onBlur();
  assert.deepEqual(commits, [['2024', '1500']]);

  const unchanged = { draft: '1000' };
  const { AdminDataGridInputRow: SameRow } = load(unchanged);
  const sameCommits = [];
  const same = SameRow({ label: 'Cash', columns: COLUMNS, values: { 2024: '1000', interim: '' }, onCommit: (...args) => sameCommits.push(args) });
  findAll(same, (node) => node.type === 'NumericFormat')[0].props.onBlur();
  assert.deepEqual(sameCommits, []);
});

test('computed and total rows are tinted and bold; section bands span the grid', () => {
  const { AdminDataGridComputedRow, AdminDataGridSectionRow } = load();
  const subtotal = AdminDataGridComputedRow({ label: 'Gross Profit', columns: COLUMNS, values: { 2024: '₱1', interim: '₱2' } });
  assert.equal(subtotal.props.sx.bgcolor, '#F7F8FE');
  assert.equal(findAll(subtotal, (node) => node.type === 'TableCell')[0].props.sx.fontWeight, 700);
  const total = AdminDataGridComputedRow({ label: 'Total Assets', columns: COLUMNS, values: {}, emphasis: 'total' });
  assert.equal(total.props.sx.bgcolor, '#EEF1FE');
  assert.equal(findAll(total, (node) => node.type === 'TableCell')[0].props.sx.fontWeight, 800);
  const band = AdminDataGridSectionRow({ label: 'Current Assets', colSpan: 3 });
  const cell = findAll(band, (node) => node.type === 'TableCell')[0];
  assert.equal(cell.props.colSpan, 3);
  assert.equal(textOf(cell), 'Current Assets');
});

test('a status row renders a badge per column', () => {
  const { AdminDataGridStatusRow } = load();
  const row = AdminDataGridStatusRow({
    label: 'Tally',
    columns: COLUMNS,
    values: { 2024: { tone: 'success', label: 'Matched' }, interim: { tone: 'error', label: 'Off by ₱5' } },
  });
  const badges = findAll(row, (node) => node.type === 'StatusBadge').map((node) => node.props.label);
  assert.deepEqual(badges, ['Matched', 'Off by ₱5']);
});
