import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const shell = await readFile('resources/js/Layouts/AppLayout.jsx', 'utf8').catch(() => '');
assert.match(shell, /\/admin\/customers/);
assert.match(shell, /\/admin\/videos/);
assert.match(shell, /\/admin\/requests/);
assert.match(shell, /\/dashboard/);
assert.match(shell, /aria-current/);
assert.match(shell, /\/logout/);
for (const page of ['Dashboard', 'Customers/Index', 'Videos/Index', 'Requests/Index']) {
    const source = await readFile(`resources/js/Pages/${page}.jsx`, 'utf8');
    assert.match(source, /AppLayout/, `${page} must use the shared layout`);
    assert.doesNotMatch(source, /text-red-|text-slate-|bg-slate-|border-slate-/, `${page} must use grayscale`);
}
console.log('Shared layout and monochrome page checks passed');
