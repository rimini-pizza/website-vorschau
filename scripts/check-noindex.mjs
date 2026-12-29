import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { NEVER_INDEX, applyRobots } from './apply-geo.mjs';
import { REDIRECTS } from './redirects.mjs';

const root = dirname(import.meta.dirname);
const fail = [];
function check(ok, msg) { if (!ok) fail.push(msg); }
function read(rel) { return readFileSync(join(root, rel), 'utf8'); }

check(NEVER_INDEX.has('franchise.html'), 'exclude list has franchise.html');
check(NEVER_INDEX.has('404.html'), 'exclude list has 404.html');
for (const rule of REDIRECTS) {
  check(NEVER_INDEX.has(rule.from + '/index.html'), 'exclude list has redirect ' + rule.from);
}

for (const rel of NEVER_INDEX) {
  check(existsSync(join(root, rel)), 'missing never-index file ' + rel);
  if (!existsSync(join(root, rel))) continue;
  const html = read(rel);
  check(html.includes('name="robots" content="noindex, nofollow"'), rel + ' stays noindex');
  check(!html.includes('name="robots" content="index, follow"'), rel + ' is not indexable');

  // Launch removes the preview badge. These pages must stay noindex even then.
  const withoutBadge = html.replace(/<div id="vorschau-hinweis"[\s\S]*?<\/div>/, '');
  check(!withoutBadge.includes('id="vorschau-hinweis"'), rel + ' badge strip for test');
  const flipped = applyRobots(rel, withoutBadge.replaceAll('noindex, nofollow', 'index, follow'));
  check(flipped.includes('name="robots" content="noindex, nofollow"'), rel + ' remains noindex without badge');
  check(!flipped.includes('name="robots" content="index, follow"'), rel + ' is not opened without badge');
}

if (fail.length) {
  console.error(fail.join('\n'));
  process.exit(1);
}
console.log('noindex ok', NEVER_INDEX.size, 'pages');
