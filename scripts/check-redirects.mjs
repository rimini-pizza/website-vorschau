import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { REDIRECTS, canonicalFor } from './redirects.mjs';

const root = dirname(import.meta.dirname);
const fail = [];
function check(ok, msg) { if (!ok) fail.push(msg); }
function read(rel) { return readFileSync(join(root, rel), 'utf8'); }

const sitemap = read('sitemap.xml');
const gone = ['food', 'about', 'home', 'events/weihnachtsfeier-offenbach', 'events/weihnachtsfeier-frankfurt', 'category/all-products', 'checkout', 'product-page'];
for (const path of gone) check(!sitemap.includes('pizza-rimini.com/' + path), 'sitemap has no ' + path);
check(!sitemap.includes('pizza-rimini.com/speisekarte/'), 'sitemap has no trailing slash speisekarte');

for (const rule of REDIRECTS) {
  const rel = join(rule.from, 'index.html');
  check(existsSync(join(root, rel)), 'missing redirect ' + rel);
  if (!existsSync(join(root, rel))) continue;
  const html = read(rel);
  check(html.includes('name="robots" content="noindex, nofollow"'), rel + ' noindex');
  check(html.includes('apple-touch-icon'), rel + ' apple-touch-icon');
  check(html.includes('favicon'), rel + ' favicon');
  check(html.includes(`rel="canonical" href="${canonicalFor(rule.to)}"`), rel + ' canonical');
  check(html.includes('location.replace'), rel + ' js redirect');
  check(html.includes('location.search'), rel + ' keeps query');
  check(html.includes('location.hash'), rel + ' keeps hash');
  check(html.includes('/website-vorschau/'), rel + ' preview base path');
  check(html.includes('http-equiv="refresh"'), rel + ' meta refresh');
  check(!sitemap.includes('<loc>https://www.pizza-rimini.com/' + rule.from + '/</loc>'), 'sitemap lists trailing slash ' + rule.from);
}

const four = read('404.html');
check(four.includes('name="robots" content="noindex, nofollow"'), '404 noindex');
check(four.includes('apple-touch-icon'), '404 apple-touch-icon');
check(four.includes('favicon'), '404 favicon');
check(/<h1[^>]*>Seite nicht gefunden\.<\/h1>/.test(four), '404 h1');
check(four.includes('Zur Startseite') && four.includes('Zur Speisekarte'), '404 links');
check(four.includes('website-vorschau'), '404 computes preview base');
check(four.includes('bilder/hafen-bar-tag-quer-1600.jpg'), '404 real photo');
check(!/rimini-team-ki|ki\.jpg/.test(four), '404 no AI photo');
check(!four.includes('id="vorschau-hinweis"'), '404 has no preview label');
check(four.includes('Poppins') || four.includes('site.css'), '404 uses site design');

const dist = join(root, 'dist');
if (existsSync(dist)) {
  check(existsSync(join(dist, '404.html')), 'build 404.html');
  for (const rule of REDIRECTS) {
    check(existsSync(join(dist, rule.from, 'index.html')), 'build missing ' + rule.from);
  }
  const distMap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  for (const path of gone) check(!distMap.includes('pizza-rimini.com/' + path), 'dist sitemap has ' + path);
} else fail.push('dist/ missing, run npm run build');

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
}
check(walk(root).some((p) => p.endsWith(join('food', 'index.html'))), 'food redirect exists');

if (fail.length) {
  console.error(fail.join('\n'));
  process.exit(1);
}
console.log('redirects ok', REDIRECTS.length);
