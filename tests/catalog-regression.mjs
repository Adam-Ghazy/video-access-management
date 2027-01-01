import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { transform } from 'esbuild';

const source = await readFile('resources/js/Pages/Dashboard.jsx', 'utf8');
const compiled = await transform(source, { loader: 'jsx', format: 'cjs' });
const React = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }), useState: initial => [initial, () => {}] };
const calls = [];
const inertia = { Head: 'Head', router: { post: (...args) => calls.push(args) } };
const module = { exports: {} };
vm.runInNewContext(compiled.code, { module, exports: module.exports, require: name => name === 'react' ? React : name === '@inertiajs/react' ? inertia : 'AppLayout', Intl, Date });
const tree = module.exports.default({ videos: [
    { id: 1, title: 'Available', state: 'Available' },
    { id: 2, title: 'Pending', state: 'Pending' },
    { id: 3, title: 'Scheduled', state: 'Scheduled' },
    { id: 4, title: 'Active', state: 'Active' },
] });
function nodes(node) { return !node || typeof node !== 'object' ? [] : [node, ...(node.props?.children?.flat(Infinity) || []).flatMap(nodes)]; }
const all = nodes(tree);
const cards = all.filter(node => node.type === 'li');
assert.equal(cards.length, 4);
for (const card of cards.slice(0, 3)) {
    const contents = nodes(card);
    assert.equal(contents.filter(node => node.type === 'video' || node.type === 'img' || node.type === 'source').length, 0);
    assert.ok(contents.some(node => node.props?.className === 'video-placeholder'));
    assert.ok(contents.some(node => node.type === 'svg'));
}
assert.equal(nodes(cards[3]).find(node => node.type === 'video').props.src, '/videos/4/play');
assert.equal(nodes(cards[3]).find(node => node.type === 'video').props.controls, true);
const button = nodes(cards[0]).find(node => node.type === 'button');
button.props.onClick();
assert.equal(calls[0][0], '/videos/1/requests');
assert.ok(calls[0][2].onError && calls[0][2].onFinish);
assert.equal(nodes(cards[1]).filter(node => node.type === 'button').length, 0);
assert.equal(nodes(cards[2]).filter(node => node.type === 'button').length, 0);
console.log('Catalog regression passed: locked cards fetch no media, active playback and request states');
