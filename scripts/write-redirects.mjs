import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { REDIRECTS, redirectHtml } from './redirects.mjs';

const root = dirname(import.meta.dirname);
for (const rule of REDIRECTS) {
  const file = join(root, rule.from, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, redirectHtml(rule));
}
console.log('wrote', REDIRECTS.length, 'redirect pages');
