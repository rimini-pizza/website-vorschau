import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const root = dirname(import.meta.dirname);
const fail = [];
function check(ok, msg) { if (!ok) fail.push(msg); }

const PAGES = [
  { file: 'index.html', lang: 'de', canon: 'https://www.pizza-rimini.com/', en: 'https://www.pizza-rimini.com/en/', h1: /Maybe the best pizza you will ever eat/ },
  { file: 'en/index.html', lang: 'en', canon: 'https://www.pizza-rimini.com/en/', de: 'https://www.pizza-rimini.com/', h1: /Maybe the best pizza you will ever eat/ },
  { file: 'standorte.html', lang: 'de', canon: 'https://www.pizza-rimini.com/standorte', en: 'https://www.pizza-rimini.com/en/locations' },
  { file: 'en/locations.html', lang: 'en', canon: 'https://www.pizza-rimini.com/en/locations', de: 'https://www.pizza-rimini.com/standorte' },
  { file: 'standorte/hafen-offenbach.html', lang: 'de', canon: 'https://www.pizza-rimini.com/standorte/hafen-offenbach', en: 'https://www.pizza-rimini.com/en/locations/hafen-offenbach', faq: true },
  { file: 'en/locations/hafen-offenbach.html', lang: 'en', canon: 'https://www.pizza-rimini.com/en/locations/hafen-offenbach', de: 'https://www.pizza-rimini.com/standorte/hafen-offenbach', faq: true },
  { file: 'standorte/kaiserdom-frankfurt.html', lang: 'de', canon: 'https://www.pizza-rimini.com/standorte/kaiserdom-frankfurt', en: 'https://www.pizza-rimini.com/en/locations/kaiserdom-frankfurt', faq: true },
  { file: 'en/locations/kaiserdom-frankfurt.html', lang: 'en', canon: 'https://www.pizza-rimini.com/en/locations/kaiserdom-frankfurt', de: 'https://www.pizza-rimini.com/standorte/kaiserdom-frankfurt', faq: true },
  { file: 'speisekarte.html', lang: 'de', canon: 'https://www.pizza-rimini.com/speisekarte', en: 'https://www.pizza-rimini.com/en/menu' },
  { file: 'en/menu.html', lang: 'en', canon: 'https://www.pizza-rimini.com/en/menu', de: 'https://www.pizza-rimini.com/speisekarte' },
];

function read(rel) { return readFileSync(join(root, rel), 'utf8'); }
function ld(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
    const data = JSON.parse(m[1]);
    return data;
  });
}
function nodes(data) {
  const out = [];
  const walk = (v) => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) return v.forEach(walk);
    if (v['@type']) out.push(v);
    if (v['@graph']) walk(v['@graph']);
  };
  data.forEach(walk);
  return out;
}
function headings(html) {
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, '');
  return [...body.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map((m) => ({
    level: +m[1],
    text: m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
  }));
}

const AWARD = 'Uber Eats Restaurant des Jahres 2024 Deutschland';
const CUISINE = ['Neapolitan', 'Italian', 'Pizza'];

for (const page of PAGES) {
  const html = read(page.file);
  const label = page.file;
  check(/<html lang="([^"]+)"/.exec(html)?.[1] === page.lang, label + ' html lang');
  // Preview pages carry the red label (id vorschau-hinweis) and must stay out of Google. The real website has no label and must be indexable.
  const preview = html.includes('id="vorschau-hinweis"');
  check(html.includes(`name="robots" content="${preview ? 'noindex, nofollow' : 'index, follow'}"`), label + (preview ? ' preview must be noindex' : ' indexable'));
  check(html.includes(`rel="canonical" href="${page.canon}"`), label + ' canonical');
  check(html.includes(`hreflang="de" href="${page.de || page.canon}"`), label + ' hreflang de');
  check(html.includes(`hreflang="en" href="${page.en || page.canon}"`), label + ' hreflang en');
  check(html.includes(`hreflang="x-default" href="${page.lang === 'en' ? page.de : page.canon}"`), label + ' hreflang x-default');
  check(/<title>[^<]{8,}<\/title>/.test(html), label + ' title');
  const desc = /<meta name="description" content="([^"]+)"/.exec(html)?.[1] || '';
  check(desc.length > 40 && desc.length < 220, label + ' description length ' + desc.length);
  check(html.includes('property="og:title"'), label + ' og:title');
  check(html.includes('property="og:description"'), label + ' og:description');
  check(html.includes('property="og:url"'), label + ' og:url');
  check(html.includes('property="og:image"'), label + ' og:image');
  check(html.includes('class="lang"'), label + ' language switch');
  check(html.includes('Maybe the best pizza you will ever eat.'), label + ' slogan in schema or page');
  check(!html.includes('Vielleicht die beste'), label + ' slogan not translated');
  check(!/Dolce Vita|Signature-Pizza|Genuss pur|kulinarische Reise/.test(html), label + ' no filler phrases');

  const hs = headings(html);
  check(hs.filter((h) => h.level === 1).length === 1, label + ' exactly one h1, got ' + hs.filter((h) => h.level === 1).length);
  if (page.h1) check(page.h1.test(hs[0]?.text || ''), label + ' h1 text');
  let prev = 0;
  for (const h of hs) {
    if (prev && h.level > prev + 1) fail.push(label + ' heading skip h' + prev + ' to h' + h.level + ' (' + h.text + ')');
    prev = h.level;
  }

  let graph;
  try {
    const blocks = ld(html);
    graph = nodes(blocks);
  } catch (err) {
    fail.push(label + ' JSON-LD parse: ' + err.message);
    continue;
  }
  const org = graph.find((n) => n['@type'] === 'Organization');
  const restaurants = graph.filter((n) => n['@type'] === 'Restaurant');
  check(!!org, label + ' Organization');
  check(restaurants.length === 2, label + ' two Restaurant nodes, got ' + restaurants.length);
  if (!org) continue;
  check(org.name === 'Rimini', label + ' org name');
  check((org.alternateName || []).includes('Rimini World'), label + ' Rimini World');
  check(org.slogan === 'Maybe the best pizza you will ever eat.', label + ' org slogan');
  check(org.award === AWARD, label + ' org award');
  check(org.foundingLocation?.['@id'] === 'https://www.pizza-rimini.com/#hafen-offenbach', label + ' foundingLocation Stammhaus');
  check((org.sameAs || []).includes('https://www.instagram.com/pizza.rimini/'), label + ' sameAs instagram');
  const hafen = restaurants.find((r) => r['@id'] === 'https://www.pizza-rimini.com/#hafen-offenbach');
  const dom = restaurants.find((r) => r['@id'] === 'https://www.pizza-rimini.com/#kaiserdom-frankfurt');
  for (const [spot, expect] of [[hafen, {
    street: 'Hafenallee 39', postal: '63067', city: 'Offenbach am Main', lat: 50.11248, lng: 8.7504,
    map: 'Hafenallee+39', phone: '+49 69 20022799', wd: ['12:00', '22:00'], we: ['13:00', '22:00'], uber: 'rimini-pizza-offenbach',
  }], [dom, {
    street: 'Domstraße 2', postal: '60311', city: 'Frankfurt am Main', lat: 50.11127, lng: 8.68487,
    map: 'Domstra', phone: '+49 69 78806996', wd: ['12:00', '21:00'], we: ['13:00', '21:00'], uber: 'rimini-pizza-frankfurt',
  }]]) {
    check(!!spot, label + ' missing restaurant ' + expect.street);
    if (!spot) continue;
    check(JSON.stringify(spot.servesCuisine) === JSON.stringify(CUISINE), label + ' servesCuisine ' + expect.street);
    check(spot.address?.streetAddress === expect.street && spot.address?.postalCode === expect.postal && spot.address?.addressLocality === expect.city, label + ' address ' + expect.street);
    check(spot.geo?.latitude === expect.lat && spot.geo?.longitude === expect.lng, label + ' geo ' + expect.street);
    check(String(spot.hasMap || '').includes(expect.map), label + ' hasMap ' + expect.street);
    check(spot.telephone === expect.phone, label + ' phone ' + expect.street);
    check(spot.acceptsReservations === false, label + ' acceptsReservations ' + expect.street);
    check(spot.award === AWARD, label + ' award ' + expect.street);
    check(spot.parentOrganization?.['@id'] === 'https://www.pizza-rimini.com/#organisation', label + ' parentOrganization ' + expect.street);
    check(String(spot.potentialAction?.target || '').includes(expect.uber), label + ' Uber Eats ' + expect.street);
    check(/Uber Eats/.test(spot.potentialAction?.name || ''), label + ' delivery name ' + expect.street);
    const wd = (spot.openingHoursSpecification || []).find((s) => (s.dayOfWeek || []).includes('Monday'));
    const we = (spot.openingHoursSpecification || []).find((s) => (s.dayOfWeek || []).includes('Saturday'));
    check(wd?.opens === expect.wd[0] && wd?.closes === expect.wd[1], label + ' weekday hours ' + expect.street);
    check(we?.opens === expect.we[0] && we?.closes === expect.we[1], label + ' weekend hours ' + expect.street);
    check((spot.sameAs || []).includes('https://www.instagram.com/pizza.rimini/'), label + ' restaurant sameAs ' + expect.street);
  }
  const stamm = (hafen?.description || '') + html;
  check(/Stammhaus|original/i.test(stamm), label + ' Offenbach marked as original');

  if (page.faq) {
    const faq = graph.find((n) => n['@type'] === 'FAQPage');
    check(!!faq, label + ' FAQPage');
    const qs = faq?.mainEntity || [];
    check(qs.length >= 5, label + ' FAQ count');
    const body = html.replace(/<script[\s\S]*?<\/script>/gi, ' ');
    for (const q of qs) {
      check(body.includes(q.name), label + ' FAQ visible: ' + q.name);
      check(body.includes(q.acceptedAnswer?.text), label + ' FAQ answer visible');
      const blob = q.name + ' ' + (q.acceptedAnswer?.text || '');
      check(/Walk-ins|reserv|book|Uber Eats|48 bis 72|48 to 72|Domstraße|Hafenallee|Kaiserdom|Römer|harbour|Hafen|2024/i.test(blob), label + ' FAQ fact ' + q.name);
    }
    const joined = qs.map((q) => q.name + q.acceptedAnswer?.text).join('\n');
    check(/Walk-ins only/.test(joined), label + ' FAQ walk-ins');
    check(/Uber Eats/.test(joined), label + ' FAQ delivery');
    check(/48 bis 72 Stunden|48 to 72 hours/.test(joined), label + ' FAQ dough');
    check(joined.includes(AWARD), label + ' FAQ award');
  }

  const attr = [...html.matchAll(/\b(?:href|src|poster)="([^"]+)"/g)].map((m) => m[1]);
  const srcset = [...html.matchAll(/\bsrcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((p) => p.trim().split(/\s+/)[0]));
  for (const raw of attr.concat(srcset)) {
    if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('http:') || raw.startsWith('https:') || raw.startsWith('data:')) continue;
    const pathOnly = raw.split('#')[0].split('?')[0];
    if (!pathOnly) continue;
    const abs = normalize(join(root, dirname(page.file), pathOnly));
    check(existsSync(abs) && statSync(abs).isFile(), label + ' missing file ' + raw);
  }
}

const robots = read('robots.txt');
for (const bot of ['GPTBot', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot', 'Applebot', 'Googlebot', 'bingbot']) {
  check(new RegExp('User-agent: ' + bot + '\\s+Allow: /').test(robots), 'robots allow ' + bot);
}
check(robots.includes('Sitemap: https://www.pizza-rimini.com/sitemap.xml'), 'robots sitemap');
check(!/User-agent: \*\s+Disallow: \//.test(robots), 'robots no longer blocks everyone');

const llms = read('llms.txt');
for (const bit of [
  'Maybe the best pizza you will ever eat.',
  'Rimini World',
  'Hafenallee 39, 63067 Offenbach am Main',
  'Domstraße 2, 60311 Frankfurt am Main',
  'Uber Eats Restaurant des Jahres 2024',
  'Das war eine der besten Pizzen meines Lebens.',
  'Tim Raue',
  '48 to 72 hours',
  '48 bis 72 Stunden',
  'Doppel Peperoni Spicy Honey',
  'Tiramisu',
  'Banana Pudding',
  'Walk-ins only',
  'Uber Eats only',
  'ausschließlich über Uber Eats',
  'Stammhaus',
  '## Deutsch',
  '## English',
  '12:00–22:00',
  '13:00–21:00',
]) check(llms.includes(bit), 'llms.txt missing: ' + bit);
check(!/Dolce Vita|Signature-Pizza|Genuss pur/.test(llms), 'llms.txt filler');

const sitemap = read('sitemap.xml');
for (const url of PAGES.map((p) => p.canon)) check(sitemap.includes('<loc>' + url + '</loc>'), 'sitemap ' + url);
check(sitemap.includes('hreflang="x-default"'), 'sitemap hreflang');

const dist = join(root, 'dist');
if (existsSync(dist)) {
  for (const rel of ['llms.txt', 'robots.txt', 'sitemap.xml', 'index.html', 'en/index.html', 'en/locations/hafen-offenbach.html', 'en/locations/kaiserdom-frankfurt.html', 'en/menu.html', 'standorte/hafen-offenbach.html', 'standorte/kaiserdom-frankfurt.html']) {
    check(existsSync(join(dist, rel)), 'build output missing ' + rel);
  }
} else fail.push('dist/ missing, run npm run build');

if (fail.length) {
  console.error(fail.join('\n'));
  process.exit(1);
}
console.log('check ok', PAGES.length, 'pages');
