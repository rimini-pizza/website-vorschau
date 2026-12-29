import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = dirname(import.meta.dirname);
const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

const skip = new Set(['dist', 'node_modules', '.git', 'scripts']);
for (const name of readdirSync(root)) {
  if (skip.has(name) || name.startsWith('.')) {
    if (name === '.nojekyll') cpSync(join(root, name), join(dist, name));
    continue;
  }
  cpSync(join(root, name), join(dist, name), { recursive: true });
}
console.log('build ok', dist);
