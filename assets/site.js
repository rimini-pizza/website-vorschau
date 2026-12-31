/* Rimini Website Vorschau v3 · 22.11.2026
   1. Öffnungsstatus je Standort (Europe/Berlin). Die Zeiten stehen immer als Text auf der Seite.
   2. Kopfzeile: liegt auf dem Bild, verschwindet beim Runterscrollen, kommt beim Hochscrollen zurück.
   3. Menü auf dem Handy, Videos (stumm, mit Pause und Ton), Einblenden, Tiefe der Fotos, Fotostreifen.
   Bei „Bewegung reduzieren“ spielt nichts von selbst und nichts bewegt sich. */
document.documentElement.classList.add('js');
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = window.matchMedia('(max-width: 760px)').matches;

  /* ---------- 0. Zeitlich begrenzte Blöcke (genutzt bis 12.12.2026 für den Santa Run): nach data-zeigen-bis weg, ohne neu zu veröffentlichen.
     data-tage zeigt „noch 17 Tage“, „morgen“ oder „heute“ bis zu diesem Tag (Kalendertage der Besucher). */
  document.querySelectorAll('[data-zeigen-bis]').forEach(function (el) { if (Date.now() >= Date.parse(el.getAttribute('data-zeigen-bis'))) el.remove(); });
  document.querySelectorAll('[data-tage]').forEach(function (el) {
    var t = el.getAttribute('data-tage').split('-'), n = new Date();
    var d = Math.round((Date.UTC(+t[0], t[1] - 1, +t[2]) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
    el.textContent = d > 1 ? 'noch ' + d + ' Tage' : d === 1 ? 'morgen' : d === 0 ? 'heute' : '';
  });

  /* ---------- 1. Öffnungsstatus */
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var LONG = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6, Sunday: 0 };
  function berlinNow() {
    var parts = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    return { day: DAYS.indexOf(parts.weekday), min: (+parts.hour) * 60 + (+parts.minute) };
  }
  function toMin(t) { var a = t.split(':'); return (+a[0]) * 60 + (+a[1]); }
  function label(t) { var a = t.split(':'); return a[1] === '00' ? String(+a[0]) : (+a[0]) + ':' + a[1]; }
  function slotFor(hours, day) {
    for (var i = 0; i < hours.length; i++) if (hours[i].dayOfWeek && hours[i].dayOfWeek.some(function (d) { return LONG[d] === day; })) return hours[i];
    return null;
  }
  // Sonderzeiten (seit 16.12.2026): Einträge mit „datum“ gehen den Wochentagen vor; von = null heißt geschlossen.
  function datumIn(k) {
    var p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date(Date.now() + k * 864e5)).forEach(function (x) { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  }
  function slotAt(hours, now, k) {
    var d = datumIn(k);
    for (var i = 0; i < hours.length; i++) if (hours[i].datum === d) return hours[i].von ? hours[i] : null;
    return slotFor(hours, (now.day + k) % 7);
  }
  function stateOf(hours, now) {
    var today = slotAt(hours, now, 0);
    if (today && now.min < toMin(today.von)) return { s: 'later', t: hoursText('later', label(today.von)) };
    if (today && now.min < toMin(today.bis)) return { s: 'open', t: hoursText('open', label(today.bis)) };
    for (var k = 1; k <= 14; k++) {
      var next = slotAt(hours, now, k);
      if (next) return { s: 'closed', t: hoursText('closed', label(next.von), k === 1) };
    }
    return null;
  }
  var en = document.documentElement.lang === 'en';
  function hoursText(kind, hh, tomorrow) {
    if (en) {
      if (kind === 'later') return 'Open today from ' + hh;
      if (kind === 'open') return 'Open now until ' + hh;
      return 'Closed now. ' + (tomorrow ? 'Tomorrow' : 'Back') + ' from ' + hh;
    }
    if (kind === 'later') return 'Heute ab ' + hh + ' Uhr geöffnet';
    if (kind === 'open') return 'Jetzt geöffnet bis ' + hh + ' Uhr';
    return 'Jetzt geschlossen. ' + (tomorrow ? 'Morgen' : 'Wieder') + ' ab ' + hh + ' Uhr';
  }
  var now = berlinNow();
  document.querySelectorAll('[data-hours]').forEach(function (el) {
    var st; try { st = stateOf(JSON.parse(el.getAttribute('data-hours')), now); } catch (e) { return; }
    if (st) { el.textContent = st.t; el.setAttribute('data-state', st.s); }
  });

  /* ---------- 2. Kopfzeile */
  var top = document.querySelector('.top'), lastY = window.scrollY, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (top) {
      top.classList.toggle('scrolled', y > 12);
      if (y > 24 && y > lastY + 2 && !mobile) { top.classList.add('hide'); document.body.classList.remove('hdr-show'); }
      else if (mobile) { document.body.classList.toggle('hdr-show', y > 24); }
      else if (y < lastY - 4 || y <= 24) { top.classList.remove("hide"); document.body.classList.toggle("hdr-show", y > 24); }
    }
    lastY = y;
    if (!reduce) parallax();
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ---------- 3a. Menü auf dem Handy */
  var btn = document.querySelector('.menu-btn'), menu = document.getElementById('menu');
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.documentElement.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { var f = menu.querySelector('a'); if (f) f.focus(); } else btn.focus();
  }
  if (btn && menu) {
    btn.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    menu.querySelector('.close').addEventListener('click', function () { setMenu(false); });
    menu.addEventListener('click', function (ev) { if (ev.target.tagName === 'A') setMenu(false); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && menu.classList.contains('open')) setMenu(false); });
    menu.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Tab' || !menu.classList.contains('open')) return;
      var f = Array.prototype.slice.call(menu.querySelectorAll('a[href], button')).filter(function (el) { return el.getClientRects().length > 0; });
      if (!f.length) return;
      var erst = f[0], letzt = f[f.length - 1];
      if (ev.shiftKey && ev.target === erst) { ev.preventDefault(); letzt.focus(); }
      else if (!ev.shiftKey && ev.target === letzt) { ev.preventDefault(); erst.focus(); }
    });
  }
  /* App-Links: auf Android der Play Store, sonst der App Store */
  if (/Android/i.test(navigator.userAgent)) document.querySelectorAll('a[data-app]').forEach(function (a) { a.href = 'https://play.google.com/store/apps/details?id=com.sambatechnologies.pizzarimini'; });

  /* ---------- 3b. Videos: stumm, Pause und Ton als Textknöpfe */
  /* 18.12.: true nur, wenn sicher keine Tonspur da ist (Firefox mozHasAudio, Safari audioTracks, Chrome dekodierte Ton-Bytes, auch stumm).
     Im Zweifel false, dann bleibt der Ton-Knopf stehen. Erst nach etwas Wiedergabe aufrufen. */
  window.riminiOhneTon = function (v) {
    if (typeof v.mozHasAudio === 'boolean') return !v.mozHasAudio;
    if (v.audioTracks && typeof v.audioTracks.length === 'number') return v.audioTracks.length === 0;
    if (typeof v.webkitAudioDecodedByteCount === 'number') return v.webkitAudioDecodedByteCount === 0 && v.webkitVideoDecodedByteCount > 0;
    return false;
  };
  function wire(video, box) {
    var pause = box.querySelector('[data-pause]'), sound = box.querySelector('[data-sound]');
    function sync() {
      var enVid = document.documentElement.lang === 'en';
      if (pause) pause.textContent = video.paused ? (enVid ? 'Play' : 'Abspielen') : 'Pause';
      if (sound) { sound.textContent = video.muted ? (enVid ? 'Sound on' : 'Ton an') : (enVid ? 'Sound off' : 'Ton aus'); sound.setAttribute('aria-pressed', video.muted ? 'false' : 'true'); }
    }
    if (pause) pause.addEventListener('click', function () { video.dataset.user = '1'; if (video.paused) video.play(); else video.pause(); });
    if (sound) sound.addEventListener('click', function () { video.muted = !video.muted; if (!video.muted && video.paused) video.play(); sync(); });
    video.addEventListener('play', sync); video.addEventListener('pause', sync); sync();
    if (sound) { var gp = false; video.addEventListener('timeupdate', function () { if (gp || video.currentTime < 1.5) return; gp = true; if (window.riminiOhneTon(video)) sound.style.display = 'none'; }); }
  }
  var hero = document.querySelector('video[data-src-d]');
  if (hero) {
    hero.src = mobile ? hero.dataset.srcM : hero.dataset.srcD;
    if (mobile && hero.dataset.posterM) hero.poster = hero.dataset.posterM;
    if (!reduce) { var p = hero.play(); if (p && p.catch) p.catch(function () {}); }
    wire(hero, hero.closest('.stage'));
  }
  document.querySelectorAll('video[data-inview]').forEach(function (v) {
    wire(v, v.closest('.film'));
    if (reduce || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (v.dataset.user) return;
        if (e.isIntersecting) { if (!v.src) v.src = v.dataset.inview; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: .35 }).observe(v);
  });
  document.querySelectorAll('video[data-inview]').forEach(function (v) { if (reduce) { v.src = v.dataset.inview; v.preload = 'metadata'; } });

  /* ---------- 3c. Einblenden beim Erscheinen */
  var rv = document.querySelectorAll('.rv');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach(function (el) { el.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    rv.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 3c2. Pizzen: Foto und Text abwechselnd links und rechts.
     Desktop: zwei Hälften laufen gegeneinander (links nach unten, rechts nach oben), je Pizza treffen sich Foto und Text.
     Handy oder Bewegung reduziert: Zeilen gleiten beim Erscheinen von ihrer Seite herein. */
  var pzTrack = document.querySelector('.pz-track');
  if (pzTrack) {
    var pzItems = Array.prototype.slice.call(pzTrack.querySelectorAll('.pz'));
    var pzTiles = pzItems.map(function (li) {
      var ph = li.querySelector('.pz-ph'), tx = li.querySelector('.pz-tx'), left = li.classList.contains('ph-l');
      return { li: li, l: left ? ph : tx, r: left ? tx : ph };
    });
    var pzMq = window.matchMedia('(min-width: 900px) and (min-aspect-ratio: 5/4)')   /* nur quer: im Hochformat wäre jede Bildhälfte ein schmaler Streifen und die Pizza halbiert (gefunden 24.11.) */, pzOn = null, pzTick = false, pzLast = -1;
    var pzIo = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); pzIo.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: .15 }) : null;
    function pzUpdate() {
      pzTick = false;
      if (!pzOn) return;
      var r = pzTrack.getBoundingClientRect(), total = r.height - window.innerHeight;
      var s = Math.min(1, Math.max(0, -r.top / total)) * (pzTiles.length - 1);
      if (s === pzLast) return;   // außerhalb des Abschnitts ändert sich nichts
      pzLast = s;
      pzTiles.forEach(function (t, k) {
        var d = k - s, far = Math.abs(d) >= 0.999;
        t.li.classList.toggle('far', far);
        if (far) return;
        t.l.style.transform = 'translate3d(0,' + (-d * 100).toFixed(3) + '%,0)';
        t.r.style.transform = 'translate3d(0,' + (d * 100).toFixed(3) + '%,0)';
      });
    }
    function pzMode() {
      var want = pzMq.matches && !reduce;
      if (want === pzOn) { pzUpdate(); return; }
      pzOn = want;
      pzTrack.classList.toggle('split', want);
      pzTiles.forEach(function (t) { t.l.style.transform = ''; t.r.style.transform = ''; t.li.classList.remove('far'); });
      pzLast = -1;
      if (want) pzUpdate();
      else pzItems.forEach(function (li) { if (reduce || !pzIo) li.classList.add('in'); else pzIo.observe(li); });
    }
    pzMode();
    if (pzMq.addEventListener) pzMq.addEventListener('change', pzMode); else pzMq.addListener(pzMode);
    window.addEventListener('scroll', function () { if (!pzTick) { pzTick = true; requestAnimationFrame(pzUpdate); } }, { passive: true });
    window.addEventListener('resize', function () { pzLast = -1; requestAnimationFrame(pzUpdate); });
  }

  /* ---------- 3d. Tiefe: Fotos laufen beim Scrollen etwas langsamer als der Text */
  var par = Array.prototype.slice.call(document.querySelectorAll('.photo .bg img, .foot .bg img'));
  function parallax() {
    var vh = window.innerHeight;
    par.forEach(function (img) {
      var r = img.parentNode.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var prog = (r.top + r.height / 2 - vh / 2) / (vh + r.height);
      img.style.setProperty('--py', (prog * -9).toFixed(2) + '%');
    });
  }
  if (!reduce) parallax();

  /* ---------- 3e. Fotostreifen: Knöpfe und Ziehen mit der Maus */
  document.querySelectorAll('.gallery, .drop').forEach(function (g) {
    var strip = g.querySelector('.strip, .drop-row');
    g.querySelectorAll('[data-dir]').forEach(function (b) {
      b.addEventListener('click', function () {
        var li = strip.querySelector('li');
        strip.scrollBy({ left: (+b.dataset.dir) * (li.getBoundingClientRect().width + (strip.classList.contains('drop-row') ? 2 : 16)), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    var down = false, sx = 0, sl = 0, moved = false;
    strip.addEventListener('pointerdown', function (ev) { if (ev.pointerType !== 'mouse') return; down = true; moved = false; sx = ev.clientX; sl = strip.scrollLeft; });
    window.addEventListener('pointermove', function (ev) {
      if (!down) return; var dx = ev.clientX - sx;
      if (Math.abs(dx) > 4) { moved = true; strip.classList.add('drag'); }
      strip.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', function () { if (!down) return; down = false; strip.classList.remove('drag'); });
    strip.addEventListener('click', function (ev) { if (moved) { ev.preventDefault(); moved = false; } }, true);
  });


  /* ---------- 3g. Umbau 17.12.2026 */
  // Clips im Drop-Archiv: laden und spielen erst, wenn sie zu sehen sind; danach Pause
  document.querySelectorAll('video[data-drop-src]').forEach(function (v) {
    if (reduce || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { if (!v.getAttribute('src')) v.src = v.dataset.dropSrc; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else if (!v.paused) v.pause();
      });
    }, { threshold: .55 }).observe(v);
  });
  // Pizzen: „Drop“ oder „Alle auf einen Blick“
  document.querySelectorAll('[data-ansicht]').forEach(function (sec) {
    var knoepfe = sec.querySelectorAll('[data-view]');
    knoepfe.forEach(function (b) {
      b.addEventListener('click', function () {
        sec.setAttribute('data-ansicht', b.dataset.view);
        knoepfe.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (window.riminiTrack) window.riminiTrack('karte_ansicht', { ansicht: b.dataset.view });
      });
    });
  });
  // Fragen: #gutscheine usw. öffnet die passende Frage direkt
  function frageAuf() {
    var id = decodeURIComponent((location.hash || '').slice(1)); if (!id) return;
    var d = document.getElementById(id);
    if (d && d.tagName === 'DETAILS') { d.open = true; setTimeout(function () { d.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); var s = d.querySelector('summary'); if (s) s.focus({ preventScroll: true }); }, 60); }
  }
  frageAuf(); window.addEventListener('hashchange', frageAuf);
  // Franchise: die Flagge bleibt stehen, der nächste Block zieht darüber; die Bühne dunkelt dabei leicht ab, das Video pausiert, wenn es verdeckt ist
  var pin = document.querySelector('.fr-pin'), frHero = pin, frVid = frHero && frHero.querySelector('video');
  if (pin && !reduce) {
    var deck = function () {
      var h = window.innerHeight, y = Math.min(1, Math.max(0, window.scrollY / h));
      frHero.style.setProperty('--deck', (y * .55).toFixed(3));
      if (frVid && !frVid.dataset.user) { if (y >= 1 && !frVid.paused) frVid.pause(); else if (y < 1 && frVid.paused && frVid.dataset.lief) { var p = frVid.play(); if (p && p.catch) p.catch(function () {}); } }
    };
    if (frVid) frVid.addEventListener('playing', function () { frVid.dataset.lief = '1'; });
    window.addEventListener('scroll', function () { requestAnimationFrame(deck); }, { passive: true });
  }
  /* ---------- 3f. Speisekarte: aktive Kategorie in der Sprungleiste */
  document.querySelectorAll('.jump a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      var id = a.getAttribute('href').slice(1), el = document.getElementById(id);
      if (!el) return;
      ev.preventDefault();
      var styles = getComputedStyle(document.documentElement);
      var jumpBar = document.querySelector('.jump');
      var headBar = document.querySelector('.top');
      var jumpH = jumpBar ? jumpBar.getBoundingClientRect().height : (parseFloat(styles.getPropertyValue('--jump')) || 53);
      var barH = headBar ? headBar.getBoundingClientRect().height : (parseFloat(styles.getPropertyValue('--bar')) || 72);
      var mobileNav = window.matchMedia('(max-width: 760px)').matches;
      var offset = (mobileNav || document.body.classList.contains('hdr-show') ? barH : 0) + jumpH + 16;
      var y = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', '#' + id);
    });
  });
  var jump = document.querySelectorAll('.jump a');
  if (jump.length && 'IntersectionObserver' in window) {
    var map = {}; jump.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var bar = document.querySelector('.jump ul');
    var catIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        jump.forEach(function (a) { a.classList.remove('on'); });
        var a = map[e.target.id];
        if (a) { a.classList.add('on'); bar.scrollTo({ left: a.offsetLeft - 24, behavior: reduce ? 'auto' : 'smooth' }); }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('.cat').forEach(function (c) { catIO.observe(c); });
  }

  /* ---------- 4. Messpunkte: Klicks an dataLayer und gtag, wie die Eventseiten seit 14.11. (generate_lead bei E-Mail).
     Ob etwas gesendet wird, regelt der Google Tag mit der Cookie-Einwilligung von Wix; ohne Google Tag bleibt es beim dataLayer.
     Kein Telefon: Anfragen laufen nur per E-Mail. */
  var seite = location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  function standortVon(s) { s = (s || '').toLowerCase(); return /freigut|eiserner/.test(s) ? 'freigut-frankfurt' : /hafen|offenbach|hafenallee/.test(s) ? 'hafen-offenbach' : (/kaiserdom|frankfurt|dom(stra|%c3%9f)/.test(s) ? 'kaiserdom-frankfurt' : ''); }
  window.riminiTrack = function (ev, d) {
    d = d || {}; d.event = ev; d.seite = seite;
    window.dataLayer = window.dataLayer || []; window.dataLayer.push(d);
    if (typeof window.gtag === 'function') window.gtag('event', ev, d);
  };
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest ? ev.target.closest('a[href]') : null; if (!a) return;
    var h = a.getAttribute('href'), ort = standortVon(h) || standortVon(seite);
    if (/^mailto:/i.test(h)) window.riminiTrack('generate_lead', { methode: 'mailto', art: /eventanfrage|event/i.test(h) ? 'event' : 'kontakt', standort: ort || 'offen' });
    else if (/google\.[a-z.]+\/maps/i.test(h)) window.riminiTrack('route_klick', { standort: standortVon(h) || 'offen' });
    else if (/apps\.apple\.com|play\.google\.com/i.test(h)) window.riminiTrack('app_klick', { plattform: /apple/i.test(h) ? 'ios' : 'android' });
    else if (/ubereats\.com/i.test(h)) window.riminiTrack('liefern_klick', { anbieter: 'uber_eats', standort: standortVon(h) || 'offen' });
    else if (/instagram\.com/i.test(h)) window.riminiTrack('social_klick', { netzwerk: 'instagram' });
    else if (/eventbrite\./i.test(h)) window.riminiTrack('ticket_klick', { veranstaltung: 'santa_run' });
  }, true);

  /* ---------- 5. Franchise: Stadt anklicken trägt sie ins Formular ein (wie in Wix: Ereignis „stadt“ des Elements).
     In der Vorschau wird nichts gesendet; in Wix übernimmt das bestehende Wix-Formular „Franchise-Bewerbung“. */
  var frForm = document.querySelector('[data-fr-form]');
  if (frForm) {
    var frSel = frForm.querySelector('select[name=stadt]');
    document.querySelectorAll('[data-stadt]').forEach(function (b) {
      b.addEventListener('click', function () {
        frSel.value = b.dataset.stadt;
        document.querySelectorAll('.fr-city').forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
        frForm.closest('section').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        setTimeout(function () { var f = frForm.querySelector('.fr-step.an input, .fr-step.an select, .fr-step.an textarea') || frSel; f.focus({ preventScroll: true }); }, reduce ? 0 : 600);
        window.riminiTrack('franchise_stadt', { stadt: b.dataset.stadt });
      });
    });
    frSel.addEventListener('change', function () { document.querySelectorAll('.fr-city').forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.stadt === frSel.value ? 'true' : 'false'); }); });
    var schritte = Array.prototype.slice.call(frForm.querySelectorAll('.fr-step')), marken = frForm.querySelectorAll('.fr-steps li'), jetzt = 0;
    var zeige = function (k, fokus) {
      jetzt = k;
      schritte.forEach(function (st, i) { st.classList.toggle('an', i === k); });
      marken.forEach(function (m, i) { m.classList.toggle('an', i === k); if (i === k) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current'); });
      if (fokus) { var f = schritte[k].querySelector('input, select, textarea'); if (f) f.focus({ preventScroll: true }); frForm.closest('section').scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); }
    };
    var gueltig = function (st) {
      var felder = st.querySelectorAll('input, select, textarea');
      for (var i = 0; i < felder.length; i++) if (!felder[i].checkValidity()) { felder[i].reportValidity(); return false; }
      return true;
    };
    if (schritte.length) {
      frForm.classList.add('stufen'); zeige(0, false);
      frForm.querySelectorAll('[data-weiter]').forEach(function (b) { b.addEventListener('click', function () { if (gueltig(schritte[jetzt])) zeige(jetzt + 1, true); }); });
      frForm.querySelectorAll('[data-zurueck]').forEach(function (b) { b.addEventListener('click', function () { zeige(jetzt - 1, true); }); });
    }
    frForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (schritte.length && !gueltig(schritte[jetzt])) return;
      window.riminiTrack('generate_lead', { methode: 'formular', art: 'franchise', stadt: frSel.value || 'offen' });
      var danke = frForm.parentNode.querySelector('.fr-danke'), vn = frForm.querySelector('[name=vorname]');
      if (danke) {
        danke.querySelector('[data-name]').textContent = vn && vn.value.trim() ? ', ' + vn.value.trim() : '';
        frForm.hidden = true; danke.hidden = false; danke.focus();
      } else frForm.querySelector('.fr-status').textContent = 'Danke. Wir melden uns persönlich bei dir.';
    });
  }

  /* ---------- 1b. Öffnungszeiten aus hours.json (seit 31.12.2026)
     hours.json ist die Quelle für reguläre Zeiten, Sonderzeiten nach Datum und Hinweis-Banner.
     Der Google-Abgleich schreibt diese Datei. Fehlt sie oder ist sie kaputt, gelten die Zeiten im HTML (Fallback).
     Alle Datumsvergleiche laufen in Europe/Berlin. */
  var OZ_TAGE = {
    de: { kurz: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], lang: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'] },
    en: { kurz: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], lang: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] }
  };
  var ozEn = document.documentElement.lang === 'en';
  function ozDatum(versatzTage) {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(new Date(Date.now() + (versatzTage || 0) * 864e5)).forEach(function (x) { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  }
  function ozKurz(d) { return d.slice(8, 10) + '.' + d.slice(5, 7) + '.'; }
  function ozUrl() {
    var s = document.querySelector('script[src*="assets/site.js"]');
    try { return new URL('../hours.json', s ? s.src : location.href).href; } catch (e) { return 'hours.json'; }
  }
  function ozGueltig(h) {
    return h && h.standorte && ['offenbach', 'frankfurt'].every(function (k) {
      var s = h.standorte[k];
      return s && Array.isArray(s.zeiten) && s.zeiten.length && s.zeiten.every(function (z) { return typeof z.tag === 'number' && /^\d\d:\d\d$/.test(z.von) && /^\d\d:\d\d$/.test(z.bis); });
    });
  }
  // Wandelt einen Standort aus hours.json in das Format von data-hours um.
  function ozFuerStatus(s) {
    var out = [], proTag = {};
    s.zeiten.forEach(function (z) {
      var key = z.von + '-' + z.bis;
      (proTag[key] = proTag[key] || { von: z.von, bis: z.bis, tage: [] }).tage.push(z.tag);
    });
    Object.keys(proTag).forEach(function (k) {
      var g = proTag[k];
      out.push({ dayOfWeek: g.tage.map(function (t) { return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][t]; }), von: g.von, bis: g.bis });
    });
    var proDatum = {};
    (s.sonder || []).forEach(function (x) {
      if (!/^\d{4}-\d\d-\d\d$/.test(x.datum || '')) return;
      (proDatum[x.datum] = proDatum[x.datum] || []).push(x);
    });
    Object.keys(proDatum).forEach(function (d) {
      var liste = proDatum[d], offen = [];
      liste.forEach(function (x) { (x.zeiten || []).forEach(function (z) { offen.push(z); }); });
      if (!offen.length) out.push({ datum: d, von: null });
      offen.forEach(function (z) { out.push({ datum: d, von: z.von, bis: z.bis }); });
    });
    return out;
  }
  function ozSonderHeute(s, d) {
    var treffer = (s.sonder || []).filter(function (x) { return x.datum === d; });
    if (!treffer.length) return null;
    var z = [];
    treffer.forEach(function (x) { (x.zeiten || []).forEach(function (y) { z.push(y); }); });
    return { zeiten: z };
  }
  function ozSpanne(z) {
    return ozEn ? label(z.von) + ' to ' + label(z.bis) : label(z.von) + ' bis ' + label(z.bis) + ' Uhr';
  }
  // Reguläre Zeiten als Zeilen, gleiche Zeiten werden zusammengefasst (Mo bis Fr / Sa und So).
  function ozZeilen(s) {
    var L = OZ_TAGE[ozEn ? 'en' : 'de'], reihe = [1, 2, 3, 4, 5, 6, 0], proTag = {};
    reihe.forEach(function (t) { proTag[t] = []; });
    s.zeiten.forEach(function (z) { if (proTag[z.tag]) proTag[z.tag].push(z); });
    var sig = function (t) { return proTag[t].map(ozSpanne).sort().join(', ') || '-'; };
    var gruppen = [];
    reihe.forEach(function (t, i) {
      var g = gruppen[gruppen.length - 1];
      if (g && g.sig === sig(t)) g.tage.push(i); else gruppen.push({ sig: sig(t), tage: [i] });
    });
    return gruppen.map(function (g) {
      var a = reihe[g.tage[0]], b = reihe[g.tage[g.tage.length - 1]], name;
      if (g.tage.length === 1) name = L.lang[a];
      else if (g.tage.length === 2) name = L.kurz[a] + (ozEn ? ' and ' : ' und ') + L.kurz[b];
      else name = L.kurz[a] + ' bis '.replace('bis', ozEn ? 'to' : 'bis') + L.kurz[b];
      var text = g.sig === '-' ? (ozEn ? 'closed' : 'geschlossen') : g.sig;
      return { name: name, text: text };
    });
  }
  function ozHeuteText(sp) {
    if (!sp) return '';
    if (!sp.zeiten.length) return ozEn ? 'Closed today' : 'Heute geschlossen';
    return (ozEn ? 'Today ' : 'Heute ') + sp.zeiten.map(ozSpanne).join(', ');
  }
  function ozStandortVon(el) {
    var n = el;
    for (var i = 0; i < 5 && n && n !== document.body; i++, n = n.parentElement) {
      var h = n.outerHTML || '';
      var of = /hafen-offenbach|Hafenallee/.test(h), ff = /kaiserdom-frankfurt|Domstra/.test(h);
      if (of !== ff) return of ? 'offenbach' : 'frankfurt';
      if (of && ff) break;
    }
    if (el.hasAttribute('data-hours')) {
      var roh = el.getAttribute('data-hours');
      if (/"bis":"22:00"/.test(roh)) return 'offenbach';
      if (/"bis":"21:00"/.test(roh)) return 'frankfurt';
    }
    var pfad = location.pathname;
    if (/hafen-offenbach/.test(pfad)) return 'offenbach';
    if (/kaiserdom-frankfurt/.test(pfad)) return 'frankfurt';
    return null;
  }
  function ozBr(parent, zeilen) {
    parent.textContent = '';
    zeilen.forEach(function (t, i) { if (i) parent.appendChild(document.createElement('br')); parent.appendChild(document.createTextNode(t)); });
  }
  function ozAnwenden(h) {
    var heute = ozDatum(0), jetzt = berlinNow();
    ['offenbach', 'frankfurt'].forEach(function (k) {
      var s = h.standorte[k], sp = ozSonderHeute(s, heute), zeilen = ozZeilen(s);
      var statusDaten = JSON.stringify(ozFuerStatus(s));
      document.querySelectorAll('[data-hours]').forEach(function (el) {
        if (ozStandortVon(el) !== k) return;
        el.setAttribute('data-hours', statusDaten);
        var st = stateOf(ozFuerStatus(s), jetzt);
        if (st) { el.textContent = st.t; el.setAttribute('data-state', st.s); }
        if (sp && !sp.zeiten.length) { el.textContent = ozEn ? 'Closed today' : 'Heute geschlossen'; el.setAttribute('data-state', 'closed'); }
      });
      // Sichtbare Wochenzeiten: Menü, Fußzeile, Standortkarten
      document.querySelectorAll('p, .ort-zeit').forEach(function (p) {
        if (p.hasAttribute('data-hours') || p.querySelector('a, p, dl')) return;
        var t = p.textContent.replace(/\s+/g, ' ').trim();
        if (!/^(Mo bis Fr|Mon to Fri) \d/.test(t)) return;
        if (ozStandortVon(p) !== k) return;
        if (!p.hasAttribute('data-oz-original')) p.setAttribute('data-oz-original', p.innerHTML);
        var texte = zeilen.map(function (z) { return z.name + ' ' + z.text; });
        if (sp) texte.push(ozHeuteText(sp));
        ozBr(p, texte);
        p.classList.toggle('oz-sonder', !!sp);
      });
      // Öffnungszeiten-Liste auf den Standortseiten
      document.querySelectorAll('dl.hours').forEach(function (dl) {
        if (ozStandortVon(dl) !== k) return;
        dl.textContent = '';
        zeilen.forEach(function (z) {
          var dt = document.createElement('dt'), dd = document.createElement('dd');
          dt.textContent = z.name; dd.textContent = z.text; dl.appendChild(dt); dl.appendChild(dd);
        });
        if (sp) {
          var dt2 = document.createElement('dt'), dd2 = document.createElement('dd');
          dt2.textContent = ozKurz(heute); dd2.textContent = sp.zeiten.length ? sp.zeiten.map(ozSpanne).join(', ') : (ozEn ? 'closed' : 'geschlossen');
          dt2.className = dd2.className = 'oz-sonder';
          dl.appendChild(dt2); dl.appendChild(dd2);
        }
      });
    });
    ozBanner(h, heute);
    ozJsonLd(h);
  }
  function ozBanner(h, heute) {
    var alt = document.querySelector('.oz-hinweis');
    var n = (h.hinweise || []).filter(function (x) { return x.von <= heute && heute <= x.bis; })[0];
    if (!n) { if (alt) alt.remove(); return; }
    var text = ozEn ? (n.en || n.de) : n.de;
    if (!text) { if (alt) alt.remove(); return; }
    var el = alt || document.createElement('aside');
    el.className = 'oz-hinweis' + (document.body.classList.contains('pr') ? ' oz-dunkel' : '');
    el.setAttribute('role', 'note');
    el.setAttribute('aria-label', ozEn ? 'Notice on opening hours' : 'Hinweis zu den Öffnungszeiten');
    el.textContent = text;
    if (!alt) {
      var main = document.querySelector('main');
      if (main && main.parentNode) main.parentNode.insertBefore(el, main); else document.body.appendChild(el);
    }
  }
  // JSON-LD: Sonderzeiten als specialOpeningHoursSpecification, nur heute und künftig.
  function ozJsonLd(h) {
    var heute = ozDatum(0);
    document.querySelectorAll('script[type="application/ld+json"]').forEach(function (sc) {
      var data; try { data = JSON.parse(sc.textContent); } catch (e) { return; }
      var geaendert = false;
      (function walk(v) {
        if (!v || typeof v !== 'object') return;
        if (Array.isArray(v)) return v.forEach(walk);
        var id = String(v['@id'] || '');
        var k = /#hafen-offenbach$/.test(id) ? 'offenbach' : /#kaiserdom-frankfurt$/.test(id) ? 'frankfurt' : null;
        if (k && v.openingHoursSpecification) {
          var s = h.standorte[k];
          v.openingHoursSpecification = ozZeilenLd(s);
          var sonder = [];
          (s.sonder || []).forEach(function (x) {
            if (!x.datum || x.datum < heute) return;
            if (!(x.zeiten || []).length) sonder.push({ '@type': 'OpeningHoursSpecification', validFrom: x.datum, validThrough: x.datum, opens: '00:00', closes: '00:00' });
            (x.zeiten || []).forEach(function (z) { sonder.push({ '@type': 'OpeningHoursSpecification', validFrom: x.datum, validThrough: x.datum, opens: z.von, closes: z.bis }); });
          });
          if (sonder.length) v.specialOpeningHoursSpecification = sonder; else delete v.specialOpeningHoursSpecification;
          geaendert = true;
        }
        Object.keys(v).forEach(function (key) { if (key !== 'openingHoursSpecification' && key !== 'specialOpeningHoursSpecification') walk(v[key]); });
      })(data);
      if (geaendert) sc.textContent = JSON.stringify(data);
    });
  }
  function ozZeilenLd(s) {
    var namen = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], gruppen = {};
    s.zeiten.forEach(function (z) { var key = z.von + '-' + z.bis; (gruppen[key] = gruppen[key] || { von: z.von, bis: z.bis, tage: [] }).tage.push(namen[z.tag]); });
    return Object.keys(gruppen).map(function (k) { var g = gruppen[k]; return { '@type': 'OpeningHoursSpecification', dayOfWeek: g.tage, opens: g.von, closes: g.bis }; });
  }
  if (window.fetch) {
    fetch(ozUrl(), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (h) {
      if (ozGueltig(h)) { ozAnwenden(h); window.riminiHours = h; }
    }).catch(function () {});
  }

  onScroll();
})();
