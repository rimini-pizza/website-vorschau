import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { REDIRECTS } from './redirects.mjs';

const root = dirname(import.meta.dirname);
const chromeBin = process.env.CHROME || 'google-chrome';

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function withServer(mount, port, fn) {
  const child = spawn(process.execPath, [join(root, 'scripts/pages-server.mjs'), root, mount, String(port)], { stdio: 'ignore' });
  await wait(300);
  try { await fn(); }
  finally { child.kill('SIGTERM'); }
}

async function withChrome(fn) {
  const port = 9222;
  const chrome = spawn(chromeBin, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=' + port,
    '--user-data-dir=/tmp/rimini-chrome-redirects',
  ], { stdio: 'ignore' });
  let version;
  for (let i = 0; i < 40; i++) {
    try {
      version = await fetch('http://127.0.0.1:' + port + '/json/version').then((r) => r.json());
      break;
    } catch { await wait(150); }
  }
  if (!version) {
    chrome.kill('SIGTERM');
    throw new Error('chrome debug port did not start');
  }
  try { await fn(version.webSocketDebuggerUrl); }
  finally { chrome.kill('SIGTERM'); }
}

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const ready = new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve);
    ws.addEventListener('error', reject);
  });
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });
  async function send(method, params = {}, sessionId) {
    await ready;
    const thisId = ++id;
    const payload = { id: thisId, method, params };
    if (sessionId) payload.sessionId = sessionId;
    ws.send(JSON.stringify(payload));
    return new Promise((resolve, reject) => pending.set(thisId, { resolve, reject }));
  }
  return { send, close: () => ws.close() };
}

async function open(client, url) {
  const { targetId } = await client.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await client.send('Target.attachToTarget', { targetId, flatten: true });
  await client.send('Page.enable', {}, sessionId);
  await client.send('Runtime.enable', {}, sessionId);
  await client.send('Page.navigate', { url }, sessionId);
  const started = Date.now();
  let href = '';
  let html = '';
  while (Date.now() - started < 8000) {
    const loc = await client.send('Runtime.evaluate', { expression: 'location.href', returnByValue: true }, sessionId);
    href = loc.result?.value || '';
    const doc = await client.send('Runtime.evaluate', { expression: 'document.documentElement.outerHTML', returnByValue: true }, sessionId);
    html = doc.result?.value || '';
    if (href && !href.includes('/' + url.split('/').slice(3).join('/').split('?')[0].replace(/\/$/, '') + '/') && html.length > 200) {
      // keep waiting a tick for JS redirects
    }
    if (html.includes('Maybe the best pizza') || html.includes('Speisekarte | Rimini') || html.includes('Seite nicht gefunden') || html.includes('Wir sind Rimini') || html.includes('<h1')) {
      await wait(200);
      const loc2 = await client.send('Runtime.evaluate', { expression: 'location.href', returnByValue: true }, sessionId);
      href = loc2.result?.value || href;
      const doc2 = await client.send('Runtime.evaluate', { expression: 'document.documentElement.outerHTML', returnByValue: true }, sessionId);
      html = doc2.result?.value || html;
      break;
    }
    await wait(100);
  }
  await client.send('Target.closeTarget', { targetId });
  return { href, html };
}

function destPath(mount, to) {
  const base = mount || '';
  return to ? `${base}/${to}` : `${base}/`;
}

async function checkMount(client, mount, port) {
  const origin = 'http://127.0.0.1:' + port;
  const fails = [];
  const samples = REDIRECTS.flatMap((rule) => ([
    { path: '/' + rule.from, to: rule.to },
    { path: '/' + rule.from + '/', to: rule.to },
  ]));
  for (const sample of samples) {
    const url = origin + mount + sample.path + '?utm_source=google&utm_medium=cpc#karte';
    const { href, html } = await open(client, url);
    const want = destPath(mount, sample.to);
    let got;
    try { got = new URL(href); } catch { fails.push(sample.path + ' bad href ' + href); continue; }
    const gotPath = got.pathname.replace(/\/$/, '') || '/';
    const wantPath = want.replace(/\/$/, '') || '/';
    if (gotPath !== wantPath) fails.push((mount || '/') + sample.path + ' landed on ' + got.pathname + ' expected ' + want);
    if (got.searchParams.get('utm_source') !== 'google' || got.searchParams.get('utm_medium') !== 'cpc') {
      fails.push((mount || '/') + sample.path + ' lost query: ' + got.search);
    }
    if (got.hash !== '#karte') fails.push((mount || '/') + sample.path + ' lost hash: ' + got.hash);
    if (sample.to === 'speisekarte' && !html.includes('Speisekarte')) fails.push(sample.path + ' menu content missing');
  }

  const four = await open(client, origin + mount + '/nested/missing/path?utm_source=google');
  if (!four.html.includes('Seite nicht gefunden')) fails.push((mount || '/') + ' 404 missing heading');
  if (!four.html.includes('Zur Startseite') || !four.html.includes('Zur Speisekarte')) fails.push((mount || '/') + ' 404 missing links');
  const cssOk = await (async () => {
    const { targetId } = await client.send('Target.createTarget', { url: origin + mount + '/nested/missing/path' });
    const { sessionId } = await client.send('Target.attachToTarget', { targetId, flatten: true });
    await client.send('Page.enable', {}, sessionId);
    await wait(600);
    const bg = await client.send('Runtime.evaluate', { expression: 'getComputedStyle(document.body).backgroundColor', returnByValue: true }, sessionId);
    const font = await client.send('Runtime.evaluate', { expression: 'getComputedStyle(document.querySelector("h1")).fontFamily', returnByValue: true }, sessionId);
    const img = await client.send('Runtime.evaluate', { expression: 'document.getElementById("nf-photo") && document.getElementById("nf-photo").naturalWidth', returnByValue: true }, sessionId);
    const home = await client.send('Runtime.evaluate', { expression: 'document.getElementById("nf-home").getAttribute("href")', returnByValue: true }, sessionId);
    await client.send('Target.closeTarget', { targetId });
    return { bg: bg.result?.value, font: font.result?.value, img: img.result?.value, home: home.result?.value };
  })();
  if (!String(cssOk.bg).includes('242, 241, 238') && cssOk.bg !== 'rgb(242, 241, 238)') fails.push((mount || '/') + ' 404 not light bg ' + cssOk.bg);
  if (!/Poppins/i.test(cssOk.font || '')) fails.push((mount || '/') + ' 404 h1 not Poppins: ' + cssOk.font);
  if (!cssOk.img) fails.push((mount || '/') + ' 404 photo missing');
  const expectHome = (mount || '') + '/';
  if (cssOk.home !== expectHome) fails.push((mount || '/') + ' 404 home href ' + cssOk.home);

  if (fails.length) {
    console.error(fails.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('browser ok', mount || '/', samples.length, 'redirects + 404');
  }
}

await withChrome(async (wsUrl) => {
  const client = cdp(wsUrl);
  await client.send('Target.setDiscoverTargets', { discover: true });
  await withServer('', 4173, () => checkMount(client, '', 4173));
  await withServer('/website-vorschau', 4174, () => checkMount(client, '/website-vorschau', 4174));
  client.close();
});
if (process.exitCode) process.exit(process.exitCode);
