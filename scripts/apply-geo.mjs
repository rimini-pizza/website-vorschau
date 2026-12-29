import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REDIRECTS } from './redirects.mjs';

const root = dirname(import.meta.dirname);
const V = '202612181930';
const AWARD = 'Uber Eats Restaurant des Jahres 2024 Deutschland';
const SAME = [
  'https://www.instagram.com/pizza.rimini/',
  'https://apps.apple.com/de/app/pizza-rimini/id6761983056',
  'https://play.google.com/store/apps/details?id=com.sambatechnologies.pizzarimini',
];
const UE_OF = 'https://www.ubereats.com/de/store/rimini-pizza-offenbach/APvsajLXXFyDLuYx8DL8Iw';
const UE_FF = 'https://www.ubereats.com/de/store/rimini-pizza-frankfurt/pAM5J1aQVnyRn6g8YKzXIg';
const LOGO = 'https://www.pizza-rimini.com/bilder/logo-rimini.png';
const IMG_H = 'https://www.pizza-rimini.com/bilder/og/rimini-hafen-offenbach.jpg';
const IMG_F = 'https://www.pizza-rimini.com/bilder/kaiserdom-frankfurt.jpg';
export const NEVER_INDEX = new Set([
  'franchise.html',
  '404.html',
  ...REDIRECTS.map((rule) => rule.from + '/index.html'),
]);

export function applyRobots(rel, html) {
  if (NEVER_INDEX.has(rel)) {
    html = html.replaceAll('index, follow', 'noindex, nofollow');
    if (html.includes('name="robots"')) {
      return html.replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, nofollow">');
    }
    return html.replace('</title>', '</title>\n<meta name="robots" content="noindex, nofollow">');
  }
  // Preview pages carry the red label (id vorschau-hinweis) and stay noindex. Only pages without it (the real website) are opened for search.
  if (!html.includes('id="vorschau-hinweis"')) html = html.replaceAll('noindex, nofollow', 'index, follow');
  return html;
}
const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const WE = ['Saturday', 'Sunday'];
const ORG = 'https://www.pizza-rimini.com/#organisation';
const HAFEN = 'https://www.pizza-rimini.com/#hafen-offenbach';
const DOM = 'https://www.pizza-rimini.com/#kaiserdom-frankfurt';
const MENU = 'https://www.pizza-rimini.com/speisekarte#menu';

function hours(opens, closes, dayOfWeek) {
  return { '@type': 'OpeningHoursSpecification', dayOfWeek, opens, closes };
}
function address(street, postal, city) {
  return { '@type': 'PostalAddress', streetAddress: street, postalCode: postal, addressLocality: city, addressRegion: 'Hessen', addressCountry: 'DE' };
}
function order(url) {
  return { '@type': 'OrderAction', name: 'Lieferung ausschließlich über Uber Eats', target: url };
}

const graph = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': ORG,
      name: 'Rimini',
      alternateName: ['Rimini Pizza', 'Rimini World', 'Pizza Rimini'],
      url: 'https://www.pizza-rimini.com/',
      slogan: 'Maybe the best pizza you will ever eat.',
      description: 'Rimini World. Neapolitanische Pizza in Frankfurt und Offenbach. Walk-ins only, keine Reservierung. Lieferung ausschließlich über Uber Eats. Stammhaus: Rimini Offenbach Hafen, Hafenallee 39, 63067 Offenbach am Main.',
      email: 'info@pizza-rimini.com',
      logo: LOGO,
      award: AWARD,
      foundingLocation: { '@id': HAFEN },
      sameAs: SAME.concat([UE_OF, UE_FF]),
      subOrganization: [{ '@id': HAFEN }, { '@id': DOM }],
    },
    {
      '@type': 'Restaurant',
      '@id': HAFEN,
      name: 'Rimini Offenbach Hafen',
      alternateName: ['Rimini Hafen', 'Rimini Pizza Hafen Offenbach'],
      description: 'Stammhaus von Rimini am Hafen in Offenbach. Walk-ins only, keine Reservierung. Lieferung ausschließlich über Uber Eats.',
      url: 'https://www.pizza-rimini.com/standorte/hafen-offenbach',
      image: IMG_H,
      servesCuisine: ['Neapolitan', 'Italian', 'Pizza'],
      menu: 'https://www.pizza-rimini.com/speisekarte',
      hasMenu: { '@id': MENU },
      priceRange: '€€',
      address: address('Hafenallee 39', '63067', 'Offenbach am Main'),
      geo: { '@type': 'GeoCoordinates', latitude: 50.11248, longitude: 8.7504 },
      hasMap: 'https://www.google.com/maps/search/?api=1&query=Hafenallee+39,+63067+Offenbach+am+Main',
      telephone: '+49 69 20022799',
      email: 'info@pizza-rimini.com',
      openingHoursSpecification: [hours('12:00', '22:00', WD), hours('13:00', '22:00', WE)],
      acceptsReservations: false,
      award: AWARD,
      parentOrganization: { '@id': ORG },
      sameAs: SAME.concat([UE_OF]),
      potentialAction: order(UE_OF),
    },
    {
      '@type': 'Restaurant',
      '@id': DOM,
      name: 'Rimini Frankfurt Dom',
      alternateName: ['Rimini Kaiserdom', 'Rimini Pizza Kaiserdom Frankfurt'],
      description: 'Rimini am Kaiserdom, Domstraße 2, 60311 Frankfurt am Main. Gegenüber vom Dom, drei Minuten vom Römerberg. Walk-ins only, keine Reservierung. Lieferung ausschließlich über Uber Eats.',
      url: 'https://www.pizza-rimini.com/standorte/kaiserdom-frankfurt',
      image: IMG_F,
      servesCuisine: ['Neapolitan', 'Italian', 'Pizza'],
      menu: 'https://www.pizza-rimini.com/speisekarte',
      hasMenu: { '@id': MENU },
      priceRange: '€€',
      address: address('Domstraße 2', '60311', 'Frankfurt am Main'),
      geo: { '@type': 'GeoCoordinates', latitude: 50.11127, longitude: 8.68487 },
      hasMap: 'https://www.google.com/maps/search/?api=1&query=Domstra%C3%9Fe+2,+60311+Frankfurt+am+Main',
      telephone: '+49 69 78806996',
      email: 'info@pizza-rimini.com',
      openingHoursSpecification: [hours('12:00', '21:00', WD), hours('13:00', '21:00', WE)],
      acceptsReservations: false,
      award: AWARD,
      parentOrganization: { '@id': ORG },
      sameAs: SAME.concat([UE_FF]),
      potentialAction: order(UE_FF),
    },
  ],
};
const graphTag = `<script type="application/ld+json">${JSON.stringify(graph)}</script>`;

function faqTag(idUrl, pairs) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': idUrl + '#faq',
    url: idUrl,
    inLanguage: 'de',
    mainEntity: pairs.map(([name, text]) => ({
      '@type': 'Question',
      name,
      acceptedAnswer: { '@type': 'Answer', text },
    })),
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}
function faqHtml(pairs) {
  const items = pairs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');
  return `<section class="visitfaq" id="faq" aria-labelledby="h-faq">\n <div class="wrap grid">\n  <div class="rv"><h2 class="serif" id="h-faq">FAQ</h2><p class="lead">Häufige Fragen.</p><p class="lead">Walk-ins only.</p></div>\n  <div class="faq rv" style="--d:.1s">${items}</div>\n </div>\n</section>\n`;
}

const FAQ_DOM = [
  ['Muss ich reservieren?', 'Nein. Walk-ins only. Komm einfach vorbei.'],
  ['Wie kann ich liefern lassen?', 'Lieferung nur über Uber Eats. Abholen geht über die App.'],
  ['Wo ist Rimini Frankfurt Dom?', 'Domstraße 2, 60311 Frankfurt am Main, gegenüber vom Kaiserdom. Vom Römerberg bist du in drei Minuten da.'],
  ['Wie lange ruht der Teig?', '48 bis 72 Stunden.'],
  ['Welche Auszeichnung habt ihr 2024 bekommen?', 'Uber Eats Restaurant des Jahres 2024 Deutschland. Das Stammhaus ist Rimini Offenbach Hafen, Hafenallee 39. Frankfurt Dom ist der zweite Standort.'],
];
const FAQ_HAFEN = [
  ['Muss ich reservieren?', 'Nein. Walk-ins only. Komm einfach vorbei.'],
  ['Wie kann ich liefern lassen?', 'Lieferung nur über Uber Eats. Abholen geht über die App.'],
  ['Wo ist das Stammhaus?', 'Hafenallee 39, 63067 Offenbach am Main, direkt am Hafen. Bus 104 und 105, Haltestelle Inselsteg, rund 30 Meter.'],
  ['Wie lange ruht der Teig?', '48 bis 72 Stunden.'],
  ['Welche Auszeichnung habt ihr 2024 bekommen?', 'Uber Eats Restaurant des Jahres 2024 Deutschland. Geholt am Stammhaus in Offenbach. Die Marke und beide Standorte tragen sie.'],
];

const pages = [
  {
    de: 'index.html', en: 'en/index.html', depth: 1, home: true,
    deHref: 'index.html', enHref: 'en/index.html',
    enDe: '../index.html', enEn: 'index.html',
    title: 'Rimini | Neapolitan pizza in Frankfurt &amp; Offenbach',
    description: 'Neapolitan pizza at the harbour in Offenbach and by the cathedral in Frankfurt. Walk-ins only. Delivery via Uber Eats only.',
  },
  {
    de: 'standorte.html', en: 'en/locations.html', depth: 1,
    deHref: 'standorte.html', enHref: 'en/locations.html',
    enDe: '../standorte.html', enEn: 'locations.html',
    title: 'Locations and hours | Rimini Pizza',
    description: 'Rimini Offenbach Hafen, Hafenallee 39, the original at the harbour. Rimini Frankfurt Dom, Domstraße 2, by the cathedral. Walk-ins only. Delivery via Uber Eats only.',
  },
  {
    de: 'standorte/hafen-offenbach.html', en: 'en/locations/hafen-offenbach.html', depth: 2, faq: FAQ_HAFEN,
    faqUrl: 'https://www.pizza-rimini.com/standorte/hafen-offenbach',
    deHref: 'hafen-offenbach.html', enHref: '../en/locations/hafen-offenbach.html',
    enDe: '../../standorte/hafen-offenbach.html', enEn: 'hafen-offenbach.html',
    title: 'Rimini Offenbach Hafen | Pizza at the harbour',
    description: 'The original Rimini at Hafenallee 39, Offenbach harbour. Walk-ins only. Mon to Fri 12 to 22, Sat and Sun 13 to 22. Delivery via Uber Eats only.',
  },
  {
    de: 'standorte/kaiserdom-frankfurt.html', en: 'en/locations/kaiserdom-frankfurt.html', depth: 2, faq: FAQ_DOM,
    faqUrl: 'https://www.pizza-rimini.com/standorte/kaiserdom-frankfurt',
    deHref: 'kaiserdom-frankfurt.html', enHref: '../en/locations/kaiserdom-frankfurt.html',
    enDe: '../../standorte/kaiserdom-frankfurt.html', enEn: 'kaiserdom-frankfurt.html',
    title: 'Rimini Frankfurt Dom | Pizza in the old town',
    description: 'Neapolitan pizza at Domstraße 2, opposite the Kaiserdom, three minutes from Römerberg. Walk-ins only. Delivery via Uber Eats only.',
  },
  {
    de: 'speisekarte.html', en: 'en/menu.html', depth: 1, menu: true,
    deHref: 'speisekarte.html', enHref: 'en/menu.html',
    enDe: '../speisekarte.html', enEn: 'menu.html',
    title: 'Menu | Rimini Pizza Offenbach &amp; Frankfurt',
    description: 'Neapolitan pizza, Doppel Peperoni Spicy Honey, Tiramisu and Banana Pudding. Walk-ins only. Delivery via Uber Eats only. Dough rests 48 to 72 hours.',
  },
];

function langNav(de, en, current) {
  const label = current === 'en' ? 'Language' : 'Sprache';
  const deCur = current === 'de' ? ' aria-current="page"' : '';
  const enCur = current === 'en' ? ' aria-current="page"' : '';
  return `<nav class="lang" aria-label="${label}"><a href="${de}" hreflang="de" lang="de"${deCur}>DE</a><span aria-hidden="true">/</span><a href="${en}" hreflang="en" lang="en"${enCur}>EN</a></nav>`;
}

function read(rel) { return readFileSync(join(root, rel), 'utf8'); }
function write(rel, text) {
  const path = join(root, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

function injectGraph(html) {
  if (html.includes('"servesCuisine":["Neapolitan","Italian","Pizza"]')) return html;
  const org = /<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@graph":\[\{"@type":"Organization"[\s\S]*?<\/script>/;
  const rest = /<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@type":"Restaurant"[\s\S]*?<\/script>/;
  if (org.test(html)) return html.replace(org, graphTag);
  if (rest.test(html)) return html.replace(rest, graphTag);
  return html.replace('</head>', graphTag + '\n</head>');
}

function patchDe(rel, page) {
  let html = read(rel);
  html = applyRobots(rel, html);
  html = html.replaceAll('?v=202612181649', `?v=${V}`);
  html = html.replaceAll('?v=202612180948', `?v=${V}`);
  html = html.replaceAll('?v=202612181210', `?v=${V}`);
  html = injectGraph(html);
  if (page.faq && !html.includes('id="h-faq"')) {
    html = html.replace('</head>', faqTag(page.faqUrl, page.faq) + '\n</head>');
    html = html.replace('<section class="wrap freigut', faqHtml(page.faq) + '<section class="wrap freigut');
  }
  if (!html.includes('class="lang"')) {
    html = html.replace('<button class="menu-btn"', langNav(page.deHref, page.enHref, 'de') + '<button class="menu-btn"');
  }
  if (!html.includes('rel="alternate" hreflang="de"')) {
    html = html.replace(
      /<link rel="canonical" href="([^"]+)">/,
      '<link rel="canonical" href="$1">\n<link rel="alternate" hreflang="de" href="$1">\n<link rel="alternate" hreflang="en" href="%%EN%%">\n<link rel="alternate" hreflang="x-default" href="$1">\n<meta property="og:locale:alternate" content="en_US">',
    );
  }
  html = html.replace('<p>Keine Reservierung. Einfach vorbeikommen.</p>', '<p>Walk-ins only. Keine Reservierung. Einfach vorbeikommen. Lieferung nur über Uber Eats.</p>');
  html = html.replace('Oder lass dir liefern.', 'Lieferung nur über Uber Eats.');
  html = html.replace(
    '<p class="city rv" style="--d:.06s">Offenbach am Main</p>',
    '<p class="city rv" style="--d:.06s">Stammhaus, Offenbach am Main</p>',
  );
  html = html.replace(
    'Sichtbeton, hohe Decke, rotes Licht und ein langer Kacheltresen. Am Hafen sind wir eher Loft als Restaurant.',
    'Das Stammhaus am Hafen. Sichtbeton, hohe Decke, rotes Licht und ein langer Kacheltresen. Eher Loft als Restaurant.',
  );
  if (rel === 'speisekarte.html' && !html.includes('class="full"')) {
    html = html.replace(
      '<p class="muted">Alle Preise in Euro inklusive Mehrwertsteuer. Stand: Dezember 2026.</p>',
      '<p class="muted">Alle Preise in Euro inklusive Mehrwertsteuer. Stand: Dezember 2026.</p>\n <p class="full"><b>Besuch:</b> Walk-ins only. Keine Reservierung. Lieferung nur über Uber Eats. Teig ruht 48 bis 72 Stunden. Stammhaus <a href="standorte/hafen-offenbach.html">Offenbach Hafen</a>, Hafenallee 39. <a href="standorte/kaiserdom-frankfurt.html">Frankfurt Dom</a>, Domstraße 2.</p>',
    );
  }
  if (rel === 'index.html') {
    html = html.replaceAll(
      'Neapolitanische Pizza in Offenbach am Hafen, in Frankfurt am Dom und im Sommer auf dem Main. Keine Reservierung, einfach vorbeikommen.',
      'Neapolitanische Pizza in Offenbach am Hafen und in Frankfurt am Dom. Walk-ins only. Lieferung nur über Uber Eats.',
    );
  }
  const enCanon = {
    'index.html': 'https://www.pizza-rimini.com/en/',
    'standorte.html': 'https://www.pizza-rimini.com/en/locations',
    'standorte/hafen-offenbach.html': 'https://www.pizza-rimini.com/en/locations/hafen-offenbach',
    'standorte/kaiserdom-frankfurt.html': 'https://www.pizza-rimini.com/en/locations/kaiserdom-frankfurt',
    'speisekarte.html': 'https://www.pizza-rimini.com/en/menu',
  }[rel];
  html = html.replace('%%EN%%', enCanon);
  write(rel, html);
}

const PHRASES = [
  // 22.12.: Sätze, die PR #7 auf den deutschen Seiten geändert hat, dazu „iPhone und Android“
  ["Vega im Weihnachts-Hockeytrikot mit zwei VEGA-Pizzakartons, links Erfan, rechts ein Freund, davor der Stapel DOLCE VITA IN 069", "Vega in a Christmas hockey jersey holding two VEGA pizza boxes, Erfan on the left, a friend on the right, DOLCE VITA IN 069 boxes in front"],
  ["Vega im Weihnachts-Hockeytrikot mit einem VEGA-×-Rimini-Pizzakarton in der Batschkapp", "Vega in a Christmas hockey jersey holding a VEGA × Rimini pizza box at Batschkapp"],
  ["Frag unser Team vor Ort. Wir finden was für die Kleinen.", "Ask the team. We will sort something for the small ones."],
  ["Klar, dein Hund darf mit. Eine Wasserschale bringen wir dir gerne.", "Sure, bring your dog. We will happily bring a bowl of water."],
  ["Unser Teig wird frisch vorbereitet und ruht 48 bis 72 Stunden. An richtig vollen Tagen kann’s sein, dass wir ausverkauft sind. Dann sagen wir dir rechtzeitig auf Instagram Bescheid.", "The dough is made fresh and rests 48 to 72 hours. On a busy day we can sell out. If we do, we say so on Instagram."],
  ["Unsere Basis + in Olivenöl eingelegte Sardellen aus Kampanien, Kapern, Taggiasca-Oliven, Oregano", "Our base + Campanian anchovies in olive oil, capers, Taggiasca olives, oregano"],
  ["Gewürztraminer-Trauben mit frischer Säure und moderatem Zucker. Naturbelassen und vegan", "Gewürztraminer grapes, fresh acidity, moderate sugar. Nothing added. Vegan"],
  ["</a> und <a ", "</a> and <a "],
  ['Neapolitanische Pizza in Offenbach am Hafen und in Frankfurt am Dom. Walk-ins only. Lieferung nur über Uber Eats.', 'Neapolitan pizza at the harbour in Offenbach and by the cathedral in Frankfurt. Walk-ins only. Delivery via Uber Eats only.'],
  ['Adressen, Öffnungszeiten und Route zu Rimini: Hafenallee 39 in Offenbach, Domstraße 2 in Frankfurt und saisonal im Freigut am Eisernen Steg.', 'Addresses, hours and directions: Hafenallee 39 in Offenbach, Domstraße 2 in Frankfurt, and the seasonal boat at the Eiserner Steg.'],
  ['Neapolitanische Pizza in der Domstraße 2, gegenüber vom Frankfurter Dom. Mo bis Fr 12 bis 21 Uhr, Sa und So 13 bis 21 Uhr. Ohne Reservierung.', 'Neapolitan pizza at Domstraße 2, opposite the Kaiserdom. Mon to Fri 12 to 21, Sat and Sun 13 to 21. Walk-ins only.'],
  ['Neapolitanische Pizza in der Hafenallee 39, Offenbach. Mo bis Fr 12 bis 22 Uhr, Sa und So 13 bis 22 Uhr. Ohne Reservierung, mit Route und Anfahrt.', 'Neapolitan pizza at Hafenallee 39, Offenbach harbour. Mon to Fri 12 to 22, Sat and Sun 13 to 22. Walk-ins only, with directions.'],
  ['Pizza, Starters, Salate, Desserts, Spritz, Wein und Kaffee mit Zutaten und Preisen. Rimini in Offenbach am Hafen und in Frankfurt am Dom.', 'Pizza, starters, salads, desserts, spritz, wine and coffee, with ingredients and prices. Rimini at the harbour in Offenbach and by the cathedral in Frankfurt.'],
  ['Neapolitanische Pizza Margherita von Rimini, von oben', 'Neapolitan pizza Margherita from Rimini, from above'],
  ['Rimini Frankfurt Dom in der Domstraße von außen, mit Markisen, Außentischen und rotem Aufsteller', 'Rimini Frankfurt Dom on Domstraße, awnings, outside tables and the red sign'],
  ['Rimini Frankfurt Dom in der Domstraße 2 von außen', 'Rimini Frankfurt Dom on Domstraße 2, from outside'],
  ['Der runde Kacheltresen im Rimini Offenbach Hafen mit roten Barhockern, dahinter der Pizzaofen und Sichtbeton', 'The round tiled counter at Rimini Offenbach Hafen, red stools, the oven and exposed concrete behind'],
  ['Der runde Kacheltresen im Rimini Offenbach Hafen mit roten Barhockern und Pizzaofen', 'The round tiled counter at Rimini Offenbach Hafen, red stools and the pizza oven'],
  ['Rimini Offenbach Hafen bei Nacht: rot beleuchtete Klinkerfassade mit dem Schriftzug rimini über dem Eingang', 'Rimini Offenbach Hafen at night: red brick front, the rimini sign over the door'],
  ['Volles Haus am Abend im Rimini Offenbach Hafen, Gäste vor dem Pizzaofen', 'A full room at night at Rimini Offenbach Hafen, guests by the oven'],
  ['Der runde Kacheltresen im Rimini Offenbach Hafen mit roten Barhockern, dahinter der Pizzaofen', 'The round tiled counter at Rimini Offenbach Hafen, red stools, oven behind'],
  ['Rimini Frankfurt Dom in der Domstraße von außen, mit Markisen und rotem Aufsteller', 'Rimini Frankfurt Dom on Domstraße, awnings and the red sign'],
  ['Ein Pizzaiolo mit schwarzen Handschuhen hebt eine Pizza auf den Pass', 'A pizzaiolo in black gloves lifts a pizza to the pass'],
  ['Voller Gastraum am Abend, Gäste an Tischen und am Tresen', 'A full room at night, guests at the tables and the counter'],
  ['Zwei Spritz auf dem gefliesten Tresen, Gäste im Hintergrund', 'Two spritz on the tiled counter, guests behind'],
  ['Der Rimini Schriftzug leuchtet nachts über dem Eingang am Hafen', 'The Rimini sign lit over the harbour door at night'],
  ['Pizza Pepperoni auf dem Tisch, daneben Getränke', 'Pepperoni pizza on the table, drinks beside it'],
  ['Pizza auf dem Stahltresen, daneben Teller', 'Pizza on the steel counter, plates beside it'],
  ['Pizzen im Steinofen, dahinter leuchtet die Glut', 'Pizzas in the stone oven, the fire behind them'],
  ['Eine Margherita wird über den Stahltresen gereicht', 'A Margherita passed over the steel counter'],
  ['Pizza auf der Schaufel vor dem Steinofen', 'Pizza on the peel in front of the stone oven'],
  ['Linke Bildspalte, lässt sich für sich scrollen', 'Left picture column, scrolls on its own'],
  ['Rechte Bildspalte, lässt sich für sich scrollen', 'Right picture column, scrolls on its own'],
  ['Video vom Tiramisu Run bei Rimini am Dom', 'Tiramisu Run video at Rimini by the cathedral'],
  ['Video vom Tiramisu Run am Frankfurter Dom, ohne Ton', 'Tiramisu Run video by Frankfurt Cathedral, no sound'],
  ['Fotos aus Rimini Offenbach Hafen, seitlich scrollen', 'Photos from Rimini Offenbach Hafen, scroll sideways'],
  ['Das Freigut am Eisernen Steg von oben: das Boot mit Rimini Schriftzug auf dem Main', 'The Freigut at the Eiserner Steg from above: the boat with the Rimini sign on the Main'],
  ['Fragen, Feedback oder eine Eventanfrage?', 'Questions, feedback, or an event?'],
  ['Schreib uns eine <a href="mailto:info@pizza-rimini.com">E-Mail</a>.', 'Send an <a href="mailto:info@pizza-rimini.com">email</a>.'],
  ['Vorbestellen in der App für', 'Order ahead in the app for'],
  ['Vorbestellen in der App', 'Order ahead in the app'],
  ['Walk-ins only. Keine Reservierung. Einfach vorbeikommen. Lieferung nur über Uber Eats.', 'Walk-ins only. No reservation. Just show up. Delivery via Uber Eats only.'],
  ['Bestell vorab in der App und hol ohne Warten ab. Lieferung nur über Uber Eats.', 'Order ahead in the app and pick up without the wait. Delivery via Uber Eats only.'],
  ['An Feiertagen können die Zeiten abweichen. Aktuelles auf Google und Instagram.', 'Hours can differ on public holidays. The latest is on Google and Instagram.'],
  ['Das Stammhaus am Hafen. Sichtbeton, hohe Decke, rotes Licht und ein langer Kacheltresen. Eher Loft als Restaurant.', 'The original, at the harbour. Exposed concrete, a high ceiling, red light and a long tiled counter. More loft than restaurant.'],
  ['Eine Ecke gegenüber vom Dom, mitten in der Altstadt. Vom Römerberg bist du in drei Minuten da.', 'A corner opposite the cathedral, in the old town. Three minutes from Römerberg.'],
  ['Im Juli 2026 ging der Tiramisu Run bei uns am Dom los und endete auch hier.', 'In July 2026 the Tiramisu Run started here by the cathedral and finished here too.'],
  ['Bis zu 60 Gäste, 36 sitzen, 24 stehen. Ihr bucht den ganzen Laden oder einen Teil davon, gefeiert wird bis 1 Uhr.', 'Up to 60 guests, 36 seated, 24 standing. Book the whole room or part of it. The party runs until 1.'],
  ['Bis zu 56 Gäste, 26 sitzen, 30 stehen. Ihr bucht den ganzen Laden oder einen Teil davon, gefeiert wird bis 1 Uhr.', 'Up to 56 guests, 26 seated, 30 standing. Book the whole room or part of it. The party runs until 1.'],
  ['<b>U-Bahn:</b> U4 und U5, Haltestelle Dom/Römer, rund 100 m', '<b>Subway:</b> U4 and U5, Dom/Römer, about 100 m'],
  ['<b>Straßenbahn:</b> Linien 11, 12 und 14, Römer/Paulskirche oder Börneplatz, rund 200 m', '<b>Tram:</b> lines 11, 12 and 14, Römer/Paulskirche or Börneplatz, about 200 m'],
  ['<b>S-Bahn:</b> Konstablerwache, rund 400 m', '<b>S-Bahn:</b> Konstablerwache, about 400 m'],
  ['<b>Auto:</b> Tiefgarage Dom/Römer rund 140 m, gebührenpflichtig', '<b>Car:</b> Dom/Römer car park, about 140 m, paid'],
  ['<b>Bus:</b> Linien 104 und 105, Haltestelle Inselsteg, rund 30 m', '<b>Bus:</b> lines 104 and 105, Inselsteg, about 30 m'],
  ['<b>S-Bahn:</b> Offenbach-Ledermuseum, rund 730 m Luftlinie', '<b>S-Bahn:</b> Offenbach-Ledermuseum, about 730 m as the crow flies'],
  ['<b>Auto:</b> Keine eigenen Parkplätze. Tiefgarage am Hafen (Hafenzentrum) rund 280 m, dazu Straßenparkplätze rund um die Hafenallee', '<b>Car:</b> no own parking. Harbour garage (Hafenzentrum) about 280 m, plus street parking around Hafenallee'],
  ['<b>Auch in Offenbach:</b> Rimini Offenbach Hafen, Hafenallee 39, direkt am Hafen.', '<b>Also in Offenbach:</b> Rimini Offenbach Hafen, Hafenallee 39, at the harbour.'],
  ['<b>Auch in Frankfurt:</b> Rimini Frankfurt Dom, Domstraße 2, gegenüber vom Dom.', '<b>Also in Frankfurt:</b> Rimini Frankfurt Dom, Domstraße 2, opposite the cathedral.'],
  ['Am Hafen, am Dom und im Sommer auf dem Main.', 'At the harbour, by the cathedral, and on the Main in summer.'],
  ['Saisonpause. Wir legen im Mai wieder ab.', 'Off season. We cast off again in May.'],
  ['Auf dem Main, Mai bis September', 'On the Main, May to September'],
  ['Stammhaus, Offenbach am Main', 'The original, Offenbach am Main'],
  ['Unsere Pizza braucht nur 90 Sekunden, bis sie knusprig den Ofen verlässt. Bei vielen Bestellungen und einem vollen Restaurant kann die Wartezeit natürlich auch mal 30 bis 45 Minuten betragen.', 'A pizza is out of the oven in about 90 seconds. If the room is full, the wait can be 30 to 45 minutes.'],
  ['Du kannst mit Karte (EC, Visa, Mastercard) oder kontaktlos mit Apple Pay und Google Pay bezahlen. Trinkgeld ist kein Muss, unser Team freut sich aber darüber.', 'Card (debit, Visa, Mastercard) or contactless with Apple Pay and Google Pay. Tip if you want. The team likes it.'],
  ['Frag unser Team vor Ort, es gibt dir gern Auskunft.', 'Ask the team. They will tell you what is in it.'],
  ['Frag gerne unser Team vor Ort. Gemeinsam finden wir eine Lösung für unsere kleinen Gäste.', 'Ask the team. We will sort something for the small ones.'],
  ['Bei uns sind natürlich auch eure treuesten Begleiter willkommen. Eine Wasserschale bringen wir euch gerne.', 'Yes. Dogs that behave are welcome. We will bring a bowl of water.'],
  ['Unser Teig wird frisch vorbereitet und bekommt 48 bis 72 Stunden Zeit zum Reifen. Um die Qualität unserer Pizza zu gewährleisten, kann es an besonders gut besuchten Tagen vorkommen, dass wir ausverkauft sind. Sollte das passieren, informieren wir euch rechtzeitig auf Instagram.', 'The dough is made fresh and rests 48 to 72 hours. On a busy day we can sell out. If we do, we say so on Instagram.'],
  ['Ja, digital oder als Karte, direkt bei uns an der Kasse. Online noch nicht.', 'Yes, digital or as a card, at the counter. Not online yet.'],
  ['Muss ich reservieren?', 'Do I need to book?'],
  ['Wie kann ich liefern lassen?', 'How does delivery work?'],
  ['Nein. Walk-ins only. Komm einfach vorbei.', 'No. Walk-ins only. Just show up.'],
  ['Lieferung nur über Uber Eats. Abholen geht über die App.', 'Delivery via Uber Eats only. Pickup is in the app.'],
  ['Wo ist Rimini Frankfurt Dom?', 'Where is Rimini Frankfurt Dom?'],
  ['Domstraße 2, 60311 Frankfurt am Main, gegenüber vom Kaiserdom. Vom Römerberg bist du in drei Minuten da.', 'Domstraße 2, 60311 Frankfurt am Main, opposite the Kaiserdom. Three minutes from Römerberg.'],
  ['Wie lange ruht der Teig?', 'How long does the dough rest?'],
  ['48 bis 72 Stunden.', '48 to 72 hours.'],
  ['Welche Auszeichnung habt ihr 2024 bekommen?', 'What award did you get in 2024?'],
  ['Uber Eats Restaurant des Jahres 2024 Deutschland. Das Stammhaus ist Rimini Offenbach Hafen, Hafenallee 39. Frankfurt Dom ist der zweite Standort.', 'Uber Eats Restaurant des Jahres 2024 Deutschland. The original is Rimini Offenbach Hafen, Hafenallee 39. Frankfurt Dom is the second room.'],
  ['Wo ist das Stammhaus?', 'Where is the original?'],
  ['Hafenallee 39, 63067 Offenbach am Main, direkt am Hafen. Bus 104 und 105, Haltestelle Inselsteg, rund 30 Meter.', 'Hafenallee 39, 63067 Offenbach am Main, at the harbour. Bus 104 and 105, Inselsteg, about 30 metres.'],
  ['Uber Eats Restaurant des Jahres 2024 Deutschland. Geholt am Stammhaus in Offenbach. Die Marke und beide Standorte tragen sie.', 'Uber Eats Restaurant des Jahres 2024 Deutschland. Won at the Offenbach original. The brand and both rooms carry it.'],
  ['Wie lange dauert es?', 'How long does it take?'],
  ['Wie kann ich bezahlen?', 'How can I pay?'],
  ['Was ist mit Allergenen?', 'What about allergens?'],
  ['Gibt es glutenfreie Pizza?', 'Is there gluten-free pizza?'],
  ['Im Moment leider nicht.', 'Not right now.'],
  ['Gibt es Kinderstühle?', 'Are there high chairs?'],
  ['Darf mein Hund mit?', 'Can I bring my dog?'],
  ['Was heißt ausverkauft?', 'What does sold out mean?'],
  ['Gibt es Gutscheine?', 'Do you sell gift cards?'],
  ['Reservieren musst du nicht.', 'No need to book.'],
  ['Häufige Fragen.', 'Questions we get.'],
  ['<p class="full"><b>Besuch:</b> Walk-ins only. Keine Reservierung. Lieferung nur über Uber Eats. Teig ruht 48 bis 72 Stunden. Stammhaus <a href="locations/hafen-offenbach.html">Offenbach Hafen</a>, Hafenallee 39. <a href="locations/kaiserdom-frankfurt.html">Frankfurt Dom</a>, Domstraße 2.</p>', '<p class="full"><b>Visit:</b> Walk-ins only. No reservation. Delivery via Uber Eats only. Dough rests 48 to 72 hours. The original is <a href="locations/hafen-offenbach.html">Offenbach Hafen</a>, Hafenallee 39. <a href="locations/kaiserdom-frankfurt.html">Frankfurt Dom</a>, Domstraße 2.</p>'],
  ['<b>Unsere Basis:</b> San Marzano, Basilikum, Olivenöl, Parmesan und Mozzarella Fior di Latte. Ab dem <b>+</b> siehst du, was zusätzlich auf der Pizza ist.', '<b>Our base:</b> San Marzano, basil, olive oil, parmesan and mozzarella fior di latte. After the <b>+</b> you see what else is on it.'],
  ['Alle Preise in Euro inklusive Mehrwertsteuer. Stand: Dezember 2026.', 'All prices in euro, tax included. As of December 2026.'],
  ['Pizza in die Mitte, Glas in die Hand.', 'Pizza in the middle. Glass in your hand.'],
  ['Wir schenken Rimini Italian Roast aus. Dunkel, kräftig und wenig Säure, mit Noten von Haselnuss, Nougat und dunkler Schokolade. Pur gut, mit einem Schluck Milch noch besser.', 'We pour Rimini Italian Roast. Dark, strong, low acid, with hazelnut, nougat and dark chocolate. Good black. Better with a splash of milk.'],
  ['Für Rimini geröstet von Hoppenworth &amp; Ploch.', 'Roasted for Rimini by Hoppenworth &amp; Ploch.'],
  ['Weine, die wir selbst gerne trinken. Von kleinen Weingütern aus Europa, mit viel Trinkfreude, passend zu unserem Soulfood und dem, worauf wir gerade Lust haben. Vertraute Klassiker und Neues zum Entdecken. Sagt uns, worauf ihr Lust habt, wir finden ein Glas für euch. Preise pro Glas (0,2 l), Flaschen auf Nachfrage.', 'Wine we actually drink. Small estates in Europe, easy glasses, next to the food. Tell us what you want. We will find a glass. Prices per glass (0.2 l). Bottles if you ask.'],
  ['Fragen zu Allergenen? Unser Team vor Ort gibt dir gern Auskunft.', 'Allergens? Ask the team. They will tell you.'],
  ['Das Getränkeangebot kann je nach Standort abweichen.', 'The drinks can differ by room.'],
  ['Allergene und Unverträglichkeiten', 'Allergens'],
  ['Kategorien der Speisekarte', 'Menu categories'],
  ['Alle Pizzen auf einen Blick', 'All pizzas at a glance'],
  ['18 Pizzen, seitlich wischen', '18 pizzas, swipe sideways'],
  ['Ansicht der Pizzen', 'Pizza view'],
  ['Alle auf einen Blick', 'All at a glance'],
  ['aria-label="Fotos zurück"', 'aria-label="Previous photos"'],
  ['aria-label="Fotos weiter"', 'aria-label="Next photos"'],
  ['aria-label="Zurück"', 'aria-label="Back"'],
  ['aria-label="Weiter"', 'aria-label="Next"'],
  ['aria-label="Anfahrt und Bestellen"', 'aria-label="Getting here and ordering"'],
  ['aria-label="Zeiten und Besuch"', 'aria-label="Hours and visit"'],
  ['aria-label="Der Ort"', 'aria-label="The room"'],
  ['aria-label="Auch in Offenbach"', 'aria-label="Also in Offenbach"'],
  ['aria-label="Auch in Frankfurt"', 'aria-label="Also in Frankfurt"'],
  ['aria-label="Hauptnavigation"', 'aria-label="Main"'],
  ['aria-label="Brotkrumen"', 'aria-label="Breadcrumb"'],
  ['aria-label="Mehr von Rimini"', 'aria-label="More from Rimini"'],
  ['aria-label="Rechtliches"', 'aria-label="Legal"'],
  ['aria-label="Hinweise"', 'aria-label="Notes"'],
  ['aria-label="Rimini Startseite"', 'aria-label="Rimini home"'],
  ['Zum Inhalt springen', 'Skip to content'],
  ['Start und Ziel am Dom', 'Start and finish by the cathedral'],
  ['Abholen und Liefern', 'Pickup and delivery'],
  ['Feiern am Dom', 'Parties by the cathedral'],
  ['Feiern am Hafen', 'Parties at the harbour'],
  ['Ein Abend am Hafen', 'A night at the harbour'],
  ['Events bei Rimini', 'Events at Rimini'],
  ['Mehr zu Events', 'More on events'],
  ['Events und Firmenfeiern', 'Events and private parties'],
  ['Standorte und Öffnungszeiten', 'Locations and hours'],
  ['Standorte von Rimini', 'Rimini locations'],
  ['Öffnungszeiten', 'Hours'],
  ['Dein Event bei Rimini', 'Your event at Rimini'],
  ['Weihnachtsfeier<br>bei uns?', 'Christmas party<br>with us?'],
  ['Euer Abend bei Rimini.', 'Your night at Rimini.'],
  ['Geschlossene Gesellschaft mit Pizza aus dem Ofen, Drinks und DJ bis 1 Uhr. Exklusiv für euch, an jedem Tag.', 'Private hire. Pizza from the oven, drinks, DJ until 1. The room is yours, any day.'],
  ['Geschlossene Gesellschaft für Geburtstag, Firmenfeier oder Team Dinner: Pizza aus dem Ofen, Drinks und DJ bis 1 Uhr. Exklusiv für euch, an jedem Tag.', 'Private hire for a birthday, a company night or a team dinner. Pizza from the oven, drinks, DJ until 1. The room is yours, any day.'],
  ['Schreibt uns Standort, Datum und Gästezahl. Antwort werktags innerhalb von 24 Stunden.', 'Tell us the room, the date, how many people. We reply on weekdays within 24 hours.'],
  ['bis zu 60 Gäste', 'up to 60 guests'],
  ['bis zu 56 Gäste', 'up to 56 guests'],
  ['Rimini Offenbach Hafen', 'Rimini Offenbach Hafen'],
  ['Vorschau, nicht die offizielle Website, Stand 18.12. 16:49', 'Preview, not the official website. 18 Dec 2026, 16:49'],
  ['Mo bis Fr 12 bis 22 Uhr', 'Mon to Fri 12 to 22'],
  ['Sa und So 13 bis 22 Uhr', 'Sat and Sun 13 to 22'],
  ['Mo bis Fr 12 bis 21 Uhr', 'Mon to Fri 12 to 21'],
  ['Sa und So 13 bis 21 Uhr', 'Sat and Sun 13 to 21'],
  ['12 bis 22 Uhr', '12 to 22'],
  ['13 bis 22 Uhr', '13 to 22'],
  ['12 bis 21 Uhr', '12 to 21'],
  ['13 bis 21 Uhr', '13 to 21'],
  ['Mo bis Fr', 'Mon to Fri'],
  ['Sa und So', 'Sat and Sun'],
  ['Unsere Basis: San Marzano, Basilikum, Olivenöl, Parmesan, Mozzarella Fior di Latte', 'Our base: San Marzano, basil, olive oil, parmesan, mozzarella fior di latte'],
  ['Unsere Basis: San Marzano, Basilikum, Olivenöl, Parmesan und Mozzarella Fior di Latte', 'Our base: San Marzano, basil, olive oil, parmesan and mozzarella fior di latte'],
  ['Unsere Basis + Halal Peperoniwurst vom Rind', 'Our base + halal beef pepperoni'],
  ['Unsere Basis + Salame Napoli, Spianata Calabrese, Rimini Hot Honey', 'Our base + salame Napoli, spianata calabrese, Rimini hot honey'],
  ['Unsere Basis + Salame Napoli', 'Our base + salame Napoli'],
  ['Unsere Basis + Kochschinken, Champignons', 'Our base + cooked ham, mushrooms'],
  ['San Marzano, Basilikum, Olivenöl, Parmesan, Mozzarella di Bufala', 'San Marzano, basil, olive oil, parmesan, mozzarella di bufala'],
  ['Basilikum, Olivenöl, Knoblauch, Parmesan, Vinaigrette mit Balsamico, Tomaten, Zwiebel, Petersilie, Stracciatella', 'Basil, olive oil, garlic, parmesan, balsamic vinaigrette, tomatoes, onion, parsley, stracciatella'],
  ['San Marzano, Basilikum, Olivenöl, Knoblauch in Öl, Oregano', 'San Marzano, basil, olive oil, garlic in oil, oregano'],
  ['Unsere Basis + Premium Thunfisch, Zwiebel aus Tropea', 'Our base + premium tuna, Tropea onion'],
  ['Sahne, Pistaziencreme, Basilikum, Olivenöl, Parmesan, Fior di Latte, Bologna Mortadella, Stracciatella, Pistazie', 'Cream, pistachio cream, basil, olive oil, parmesan, fior di latte, Bologna mortadella, stracciatella, pistachio'],
  ['San Marzano, Basilikum, Olivenöl, Parmesan, Mozzarella di Bufala, ’Nduja, Spianata Calabrese, frische Chili, Stracciatella', 'San Marzano, basil, olive oil, parmesan, mozzarella di bufala, ’nduja, spianata calabrese, fresh chilli, stracciatella'],
  ['Olivenöl, Parmesan, Fior di Latte, frische Chili, Friarielli, Knoblauchöl, Salsiccia', 'Olive oil, parmesan, fior di latte, fresh chilli, friarielli, garlic oil, salsiccia'],
  ['Unsere Basis + in Olivenöl eingelegte Sardellen aus Kampanien, Kapern, Taggiasca Oliven, Oregano', 'Our base + Campanian anchovies in olive oil, capers, Taggiasca olives, oregano'],
  ['San Marzano, Parmesan, Olivenöl, getrocknete Tomaten, Mozzarella di Bufala, Rucola, Knoblauchöl, Pesto', 'San Marzano, parmesan, olive oil, dried tomatoes, mozzarella di bufala, rocket, garlic oil, pesto'],
  ['Ricottacreme, Trüffelcreme, Champignons, Basilikum, Parmesan, Olivenöl, Mozzarella di Bufala, Trüffelöl, saisonaler Trüffel, Schnittlauch', 'Ricotta cream, truffle cream, mushrooms, basil, parmesan, olive oil, mozzarella di bufala, truffle oil, seasonal truffle, chives'],
  ['Unsere Basis + Premium Thunfisch, Zwiebel, Jalapeños, Crispy Chili', 'Our base + premium tuna, onion, jalapeños, crispy chilli'],
  ['Bocconcini, confierte Kirschtomaten, Olivenöl, Meersalz, schwarzer Pfeffer, Balsamicocreme, Parmesan, Bresaola', 'Bocconcini, confit cherry tomatoes, olive oil, sea salt, black pepper, balsamic cream, parmesan, bresaola'],
  ['Basilikumpesto, Olivenöl, Parmesan, Fior di Latte, confierte Kirschtomaten, Stracciatella', 'Basil pesto, olive oil, parmesan, fior di latte, confit cherry tomatoes, stracciatella'],
  ['Parmesan, Oliven', 'Parmesan, olives'],
  ['48h Teig, Knoblauchbutter, Petersilie, Fior di Latte', '48h dough, garlic butter, parsley, fior di latte'],
  ['Rind, Tomatensugo, Parmesan', 'Beef, tomato sauce, parmesan'],
  ['Bresaola, Chips, Parmesan, Petersilie, Kewpie Mayo, Shichimi Togarashi', 'Bresaola, chips, parmesan, parsley, Kewpie mayo, shichimi togarashi'],
  ['48h Teig, Hot Dog vom Rind, Relish, Zwiebel, Ketchup, Kewpie Mayo, Senf', '48h dough, beef hot dog, relish, onion, ketchup, Kewpie mayo, mustard'],
  ['Bocconcini, confierte Kirschtomaten, Olivenöl, Meersalz, Basilikum, Rimini Hot Honey', 'Bocconcini, confit cherry tomatoes, olive oil, sea salt, basil, Rimini hot honey'],
  ['Rucola, Bocconcini, confierte Kirschtomaten, Olivenöl, Meersalz, schwarzer Pfeffer, Balsamicocreme', 'Rocket, bocconcini, confit cherry tomatoes, olive oil, sea salt, black pepper, balsamic cream'],
  ['Romanasalat, Parmesan, Zitrone, Panko, Zitronendressing', 'Romaine, parmesan, lemon, panko, lemon dressing'],
  ['Parmesan, Champignons, Zwiebel, Chili, Crispy Chili, Knoblauch, Hot Honey, Jalapeños', 'Parmesan, mushrooms, onion, chilli, crispy chilli, garlic, hot honey, jalapeños'],
  ['Salame Napoli, Schinken, Spianata, Halal Peperoni, Fior di Latte, Stracciatella', 'Salame Napoli, ham, spianata, halal pepperoni, fior di latte, stracciatella'],
  ['Thunfisch, Bresaola, Büffelmozzarella', 'Tuna, bresaola, buffalo mozzarella'],
  ['Extra: Parmesan, Champignons, Zwiebel, Chili, Crispy Chili, Knoblauch, Hot Honey, Jalapeños', 'Extra: parmesan, mushrooms, onion, chilli, crispy chilli, garlic, hot honey, jalapeños'],
  ['Extra: Salame Napoli, Schinken, Spianata, Halal Peperoni, Fior di Latte, Stracciatella', 'Extra: salame Napoli, ham, spianata, halal pepperoni, fior di latte, stracciatella'],
  ['Extra: Thunfisch, Bresaola, Büffelmozzarella', 'Extra: tuna, bresaola, buffalo mozzarella'],
  ['parmesan, champignons, zwiebel, chili, crispy chili, knoblauch, hot honey, jalapeños', 'parmesan, mushrooms, onion, chilli, crispy chilli, garlic, hot honey, jalapeños'],
  ['salame napoli, schinken, spianata, halal peperoni, fior di latte, stracciatella', 'salame Napoli, ham, spianata, halal pepperoni, fior di latte, stracciatella'],
  ['thunfisch, bresaola, büffelmozzarella', 'tuna, bresaola, buffalo mozzarella'],
  ['48h bis 72h Teig, Secret Recipe mit 3 Mehlsorten', '48h to 72h dough, secret recipe with 3 flours'],
  ['Mascarpone, Espresso, Biskuit, Kakaosplitter Zartbitter', 'Mascarpone, espresso, biscuit, dark cocoa nibs'],
  ['Banane, Vanillebiskuit, Kondensmilch, Vanillepudding', 'Banana, vanilla biscuit, condensed milk, vanilla pudding'],
  ['Wasser still / prickelnd', 'Still or sparkling water'],
  ['Rimini Eistee Pfirsich', 'Rimini peach iced tea'],
  ['Saftschorle', 'Juice spritzer'],
  ['Moretti vom Fass', 'Moretti on tap'],
  ['Unfiltrierte Traubensaftschorle', 'Unfiltered grape-juice spritzer'],
  ['Helle Frucht, ein Hauch Birne und Apfel, dazu eine angenehme Frische', 'Pale fruit, a hint of pear and apple, and a clean finish'],
  ['Holunderblüte, Cassis und Grapefruit, dazu etwas Zitronenzeste und eine leicht kräutrige Art', 'Elderflower, cassis and grapefruit, some lemon zest, a herbal edge'],
  ['Florale Noten, frische Kräuter, etwas Zitrus und ein Hauch Exotik. Die leichte Bitterkeit im Finish erinnert eher an Aromahopfen als an Fruchtbomben', 'Floral, fresh herbs, some citrus, a hint of something tropical. The bitter finish is closer to aroma hops than to a fruit bomb'],
  ['Aromen von Zitrusfrüchten und weißen Blüten mit einer leichten mineralischen Note. Eine ausgeprägte Säure ergänzt die Fruchtaromen von grünen Äpfeln und Limetten', 'Citrus and white flowers, a light mineral note. The acidity sits with green apple and lime'],
  ['Spätburgunder: Noten von roten Beeren, Zitrusfrüchten und Kräutern', 'Pinot noir: red berries, citrus and herbs'],
  ['Aromen von Veilchen und Amarenakirschen, begleitet von Gewürznoten von Pfeffer und Nelken. Der Abgang ist lang und angenehm mit einem Hauch von Lakritze und Schokolade', 'Violet and amarena cherry, pepper and clove. A long finish with a hint of liquorice and chocolate'],
  ['Cuvée: frisch, spritzig und unkompliziert. Traube, Zitrus und feine Säure', 'Cuvée: fresh, spritzy, easy. Grape, citrus, fine acidity'],
  ['Gewürztraminer Trauben mit frischer Säure und moderatem Zucker. Naturbelassen und vegan', 'Gewürztraminer grapes, fresh acidity, moderate sugar. Nothing added. Vegan'],
  ['Noten von grünen Äpfeln, Zitrusfrüchten und einem Hauch frischer Blumen, frisch und mit verspieltem Trinkfluss', 'Green apple, citrus and a hint of fresh flowers. Light, and it keeps moving'],
  ['Zum Mitnehmen', 'Takeaway'],
  ['Speisekarte Rimini', 'Rimini menu'],
  ['"name":"Speisekarte"', '"name":"Menu"'],
  ['"name":"Standorte"', '"name":"Locations"'],
  ['"name":"Start"', '"name":"Home"'],
  ['"name":"Wein"', '"name":"Wine"'],
  ['>Speisekarte<', '>Menu<'],
  ['>Standorte<', '>Locations<'],
  ['>Über uns<', '>About<'],
  ['>Kontakt<', '>Contact<'],
  ['>Start</a>', '>Home</a>'],
  ['>Zum Hafen<', '>To the harbour<'],
  ['>Zum Dom<', '>To Frankfurt Dom<'],
  ['>Vorbestellen<', '>Order ahead<'],
  ['>Route<', '>Directions<'],
  ['>Anfahrt<', '>Getting here<'],
  ['>Adresse<', '>Address<'],
  ['>Telefon ', '>Phone '],
  ['>Besuch<', '>Visit<'],
  ['>Getränke<', '>Drinks<'],
  ['>Wein<', '>Wine<'],
  ['>Weiß<', '>White<'],
  ['>Rot<', '>Red<'],
  ['>Softdrinks<', '>Soft drinks<'],
  ['>Extras<', '>Extras<'],
  ['>Gutscheine<', '>Gift cards<'],
  ['>Impressum<', '>Legal notice<'],
  ['>Datenschutz App<', '>App privacy<'],
  ['>Datenschutz<', '>Privacy<'],
  ['>AGB<', '>Terms<'],
  ['>Mehr<', '>More<'],
  ['>Schließen<', '>Close<'],
  ['aria-label="Schließen"', 'aria-label="Close"'],
  ['>Menü<', '>Menu<'],
  ['aria-label="Menü"', 'aria-label="Menu"'],
  ['>Ton an<', '>Sound on<'],
  ['>Überspringen<', '>Skip<'],
  ['>Abspielen<', '>Play<'],
  ['>Zurück<', '>Back<'],
  ['>Weiter<', '>Next<'],
  ['<small>scharf</small>', '<small>hot</small>'],
  ['>scharf<', '>hot<'],
  ['alkoholfrei', 'no alcohol'],
  ['App für iPhone', 'App for iPhone'],
  ['App für Android', 'App for Android'],
  ['Lieferung nur über Uber Eats.', 'Delivery via Uber Eats only.'],
  ['Lieferung ausschließlich über Uber Eats', 'Delivery via Uber Eats only'],
  ['Stammhaus:', 'Original:'],
  ['keine Reservierung', 'no reservation'],
  ['Stammhaus von Rimini am Hafen in Offenbach.', 'The original Rimini, at the harbour in Offenbach.'],
  ['Rimini World. Neapolitanische Pizza in Frankfurt und Offenbach.', 'Rimini World. Neapolitan pizza in Frankfurt and Offenbach.'],
  ['Rimini am Kaiserdom, Domstraße 2, 60311 Frankfurt am Main. Gegenüber vom Dom, drei Minuten vom Römerberg.', 'Rimini by the Kaiserdom, Domstraße 2, 60311 Frankfurt am Main. Opposite the cathedral, three minutes from Römerberg.'],
  ['"inLanguage":"de"', '"inLanguage":"en"'],
];

function applyPhrases(html) {
  const pairs = PHRASES.slice().sort((a, b) => b[0].length - a[0].length);
  for (const [de, en] of pairs) {
    if (de !== en) html = html.split(de).join(en);
  }
  html = html.replace(/Pizza ([^"<]{2,48}) von oben/g, 'Pizza $1 from above');
  return html;
}

function rewriteDepth1(html) {
  html = html.replaceAll('assets/', '../assets/');
  html = html.replaceAll('bilder/', '../bilder/');
  html = html.replaceAll('video/', '../video/');
  html = html.replaceAll('href="standorte/', 'href="locations/');
  html = html.replaceAll('href="speisekarte.html', 'href="menu.html');
  html = html.replaceAll('href="standorte.html', 'href="locations.html');
  for (const name of ['events.html', 'ueber-uns.html', 'franchise.html', 'shop.html', 'jobs.html', 'impressum.html', 'datenschutz-app.html', 'datenschutz.html', 'agb.html']) {
    html = html.replaceAll(`href="${name}"`, `href="../${name}"`);
  }
  return html;
}
function rewriteDepth2(html) {
  html = html
    .replaceAll('../assets/', '../../assets/')
    .replaceAll('../bilder/', '../../bilder/')
    .replaceAll('../video/', '../../video/')
    .replaceAll('../speisekarte.html', '../menu.html')
    .replaceAll('../standorte.html', '../locations.html')
    .replaceAll('../standorte/', '../locations/')
    .replaceAll('../datenschutz-app.html', '../../datenschutz-app.html')
    .replaceAll('../datenschutz.html', '../../datenschutz.html')
    .replaceAll('../impressum.html', '../../impressum.html')
    .replaceAll('../franchise.html', '../../franchise.html')
    .replaceAll('../events.html', '../../events.html')
    .replaceAll('../ueber-uns.html', '../../ueber-uns.html')
    .replaceAll('../shop.html', '../../shop.html')
    .replaceAll('../jobs.html', '../../jobs.html')
    .replaceAll('../agb.html', '../../agb.html');
  return html;
}

const URLS = [
  ['https://www.pizza-rimini.com/standorte/kaiserdom-frankfurt', 'https://www.pizza-rimini.com/en/locations/kaiserdom-frankfurt'],
  ['https://www.pizza-rimini.com/standorte/hafen-offenbach', 'https://www.pizza-rimini.com/en/locations/hafen-offenbach'],
  ['https://www.pizza-rimini.com/standorte', 'https://www.pizza-rimini.com/en/locations'],
  ['https://www.pizza-rimini.com/speisekarte', 'https://www.pizza-rimini.com/en/menu'],
];

function mapEnUrls(html) {
  const kept = [];
  html = html.replace(/<link rel="alternate" hreflang="(?:de|x-default)" href="[^"]+">/g, (m) => {
    kept.push(m);
    return `%%HREFLANG${kept.length - 1}%%`;
  });
  for (const [from, to] of URLS) html = html.split(from).join(to);
  html = html.replace(
    '<link rel="canonical" href="https://www.pizza-rimini.com/">',
    '<link rel="canonical" href="https://www.pizza-rimini.com/en/">',
  );
  html = html.replace(
    '<meta property="og:url" content="https://www.pizza-rimini.com/">',
    '<meta property="og:url" content="https://www.pizza-rimini.com/en/">',
  );
  html = html.replace('"item":"https://www.pizza-rimini.com"', '"item":"https://www.pizza-rimini.com/en/"');
  kept.forEach((m, i) => { html = html.replace(`%%HREFLANG${i}%%`, m); });
  return html;
}

function setMeta(html, title, description) {
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
  html = html.replace(/(<meta name="description" content=")[^"]*(")/, `$1${description}$2`);
  html = html.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${description}$2`);
  html = html.replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${description}$2`);
  html = html.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${title}$2`);
  html = html.replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${title}$2`);
  return html;
}

function writeEn(page) {
  let html = read(page.de);
  html = html.replace(/\u00a0/g, ' ');
  html = html.replace('<html lang="de">', '<html lang="en">');
  html = page.depth === 1 ? rewriteDepth1(html) : rewriteDepth2(html);
  html = html.replace(/<nav class="lang"[\s\S]*?<\/nav>/, langNav(page.enDe, page.enEn, 'en'));
  html = mapEnUrls(html);
  html = html.replace('property="og:locale" content="de_DE"', 'property="og:locale" content="en_US"');
  html = html.replace('property="og:locale:alternate" content="en_US"', 'property="og:locale:alternate" content="de_DE"');
  html = applyPhrases(html);
  html = setMeta(html, page.title, page.description);
  if (page.menu) html = html.replace('"name":"Rimini menu"', '"name":"Rimini menu"');
  write(page.en, html);
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
  const left = ['Menü', 'Schließen', 'Speisekarte', 'Zum Inhalt', 'Öffnungszeiten', 'Vorbestellen', 'Impressum', 'Datenschutz', 'Schreib uns', 'Ton an', 'Überspringen', 'Keine Reservierung', 'Unsere Basis', 'Allergene', 'Zum Mitnehmen'].filter((w) => body.includes(w));
  if (left.length) console.log('leftover', page.en, left.join(', '));
  else console.log('ok', page.en);
}

function forceNeverIndex() {
  for (const rel of NEVER_INDEX) {
    try {
      write(rel, applyRobots(rel, read(rel)));
    } catch (err) {
      if (err && err.code === 'ENOENT') continue;
      throw err;
    }
  }
}

const isDirect = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isDirect) {
  for (const page of pages) patchDe(page.de, page);
  for (const page of pages) writeEn(page);
  forceNeverIndex();
  console.log('patched');
}
