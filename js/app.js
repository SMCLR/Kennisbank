/* Technical Reference - interface (klassiek script, werkt via file://) */
(function () {
  'use strict';

  var KB = window.KB;
  var main = document.getElementById('main');
  if (!KB) {
    main.innerHTML = '<p>js/core.js kon niet worden geladen.</p>';
    return;
  }

  var esc = KB.escapeHtml;
  var LS_THEME = 'tkb.theme', LS_HIST = 'tkb.history.v1', LS_UNLOCKED = 'tkb.unlocked.v1', LS_MORE = 'tkb.more.v1';
  var DATA = (window.KB_DATA && Array.isArray(window.KB_DATA.articles)) ? window.KB_DATA : null;
  var CMDS = (DATA && Array.isArray(DATA.commands)) ? DATA.commands : [];
  var CMDS_COUNT = DATA ? (typeof DATA.commandsCount === 'number' ? DATA.commandsCount : CMDS.length) : 0;
  var CMDS_LOADED = !!(DATA && Array.isArray(DATA.commands));
  var FULL_LOADED = !!(window.KB_DATA && Array.isArray(window.KB_DATA.articles));
  var CAT_CACHE = Object.create(null);
  var BUILTIN = DATA ? DATA.articles : [];
  var DATA_READY = !!DATA;
  var CATS = KB.CATEGORIES, catById = {}, wpByCode = {};
  CATS.forEach(function (c) { catById[c.id] = c; });
  KB.WORKPROCESSES.forEach(function (w) { wpByCode[w.code] = w; });
  var DIFF_LABEL = { beginner: 'Beginner', gemiddeld: 'Gemiddeld', gevorderd: 'Gevorderd' };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- opslag (localStorage met in-memory fallback) ---------- */
  var mem = {};
  var storageOk = (function () {
    try { localStorage.setItem('tkb.probe', '1'); localStorage.removeItem('tkb.probe'); return true; } catch (e) { return false; }
  })();
  function lsGet(k) {
    if (storageOk) { try { return localStorage.getItem(k); } catch (e) { storageOk = false; } }
    return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null;
  }
  function lsSet(k, v) {
    mem[k] = v;
    if (storageOk) { try { localStorage.setItem(k, v); return true; } catch (e) { storageOk = false; } }
    return false;
  }
  function lsDel(k) {
    delete mem[k];
    if (storageOk) { try { localStorage.removeItem(k); } catch (e) { storageOk = false; } }
  }

  // Alleen-lezen: de site toont uitsluitend de ingebouwde artikelen. Er is geen lokale
  // opslag van eigen, bewerkte of verborgen artikelen meer. Wijzigen gebeurt in content/ (zie SECURITY.md).

  /* ---------- afgeleide gegevens ---------- */
  var ALL = [], BYSLUG = {}, INDEX = null;
  var activeNav = '';
  function getIndex() {
    if (!INDEX) INDEX = KB.buildIndex(ALL);
    return INDEX;
  }
  function recompute() {
    var map = {};
    BUILTIN.forEach(function (a) { if (a && a.slug) map[a.slug] = a; });
    BYSLUG = map;
    ALL = Object.keys(map).map(function (s) { return map[s]; });
    INDEX = null;
    CMD_INDEX = null;
    renderSidebar();
    if (typeof updateBell === 'function') updateBell();
  }
  function loadCategory(catId) {
    if (FULL_LOADED || CAT_CACHE[catId] === true) return Promise.resolve();
    if (CAT_CACHE[catId]) return CAT_CACHE[catId];
    if (!/^https?:$/.test(location.protocol) || !window.fetch) return Promise.resolve();
    var p = fetch('data/cat/' + encodeURIComponent(catId) + '.json').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      var map = j && j.articles;
      if (map) {
        Object.keys(map).forEach(function (slug) {
          if (BYSLUG[slug]) Object.assign(BYSLUG[slug], map[slug]);
        });
      }
      CAT_CACHE[catId] = true;
    }).catch(function () {
      delete CAT_CACHE[catId];
    });
    CAT_CACHE[catId] = p;
    return p;
  }
  var cmdsPromise = null;
  function loadCommands() {
    if (CMDS_LOADED) return Promise.resolve();
    if (cmdsPromise) return cmdsPromise;
    if (!/^https?:$/.test(location.protocol) || !window.fetch) { CMDS_LOADED = true; return Promise.resolve(); }
    cmdsPromise = fetch('data/commands.json').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (j && Array.isArray(j.commands)) {
        CMDS = j.commands;
        CMDS_COUNT = CMDS.length;
      }
      CMDS_LOADED = true;
      cmdsPromise = null;
    }).catch(function () {
      cmdsPromise = null;
    });
    return cmdsPromise;
  }
  function byTitle(a, b) { return a.title.localeCompare(b.title, 'nl'); }
  function countIn(catId) { return ALL.filter(function (a) { return a.category === catId; }).length; }

  /* ---------- hulpfuncties ---------- */
  var toastTimer = 0;
  function toast(msg) {
    var t = $('#toast');
    t.innerHTML = '<span class="toast-msg">' + esc(msg) + '</span>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.innerHTML = ''; }, 4000);
  }
  function today() { return new Date().toISOString(); }
  function fmtTime(ts) {
    ts = String(ts || '');
    if (ts.indexOf('T') < 0) return ts;
    var d = new Date(ts);
    if (isNaN(d.getTime())) return ts.slice(0, 10);
    return d.toLocaleString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function searchHash(p) {
    var u = new URLSearchParams();
    ['q', 'os', 'category', 'difficulty', 'tech', 'kind'].forEach(function (k) { if (p[k]) u.set(k, p[k]); });
    var s = u.toString();
    return '#/search' + (s ? '?' + s : '');
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function aLink(slug, text) { return '<a href="#/a/' + esc(encodeURIComponent(slug)) + '">' + text + '</a>'; }
  function vBadge(v) {
    return '<span class="vbadge v-' + esc(v) + '">' + esc(KB.VERIFICATION[v] || v) + '</span>';
  }
  function dBadge(d) { return '<span class="dbadge">' + esc(DIFF_LABEL[d] || d) + '</span>'; }
  function catLabel(id) { var c = catById[id]; return c ? c.letter + '. ' + c.title : id; }

  /* ---------- zoekgeschiedenis ---------- */
  function getHist() {
    try {
      var h = JSON.parse(lsGet(LS_HIST) || '[]');
      return Array.isArray(h) ? h.filter(function (x) { return typeof x === 'string' && x; }).slice(0, 8) : [];
    } catch (e) { return []; }
  }
  function secretSearchTheme(q) {
    var s = String(q || '').trim().toLowerCase();
    if (s === ':blueprint' || s === ':blauwdruk') return 'blueprint';
    if (s === ':wiki') return 'wiki';
    if (s === '(sharepoint)' || s === '"sharepoint"') return 'sharepoint';
    if (s === 'lester' || s === 'koekje' || s === 'friesland') return s;
    if (s === 'teletext' || s === 'teletekst' || s === ':teletext' || s === '888') return 'teletext';
    if (s === 'bauhaus' || s === ':bauhaus' || s === 'kandinsky') return 'bauhaus';
    if (s === 'macclassic' || s === ':mac' || s === '1984') return 'macclassic';
    if (s === 'hifi' || s === ':hifi' || s === 'cassette') return 'hifi';
    if (s === 'washi' || s === ':washi' || s === 'origami') return 'washi';
    if (s === 'artdeco' || s === ':deco' || s === 'gatsby') return 'deco';
    return null;
  }
  function recordHist(q) {
    q = String(q || '').trim();
    if (!q || secretSearchTheme(q)) return;
    var h = getHist().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); });
    h.unshift(q.slice(0, 100));
    lsSet(LS_HIST, JSON.stringify(h.slice(0, 8)));
  }

  /* ---------- thema ---------- */
  var THEME_NAMES = {
    classic: 'Klassiek', night: 'Middernacht', ocean: 'Oceaan', forest: 'Bos',
    lilac: 'Sering', sunset: 'Zonsondergang', terminal: 'Terminal'
  };
  var SECRET_THEMES = {
    blueprint: 'Blauwdruk',
    newspaper: 'Drukpers',
    cyberpunk: 'Neon Grid',
    retro95: 'Werkstation 95',
    brutalist: 'Neo-Brutalisme',
    lester: "Lester's Hideout",
    koekje: 'Handheld',
    friesland: 'Stadsmagazine',
    wiki: 'Encyclopedie',
    sharepoint: 'Intranet',
    teletext: 'Teletekst',
    bauhaus: 'Bauhaus',
    macclassic: 'Mac OS 1984',
    hifi: 'Hi-Fi Deck',
    washi: 'Washi Papier',
    deco: 'Art Deco'
  };
  // Elke geheime stijl heeft een eigen Engelse sitenaam (titelbalk, kop en tabbladtitel).
  var DEFAULT_SITE_NAME = 'Technical Reference';
  var SECRET_SITE_NAMES = {
    blueprint: 'Drafting Table',
    newspaper: 'The Morning Ledger',
    cyberpunk: 'NEON NIGHTS',
    retro95: 'Floppy Days',
    brutalist: 'CONCRETE',
    lester: "Lester's Hideout",
    koekje: 'Pocket Quest',
    friesland: 'The Frisian Times',
    wiki: 'The Open Atlas',
    sharepoint: 'Bright Harbor',
    teletext: 'TELETEXT 101',
    bauhaus: 'BAUHAUS ARCHIV',
    macclassic: 'System 1.0',
    hifi: 'HI-FI DECK 88',
    washi: 'WASHI FOLIO',
    deco: 'THE METROPOLIS'
  };
  function siteName() {
    var t = document.documentElement.getAttribute('data-theme');
    return Object.prototype.hasOwnProperty.call(SECRET_SITE_NAMES, t) ? SECRET_SITE_NAMES[t] : DEFAULT_SITE_NAME;
  }
  function updateSiteName() {
    var name = siteName();
    var b = $('.brand');
    if (b) b.textContent = name;
    var h = $('#main h1[data-site-name]');
    if (h) h.textContent = name;
    // Tabbladtitel is "Pagina – Sitenaam" of alleen de sitenaam; vervang het deel na de laatste " – ".
    var i = document.title.lastIndexOf(' – ');
    document.title = i >= 0 ? document.title.slice(0, i) + ' – ' + name : name;
  }
  var SECRET_ORDER = [
    'blueprint', 'newspaper', 'cyberpunk', 'retro95', 'brutalist',
    'lester', 'koekje', 'friesland', 'wiki', 'sharepoint',
    'teletext', 'bauhaus', 'macclassic', 'hifi', 'washi', 'deco'
  ];
  function isSecretTheme(t) { return Object.prototype.hasOwnProperty.call(SECRET_THEMES, t); }
  function isValidTheme(t) { return Object.prototype.hasOwnProperty.call(THEME_NAMES, t) || isSecretTheme(t); }
  function themeLabel(t) { return THEME_NAMES[t] || SECRET_THEMES[t] || 'Klassiek'; }
  function getUnlocked() {
    try {
      var arr = JSON.parse(lsGet(LS_UNLOCKED) || '[]');
      if (!Array.isArray(arr)) return [];
      var seen = {}, out = [];
      // Oude namen van hernoemde geheime stijlen omzetten.
      var renamed = { gerding: 'lester', bult: 'koekje', leeuwarden: 'friesland' };
      arr.forEach(function (id) {
        if (typeof id === 'string' && Object.prototype.hasOwnProperty.call(renamed, id)) id = renamed[id];
        if (typeof id === 'string' && isSecretTheme(id) && !seen[id]) {
          seen[id] = 1;
          out.push(id);
        }
      });
      return out;
    } catch (e) { return []; }
  }
  function saveUnlocked(arr) { lsSet(LS_UNLOCKED, JSON.stringify(arr)); }
  function getTheme() {
    var t = lsGet(LS_THEME);
    if (t === 'light') { t = 'classic'; lsSet(LS_THEME, t); }
    if (t === 'dark') { t = 'night'; lsSet(LS_THEME, t); }
    if (isSecretTheme(t)) {
      // Niet ingelogd in deze browsersessie: eerst de gewone stijl tonen.
      if (!gateOk(t)) return 'classic';
      var ul = getUnlocked();
      if (ul.indexOf(t) < 0) {
        ul.push(t);
        saveUnlocked(ul);
      }
      return t;
    }
    return Object.prototype.hasOwnProperty.call(THEME_NAMES, t) ? t : 'classic';
  }
  function applyTheme(t) {
    if (!isValidTheme(t)) t = 'classic';
    if (isSecretTheme(t)) {
      var ul = getUnlocked();
      if (ul.indexOf(t) < 0) {
        ul.push(t);
        saveUnlocked(ul);
      }
    }
    var root = document.documentElement;
    root.setAttribute('data-theme', t);
    var sel = $('#themeSelect');
    // Geheime stijlen staan niet in de keuzelijst; die blijft dan leeg.
    sel.value = t;
    sel.setAttribute('aria-label', isSecretTheme(t) ? 'Website-uiterlijk kiezen' : 'Website-uiterlijk kiezen; nu: ' + themeLabel(t));
    updateSiteName();
  }
  /* ---------- inlogscherm voor geheime stijlen ----------
     Let op: dit is een speels slot, geen beveiliging. De site is statisch en
     openbaar; wie de broncode leest, kan dit omzeilen. Er staat alleen een
     niet-cryptografische hash (FNV-1a) van het wachtwoord in de code. */
  var GATE_KEY = 'tkb.auth.v1';
  // Per geheim thema een eigen wachtwoord (FNV-1a-hash). Het wachtwoord zelf staat nergens in de code.
  var GATE_HASHES = {
    blueprint: 'b7cbc712', newspaper: '55cbc651', cyberpunk: '48db3f45', retro95: '456040a4',
    brutalist: 'f262f125', lester: '8ef13900', koekje: '9f3b9c3f', friesland: '4a8ded2c',
    wiki: '4c77bdc0', sharepoint: '283d873f', teletext: '9af015a4', bauhaus: 'bd01e29e',
    macclassic: '10bc2abf', hifi: 'ea4ab745', washi: 'ad0d3ca6', deco: '153ddef0'
  };
  function fnv1a(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16);
  }
  function gateList() {
    try {
      var raw = sessionStorage.getItem(GATE_KEY);
      var a = raw ? JSON.parse(raw) : (mem[GATE_KEY] || []);
      return Array.isArray(a) ? a : [];
    } catch (e) { return Array.isArray(mem[GATE_KEY]) ? mem[GATE_KEY] : []; }
  }
  function gateOk(id) { return gateList().indexOf(id) >= 0; }
  function gateSet(id) {
    var a = gateList();
    if (a.indexOf(id) < 0) a.push(id);
    mem[GATE_KEY] = a;
    try { sessionStorage.setItem(GATE_KEY, JSON.stringify(a)); } catch (e) { /* alleen in geheugen */ }
  }
  var gateEl = null;
  function openGate(id, onSuccess) {
    if (gateEl) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var prevFocus = document.activeElement;
    gateEl = document.createElement('div');
    gateEl.className = 'hx';
    gateEl.setAttribute('role', 'dialog');
    gateEl.setAttribute('aria-modal', 'true');
    gateEl.setAttribute('aria-labelledby', 'hx-title');
    gateEl.innerHTML =
      '<canvas class="hx-rain" aria-hidden="true"></canvas>' +
      '<div class="hx-box">' +
        '<div class="hx-bar" aria-hidden="true"><span></span><span></span><span></span><b>secure-shell://vault</b></div>' +
        '<pre class="hx-log" aria-hidden="true"></pre>' +
        '<h2 id="hx-title" class="hx-title" data-text="RESTRICTED ACCESS">RESTRICTED ACCESS</h2>' +
        '<p class="hx-sub">Geheime zone. Voer het wachtwoord in om verder te gaan.</p>' +
        '<form class="hx-form" autocomplete="off">' +
          '<label for="hx-pw">password&gt;</label>' +
          '<input id="hx-pw" type="password" spellcheck="false" autocapitalize="off" autocorrect="off" required>' +
          '<button type="submit">ENTER</button>' +
        '</form>' +
        '<p class="hx-msg" role="status" aria-live="assertive"></p>' +
        '<button type="button" class="hx-cancel">Annuleren (Esc)</button>' +
      '</div>';
    document.body.appendChild(gateEl);
    document.body.classList.add('hx-open');
    var box = gateEl.querySelector('.hx-box'), pw = gateEl.querySelector('#hx-pw'), msg = gateEl.querySelector('.hx-msg');
    var log = gateEl.querySelector('.hx-log'), timers = [], raf = 0;

    // Opstartregels typen (decoratie).
    var lines = [
      '> verbinding maken met vault-node 0x7F3A ...',
      '> handshake ................................ OK',
      '> versleutelde tunnel ...................... ACTIEF',
      '> sessie-id ' + Math.random().toString(16).slice(2, 10).toUpperCase(),
      '> identiteit vereist. toegang geblokkeerd.'
    ];
    if (reduce) log.textContent = lines.join('\n');
    else lines.forEach(function (l, i) { timers.push(setTimeout(function () { log.textContent += (i ? '\n' : '') + l; }, 160 * i)); });

    // Vallende tekens op de achtergrond.
    var cv = gateEl.querySelector('.hx-rain'), ctx = cv.getContext && cv.getContext('2d');
    if (ctx && !reduce) {
      var cols = [], fs = 16, glyphs = '01ABCDEF<>/{}[]#$%&*+=SMCLR';
      var size = function () {
        cv.width = window.innerWidth; cv.height = window.innerHeight;
        cols = []; for (var i = 0; i < Math.ceil(cv.width / fs); i++) cols.push(Math.random() * -50);
      };
      size();
      window.addEventListener('resize', size);
      var last = 0;
      var draw = function (ts) {
        raf = requestAnimationFrame(draw);
        if (ts - last < 50) return;
        last = ts;
        ctx.fillStyle = 'rgba(0, 8, 2, 0.12)';
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.font = fs + 'px Consolas, "Courier New", monospace';
        for (var i = 0; i < cols.length; i++) {
          ctx.fillStyle = Math.random() < 0.06 ? '#d6ffd9' : '#1fdc4b';
          ctx.fillText(glyphs.charAt(Math.floor(Math.random() * glyphs.length)), i * fs, cols[i] * fs);
          if (cols[i] * fs > cv.height && Math.random() > 0.975) cols[i] = 0;
          cols[i]++;
        }
      };
      raf = requestAnimationFrame(draw);
      gateEl._size = size;
    }

    function close(ok) {
      timers.forEach(clearTimeout);
      if (raf) cancelAnimationFrame(raf);
      if (gateEl._size) window.removeEventListener('resize', gateEl._size);
      document.removeEventListener('keydown', onKey, true);
      gateEl.remove();
      gateEl = null;
      document.body.classList.remove('hx-open');
      if (ok) onSuccess();
      else if (prevFocus && prevFocus.focus) prevFocus.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
      if (e.key === 'Tab') {
        // Focus binnen het venster houden.
        var f = gateEl.querySelectorAll('input, button');
        var first = f[0], lastEl = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey, true);
    gateEl.querySelector('.hx-cancel').addEventListener('click', function () { close(false); });
    gateEl.querySelector('.hx-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (fnv1a(pw.value.trim()) === GATE_HASHES[id]) {
        gateSet(id);
        box.classList.remove('is-denied');
        box.classList.add('is-granted');
        msg.textContent = 'ACCESS GRANTED';
        pw.disabled = true;
        timers.push(setTimeout(function () { close(true); }, reduce ? 200 : 900));
      } else {
        msg.textContent = 'ACCESS DENIED';
        box.classList.remove('is-denied');
        void box.offsetWidth;
        box.classList.add('is-denied');
        pw.value = '';
        pw.focus();
      }
    });
    pw.focus();
  }

  // Elke keer dat je een geheime stijl opent, vraagt het inlogscherm om het wachtwoord.
  // De sessievlag zorgt er alleen voor dat de stijl blijft staan bij herladen.
  function unlockTheme(id) {
    if (!isSecretTheme(id)) return;
    openGate(id, function () { activateSecretTheme(id); });
  }
  function activateSecretTheme(id) {
    var unlocked = getUnlocked();
    var isNew = unlocked.indexOf(id) < 0;
    if (isNew) {
      unlocked.push(id);
      saveUnlocked(unlocked);
    }
    lsSet(LS_THEME, id);
    applyTheme(id);
    var count = unlocked.length;
    toast((isNew ? 'Geheime stijl ontgrendeld: ' : 'Geheime stijl geactiveerd: ') + SECRET_THEMES[id] + ' (' + count + '/' + SECRET_ORDER.length + ' gevonden)');
  }
  $('#themeSelect').addEventListener('change', function () {
    lsSet(LS_THEME, this.value);
    applyTheme(this.value);
  });

  /* ---------- banner (opslag / data) ---------- */
  function updateBanner() {
    var h = '';
    if (!DATA) h += '<div class="banner banner-warn" role="alert"><strong>Geen artikelgegevens gevonden.</strong> Het bestand data/articles.js ontbreekt of is ongeldig. Draai <code>npm run build</code> om het te genereren.</div>';
    if (!storageOk) h += '<div class="banner banner-warn" role="alert"><strong>Lokale opslag is niet beschikbaar.</strong> Stijl en zoekgeschiedenis worden alleen onthouden zolang dit tabblad open is.</div>';
    $('#banner').innerHTML = h;
  }

  /* ---------- zijbalk ---------- */
  function renderSidebar() {
    var h = '<nav aria-label="Hoofdnavigatie"><ul class="nav-list"><li>' + navLink('home', '#/', '', 'Overzicht', '') + '</li></ul>';
    h += '<p class="nav-heading">Categorieën</p><ul class="nav-list">';
    CATS.forEach(function (c) {
      h += '<li>' + navLink('c:' + c.id, '#/c/' + c.id, c.letter, c.title, String(countIn(c.id))) + '</li>';
    });
    h += '<li>' + navLink('commands', '#/commandos', 'L', 'Commando\'s', String(CMDS_COUNT || CMDS.length)) + '</li>';
    h += '</ul>';
    // "Meer" is verborgen tot je 8x achter elkaar op Overzicht klikt.
    if (moreVisible()) {
      h += '<p class="nav-heading">Meer</p><ul class="nav-list">';
      h += '<li>' + navLink('wp', '#/wp', '', 'Werkprocessen', '') + '</li>';
      h += '<li>' + navLink('manage', '#/beheer', '', 'Info en export', '') + '</li></ul>';
    }
    h += '</nav>';
    $('#sidebar').innerHTML = h;
  }
  function navLink(key, href, letter, title, count) {
    return '<a class="nav-link" href="' + href + '"' + (activeNav === key ? ' aria-current="page"' : '') + '>' +
      (letter ? '<span class="nav-letter">' + esc(letter) + '</span>' : '') +
      '<span class="nav-title">' + esc(title) + '</span>' +
      (count !== '' ? '<span class="nav-count">' + esc(count) + '</span>' : '') + '</a>';
  }

  var navToggle = $('#navToggle'), scrim = $('#scrim');
  function openDrawer() {
    document.body.classList.add('nav-open'); scrim.hidden = false;
    navToggle.setAttribute('aria-expanded', 'true'); navToggle.setAttribute('aria-label', 'Menu sluiten');
  }
  function closeDrawer() {
    document.body.classList.remove('nav-open'); scrim.hidden = true;
    navToggle.setAttribute('aria-expanded', 'false'); navToggle.setAttribute('aria-label', 'Menu openen');
  }
  navToggle.addEventListener('click', function () {
    if (document.body.classList.contains('nav-open')) closeDrawer(); else openDrawer();
  });
  scrim.addEventListener('click', closeDrawer);
  $('#sidebar').addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    closeDrawer();
    if (a.getAttribute('href') === '#/') countHomeClick();
  });

  /* ---------- verborgen menu "Meer" ---------- */
  var MORE_CLICKS = 8, MORE_GAP_MS = 2000, homeClicks = 0, lastHomeClick = 0;
  function moreVisible() { return lsGet(LS_MORE) === '1'; }
  function countHomeClick() {
    var now = Date.now();
    homeClicks = now - lastHomeClick <= MORE_GAP_MS ? homeClicks + 1 : 1;
    lastHomeClick = now;
    if (homeClicks < MORE_CLICKS) return;
    homeClicks = 0;
    var show = !moreVisible();
    lsSet(LS_MORE, show ? '1' : '0');
    renderSidebar();
    if (KB.parseRoute(location.hash).name === 'home') render();
    toast(show ? 'Werkprocessen en Info en export staan nu in het menu.' : 'Werkprocessen en Info en export zijn weer verborgen.');
  }

  /* ---------- zoekbalk en suggesties ---------- */
  var qEl = $('#q'), sugEl = $('#suggest'), sugItems = [], sugActive = -1;
  function closeSuggest() {
    sugEl.hidden = true; sugEl.innerHTML = ''; sugItems = []; sugActive = -1;
    qEl.setAttribute('aria-expanded', 'false'); qEl.removeAttribute('aria-activedescendant');
  }
  function updateSuggest() {
    var v = qEl.value.trim();
    if (!v) { closeSuggest(); return; }
    var res = secretSearchTheme(v) ? [] : KB.search(getIndex(), v, null, { limit: 6 });
    sugItems = res.map(function (r) { return { a: r.article }; });
    sugItems.push({ all: true });
    sugEl.innerHTML = sugItems.map(function (it, i) {
      if (it.all) return '<li role="option" id="sg-' + i + '" class="sugg-item sugg-all" aria-selected="false" data-i="' + i + '"><span class="sugg-title">Alle resultaten voor “' + esc(v) + '”</span></li>';
      return '<li role="option" id="sg-' + i + '" class="sugg-item" aria-selected="false" data-i="' + i + '"><span class="sugg-title">' + KB.markTerms(it.a.title, v) + '</span><span class="sugg-sub">' + esc(catLabel(it.a.category)) + ' · ' + esc(it.a.subcategory) + '</span></li>';
    }).join('');
    sugEl.hidden = false; sugActive = -1;
    qEl.setAttribute('aria-expanded', 'true'); qEl.removeAttribute('aria-activedescendant');
  }
  function setActive(i) {
    sugActive = i;
    $$('.sugg-item', sugEl).forEach(function (li, n) { li.setAttribute('aria-selected', n === i ? 'true' : 'false'); });
    if (i >= 0) {
      qEl.setAttribute('aria-activedescendant', 'sg-' + i);
      var li = $('#sg-' + i); if (li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' });
    } else qEl.removeAttribute('aria-activedescendant');
  }
  function chooseSuggest(i) {
    var it = sugItems[i], v = qEl.value.trim();
    if (!it) return;
    closeSuggest();
    if (it.all) {
      var sec = secretSearchTheme(v);
      if (sec) { qEl.value = ''; unlockTheme(sec); return; }
    }
    recordHist(v);
    if (it.all) go(searchHash({ q: v })); else go('#/a/' + encodeURIComponent(it.a.slug));
  }
  qEl.addEventListener('input', updateSuggest);
  qEl.addEventListener('focus', function () { if (qEl.value.trim() && sugEl.hidden) updateSuggest(); });
  qEl.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (sugEl.hidden) { updateSuggest(); }
      if (!sugItems.length) return;
      e.preventDefault();
      var n = sugItems.length;
      setActive(e.key === 'ArrowDown' ? (sugActive + 1) % n : (sugActive <= 0 ? n - 1 : sugActive - 1));
    } else if (e.key === 'Enter') {
      if (!sugEl.hidden && sugActive >= 0) { e.preventDefault(); chooseSuggest(sugActive); }
    } else if (e.key === 'Escape') {
      if (!sugEl.hidden) { e.preventDefault(); closeSuggest(); }
    }
  });
  sugEl.addEventListener('mousedown', function (e) {
    var li = e.target.closest('.sugg-item');
    if (!li) return;
    e.preventDefault();
    chooseSuggest(+li.getAttribute('data-i'));
  });
  $('#searchForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = qEl.value.trim();
    closeSuggest();
    var sec = secretSearchTheme(v);
    if (sec) {
      qEl.value = '';
      unlockTheme(sec);
      return;
    }
    recordHist(v);
    go(searchHash({ q: v }));
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.search')) closeSuggest(); });
  document.addEventListener('keydown', function (e) {
    var t = e.target, tag = t && t.tagName;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault(); qEl.focus(); qEl.select();
    } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !(t && t.isContentEditable)) {
      e.preventDefault(); qEl.focus(); qEl.select();
    } else if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
      closeDrawer(); navToggle.focus();
    }
  });

  /* ---------- kopieerknop (event-delegatie) ---------- */
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.className = 'sr-copy';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
      } catch (e) { /* val terug */ }
    }
    return Promise.resolve(fallbackCopy(text));
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    var fig = b.closest('.codeblock'), code = fig && fig.querySelector('code');
    if (!code) return;
    copyText(code.textContent).then(function (ok) {
      b.textContent = ok ? 'Gekopieerd' : 'Kopiëren mislukt';
      if (!ok) toast('Kopiëren is niet gelukt. Selecteer de tekst en kopieer handmatig.');
      clearTimeout(b._t);
      b._t = setTimeout(function () { b.textContent = 'Kopieer'; }, 1600);
    });
  });

  /* ---------- weergave-onderdelen ---------- */
  function articleList(arr, withDate) {
    if (!arr.length) return '<p class="muted">Geen artikelen.</p>';
    return '<ul class="article-list">' + arr.map(function (a) {
      return '<li>' + (withDate ? '<span class="li-date">' + esc(fmtTime(a.updatedAt)) + '</span>' : '') + aLink(a.slug, esc(a.title)) +
        '<span class="li-desc">' + esc(a.description) + '</span></li>';
    }).join('') + '</ul>';
  }
  function notFound(title, text) {
    return { title: title, html: '<h1>' + esc(title) + '</h1><p>' + text + '</p><p><a href="#/">Naar het overzicht</a></p>' };
  }

  /* ---------- views ---------- */
  function viewHome() {
    activeNav = 'home';
    var recent = ALL.slice().sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)) || byTitle(a, b); }).slice(0, 8);
    var hist = getHist();
    var h = '<h1 data-site-name="1">' + esc(siteName()) + '</h1><p class="lead">Offline kennisbank voor IT-beheer. Zoek op commando, foutmelding of onderwerp, of blader per categorie. ' + ALL.length + ' artikelen.</p>';
    h += '<h2>Categorieën</h2><ul class="cat-list">' + CATS.map(function (c) {
      return '<li class="cat-item"><span class="count">' + countIn(c.id) + '</span><span class="letter">' + esc(c.letter) + '</span><a href="#/c/' + esc(c.id) + '">' + esc(c.title) + '</a><p>' + esc(c.description) + '</p></li>';
    }).join('') + '<li class="cat-item"><span class="count">' + (CMDS_COUNT || CMDS.length) + '</span><span class="letter">L</span><a href="#/commandos">Commando\'s</a><p>Losse commando\'s per onderwerp: Cisco IOS, Windows, PowerShell, Linux en netwerktools. Klik voor uitleg en kopieer.</p></li></ul>';
    h += '<h2>Recent bijgewerkt</h2>' + articleList(recent, true);
    if (moreVisible()) h += '<h2>Werkprocessen</h2><p>Bekijk welke artikelen bij welk werkproces (Basisdeel en Profieldeel) horen. <a href="#/wp">Naar het werkprocessen-overzicht</a></p>';
    if (hist.length) {
      h += '<h2>Recent gezocht</h2><ul class="history">' + hist.map(function (q) { return '<li><a href="' + esc(searchHash({ q: q })) + '">' + esc(q) + '</a></li>'; }).join('') + '</ul>' +
        '<button type="button" class="linkbtn small" data-act="clear-hist">Zoekgeschiedenis wissen</button>';
    }
    return { title: '', html: h };
  }

  function viewCategory(id) {
    var c = catById[id];
    if (!c) { activeNav = ''; return notFound('Categorie niet gevonden', 'Deze categorie bestaat niet.'); }
    activeNav = 'c:' + id;
    var list = ALL.filter(function (a) { return a.category === id; }).sort(byTitle);
    var subs = {}, order = [];
    list.forEach(function (a) { if (!subs[a.subcategory]) { subs[a.subcategory] = []; order.push(a.subcategory); } subs[a.subcategory].push(a); });
    order.sort(function (x, y) { return x.localeCompare(y, 'nl'); });
    var h = '<nav class="breadcrumb" aria-label="Broodkruimel"><ol><li><a href="#/">Start</a></li><li aria-current="page">' + esc(c.letter + '. ' + c.title) + '</li></ol></nav>';
    h += '<h1>' + esc(c.letter + '. ' + c.title) + '</h1><p class="lead">' + esc(c.description) + '</p>';
    if (!list.length) h += '<p class="muted">In deze categorie staan nog geen artikelen.</p>';
    order.forEach(function (s) { h += '<h2>' + esc(s) + '</h2>' + articleList(subs[s]); });
    return { title: c.title, html: h };
  }

  function tocHtml(toc, slug, cls) {
    return '<nav class="toc ' + cls + '" aria-label="Inhoudsopgave"><h2 class="toc-title">Op deze pagina</h2><ol>' + toc.map(function (t) {
      return '<li class="lvl-' + t.level + '"><a href="#/a/' + esc(encodeURIComponent(slug)) + '" data-toc="' + esc(t.id) + '">' + esc(t.text) + '</a></li>';
    }).join('') + '</ol></nav>';
  }

  function viewArticle(slug) {
    var a = BYSLUG[slug];
    activeNav = '';
    if (!a) return notFound('Artikel niet gevonden', 'Er bestaat geen artikel met de naam “' + esc(slug || '') + '”.');
    if (typeof a.content !== 'string') {
      loadCategory(a.category).then(function () {
        var cur = KB.parseRoute(location.hash);
        if (cur.name === 'article' && cur.slug === slug && typeof BYSLUG[slug].content === 'string') render();
      });
      return { title: a.title, html: '<h1>' + esc(a.title) + '</h1><p class="muted">Artikel laden…</p>' };
    }
    var cat = catById[a.category], md = KB.renderMarkdown(a.content);
    var h = '<nav class="breadcrumb" aria-label="Broodkruimel"><ol><li><a href="#/">Start</a></li><li><a href="#/c/' + esc(a.category) + '">' + esc(catLabel(a.category)) + '</a></li><li aria-current="page">' + esc(a.title) + '</li></ol></nav>';
    h += '<div class="article-layout"><article class="article"><h1>' + esc(a.title) + '</h1><p class="article-desc">' + esc(a.description) + '</p>';
    if (a.verification === 'unverified') {
      h += '<div class="banner banner-warn" role="note"><strong>Nog te verifiëren.</strong> Deze inhoud is nog niet gecontroleerd tegen officiële documentatie. Controleer commando’s en uitkomsten zelf voordat je ze op een productiesysteem gebruikt.</div>';
    }
    var rows = [
      ['Categorie', '<a href="#/c/' + esc(a.category) + '">' + esc(cat ? catLabel(a.category) : a.category) + '</a>'],
      ['Subcategorie', esc(a.subcategory)],
      ['Soort', esc(KB.KIND_LABELS[a.kind] || a.kind)],
      ['Platform', esc(a.platform)],
      ['Versie', a.version ? esc(a.version) : '<span class="muted">Niet opgegeven</span>'],
      ['Rechten', a.rights ? esc(a.rights) : '<span class="muted">Niet opgegeven</span>'],
      ['Moeilijkheid', dBadge(a.difficulty)],
      ['Werkprocessen', a.workProcesses.length ? a.workProcesses.map(function (c) {
        var w = wpByCode[c];
        return '<a href="#/wp/' + esc(c) + '">' + esc(c) + '</a>' + (w ? ' <span class="muted">' + esc(w.title) + '</span>' : '');
      }).join('<br>') : '<span class="muted">Geen</span>'],
      ['Verificatie', vBadge(a.verification)]
    ];
    if (a.errorCodes && a.errorCodes.length) rows.push(['Foutcodes', a.errorCodes.map(function (c) { return '<code>' + esc(c) + '</code>'; }).join(' ')]);
    rows.push(['Toegevoegd', esc(fmtTime(a.createdAt))], ['Bijgewerkt', esc(fmtTime(a.updatedAt))]);
    h += '<div class="table-wrap"><table class="meta-table"><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var hasToc = md.toc.length >= 3;
    if (hasToc) h += tocHtml(md.toc, slug, 'toc-inline');
    h += '<div class="article-body">' + md.html + '</div>';
    if (a.sources && a.sources.length) {
      h += '<h2>Bronnen</h2><ol class="source-list">' + a.sources.map(function (s) {
        return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title) + '</a> ' + vBadge(s.type) + (s.accessed ? ' <span class="muted small">geraadpleegd ' + esc(s.accessed) + '</span>' : '') + '</li>';
      }).join('') + '</ol>';
    } else h += '<h2>Bronnen</h2><p class="muted">Geen bronnen opgegeven.</p>';
    var rel = (a.relatedArticles || []).map(function (s) { return BYSLUG[s]; }).filter(Boolean);
    if (rel.length) h += '<h2>Gerelateerde artikelen</h2>' + articleList(rel);
    if (a.tags && a.tags.length) h += '<h2>Tags</h2><ul class="tag-list">' + a.tags.map(function (t) { return '<li><a href="' + esc(searchHash({ q: t })) + '">' + esc(t) + '</a></li>'; }).join('') + '</ul>';
    h += '<div class="btn-row"><button type="button" class="btn" data-act="export-md" data-slug="' + esc(slug) + '">Exporteer .md</button></div>';
    h += '</article>' + (hasToc ? tocHtml(md.toc, slug, 'toc-aside') : '') + '</div>';
    return { title: a.title, html: h };
  }

  function viewSearch(params) {
    activeNav = '';
    var q = (params.q || '').trim(), f = {};
    ['os', 'category', 'difficulty', 'tech', 'kind'].forEach(function (k) { if (params[k]) f[k] = params[k]; });
    var res = KB.search(getIndex(), q, f);
    var hasFilter = Object.keys(f).length > 0;
    var osOrder = ['Windows', 'Linux', 'Cisco', 'VMware', 'Databases', 'Platformonafhankelijk'], osSet = {}, techSet = {};
    ALL.forEach(function (a) {
      KB.osFamilies(a).forEach(function (o) { osSet[o] = 1; });
      (a.tech || []).forEach(function (t) { if (t) techSet[KB.fold(t)] = techSet[KB.fold(t)] || t; });
    });
    var osOpts = osOrder.filter(function (o) { return osSet[o]; }).map(function (o) { return [o, o]; });
    var techOpts = Object.keys(techSet).map(function (k) { return techSet[k]; }).sort(function (x, y) { return x.localeCompare(y, 'nl'); }).map(function (t) { return [t, t]; });
    function sel(name, label, opts) {
      return '<label>' + esc(label) + '<select name="' + name + '"><option value="">Alle</option>' + opts.map(function (o) {
        return '<option value="' + esc(o[0]) + '"' + (f[name] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
      }).join('') + '</select></label>';
    }
    var h = '<h1>Zoeken</h1>';
    h += '<form id="filters" class="filters" aria-label="Filters">' +
      sel('os', 'Platform', osOpts) +
      sel('category', 'Categorie', CATS.map(function (c) { return [c.id, c.letter + '. ' + c.title]; })) +
      sel('difficulty', 'Moeilijkheid', KB.DIFFICULTIES.map(function (d) { return [d, DIFF_LABEL[d] || d]; })) +
      sel('tech', 'Technologie', techOpts) +
      sel('kind', 'Soort', KB.KINDS.map(function (k) { return [k, KB.KIND_LABELS[k] || k]; })) +
      (hasFilter ? '<a href="' + esc(searchHash({ q: q })) + '">Filters wissen</a>' : '') + '</form>';
    var cap = 200;
    h += '<p class="muted" aria-live="polite">' + res.length + (res.length === 1 ? ' resultaat' : ' resultaten') + (q ? ' voor “' + esc(q) + '”' : '') + (hasFilter ? ' met filters' : '') + (res.length > cap ? ' (eerste ' + cap + ' getoond)' : '') + '</p>';
    if (!res.length) {
      h += '<div class="empty"><h2>Niets gevonden</h2><p>Geen artikelen gevonden' + (q ? ' voor “' + esc(q) + '”' : '') + (hasFilter ? ' met deze filters' : '') + '.</p><ul>' +
        '<li>Controleer de spelling of probeer een ander woord.</li>' +
        '<li>Zoek met minder woorden, of op een commando, foutcode of technologie.</li>' +
        (hasFilter ? '<li>Haal filters weg: <a href="' + esc(searchHash({ q: q })) + '">filters wissen</a>.</li>' : '') +
        '<li>Blader via de categorieën in het menu, of bekijk de <a href="#/wp">werkprocessen</a>.</li>' +
        '<li>Ontbreekt het onderwerp? <a href="#/new">Maak een nieuw artikel</a>.</li></ul></div>';
    } else {
      h += '<ol class="results">' + res.slice(0, cap).map(function (r) {
        var a = r.article;
        var snip = q ? KB.markTerms(KB.snippet(a, q), q) : esc(a.description);
        return '<li class="result"><a class="result-title" href="#/a/' + esc(encodeURIComponent(a.slug)) + '" data-q="' + esc(q) + '">' + (q ? KB.markTerms(a.title, q) : esc(a.title)) + '</a>' +
          '<div class="result-meta"><span>' + esc(catLabel(a.category)) + ' · ' + esc(a.subcategory) + '</span><span>' + esc(a.platform) + '</span>' + dBadge(a.difficulty) + vBadge(a.verification) + '</div>' +
          '<p class="result-snippet">' + snip + '</p></li>';
      }).join('') + '</ol>';
    }
    return {
      title: q ? 'Zoeken: ' + q : 'Zoeken', html: h, q: q,
      after: function () {
        $('#filters').addEventListener('change', function () {
          var p = { q: q };
          $$('#filters select').forEach(function (s) { if (s.value) p[s.name] = s.value; });
          go(searchHash(p));
        });
      }
    };
  }

  function viewWpList() {
    activeNav = 'wp';
    var groups = [], seen = {};
    KB.WORKPROCESSES.forEach(function (w) { if (!seen[w.group]) { seen[w.group] = 1; groups.push(w.group); } });
    var h = '<h1 data-secret-wp="1">Werkprocessen</h1><p class="lead">Artikelen gekoppeld aan werkprocessen uit het Basisdeel en het Profieldeel.</p>';
    groups.forEach(function (g) {
      h += '<h2>' + esc(g) + '</h2><ul class="article-list">' + KB.WORKPROCESSES.filter(function (w) { return w.group === g; }).map(function (w) {
        var n = ALL.filter(function (a) { return a.workProcesses.indexOf(w.code) >= 0; }).length;
        return '<li><span class="li-date">' + n + (n === 1 ? ' artikel' : ' artikelen') + '</span><a href="#/wp/' + esc(w.code) + '"><strong>' + esc(w.code) + '</strong> ' + esc(w.title) + '</a></li>';
      }).join('') + '</ul>';
    });
    return { title: 'Werkprocessen', html: h };
  }

  function viewWp(code) {
    activeNav = 'wp';
    code = String(code || '').toUpperCase();
    var w = wpByCode[code];
    if (!w) return notFound('Werkproces niet gevonden', 'De code “' + esc(code) + '” is onbekend. <a href="#/wp">Naar alle werkprocessen</a>.');
    var list = ALL.filter(function (a) { return a.workProcesses.indexOf(code) >= 0; }).sort(byTitle);
    var h = '<nav class="breadcrumb" aria-label="Broodkruimel"><ol><li><a href="#/">Start</a></li><li><a href="#/wp">Werkprocessen</a></li><li aria-current="page">' + esc(code) + '</li></ol></nav>';
    h += '<h1>' + esc(code) + ' ' + esc(w.title) + '</h1><p class="muted">' + esc(w.group) + '</p><h2>Artikelen</h2>';
    h += list.length ? articleList(list) : '<p class="muted">Nog geen artikelen aan dit werkproces gekoppeld.</p>';
    return { title: code, html: h };
  }

  /* ---------- export ---------- */
  function exportOneMd(slug) {
    var a = BYSLUG[slug];
    if (!a) return;
    if (typeof a.content !== 'string') {
      loadCategory(a.category).then(function () {
        if (typeof BYSLUG[slug].content === 'string') download(a.slug + '.md', KB.exportMarkdown(BYSLUG[slug]), 'text/markdown');
      });
      return;
    }
    download(a.slug + '.md', KB.exportMarkdown(a), 'text/markdown');
  }

  /* ---------- commando's per onderwerp ---------- */
  var CMD_TOPICS = KB.COMMAND_TOPICS;
  function cmdHash(t, q) {
    var p = [];
    if (t) p.push('t=' + encodeURIComponent(t));
    if (q) p.push('q=' + encodeURIComponent(q));
    return '#/commandos' + (p.length ? '?' + p.join('&') : '');
  }
  function viewCommands(params) {
    activeNav = 'commands';
    if (!CMDS_LOADED) {
      loadCommands().then(function () {
        if (KB.parseRoute(location.hash).name === 'commands') render();
      });
      return { title: 'Commando\'s', html: '<h1>Commando\'s</h1><p class="muted">Commando\'s laden…</p>' };
    }
    var topic = params.t && CMD_TOPICS.some(function (t) { return t.id === params.t; }) ? params.t : '';
    var q = String(params.q || '').slice(0, 200);
    var h = '<h1>Commando\'s</h1><p class="lead">' + CMDS.length + ' commando\'s per onderwerp. Kies een onderwerp of typ om te filteren. Klik op een commando voor uitleg.</p>';
    h += '<div class="cmd-tools"><label for="cmd-q" class="sr-only">Commando\'s filteren</label>' +
      '<input id="cmd-q" class="cmd-q" type="search" autocomplete="off" spellcheck="false" placeholder="Filter op commando of uitleg, bijv. vlan, ss, Get-AD" value="' + esc(q) + '">' +
      '<div class="cmd-topics" role="group" aria-label="Onderwerp">' +
      '<button type="button" class="cmd-chip" data-topic=""' + (topic ? '' : ' aria-pressed="true"') + '>Alle <span>' + CMDS.length + '</span></button>' +
      CMD_TOPICS.map(function (t) {
        var n = CMDS.filter(function (c) { return c.topic === t.id; }).length;
        return '<button type="button" class="cmd-chip" data-topic="' + esc(t.id) + '"' + (topic === t.id ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + esc(t.title) + ' <span>' + n + '</span></button>';
      }).join('') + '</div></div>';
    h += '<p class="cmd-count muted" role="status" aria-live="polite"></p>';
    CMD_TOPICS.forEach(function (t) {
      var list = CMDS.filter(function (c) { return c.topic === t.id; });
      if (!list.length) return;
      h += '<section class="cmd-topic" data-topic="' + esc(t.id) + '"><h2>' + esc(t.title) + '</h2>';
      var groups = [];
      list.forEach(function (c) { if (groups.indexOf(c.group) < 0) groups.push(c.group); });
      groups.forEach(function (g) {
        h += '<div class="cmd-group">' + (g ? '<h3>' + esc(g) + '</h3>' : '') + '<ul class="cmd-list">';
        list.filter(function (c) { return c.group === g; }).forEach(function (c) {
          var lines = c.cmd.split('\n');
          var hay = KB.fold([c.cmd, c.desc, c.group, t.title, c.mode].join(' '));
          h += '<li class="cmd-item" data-s="' + esc(hay) + '"><a class="cmd-link" href="#/commandos/' + esc(encodeURIComponent(c.id)) + '"><code>' + esc(lines[0]) + '</code>' +
            (lines.length > 1 ? '<span class="cmd-more">+' + (lines.length - 1) + ' regel' + (lines.length > 2 ? 's' : '') + '</span>' : '') +
            (c.warn ? '<span class="badge b-warn">Let op</span>' : '') + '</a></li>';
        });
        h += '</ul></div>';
      });
      h += '</section>';
    });
    if (!CMDS.length) h += '<p class="muted">Geen commando\'s gevonden. Draai <code>npm run build</code>.</p>';
    return {
      title: 'Commando\'s',
      html: h,
      after: function () {
        var input = $('#cmd-q'), count = $('.cmd-count'), cur = topic;
        function apply() {
          var words = KB.fold(input.value).split(/\s+/).filter(Boolean), shown = 0;
          main.querySelectorAll('.cmd-topic').forEach(function (sec) {
            var secShown = 0;
            var topicOk = !cur || sec.getAttribute('data-topic') === cur;
            sec.querySelectorAll('.cmd-group').forEach(function (g) {
              var gShown = 0;
              g.querySelectorAll('.cmd-item').forEach(function (li) {
                var s = li.getAttribute('data-s');
                var ok = topicOk && words.every(function (w) { return s.indexOf(w) >= 0; });
                li.hidden = !ok;
                if (ok) gShown++;
              });
              g.hidden = !gShown;
              secShown += gShown;
            });
            sec.hidden = !secShown;
            shown += secShown;
          });
          count.textContent = shown === CMDS.length ? '' : shown + ' van ' + CMDS.length + ' commando\'s' + (shown ? '' : '. Probeer een ander woord of kies Alle.');
          main.querySelectorAll('.cmd-chip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-topic') === cur)); });
          var nh = cmdHash(cur, input.value.trim());
          if (location.hash !== nh) { history.replaceState(null, '', nh); lastHash = location.hash; }
        }
        input.addEventListener('input', apply);
        main.querySelector('.cmd-topics').addEventListener('click', function (e) {
          var b = e.target.closest('.cmd-chip');
          if (!b) return;
          cur = b.getAttribute('data-topic');
          apply();
        });
        apply();
      }
    };
  }

  /* ---------- één commando, als artikel ---------- */
  // Index: genormaliseerde commandoregel -> artikelen waar die exact in een codeblok staat. Eén keer opbouwen.
  var CMD_INDEX = null;
  function normCmdLine(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function cmdArticles(line) {
    if (!CMD_INDEX) {
      CMD_INDEX = Object.create(null);
      ALL.forEach(function (a) {
        (a.commands || []).forEach(function (b) {
          String(b.code || '').split('\n').forEach(function (l) {
            var k = normCmdLine(l);
            if (!k || k.charAt(0) === '#') return;
            var list = CMD_INDEX[k] || (CMD_INDEX[k] = []);
            if (list[list.length - 1] !== a) list.push(a);
          });
        });
      });
    }
    return CMD_INDEX[normCmdLine(line)] || [];
  }
  function cmdPrompt(c) {
    var m = c.mode || '';
    if (c.topic === 'cisco') return m ? (m.charAt(0) === '(' ? 'Router' + m : m) + ' ' : 'Router# ';
    if (c.topic === 'windows') return 'C:\\> ';
    if (c.topic === 'powershell') return 'PS C:\\> ';
    return '$ ';
  }
  function cmdExample(c) {
    var lines = c.cmd.split('\n'), p = cmdPrompt(c);
    if (c.topic === 'cisco') {
      // Bovenste regels krijgen de prompt van de modus; ingesprongen regels de prompt van de submodus
      // die het vorige commando opent (zoals IOS die toont). Onbekende submodus: regel zonder prompt.
      var SUB = [
        [/^interface range /, 'config-if-range'], [/^interface /, 'config-if'], [/^line /, 'config-line'],
        [/^vlan \d/, 'config-vlan'], [/^router /, 'config-router'], [/^ip dhcp pool /, 'dhcp-config'],
        [/^ip access-list standard /, 'config-std-nacl'], [/^ip access-list extended /, 'config-ext-nacl'],
        [/^ipv6 access-list /, 'config-ipv6-acl'], [/^ipv6 dhcp pool /, 'config-dhcpv6'], [/^radius server /, 'config-radius-server']
      ];
      var inConfig = /^\(config/.test(c.mode || ''), sub = '';
      return lines.map(function (l) {
        if (/^\s/.test(l)) return sub ? 'Router(' + sub + ')#' + l : l;
        if (inConfig && (l === 'exit' || l === 'end')) {
          // exit/end wordt getypt in de submodus waar je op dat moment zit.
          var out = (sub ? 'Router(' + sub + ')# ' : p) + l;
          if (l === 'end') p = 'Router# ';
          sub = '';
          return out;
        }
        sub = '';
        if (inConfig) SUB.some(function (s) { if (s[0].test(l)) { sub = s[1]; return true; } return false; });
        return p + l;
      }).join('\n');
    }
    if (c.topic === 'powershell') return lines.map(function (l, i) { return (i ? '>> ' : p) + l; }).join('\n');
    return p + lines.join('\n');
  }
  function cmdCode(text, lang, label) {
    return '<figure class="codeblock"><figcaption><span class="lang">' + esc(label || lang) + '</span><button type="button" class="copy" data-copy>Kopieer</button></figcaption>' +
      '<pre tabindex="0"><code>' + (lang ? KB.highlight(text, lang) : esc(text)) + '</code></pre></figure>';
  }
  function viewCommand(id) {
    activeNav = 'commands';
    if (!CMDS_LOADED) {
      loadCommands().then(function () {
        var cur = KB.parseRoute(location.hash);
        if (cur.name === 'command' && cur.id === id) render();
      });
      return { title: 'Commando', html: '<h1>Commando</h1><p class="muted">Commando laden…</p>' };
    }
    var c = null;
    for (var i = 0; i < CMDS.length; i++) if (CMDS[i].id === id) { c = CMDS[i]; break; }
    if (!c) return notFound('Commando niet gevonden', 'Dit commando bestaat niet (meer). <a href="#/commandos">Naar alle commando\'s</a>.');
    var t = CMD_TOPICS.filter(function (x) { return x.id === c.topic; })[0] || { title: c.topic, lang: 'text' };
    var first = c.cmd.split('\n')[0];
    var h = '<nav class="breadcrumb" aria-label="Broodkruimel"><ol><li><a href="#/commandos">Commando\'s</a></li>' +
      '<li><a href="' + esc(cmdHash(c.topic, '')) + '">' + esc(t.title) + '</a></li>' +
      '<li aria-current="page">' + esc(c.group) + '</li></ol></nav>';
    h += '<article class="article cmd-article"><h1 class="cmd-title"><code>' + esc(first) + '</code></h1>';
    h += '<p class="lead">' + esc(c.desc) + '</p>';
    if (c.warn) h += '<blockquote class="callout callout-warn"><strong class="callout-title">Let op</strong> ' + esc(c.warn) + '</blockquote>';

    if (c.about) h += '<h2 id="h-achtergrond">Achtergrond: ' + esc(c.group) + '</h2><p>' + esc(c.about) + '</p>';
    h += '<dl class="cmd-facts"><dt>Onderwerp</dt><dd>' + esc(t.title) + '</dd><dt>Onderdeel</dt><dd>' + esc(c.group) + '</dd>' +
      (c.mode ? '<dt>Typ in</dt><dd><code>' + esc(c.mode) + '</code></dd>' : '') + '</dl>';

    h += '<h2 id="h-commando">Commando</h2>' + cmdCode(c.cmd, t.lang, t.lang);
    if (/<[^>]+>/.test(c.cmd)) h += '<p class="muted">Vervang de delen tussen &lt; en &gt; door je eigen waarden.</p>';

    h += '<h2 id="h-voorbeeld">Voorbeeld</h2><p>Zo ziet het eruit als je het typt' + (c.mode ? ' (vanuit <code>' + esc(c.mode) + '</code>)' : '') + ':</p>' +
      cmdCode(cmdExample(c), '', 'voorbeeld');

    var siblings = CMDS.filter(function (x) { return x.topic === c.topic && x.group === c.group && x.id !== c.id; });
    if (siblings.length) {
      h += '<h2 id="h-hoort">Hoort hierbij</h2><p>Andere commando\'s bij ' + esc(c.group) + ':</p><ul class="cmd-related">' + siblings.map(function (x) {
        return '<li><a href="#/commandos/' + esc(encodeURIComponent(x.id)) + '"><code>' + esc(x.cmd.split('\n')[0]) + '</code></a><span>' + esc(x.desc) + '</span></li>';
      }).join('') + '</ul>';
    }

    // Artikelen uit alle categorieën waarin exact deze regel als commando staat (uit de data, niet verzonnen).
    var exact = Array.isArray(c.articles)
      ? c.articles.map(function (s) { return BYSLUG[s]; }).filter(Boolean)
      : cmdArticles(first);
    if (exact.length) {
      var shown = exact.slice(0, 12);
      h += '<h2 id="h-artikelen">Komt voor in artikelen</h2><p>' + exact.length + (exact.length === 1 ? ' artikel' : ' artikelen') + ' uit alle categorieën gebruiken dit commando' + (exact.length > shown.length ? ' (eerste ' + shown.length + ' getoond)' : '') + ':</p><ul class="article-list">' + shown.map(function (a) {
        var cat = CATS.filter(function (x) { return x.id === a.category; })[0];
        return '<li>' + aLink(a.slug, esc(a.title)) + '<span class="li-desc">' + esc(cat ? cat.letter + '. ' + cat.title : a.category) + '</span></li>';
      }).join('') + '</ul>';
    } else {
      // Geen exacte treffer: zoek op de belangrijkste woorden in alle categorieën.
      var words = first.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(function (w) { return w && !/^(sudo|no|do|-.*|\d.*|\|)$/.test(w); });
      var res = [];
      if (words.length) {
        res = KB.search(getIndex(), words.slice(0, 2).join(' '), {});
        if (!res.length && words.length > 1) res = KB.search(getIndex(), words[0], {});
      }
      if (res.length) {
        h += '<h2 id="h-artikelen">Meer lezen</h2><ul class="article-list">' + res.slice(0, 5).map(function (r) {
          return '<li>' + aLink(r.article.slug, esc(r.article.title)) + '<span class="li-desc">' + esc(r.article.description) + '</span></li>';
        }).join('') + '</ul>';
      }
    }
    h += '<p class="cmd-back"><a href="' + esc(cmdHash(c.topic, '')) + '">Alle ' + esc(t.title) + '-commando\'s</a></p></article>';
    return { title: first, html: h };
  }

  /* ---------- info en export (alleen-lezen) ---------- */
  function viewManage() {
    activeNav = 'manage';
    var h = '<h1>Info en export</h1>';
    h += '<div class="banner banner-info"><p>Deze kennisbank is <strong>alleen-lezen</strong>. Bezoekers kunnen artikelen bekijken, doorzoeken, kopiëren en exporteren, maar niet toevoegen, wijzigen of verwijderen.</p>' +
      '<p>Wijzigingen lopen via de beheerder van de GitHub-repository: artikelen staan in <code>content/</code> en worden met <code>npm run build</code> opnieuw gebouwd.</p></div>';

    h += '<h2>Status</h2><dl class="status-list">' +
      '<dt>Verbinding</dt><dd id="net-status"></dd>' +
      '<dt>Offline gebruik</dt><dd id="sw-status">Controleren…</dd>' +
      '<dt>Bouwversie</dt><dd>' + (DATA ? esc(String(DATA.version || 'onbekend')) : 'geen gegevens') + '</dd>' +
      '<dt>Gegenereerd op</dt><dd>' + (DATA && DATA.generatedAt ? esc(String(DATA.generatedAt)) : 'onbekend') + '</dd>' +
      '<dt>Schema</dt><dd data-secret-schema="1">' + esc(String((DATA && DATA.schema) || KB.SCHEMA)) + '</dd>' +
      '<dt>Artikelen</dt><dd>' + ALL.length + '</dd></dl>';

    h += '<h2>Exporteren</h2><div class="btn-row">' +
      '<button type="button" class="btn" data-act="exp-all">Alles als JSON</button>' +
      '<button type="button" class="btn" data-act="exp-all-md">Alles als .md</button></div>' +
      '<div class="field"><label for="exp-article">Eén artikel als .md</label><div class="btn-row"><select id="exp-article">' + ALL.slice().sort(byTitle).map(function (a) { return '<option value="' + esc(a.slug) + '">' + esc(a.title) + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="btn" data-act="exp-one"' + (ALL.length ? '' : ' disabled') + '>Exporteer .md</button></div></div>';

    return {
      title: 'Info en export',
      html: h,
      after: function () {
        function net() { var n = $('#net-status'); if (n) n.textContent = navigator.onLine ? 'Online' : 'Offline'; }
        net();
        window.addEventListener('online', net); window.addEventListener('offline', net);
        var sw = $('#sw-status');
        if (!/^https?:$/.test(location.protocol)) {
          sw.textContent = 'Service worker niet gebruikt (de pagina is geopend via ' + location.protocol + '). De app werkt zonder netwerk zolang de bestanden lokaal staan.';
        } else if (!('serviceWorker' in navigator)) {
          sw.textContent = 'Deze browser ondersteunt geen service workers; offline gebruik via cache is niet beschikbaar.';
        } else {
          navigator.serviceWorker.getRegistration().then(function (reg) {
            if (!sw.isConnected) return;
            if (!reg) sw.textContent = 'Service worker nog niet geregistreerd. Herlaad de pagina.';
            else if (navigator.serviceWorker.controller) sw.textContent = 'Actief: bezochte bestanden worden bij geen verbinding uit de cache getoond.';
            else sw.textContent = 'Geregistreerd, maar nog niet actief voor deze pagina. Herlaad de pagina.';
          }, function () { sw.textContent = 'Status onbekend.'; });
        }
      }
    };
  }

  function manageAction(act) {
    var stamp = today();
    function exportFull(asMd) {
      if (FULL_LOADED) {
        var list = ALL.slice().sort(byTitle);
        if (asMd) download('technical-reference-alles-' + stamp + '.md', list.map(function (a) { return KB.exportMarkdown(a); }).join('\n'), 'text/markdown');
        else download('technical-reference-alles-' + stamp + '.json', KB.exportJson(list), 'application/json');
        return;
      }
      toast('Volledige export voorbereiden…');
      fetch('data/articles.json').then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (j) {
        var list = (j && Array.isArray(j.articles) ? j.articles : []).slice().sort(byTitle);
        if (asMd) download('technical-reference-alles-' + stamp + '.md', list.map(function (a) { return KB.exportMarkdown(a); }).join('\n'), 'text/markdown');
        else download('technical-reference-alles-' + stamp + '.json', KB.exportJson(list), 'application/json');
      }).catch(function () { toast('Export mislukt: kon data/articles.json niet laden.'); });
    }
    switch (act) {
      case 'exp-all': exportFull(false); break;
      case 'exp-all-md': exportFull(true); break;
      case 'exp-one': exportOneMd($('#exp-article').value); break;
    }
  }

  /* ---------- delegatie in de hoofdinhoud ---------- */
  main.addEventListener('click', function (e) {
    var t = e.target.closest('[data-toc]');
    if (t) {
      e.preventDefault();
      var el = document.getElementById(t.getAttribute('data-toc'));
      if (el) { el.scrollIntoView(); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
      return;
    }
    var r = e.target.closest('a.result-title');
    if (r) { recordHist(r.getAttribute('data-q')); return; }
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'clear-hist') { lsDel(LS_HIST); render(); toast('Zoekgeschiedenis gewist.'); }
    else if (act === 'export-md') exportOneMd(b.getAttribute('data-slug'));
    else manageAction(act);
  });

  /* ---------- router ---------- */
  var firstRender = true, lastHash = null;
  function render() {
    var r = KB.parseRoute(location.hash), v;
    closeDrawer(); closeSuggest();
    try {
      switch (r.name) {
        case 'home': v = viewHome(); break;
        case 'category': v = viewCategory(r.id); break;
        case 'article': v = viewArticle(r.slug); break;
        case 'search': v = viewSearch(r.params); break;
        case 'wp': v = r.code ? viewWp(r.code) : viewWpList(); break;
        case 'new':
        case 'edit': activeNav = ''; v = notFound('Alleen-lezen', 'Artikelen toevoegen of bewerken kan niet in deze kennisbank. Wijzigingen lopen via de beheerder van de repository.'); break;
        case 'manage': v = viewManage(); break;
        case 'commands': v = viewCommands(r.params); break;
        case 'command': v = viewCommand(r.id); break;
        default: activeNav = ''; v = notFound('Pagina niet gevonden', 'Deze pagina bestaat niet.');
      }
    } catch (err) {
      activeNav = '';
      v = { title: 'Fout', html: '<h1>Er ging iets mis</h1><p>' + esc(err && err.message) + '</p><p><a href="#/">Naar het overzicht</a></p>' };
    }
    main.innerHTML = v.html;
    document.title = (v.title ? v.title + ' – ' : '') + siteName();
    renderSidebar();
    qEl.value = r.name === 'search' ? (r.params.q || '') : '';
    if (v.after) v.after();
    if (lastHash !== location.hash) window.scrollTo(0, 0);
    lastHash = location.hash;
    if (!firstRender) main.focus({ preventScroll: true });
    firstRender = false;
  }

  /* ---------- meldingen (belletje): nieuwe kennisbank-items ---------- */
  var LS_SEEN = 'tkb.seen.v1';
  var BELL_MAX = 25;
  var lastCheck = null, dataVersion = DATA ? DATA.version : '', polling = false;
  function getSeen() {
    try { var s = JSON.parse(lsGet(LS_SEEN) || 'null'); if (s && Array.isArray(s.slugs)) return s; } catch (e) { /* leeg */ }
    return { slugs: [] };
  }
  function newItems() {
    var seen = {};
    getSeen().slugs.forEach(function (s) { seen[s] = 1; });
    return BUILTIN.filter(function (a) { return a && a.slug && !seen[a.slug]; })
      .sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)) || byTitle(a, b); });
  }
  function markSeen(slugs) {
    var s = getSeen(), set = {};
    s.slugs.forEach(function (x) { set[x] = 1; });
    slugs.forEach(function (x) { set[x] = 1; });
    lsSet(LS_SEEN, JSON.stringify({ slugs: Object.keys(set) }));
  }
  function updateBell() {
    var items = newItems(), cnt = $('#bellCount'), btn = $('#bellBtn'), panel = $('#bellPanel');
    if (!cnt || !btn || !panel) return;
    cnt.hidden = !items.length;
    cnt.textContent = items.length > 99 ? '99+' : String(items.length);
    btn.setAttribute('aria-label', items.length ? 'Meldingen: ' + items.length + ' nieuwe artikelen' : 'Meldingen: geen nieuwe artikelen');
    var h = '<div class="bell-head"><strong>Nieuwe artikelen</strong>' + (items.length ? '<button type="button" class="bell-clear" data-bell="all">Alles gelezen</button>' : '') + '</div>';
    if (!items.length) h += '<p class="bell-empty">Geen nieuwe artikelen sinds je laatste bezoek.</p>';
    else {
      h += '<ul class="bell-list">' + items.slice(0, BELL_MAX).map(function (a) {
        var c = catById[a.category];
        return '<li><a href="#/a/' + esc(encodeURIComponent(a.slug)) + '" data-bell-open="' + esc(a.slug) + '"><span class="bell-title">' + esc(a.title) + '</span><span class="bell-meta">' + esc(c ? c.title : a.category) + ' · ' + esc(fmtTime(a.createdAt)) + '</span></a></li>';
      }).join('') + '</ul>';
      if (items.length > BELL_MAX) h += '<p class="bell-more">en nog ' + (items.length - BELL_MAX) + ' meer</p>';
    }
    h += '<p class="bell-foot">Laatst gecontroleerd: ' + esc(lastCheck ? lastCheck.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : 'nog niet') + ' · ververst elke minuut</p>';
    panel.innerHTML = h;
  }
  function toggleBell(open) {
    var btn = $('#bellBtn'), panel = $('#bellPanel');
    if (open === undefined) open = panel.hidden;
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  $('#bellBtn').addEventListener('click', function () { toggleBell(); });
  $('#bellPanel').addEventListener('click', function (e) {
    var all = e.target.closest('[data-bell="all"]'), one = e.target.closest('[data-bell-open]');
    if (all) { markSeen(BUILTIN.map(function (a) { return a.slug; })); updateBell(); }
    else if (one) { markSeen([one.getAttribute('data-bell-open')]); toggleBell(false); updateBell(); }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('#bell')) toggleBell(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#bellPanel').hidden) { toggleBell(false); $('#bellBtn').focus(); } });

  /* live-update: elke minuut data/version.json (~90 B) controleren (alleen via http/https) */
  function pollUpdates() {
    if (polling || !DATA_READY || !/^https?:$/.test(location.protocol) || !window.fetch) return;
    polling = true;
    fetch('data/version.json?_=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (v) {
      lastCheck = new Date();
      if (!v || !v.version || v.version === dataVersion) { updateBell(); return; }
      return fetch('data/index.json?_=' + Date.now(), { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (j) {
        if (j && Array.isArray(j.articles)) {
          var before = {};
          BUILTIN.forEach(function (x) { before[x.slug] = 1; });
          var added = j.articles.filter(function (x) { return x && x.slug && !before[x.slug]; }).length;
          DATA = j;
          dataVersion = j.version || v.version;
          BUILTIN.length = 0;
          j.articles.forEach(function (x) { BUILTIN.push(x); });
          if (typeof j.commandsCount === 'number') CMDS_COUNT = j.commandsCount;
          CAT_CACHE = Object.create(null);
          FULL_LOADED = false;
          CMDS_LOADED = false;
          recompute();
          if (added) toast(added + ' nieuw' + (added === 1 ? '' : 'e') + ' artikel' + (added === 1 ? '' : 'en') + ' toegevoegd.');
          render();
        } else updateBell();
      });
    }).catch(function () { lastCheck = new Date(); updateBell(); }).then(function () { polling = false; });
  }
  setInterval(pollUpdates, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) pollUpdates(); });

  /* ---------- verborgen stijlen (easter-egg triggers) ---------- */
  var brandEl = $('.brand');
  if (brandEl) {
    var brandClicks = 0, brandLast = 0, brandTimer = 0;
    brandEl.addEventListener('click', function (e) {
      var now = Date.now();
      if (brandLast && (now - brandLast) > 1200) brandClicks = 0;
      brandLast = now;
      brandClicks++;
      clearTimeout(brandTimer);
      if (brandClicks >= 5) {
        e.preventDefault();
        brandClicks = 0;
        brandLast = 0;
        unlockTheme('newspaper');
      } else {
        brandTimer = setTimeout(function () { brandClicks = 0; brandLast = 0; }, 2000);
      }
    });
  }

  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var konamiBuf = [];
  document.addEventListener('keydown', function (e) {
    var t = e.target, tag = t && t.tagName;
    if (e.ctrlKey || e.metaKey || e.altKey || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    var k = e.key;
    if (!k || k === 'Shift' || k === 'CapsLock') return;
    if (k.length === 1) k = k.toLowerCase();
    konamiBuf.push(k);
    if (konamiBuf.length > KONAMI.length) konamiBuf.shift();
    if (konamiBuf.length === KONAMI.length) {
      var match = true;
      for (var i = 0; i < KONAMI.length; i++) {
        if (konamiBuf[i] !== KONAMI[i]) { match = false; break; }
      }
      if (match) {
        konamiBuf.length = 0;
        unlockTheme('cyberpunk');
      }
    }
  });

  main.addEventListener('dblclick', function (e) {
    if (e.target && e.target.closest('[data-secret-schema="1"]')) {
      unlockTheme('retro95');
    }
  });

  var wpClicks = 0, wpLast = 0, wpTimer = 0;
  main.addEventListener('click', function (e) {
    if (e.target && e.target.closest('[data-secret-wp="1"]')) {
      var now = Date.now();
      if (wpLast && (now - wpLast) > 1500) wpClicks = 0;
      wpLast = now;
      wpClicks++;
      clearTimeout(wpTimer);
      if (wpClicks >= 3) {
        wpClicks = 0;
        wpLast = 0;
        unlockTheme('brutalist');
      } else {
        wpTimer = setTimeout(function () { wpClicks = 0; wpLast = 0; }, 1500);
      }
    }
  });

  /* ---------- start ---------- */
  function finishBoot() {
    DATA_READY = true;
    dataVersion = DATA ? (DATA.version || '') : '';
    updateBanner();
    recompute();
    window.addEventListener('hashchange', render);
    render();
  }
  var initTheme = getTheme();
  applyTheme(initTheme);
  if (DATA) {
    finishBoot();
  } else if (/^https?:$/.test(location.protocol) && window.fetch) {
    main.innerHTML = '<h1>' + esc(siteName()) + '</h1><p class="muted">Kennisbank laden…</p>';
    fetch('data/index.json').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (j && Array.isArray(j.articles)) {
        DATA = j;
        BUILTIN = j.articles;
        CMDS_COUNT = typeof j.commandsCount === 'number' ? j.commandsCount : 0;
        CMDS_LOADED = false;
        FULL_LOADED = false;
      }
      finishBoot();
    }).catch(function () {
      // Fallback naar het volledige bestand als data/index.json ontbreekt.
      fetch('data/articles.json').then(function (r) { return r.json(); }).then(function (j) {
        if (j && Array.isArray(j.articles)) {
          DATA = j;
          BUILTIN = j.articles;
          CMDS = Array.isArray(j.commands) ? j.commands : [];
          CMDS_COUNT = CMDS.length;
          CMDS_LOADED = true;
          FULL_LOADED = true;
        }
        finishBoot();
      }).catch(function () { finishBoot(); });
    });
  } else {
    // Direct geopend via file:// — laad data/articles.js als klassiek script.
    main.innerHTML = '<h1>' + esc(siteName()) + '</h1><p class="muted">Kennisbank laden…</p>';
    var s = document.createElement('script');
    s.src = 'data/articles.js';
    s.onload = function () {
      if (window.KB_DATA && Array.isArray(window.KB_DATA.articles)) {
        DATA = window.KB_DATA;
        BUILTIN = DATA.articles;
        CMDS = Array.isArray(DATA.commands) ? DATA.commands : [];
        CMDS_COUNT = CMDS.length;
        CMDS_LOADED = true;
        FULL_LOADED = true;
      }
      finishBoot();
    };
    s.onerror = finishBoot;
    document.body.appendChild(s);
  }

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      try { navigator.serviceWorker.register('sw.js').catch(function () { /* geen offline-cache */ }); } catch (e) { /* negeren */ }
    });
  }
})();
