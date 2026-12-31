// Google-Abgleich der Öffnungszeiten (seit 31.12.2026).
// Liest für beide Rimini-Standorte die regulären Zeiten und die Sonderzeiten von Google (Places API New)
// und schreibt sie nach hours.json. Ohne GOOGLE_PLACES_API_KEY oder bei Fehlern bleibt hours.json unverändert.
// Aufruf: node scripts/google-hours.mjs   (Umgebungsvariable GOOGLE_PLACES_API_KEY)
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = dirname(import.meta.dirname);
const file = join(root, 'hours.json');
const key = (process.env.GOOGLE_PLACES_API_KEY || '').trim();

function out(name, value) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, name + '=' + value + '\n');
}
function skip(reason) {
  console.log('Übersprungen: ' + reason);
  out('changed', 'false');
  out('skipped', 'true');
  process.exit(0);
}
function berlinToday() {
  const p = {};
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date()).forEach((x) => { p[x.type] = x.value; });
  return p.year + '-' + p.month + '-' + p.day;
}
const hhmm = (t) => String(t.hour ?? 0).padStart(2, '0') + ':' + String(t.minute ?? 0).padStart(2, '0');
const isoDate = (d) => d.year + '-' + String(d.month).padStart(2, '0') + '-' + String(d.day).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

async function place(id) {
  const res = await fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(id) + '?languageCode=de', {
    headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'id,displayName,regularOpeningHours,currentOpeningHours' }
  });
  if (!res.ok) throw new Error('Places API ' + res.status + ' für ' + id + ': ' + (await res.text()).slice(0, 300));
  return res.json();
}

// Reguläre Zeiten: periods mit open.day (0 = Sonntag). Schließt ein Zeitraum nach Mitternacht, wird er am Schlusstag beendet.
function regular(hours) {
  const list = [];
  for (const p of (hours && hours.periods) || []) {
    if (!p.open) continue;
    if (!p.close) { // durchgehend geöffnet
      for (let d = 0; d < 7; d++) list.push({ tag: d, von: '00:00', bis: '24:00' });
      continue;
    }
    list.push({ tag: p.open.day, von: hhmm(p.open), bis: p.close.day !== p.open.day ? '24:00' : hhmm(p.close) });
  }
  return list.sort((a, b) => ((a.tag + 6) % 7) - ((b.tag + 6) % 7) || a.von.localeCompare(b.von));
}

// Sonderzeiten: currentOpeningHours gilt für die nächsten 7 Tage. Für jeden Sondertag werden die Zeiträume
// dieses Datums übernommen; gibt es keine, ist der Standort an dem Tag geschlossen.
function special(current, today) {
  if (!current || !Array.isArray(current.specialDays)) return [];
  const end = addDays(today, 6);
  const result = [];
  for (const sd of current.specialDays) {
    if (!sd.date) continue;
    const datum = isoDate(sd.date);
    if (datum < today || datum > end) continue;
    const zeiten = [];
    for (const p of current.periods || []) {
      if (!p.open || !p.open.date || isoDate(p.open.date) !== datum) continue;
      zeiten.push({ von: hhmm(p.open), bis: !p.close || (p.close.date && isoDate(p.close.date) !== datum) ? '24:00' : hhmm(p.close) });
    }
    result.push({ datum, zeiten, grund: 'Google' });
  }
  return result;
}

if (!key) skip('GOOGLE_PLACES_API_KEY ist nicht hinterlegt. hours.json bleibt unverändert.');

const data = JSON.parse(readFileSync(file, 'utf8'));
const today = berlinToday();
const before = JSON.stringify({ s: data.standorte, q: data.quelle });

try {
  for (const k of ['offenbach', 'frankfurt']) {
    const s = data.standorte[k];
    if (!s.placeId) throw new Error('Keine placeId für ' + k);
    const p = await place(s.placeId);
    const reg = regular(p.regularOpeningHours);
    if (!reg.length) throw new Error('Google liefert keine regulären Zeiten für ' + k + ' (' + (p.displayName && p.displayName.text) + ')');
    const fromGoogle = special(p.currentOpeningHours, today);
    const googleDates = new Set(fromGoogle.map((x) => x.datum));
    // Manuell eingetragene Sondertage bleiben, außer Google nennt für dasselbe Datum etwas anderes.
    // Vergangene Sondertage fallen weg.
    const kept = (s.sonder || []).filter((x) => x.datum >= today && !(x.grund === 'Google') && !googleDates.has(x.datum));
    const stillGoogle = (s.sonder || []).filter((x) => x.grund === 'Google' && x.datum >= today && !googleDates.has(x.datum) && x.datum > addDays(today, 6));
    s.zeiten = reg;
    s.sonder = [...kept, ...stillGoogle, ...fromGoogle].sort((a, b) => a.datum.localeCompare(b.datum));
    console.log(k + ': ' + (p.displayName && p.displayName.text) + ', ' + reg.length + ' reguläre Zeiträume, ' + fromGoogle.length + ' Sondertage von Google');
  }
} catch (e) {
  console.error('Fehler beim Google-Abgleich: ' + e.message);
  out('changed', 'false');
  out('skipped', 'true');
  process.exit(1);
}

const after = JSON.stringify({ s: data.standorte, q: 'google' });
if (before === after) {
  console.log('Keine Änderung.');
  out('changed', 'false');
  process.exit(0);
}
data.quelle = 'google';
data.aktualisiert = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
console.log('hours.json aktualisiert.');
out('changed', 'true');
