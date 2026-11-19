import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const jsx = (type, props) => ({ type, props: props ?? {} });

function load() {
  const source = readFileSync(new URL('../src/sections/admin/credit-approval/credit-approval-fields.tsx', import.meta.url), 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const exports = {};
  runInNewContext(output, {
    exports,
    require(name) {
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
      if (name.startsWith('@mui/material/')) return { default: name.split('/').at(-1) };
      if (name === 'src/components/admin-ui') return { AdminFieldRow: 'AdminFieldRow', AdminLabeledField: 'AdminLabeledField', TONE_COLORS: { info: { bg: '', text: '' } } };
      assert.fail(`Unexpected import: ${name}`);
    },
  });
  return exports;
}

test('TextInput outlined: the normal form field — label above (AdminLabeledField, like staging), 13px, 40px tall; default stays one line', () => {
  const { TextInput } = load();
  const wrapper = TextInput({ label: 'Loan Purpose', value: 'x', outlined: true, onChange: () => {} });
  assert.deepEqual([wrapper.type, wrapper.props.label], ['AdminLabeledField', 'Loan Purpose']);
  const field = wrapper.props.children;
  assert.equal(field.type, 'TextField');
  assert.equal(field.props.label, undefined);
  assert.equal(field.props.sx['& .MuiOutlinedInput-root'].fontSize, 13);
  assert.equal(field.props.sx['& .MuiOutlinedInput-root:not(.MuiInputBase-multiline)'].height, 40);
  assert.equal(TextInput({ label: 'X', value: '', onChange: () => {} }).type, 'AdminFieldRow');
});


test('FacilityField follows the Call Report loan-package fields (label above): ₱ / % / months adornments and a select with a placeholder', () => {
  const { FacilityField } = load();
  // Label above (AdminLabeledField); the field inside has no label of its own.
  const field = (props) => {
    const wrapper = FacilityField({ label: 'X', value: '', onChange: () => {}, ...props });
    assert.deepEqual([wrapper.type, wrapper.props.label], ['AdminLabeledField', 'X']);
    return wrapper.props.children;
  };
  const end = (node) => node.props.InputProps?.endAdornment;
  const start = (node) => node.props.InputProps?.startAdornment;
  assert.equal(start(field({ kind: 'currency' })).props.children, '₱');
  assert.equal(end(field({ kind: 'percent' })).props.children, '%');
  assert.equal(end(field({ kind: 'months' })).props.children, 'months');
  const select = field({ kind: 'select', options: ['A', 'B'], value: 'C' });
  assert.equal(select.props.select, true);
  const items = select.props.children.flat().map((item) => item.props.value);
  // A placeholder, the options, and the current value kept when it is not an option.
  assert.deepEqual(JSON.parse(JSON.stringify(items)), ['', 'A', 'B', 'C']);
  for (const node of [field({ kind: 'text' }), select]) {
    assert.equal(node.props.label, undefined);
    assert.equal(node.props.sx['& .MuiOutlinedInput-root:not(.MuiInputBase-multiline)'].height, 40);
  }
});
