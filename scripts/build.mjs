import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = dirname(import.meta.dirname);
const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const name of readdirSync(root)) {
  if (name.endsWith('.html') || name.endsWith('.txt') || name.endsWith('.xml') || name === '.nojekyll') {
    cpSync(join(root, name), join(dist, name));
  }
}
for (const dir of ['standorte', 'en', 'assets']) cpSync(join(root, dir), join(dist, dir), { recursive: true });
console.log('build ok', dist);
