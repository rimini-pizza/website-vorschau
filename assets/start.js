/* Event-Fenster der Startseite (seit 24.11.2026, Erfan: „Für die neue Seite“). Eine Quelle für beide Fassungen:
   build.py setzt diese Datei vor vorschau/assets/start.js und in das Wix-Element rimini-start.
   Einmal je Tab-Sitzung (sessionStorage; Wix löscht Cookies ohne Einwilligung), erst nach dem Auftakt und dem ersten Scrollen, nie darüber und nie über dem offenen Menü.
   Zwei Phasen: bis data-bis die Weihnachtsfassung mit Schnee, danach die Fassung fürs ganze Jahr (geschlossene Gesellschaften).
   Der Santa Run (bis 12.12.2026) ist seit 16.12.2026 ausgebaut.
   Mit ?fenster in der Adresse erscheint es immer; ?fenster=weihnachten oder ?fenster=jahr wählt die Fassung.
   Schließen: X, Esc, Klick daneben. Fokus bleibt im Fenster und springt danach zurück. Messpunkte event_fenster_auf, _zu, _klick. */
function riminiFenster(scope, opt) {
  var wrap = scope.querySelector('.ev-wrap');
  if (!wrap) return { starten: function () {} };
  var dlg = wrap.querySelector('.ev'), q = location.search, m = q.match(/fenster=(jahr|weihnachten)/), jetzt = Date.now();
  var saison = m ? m[1] : (jetzt < Date.parse(wrap.getAttribute('data-bis')) ? 'weihnachten' : 'jahr');
  var zwang = q.indexOf('fenster') > -1, offen = false, vorher = null, timer = 0;
  dlg.setAttribute('data-s', saison);
  var gesicht = dlg.querySelector('.ev-f-ev') || dlg;
  var kopf = gesicht.querySelector('.ev-h[id]'); if (kopf) dlg.setAttribute('aria-labelledby', kopf.id);
  gesicht.querySelectorAll('[data-tage]').forEach(function (el) { el.textContent = riminiTage(el.getAttribute('data-tage')); });
  var gezeigt = function () { try { return sessionStorage.getItem(opt.key) === '1'; } catch (x) { return false; } };
  var track = function (ev, d) { if (opt.track) opt.track(ev, d); };
  var hinten = function (an) { (opt.hintergrund || []).forEach(function (el) { if (el) el.inert = an; }); };
  var fokusbar = function () { return Array.prototype.slice.call(dlg.querySelectorAll('a[href], button')).filter(function (el) { return el.getClientRects().length > 0; }); };

  function zeigen() {
    if (offen || (!zwang && gezeigt())) return;
    if (opt.menuOffen && opt.menuOffen()) { timer = setTimeout(zeigen, 2000); return; }
    offen = true;
    try { sessionStorage.setItem(opt.key, '1'); } catch (x) {}
    vorher = scope.activeElement || null;
    wrap.hidden = false; void wrap.offsetWidth; wrap.classList.add('ev-on');
    hinten(true);
    try { dlg.focus({ preventScroll: true }); } catch (x) { dlg.focus(); }
    track('event_fenster_auf', { saison: saison });
  }
  function zu(wie) {
    if (!offen) return;
    offen = false; clearTimeout(timer);
    wrap.classList.remove('ev-on'); hinten(false);
    track('event_fenster_zu', { wie: wie, saison: saison });
    setTimeout(function () { if (!offen) wrap.hidden = true; }, 450);
    if (vorher && vorher.focus) try { vorher.focus({ preventScroll: true }); } catch (x) {}
  }
  wrap.addEventListener('click', function (ev) {
    var t = ev.target, x = t.closest && t.closest('[data-ev-zu]'), a = t.closest && t.closest('a[href]');
    if (x) { zu(x.classList.contains('ev-x') ? 'x' : 'daneben'); return; }
    if (a) {
      var h = a.getAttribute('href'), mail = /^mailto:/i.test(h), tickets = /eventbrite\./i.test(h);
      track('event_fenster_klick', { ziel: mail ? 'email' : tickets ? 'tickets' : 'events', saison: saison });
      // E-Mail und Tickets öffnen außerhalb der Seite: Fenster danach zu, damit beim Zurückkommen die Startseite frei ist
      if (mail || tickets) setTimeout(function () { zu(mail ? 'email' : 'tickets'); }, 150);
    }
  });
  wrap.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { ev.stopPropagation(); zu('esc'); return; }
    if (ev.key !== 'Tab') return;
    var f = fokusbar(); if (!f.length) return;
    var akt = scope.activeElement, erst = f[0], letzt = f[f.length - 1];
    if (ev.shiftKey && (akt === erst || akt === dlg)) { ev.preventDefault(); letzt.focus(); }
    else if (!ev.shiftKey && akt === letzt) { ev.preventDefault(); erst.focus(); }
  });
  return {
    // Nach dem Auftakt wartet das Fenster auf das erste Scrollen (17.12.2026, Erfan: „erst nach dem Intro bzw. erstem Scrollen zeigen“),
    // dann noch ms. Mit ?fenster kommt es ohne Scrollen. Das Foto lädt schon während der Wartezeit.
    starten: function (ms) {
      if (!zwang && gezeigt()) return;
      var im = gesicht.querySelector('img'); if (im) im.loading = 'eager';
      clearTimeout(timer);
      if (zwang) { timer = setTimeout(zeigen, ms); return; }
      var los = false, weg = function () { ['scroll', 'wheel', 'touchmove', 'keydown'].forEach(function (t) { scope.removeEventListener(t, an, true); }); };
      var an = function (ev) {
        if (los || offen) return;
        if (ev.type === 'keydown' && !/^(ArrowDown|ArrowUp|PageDown|PageUp|Space| |End|Home)$/.test(ev.key)) return;
        if (opt.menuOffen && opt.menuOffen()) return;
        los = true; weg(); timer = setTimeout(zeigen, ms);
      };
      ['scroll', 'wheel', 'touchmove', 'keydown'].forEach(function (t) { scope.addEventListener(t, an, { capture: true, passive: true }); });
    },
    zu: zu
  };
}
// „noch 17 Tage“, „morgen“, „heute“ bis zu einem Tag (JJJJ-MM-TT), nach Kalendertagen der Besucher; danach leer
function riminiTage(tag) {
  var t = (tag || '').split('-'), n = new Date();
  var d = Math.round((Date.UTC(+t[0], t[1] - 1, +t[2]) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
  return d > 1 ? 'noch ' + d + ' Tage' : d === 1 ? 'morgen' : d === 0 ? 'heute' : '';
}

/* Startseite (seit 24.11.2026, von Erfan freigegeben) · genau wie pedrazziniyacht.com
   1. Zwei Spalten, jede scrollt für sich und endlos: der Bildsatz liegt dreimal untereinander, die Spalte springt unbemerkt zurück in die Mitte.
   2. Auftakt-Video, startet mit Ton (wo der Browser es erlaubt, sonst ab dem ersten Tippen), mit „Ton aus“ und „Überspringen“ (auch Mausrad, Wischen oder Taste beenden es); einmal je Sitzung. Mit ?intro in der Adresse immer.
   3. Video hinter dem Menü läuft nur, solange das Menü offen ist.
   4. Event-Fenster (werkzeug/fenster.js, von build.py vor diese Datei gesetzt): einmal je Tab-Sitzung, erst nach dem Auftakt. */
(function () {
  var root = document.documentElement;
  var portrait = window.matchMedia('(max-aspect-ratio: 1/1)').matches;

  /* ---------- 0. Bildhöhe im Hochformat: so viele ganze Reihen, dass eine Reihe genau in der Mitte steht (ungerade Zahl).
     Dann liegt das Logo zu Beginn mitten auf einem Bild und nicht auf Name und Preis. Bild bleibt zwischen 0,6 und 1,33 (Breite zu Höhe),
     damit die Pizza ganz zu sehen ist; passt keine Zahl, bleibt es bei 4:5. */
  function sizeTiles() {
    var w = window.innerWidth / 2, h = window.innerHeight, best = null;
    if (window.innerWidth <= h) {
      [1, 3, 5, 7].forEach(function (n) {
        var r = w / (h / n);
        if (r >= 0.6 && r <= 1.33 && (!best || Math.abs(r - 0.8) < Math.abs(best.r - 0.8))) best = { n: n, r: r };
      });
    }
    if (best) root.style.setProperty('--tile-h', (h / best.n).toFixed(2) + 'px'); else root.style.removeProperty('--tile-h');
  }
  sizeTiles();
  window.addEventListener('resize', sizeTiles);

  /* ---------- 1. Spalten */
  Array.prototype.forEach.call(document.querySelectorAll('.pr-col'), function (col, ci) {
    var set = col.querySelector('.pr-set');
    [0, 1].forEach(function (i) {
      var c = set.cloneNode(true);
      c.setAttribute('aria-hidden', 'true'); c.inert = true;
      c.querySelectorAll('img').forEach(function (im) { im.loading = 'eager'; im.removeAttribute('fetchpriority'); });
      if (i === 0) col.insertBefore(c, set); else col.appendChild(c);
    });
    var arrow = document.querySelector(ci === 0 ? '.pr-arrow-l' : '.pr-arrow-r');
    var tileH = set.firstElementChild.offsetHeight, ready = false;
    function park() {
      var top = set.offsetTop;
      if (top) col.scrollTop = top;
    }
    park();
    requestAnimationFrame(function () { park(); ready = true; });
    col.querySelectorAll('img').forEach(function (im) {
      im.loading = 'eager';
      if (!im.complete) im.addEventListener('load', function () { if (!ready) park(); }, { once: true });
    });
    col.addEventListener('scroll', function () {
      var h = set.offsetHeight, st = col.scrollTop, top = set.offsetTop;
      if (!h) return;
      if (st < top - h / 2) col.scrollTop = st + h;
      else if (st > top + h / 2) col.scrollTop = st - h;
      if (ready && arrow && Math.abs(st - top) > 8) arrow.classList.add('hide');
    }, { passive: true });
    window.addEventListener('resize', function () {
      var nh = set.firstElementChild.offsetHeight;
      if (nh && tileH && nh !== tileH) { col.scrollTop = col.scrollTop / tileH * nh; tileH = nh; }
    });
  });

  /* ---------- 4. Event-Fenster: startet nach dem Auftakt (siehe 2) */
  var menuEl = document.getElementById('menu');
  var fenster = typeof riminiFenster === 'function' ? riminiFenster(document, {
    key: 'pr-fenster',
    track: function (ev, d) { if (window.riminiTrack) window.riminiTrack(ev, d); },
    menuOffen: function () { return !!(menuEl && menuEl.classList.contains('open')); },
    hintergrund: [document.getElementById('inhalt'), document.querySelector('.pr-top'), menuEl, document.querySelector('.pr-logo')]
  }) : { starten: function () {} };

  /* ---------- 2. Auftakt */
  var intro = document.querySelector('.pr-intro');
  if (intro && !root.classList.contains('pr-seen')) {
    var v = intro.querySelector('video');
    v.src = portrait ? v.dataset.prM : v.dataset.prD;
    if (portrait && v.dataset.prPosterM) v.poster = v.dataset.prPosterM;
    /* 18.12. (Erfan: „Ton immer direkt an“): erst mit Ton starten. Erlaubt der Browser das nicht (ohne vorheriges Tippen meist so,
       auf dem iPhone immer), läuft das Video stumm weiter und der Ton geht beim ersten Tippen oder Klicken auf den Auftakt an. */
    var tonGewaehlt = false;
    v.muted = false;
    var p = v.play();
    if (p && p.catch) p.catch(function () { v.muted = true; var q = v.play(); if (q && q.catch) q.catch(function () {}); });
    var done = false;
    var end = function (wie) {
      if (done) return; done = true;
      if (window.riminiTrack) window.riminiTrack('auftakt_ende', { wie: typeof wie === 'string' ? wie : 'knopf' });
      try { sessionStorage.setItem('pr-intro', '1'); } catch (x) {}
      if (!v.muted) { var lauts = 1, leiser = setInterval(function () { lauts = Math.max(0, lauts - .12); try { v.volume = lauts; } catch (x) {} if (!lauts) clearInterval(leiser); }, 60); }   /* Ton weich ausblenden */
      intro.classList.add('out');
      root.classList.add('pr-seen');
      setTimeout(function () { v.pause(); v.removeAttribute('src'); v.load(); intro.remove(); }, 650);
      fenster.starten(1400);
    };
    intro.querySelector('.pr-skip').addEventListener('click', function () { end('knopf'); });
    /* Knopf „Ton an“ / „Ton aus“; die Wahl gilt, ein späteres Tippen schaltet den Ton dann nicht wieder an */
    var ton = intro.querySelector('.pr-ton');
    if (ton) {
      var enTon = document.documentElement.lang === 'en';
      var tonSync = function () { ton.textContent = v.muted ? (enTon ? 'Sound on' : 'Ton an') : (enTon ? 'Sound off' : 'Ton aus'); ton.setAttribute('aria-pressed', v.muted ? 'false' : 'true'); };
      ton.addEventListener('click', function () { tonGewaehlt = true; v.muted = !v.muted; if (!v.muted && v.paused) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } tonSync(); });
      v.addEventListener('volumechange', tonSync); tonSync();
      /* Hat die Datei sicher keine Tonspur (die Wix-Kopie vom 24.11. hat keine), verschwindet der Knopf nach 1,5 s Wiedergabe */
      var tonGeprueft = false;
      v.addEventListener('timeupdate', function () { if (tonGeprueft || v.currentTime < 1.5) return; tonGeprueft = true; if (window.riminiOhneTon && window.riminiOhneTon(v)) ton.style.display = 'none'; });
    }
    intro.addEventListener('click', function (ev) {   /* erstes Tippen oder Klicken auf den Auftakt: Ton an, falls der Browser stumm gestartet hat */
      if (done || tonGewaehlt || (ev.target.closest && ev.target.closest('.pr-ctl'))) return;
      tonGewaehlt = true;
      if (v.muted) { v.muted = false; if (v.paused) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } }
    });
    intro.addEventListener('wheel', function () { end('scrollen'); }, { passive: true });
    intro.addEventListener('touchmove', function () { end('wischen'); }, { passive: true });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === ' ' && ev.target && ev.target.closest && ev.target.closest('.pr-ctl')) return;   /* Leertaste auf einem Knopf drückt den Knopf */
      if (!done && /^(Escape|ArrowDown|PageDown| )$/.test(ev.key)) end('taste');
    });
  } else {
    if (intro) intro.remove();
    fenster.starten(1800);
  }

  /* ---------- 3. Menü-Video */
  var menu = document.getElementById('menu'), mv = document.querySelector('.pr-menu-vid');
  if (menu && mv && 'MutationObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    new MutationObserver(function () {
      if (menu.classList.contains('open')) {
        if (window.riminiTrack) window.riminiTrack('menue_auf', {});
        if (!mv.src) mv.src = portrait ? mv.dataset.prM : mv.dataset.prD;
        var q = mv.play(); if (q && q.catch) q.catch(function () {});
      } else mv.pause();
    }).observe(menu, { attributes: true, attributeFilter: ['class'] });
  }
})();
