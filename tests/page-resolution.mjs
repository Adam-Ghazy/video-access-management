import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const controllers = await readdir('app/Http/Controllers');
const names = new Set();
for (const file of controllers.filter(name => name.endsWith('.php'))) {
    const source = await readFile(`app/Http/Controllers/${file}`, 'utf8');
    for (const match of source.matchAll(/Inertia::render\(\s*['"]([^'"]+)['"]/g)) names.add(match[1]);
}
assert.ok(names.size > 0, 'No Inertia pages found');
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
try {
    const transformed = await server.transformRequest('/resources/js/app.jsx');
    for (const name of names) {
        assert.ok(transformed.code.includes(`"./Pages/${name}.jsx"`), `Cannot resolve Inertia page ${name}`);
    }
    console.log(`Resolved ${names.size} Inertia pages: ${[...names].sort().join(', ')}`);
} catch (error) {
    console.error(error);
    process.exit(1);
}
process.exit(0);
