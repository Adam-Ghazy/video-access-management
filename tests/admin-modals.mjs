import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

for (const [page, noun] of [['Videos', 'video'], ['Customers', 'customer']]) {
    const source = await readFile(`resources/js/Pages/${page}/Index.jsx`, 'utf8');
    assert.match(source, /<dialog\b/, `${page} form opens in a dialog`);
    assert.match(source, /showModal\(\)/, `${page} uses native modal focus management`);
    assert.match(source, /onCancel=/, `${page} supports Escape`);
    assert.match(source, /autoFocus/, `${page} focuses its first field`);
    assert.match(source, /\.focus\(\)/, `${page} restores focus`);
    assert.match(source, new RegExp(`Add ${noun}`));
    assert.match(source, /request-panel-heading/, `${page} has request-style panel header`);
    assert.match(source, /admin-list-columns/, `${page} has desktop column headings`);
    assert.match(source, /admin-list-row/, `${page} has responsive rows`);
}
const css = await readFile('resources/css/app.css', 'utf8');
assert.match(css, /\.admin-list-columns/);
assert.match(css, /@media\s*\(max-width:\s*\d+px\)[\s\S]*?\.admin-list-columns\s*\{\s*display:\s*none/);
console.log('Admin modal and responsive list regression passed');
