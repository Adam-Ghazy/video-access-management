import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile('resources/css/app.css', 'utf8');
const shell = await readFile('resources/js/Layouts/AppLayout.jsx', 'utf8');
const main = css.match(/\.workspace-main\s*\{([^}]*)\}/)?.[1] ?? '';
assert.doesNotMatch(main, /max-width\s*:/, 'workspace must not have a fixed width cap');
assert.match(main, /clamp\(/, 'workspace spacing should scale fluidly');
assert.match(css, /\.content-grid\s*\{[^}]*minmax\(0,/);
assert.match(css, /overflow-wrap:\s*anywhere/);
assert.match(shell, /aria-expanded=\{open\}/);
assert.match(shell, /aria-controls="navigation"/);
assert.match(shell, /Escape/);
assert.match(css, /--page-gutter\s*:/, 'shared page gutter token');
assert.match(css, /\.workspace-header\s*\{[^}]*var\(--page-gutter\)/);
assert.match(css, /\.workspace-main\s*\{[^}]*var\(--content-gutter\)/, 'content uses separate balanced gutters');
assert.match(css, /--content-gutter:\s*clamp\(16px,\s*4vw,\s*24px\)/, 'mobile gutters remain compact');
assert.match(css, /@media\s*\(min-width:\s*768px\)[\s\S]*?--content-gutter:\s*clamp\(32px,\s*8vw,\s*144px\)/, 'desktop gutters grow towards the reference inset');
assert.match(main, /clamp\(32px,\s*2\.5vw,\s*40px\)/, 'page has generous vertical spacing below the header');
for (const page of ['Customers/Index', 'Videos/Index', 'Requests/Index', 'Dashboard']) {
    const source = await readFile(`resources/js/Pages/${page}.jsx`, 'utf8');
    assert.match(source, /<AppLayout/, `${page} uses shared shell`);
    if (page === 'Dashboard') assert.match(source, /className="page-heading"/, 'customer catalog retains its heading');
    else assert.doesNotMatch(source, /className="page-heading"/, `${page} has no duplicate page heading`);
}
console.log('Responsive shell source checks passed');
