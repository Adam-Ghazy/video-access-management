import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const shell = await readFile('resources/js/Layouts/AppLayout.jsx', 'utf8');
const css = await readFile('resources/css/app.css', 'utf8');
for (const label of ['Customers', 'Videos', 'Requests']) {
    assert.match(shell, new RegExp(`label: '${label}'[^}]*icon:`), `${label} has a navigation icon`);
}
assert.match(shell, /link\.icon/);
assert.match(shell, /aria-hidden="true"/);
assert.match(shell, /aria-label=\{open \? 'Close menu' : 'Open menu'\}/);
assert.match(shell, /aria-expanded=\{open\}/);
assert.match(shell, /<MenuIcon\s*\/>/);
assert.match(css, /\.sidebar-icon\s*\{[^}]*flex:\s*none/);
assert.match(css, /\.menu-button\s*\{[^}]*width:\s*44px/);
console.log('Sidebar icon and accessible menu checks passed');
