import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { transform } from 'esbuild';

const source = await readFile('resources/js/Pages/Videos/Index.jsx', 'utf8');
const compiled = await transform(source, { loader: 'jsx', format: 'cjs' });
let state = [];
let cursor = 0;
let convert = data => data;
const calls = [];
const form = {
    data: { title: '', file: null, _method: 'put' }, errors: {},
    setData(key, value) { this.data = typeof key === 'object' ? key : { ...this.data, [key]: value }; },
    reset() { this.data = { title: '', file: null, _method: 'put' }; },
    clearErrors() {},
    transform(callback) { convert = callback; },
    post(url, options) { calls.push({ url, options, data: convert(this.data) }); },
};
const React = {
    createElement(type, props, ...children) { return { type, props: { ...props, children } }; },
    useState(initial) { const i = cursor++; if (!(i in state)) state[i] = initial; return [state[i], value => { state[i] = value; }]; },
    useRef(initial) { const i = cursor++; if (!(i in state)) state[i] = { current: initial }; return state[i]; },
    useEffect() {},
};
const inertia = { useForm: () => form, Head: 'Head', Link: 'Link', router: {} };
const module = { exports: {} };
const require = createRequire(import.meta.url);
vm.runInNewContext(compiled.code, { module, exports: module.exports, require: name => name === 'react' ? React : name === '@inertiajs/react' ? inertia : name === '../../Layouts/AppLayout' ? 'AppLayout' : require(name), document: { getElementById: () => null } });
const Index = module.exports.default;
function render() { cursor = 0; return Index({ videos: [{ id: 42, title: 'Original' }] }); }
function find(node, predicate) {
    if (!node || typeof node !== 'object') return;
    if (predicate(node)) return node;
    for (const child of node.props?.children?.flat(Infinity) || []) { const result = find(child, predicate); if (result) return result; }
}
function submit(tree) { find(tree, node => node.type === 'form').props.onSubmit({ preventDefault() {} }); }
const file = { name: 'clip.mp4' };
const trigger = { currentTarget: {} };
find(render(), node => node.type === 'button' && node.props.children.includes('Add video')).props.onClick(trigger);
form.setData({ title: 'First', file, _method: 'put' });
submit(render());
assert.equal(calls[0].url, '/admin/videos');
assert.deepEqual(JSON.parse(JSON.stringify(calls[0].data)), { title: 'First', file });
assert.equal(calls[0].options.forceFormData, true);
// A validation failure followed by editing must not strip the method override.
calls[0].options.onFinish();
find(render(), node => node.props?.['aria-label'] === 'Edit Original').props.onClick(trigger);
form.setData('title', 'Updated');
submit(render());
assert.equal(calls[1].url, '/admin/videos/42');
assert.equal(calls[1].data._method, 'put');
assert.equal(calls[1].data.title, 'Updated');
// Editing first, then adding again, must still omit the method override.
calls[1].options.onSuccess();
find(render(), node => node.type === 'button' && node.props.children.includes('Add video')).props.onClick(trigger);
form.setData({ title: 'Second', file, _method: 'put' });
submit(render());
assert.equal(calls[2].url, '/admin/videos');
assert.equal('_method' in calls[2].data, false);
console.log('Video submission regression passed: add, edit after finish, and add again');
