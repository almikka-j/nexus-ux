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
      if (name === 'src/components/admin-ui') return { AdminFieldRow: 'AdminFieldRow' };
      assert.fail(`Unexpected import: ${name}`);
    },
  });
  return exports;
}

test('TextInput outlined: the normal form field — MUI label in the outline (like the Call Report), 13px, 40px tall; default stays one line', () => {
  const { TextInput } = load();
  const field = TextInput({ label: 'Loan Purpose', value: 'x', outlined: true, onChange: () => {} });
  assert.equal(field.type, 'TextField');
  assert.equal(field.props.label, 'Loan Purpose');
  assert.equal(field.props.InputLabelProps.shrink, true);
  assert.equal(field.props.sx['& .MuiOutlinedInput-root'].fontSize, 13);
  assert.equal(field.props.sx['& .MuiOutlinedInput-root:not(.MuiInputBase-multiline)'].height, 40);
  assert.equal(TextInput({ label: 'X', value: '', onChange: () => {} }).type, 'AdminFieldRow');
});
