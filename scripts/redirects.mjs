/** Old Wix paths and trailing-slash aliases → current pretty URLs (no leading slash; '' = home). */
export const SITE = 'https://www.pizza-rimini.com';

export const REDIRECTS = [
  { from: 'food', to: 'speisekarte', label: 'Speisekarte' },
  { from: 'about', to: 'ueber-uns', label: 'Über uns' },
  { from: 'home', to: '', label: 'Startseite' },
  { from: 'events/weihnachtsfeier-offenbach', to: 'events', label: 'Events' },
  { from: 'events/weihnachtsfeier-frankfurt', to: 'events', label: 'Events' },
  { from: 'speisekarte', to: 'speisekarte', label: 'Speisekarte' },
  { from: 'ueber-uns', to: 'ueber-uns', label: 'Über uns' },
  { from: 'events', to: 'events', label: 'Events' },
  { from: 'jobs', to: 'jobs', label: 'Jobs' },
  { from: 'impressum', to: 'impressum', label: 'Impressum' },
  { from: 'datenschutz', to: 'datenschutz', label: 'Datenschutz' },
  { from: 'datenschutz-app', to: 'datenschutz-app', label: 'Datenschutz App' },
  { from: 'agb', to: 'agb', label: 'AGB' },
  { from: 'shop', to: 'shop', label: 'Shop' },
  { from: 'franchise', to: 'franchise', label: 'Franchise' },
  { from: 'standorte', to: 'standorte', label: 'Standorte' },
  { from: 'standorte/hafen-offenbach', to: 'standorte/hafen-offenbach', label: 'Offenbach Hafen' },
  { from: 'standorte/kaiserdom-frankfurt', to: 'standorte/kaiserdom-frankfurt', label: 'Frankfurt Dom' },
  { from: 'en/menu', to: 'en/menu', label: 'Menu' },
  { from: 'en/locations', to: 'en/locations', label: 'Locations' },
  { from: 'en/locations/hafen-offenbach', to: 'en/locations/hafen-offenbach', label: 'Offenbach Harbour' },
  { from: 'en/locations/kaiserdom-frankfurt', to: 'en/locations/kaiserdom-frankfurt', label: 'Frankfurt Cathedral' },
  { from: 'category/all-products', to: 'shop', label: 'Shop' },
  { from: 'checkout', to: 'shop', label: 'Shop' },
  { from: 'product-page', to: 'shop', label: 'Shop' },
  { from: 'product-page/introducing-our-exclusive-collaboration-performance-soccustom-performance-socks', to: 'shop', label: 'Shop' },
  { from: 'product-page/piano-piano-cap', to: 'shop', label: 'Shop' },
  { from: 'product-page/rimini-alba-optics', to: 'shop', label: 'Shop' },
  { from: 'product-page/rimini-cappuccino-cup-set', to: 'shop', label: 'Shop' },
  { from: 'product-page/rimini-dolce-vita-t-shirt-og', to: 'shop', label: 'Shop' },
  { from: 'product-page/rimini-espresso-cup-set', to: 'shop', label: 'Shop' },
  { from: 'product-page/rimini-hot-honey', to: 'shop', label: 'Shop' },
  { from: 'product-page/rimini-italian-roast', to: 'shop', label: 'Shop' },
];

export function canonicalFor(to) {
  return to ? `${SITE}/${to}` : `${SITE}/`;
}

export function redirectHtml({ from, to, label }) {
  const depth = from.split('/').length;
  const prefix = '../'.repeat(depth);
  const relative = to ? prefix + to : prefix;
  const canon = canonicalFor(to);
  const lang = to.startsWith('en/') || to === 'en' ? 'en' : 'de';
  const title = lang === 'en' ? 'Redirect | Rimini' : 'Weiterleitung | Rimini';
  const lead = lang === 'en' ? 'Continue to' : 'Weiter zu';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="${canon}">
<link rel="icon" href="${prefix}assets/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="${prefix}assets/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="${prefix}assets/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="${prefix}assets/apple-touch-icon.png">
<meta http-equiv="refresh" content="0; url=${relative}">
<script>
(function () {
  var target = ${JSON.stringify(to)};
  var path = location.pathname;
  var base = (path === '/website-vorschau' || path.indexOf('/website-vorschau/') === 0) ? '/website-vorschau/' : '/';
  location.replace(base + target + location.search + location.hash);
})();
</script>
</head>
<body>
<p>${lead} <a href="${relative}">${label}</a>.</p>
</body>
</html>
`;
}
