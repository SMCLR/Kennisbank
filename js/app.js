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
  var BUCKET_COUNTS = Object.create(null);
  var BOOT = null;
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
  var loadingJobs = 0;
  function setLoading(delta) {
    loadingJobs = Math.max(0, loadingJobs + delta);
    var bar = $('#topProgress');
    if (bar) bar.classList.toggle('is-active', loadingJobs > 0);
  }
  function slugBucket(slug, n) {
    if (!n || n <= 1) return 0;
    var h = 2166136261;
    for (var i = 0; i < slug.length; i++) {
      h ^= slug.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % n;
  }
  function unpackIndex(j) {
    if (!j) return [];
    if (Array.isArray(j.articles)) return j.articles;
    if (j.v === 2 && Array.isArray(j.rows) && j.t) {
      var t = j.t;
      if (j.buckets) BUCKET_COUNTS = j.buckets;
      return j.rows.map(function (r) {
        return {
          slug: r[0], title: r[1], category: t.c[r[2]] || '', subcategory: t.s[r[3]] || '',
          kind: t.k[r[4]] || '', platform: t.p[r[5]] || '', difficulty: t.d[r[6]] || '',
          verification: t.v[r[7]] || '',
          workProcesses: (r[8] || []).map(function (i) { return t.w[i] || ''; }),
          tags: r[9] || [], tech: r[10] || [], errorCodes: r[11] || [],
          description: r[12] || '', createdAt: r[13] || '', updatedAt: r[14] || '',
          commands: r[15] || []
        };
      });
    }
    return [];
  }
  function loadCategory(catId, slug, silent) {
    if (FULL_LOADED) return Promise.resolve();
    var n = BUCKET_COUNTS[catId] || 1;
    var idx = slug ? slugBucket(slug, n) : 0;
    var key = catId + '-' + idx;
    if (CAT_CACHE[key] === true) return Promise.resolve();
    if (CAT_CACHE[key]) return CAT_CACHE[key];
    if (!/^https?:$/.test(location.protocol) || !window.fetch) return Promise.resolve();
    if (!silent) setLoading(1);
    var p = fetch('data/cat/' + encodeURIComponent(key) + '.json').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      var map = j && j.articles;
      if (map) {
        Object.keys(map).forEach(function (s) {
          if (BYSLUG[s]) Object.assign(BYSLUG[s], map[s]);
        });
      }
      CAT_CACHE[key] = true;
    }).catch(function () {
      delete CAT_CACHE[key];
    }).then(function () {
      if (!silent) setLoading(-1);
    });
    CAT_CACHE[key] = p;
    return p;
  }
  function prefetchArticle(slug) {
    var a = slug && BYSLUG[slug];
    if (!a || typeof a.content === 'string') return;
    loadCategory(a.category, a.slug, true);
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
  function countIn(catId) {
    if (ALL.length) return ALL.filter(function (a) { return a.category === catId; }).length;
    return (BOOT && BOOT.catCounts && BOOT.catCounts[catId]) || 0;
  }
  function skeletonHtml(title, rows) {
    var h = (title ? '<h1>' + esc(title) + '</h1>' : '<div class="skel skel-h1"></div>') + '<div class="skel skel-lead"></div><div class="skel-grid">';
    for (var i = 0; i < (rows || 4); i++) {
      h += '<div class="skel-card"><div class="skel skel-title"></div><div class="skel skel-line"></div><div class="skel skel-line short"></div></div>';
    }
    return h + '</div>';
  }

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
    if (s === 'frosted' || s === ':frosted' || s === 'frosted apple') return 'frosted';
    if (s === 'rozekoek' || s === 'roze koek' || s === 'roze koeken' || s === ':rozekoek') return 'rozekoek';
    if (s === 'apple' || s === ':apple' || s === 'cupertino') return 'apple';
    if (s === 'volvo' || s === ':volvo' || s === 's60r' || s === ':s60r') return 'volvo';
    if (s === 'kuuruur' || s === ':kuuruur' || s === 'kuur uur' || s === 'een kuur uur' || s === 'chemo' || s === ':chemo') return 'kuuruur';
    // Zoekterm = dubbele punt + codewoord (bijv. :net); het codevakje vraagt daarna om het codewoord zelf.
    if (s.charAt(0) === ':') return findSecretByCode(s.slice(1));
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
    lilac: 'Sering', sunset: 'Zonsondergang', terminal: 'Terminal', print: 'Afdrukken (zwart-wit)'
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
    deco: 'Art Deco',
    frosted: 'Frosted Apple',
    rozekoek: 'Roze Koeken',
    apple: 'Apple',
    kuuruur: 'Een kuur uur',
    volvo: 'Volvo S60R'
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
    deco: 'THE METROPOLIS',
    frosted: 'FROSTED APPLE',
    rozekoek: 'GLAZE BAKERY',
    apple: 'Cupertino',
    kuuruur: 'Een kuur uur',
    volvo: 'S60R'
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
    'teletext', 'bauhaus', 'macclassic', 'hifi', 'washi', 'deco', 'frosted',
    'rozekoek', 'apple', 'kuuruur', 'volvo'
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
  function ensureSecretCss() {
    if (document.querySelector('link[data-secret-css]')) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = 'css/secret.css'; l.setAttribute('data-secret-css', '1');
    document.head.appendChild(l);
  }
  function applyTheme(t) {
    if (!isValidTheme(t)) t = 'classic';
    if (isSecretTheme(t)) {
      ensureSecretCss();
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
  /* ---------- code voor geheime stijlen ----------
     Let op: dit is een speels slot, geen beveiliging. De site is statisch en
     openbaar; wie de broncode leest, kan dit omzeilen. Er staat alleen een
     niet-cryptografische hash (FNV-1a) van elke code in de code. */
  var GATE_KEY = 'tkb.auth.v1';
  // Per geheim thema een eigen code (FNV-1a-hash). De code zelf staat nergens in de code.
  var GATE_HASHES = {
    blueprint: '6f4b93f0', newspaper: '2d0df946', cyberpunk: '25999158', retro95: '4e4e5564',
    brutalist: '33cd5cf5', lester: 'f28d7af6', koekje: '5fb758e5', friesland: '21e2d343',
    wiki: '446af116', sharepoint: '83e11343', teletext: '5855fd17', bauhaus: 'a926ff2c',
    macclassic: 'eca30428', hifi: '77b77ead', washi: '74305278', deco: '2f6f198a', frosted: '90f270db', rozekoek: '3f0e159c', apple: '5940e3f2', kuuruur: 'bdd207ae', volvo: '9821809a'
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

  // Het codevakje naast de stijlkiezer. Een zoekterm voor een geheim thema zet het vakje klaar.
  var codeForm = $('#themeCodeForm'), codeEl = $('#themeCode');
  var pendingTheme = null;
  function resetCode() {
    codeEl.value = '';
    codeEl.classList.remove('is-wrong');
  }
  function hideCode() {
    pendingTheme = null;
    resetCode();
    codeForm.hidden = true;
    codeEl.blur();
  }
  function unlockTheme(id) {
    if (!isSecretTheme(id)) return;
    pendingTheme = id;
    resetCode();
    codeForm.hidden = false;
    codeEl.setAttribute('aria-label', 'Code voor ' + SECRET_THEMES[id]);
    codeEl.focus();
    toast('Voer de code in voor ' + SECRET_THEMES[id] + '.');
  }
  function findSecretByCode(v) {
    var h = fnv1a(String(v || '').trim());
    for (var i = 0; i < SECRET_ORDER.length; i++) {
      if (GATE_HASHES[SECRET_ORDER[i]] === h) return SECRET_ORDER[i];
    }
    return null;
  }
  codeForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var id = findSecretByCode(codeEl.value);
    if (!id || (pendingTheme && id !== pendingTheme)) {
      codeEl.classList.add('is-wrong');
      codeEl.select();
      toast('Onjuiste code.');
      return;
    }
    hideCode();
    gateSet(id);
    activateSecretTheme(id);
  });
  codeEl.addEventListener('input', function () { codeEl.classList.remove('is-wrong'); });
  codeEl.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') hideCode();
  });

  // Elke keer dat je een geheime stijl kiest, moet je de code opnieuw invoeren.
  // De sessievlag zorgt er alleen voor dat de stijl blijft staan bij herladen.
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
    h += '<p class="nav-heading">Naslag</p><ul class="nav-list"><li>' + navLink('glossary', '#/woordenlijst', '', 'Woordenlijst', '') + '</li><li>' + navLink('paths', '#/leerpaden', '', 'Leerpaden', '') + '</li></ul>';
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
    if (it.h) { recordHist(it.h); go(searchHash({ q: it.h })); return; }
    if (it.all) {
      var sec = secretSearchTheme(v);
      if (sec) { qEl.value = ''; unlockTheme(sec); return; }
    }
    recordHist(v);
    if (it.all) go(searchHash({ q: v })); else go('#/a/' + encodeURIComponent(it.a.slug));
  }
  qEl.addEventListener('input', updateSuggest);
  qEl.addEventListener('focus', function () {
    if (qEl.value.trim() && sugEl.hidden) updateSuggest();
    else if (!qEl.value.trim()) showHist();
  });
  function showHist() {
    var hs = getHist();
    if (!hs.length || !sugEl.hidden) return;
    sugItems = hs.map(function (q) { return { h: q }; });
    sugEl.innerHTML = sugItems.map(function (it, i) {
      return '<li role="option" id="sg-' + i + '" class="sugg-item" aria-selected="false" data-i="' + i + '"><span class="sugg-title">' + esc(it.h) + '</span><span class="sugg-sub">recent gezocht</span></li>';
    }).join('');
    sugEl.hidden = false; sugActive = -1;
    qEl.setAttribute('aria-expanded', 'true'); qEl.removeAttribute('aria-activedescendant');
  }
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
      b.textContent = ok ? '✓ Gekopieerd' : 'Kopiëren mislukt';
      b.classList.toggle('is-copied', ok);
      if (!ok) toast('Kopiëren is niet gelukt. Selecteer de tekst en kopieer handmatig.');
      clearTimeout(b._t);
      b._t = setTimeout(function () { b.textContent = 'Kopieer'; b.classList.remove('is-copied'); }, 1600);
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
    var totalArticles = ALL.length || (BOOT && BOOT.articlesCount) || 0;
    var totalCmds = CMDS_COUNT || CMDS.length || (BOOT && BOOT.commandsCount) || 0;
    var recent = ALL.length
      ? ALL.slice().sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)) || byTitle(a, b); }).slice(0, 8)
      : (BOOT && Array.isArray(BOOT.recent) ? BOOT.recent : []);
    var hist = getHist();
    var h = '<section class="hero">' +
      '<div class="hero-copy">' +
      '<span class="hero-kicker">Offline &amp; razendsnelle IT-kennisbank</span>' +
      '<h1 data-site-name="1">' + esc(siteName()) + '</h1>' +
      '<p class="lead">Direct commando’s, foutmeldingen, procedures en Jip-en-Janneke oefeningen opzoeken voor Windows, Linux, Cisco, netwerken, virtualisatie en security.</p>' +
      '<div class="hero-actions">' +
      '<a class="btn btn-primary" href="#/c/studievertraging-uur">Studievertraging-uur (50 onderwerpen) →</a>' +
      '<a class="btn" href="#/commandos">Commando’s (' + totalCmds + ')</a>' +
      '<a class="btn" href="#/leerpaden">Leerpaden</a>' +
      '</div></div>' +
      '<div class="hero-stats">' +
      '<div class="stat-pill"><strong>' + totalArticles.toLocaleString('nl-NL') + '</strong><span>Artikelen</span></div>' +
      '<div class="stat-pill"><strong>' + totalCmds.toLocaleString('nl-NL') + '</strong><span>Commando’s</span></div>' +
      '<div class="stat-pill"><strong>' + CATS.length + '</strong><span>Categorieën</span></div>' +
      '</div></section>';
    h += '<h2>Categorieën</h2><ul class="cat-list">' + CATS.map(function (c) {
      return '<li class="cat-item"><span class="count">' + countIn(c.id) + '</span><span class="letter">' + esc(c.letter) + '</span><a href="#/c/' + esc(c.id) + '">' + esc(c.title) + '</a><p>' + esc(c.description) + '</p></li>';
    }).join('') + '<li class="cat-item"><span class="count">' + totalCmds + '</span><span class="letter">L</span><a href="#/commandos">Commando\'s</a><p>Losse commando\'s per onderwerp: Cisco IOS, Windows, PowerShell, Linux en netwerktools. Klik voor uitleg en kopieer.</p></li></ul>';
    if (recent.length) h += '<h2>Recent bijgewerkt</h2>' + articleList(recent, true);
    if (moreVisible()) h += '<h2>Werkprocessen</h2><p>Bekijk welke artikelen bij welk werkproces (Basisdeel en Profieldeel) horen. <a href="#/wp">Naar het werkprocessen-overzicht</a></p>';
    if (hist.length) {
      h += '<h2>Recent gezocht</h2><ul class="history">' + hist.map(function (q) { return '<li><a href="' + esc(searchHash({ q: q })) + '">' + esc(q) + '</a></li>'; }).join('') + '</ul>' +
        '<button type="button" class="linkbtn small" data-act="clear-hist">Zoekgeschiedenis wissen</button>';
    }
    return { title: '', html: h };
  }

  var SV_PATH = [
    {
      nr: 1, id: 'lab', cat: 'Lab', title: 'Devices aanmaken in Packet Tracer', time: '20 min', diff: 'beginner',
      summary: 'Apparaten neerzetten, de juiste kabel kiezen (straight-through vs. cross-over), IP-adressen invullen en pingen.',
      goals: ['Kabels kiezen', 'IP-adres instellen', 'Oranje/groen lampje'],
      practice: 'studievertraging-oefenen-lab', detail: 'studievertraging-devices-aanmaken', troubleshoot: 'studievertraging-foutzoeken-lab'
    },
    {
      nr: 2, id: 'basis', cat: 'Basis', title: 'Basisconfiguratie van een Cisco-switch', time: '30 min', diff: 'beginner',
      summary: 'Een lege switch een naam, wachtwoorden, SSH, een beheer-IP en een default gateway geven en alles veilig opslaan.',
      goals: ['Hostname & secret', 'SSH aanzetten', 'Write memory'],
      practice: 'studievertraging-oefenen-basis', detail: 'studievertraging-basisconfiguratie-switch', troubleshoot: 'studievertraging-foutzoeken-basis'
    },
    {
      nr: 3, id: 'vlan', cat: 'Switching', title: 'VLAN\u2019s: aparte groepen op \u00e9\u00e9n switch', time: '25 min', diff: 'beginner',
      summary: 'E\u00e9n switch opdelen in aparte klaslokalen (VLAN 10, 20, 99), poorten toewijzen en controleren met show vlan brief.',
      goals: ['VLAN aanmaken', 'Access-poort koppelen', 'show vlan brief'],
      practice: 'studievertraging-oefenen-vlan', detail: 'studievertraging-vlan', troubleshoot: 'studievertraging-foutzoeken-vlan'
    },
    {
      nr: 4, id: 'trunk', cat: 'Switching', title: 'Access- en trunkpoorten (802.1Q)', time: '30 min', diff: 'gemiddeld',
      summary: 'Meerdere VLAN\u2019s over \u00e9\u00e9n kabel tussen switches sturen met 802.1Q-labels, native VLAN en DTP uitzetten.',
      goals: ['Access vs. trunk', 'Native VLAN', 'nonegotiate'],
      practice: 'studievertraging-oefenen-access-trunking', detail: 'studievertraging-access-trunking', troubleshoot: 'studievertraging-foutzoeken-access-trunking'
    },
    {
      nr: 5, id: 'vtp', cat: 'Switching', title: 'VTP: VLAN-lijsten delen en de revisie-valkuil', time: '25 min', diff: 'gemiddeld',
      summary: 'VLAN\u2019s automatisch kopi\u00ebren met Server/Client/Transparent en voorkomen dat een hoog revisienummer je netwerk wist.',
      goals: ['Server vs. Client', 'Revisienummer', 'Veilig resetten'],
      practice: 'studievertraging-oefenen-vtp', detail: 'studievertraging-vtp', troubleshoot: 'studievertraging-foutzoeken-vtp'
    },
    {
      nr: 6, id: 'lldp', cat: 'Ontdekking', title: 'LLDP: open buren-ontdekking (802.1AB)', time: '20 min', diff: 'gemiddeld',
      summary: 'Zien welk apparaat aan welke poort hangt over alle merken heen met lldp run en show lldp neighbors.',
      goals: ['lldp run', 'Buurtabel lezen', 'Uitzetten op PC-poort'],
      practice: 'studievertraging-oefenen-lldp', detail: 'studievertraging-lldp', troubleshoot: 'studievertraging-foutzoeken-lldp'
    },
    {
      nr: 7, id: 'neighbour', cat: 'Ontdekking', title: 'Neighbour discovery: CDP & LLDP in de praktijk', time: '25 min', diff: 'gemiddeld',
      summary: 'Een onbekend netwerk in kaart brengen met CDP en LLDP en stap voor stap oplossen waarom een buur ontbreekt.',
      goals: ['CDP vs. LLDP', 'Local vs. Port ID', 'Buur-storing oplossen'],
      practice: 'studievertraging-oefenen-neighbour-discovery', detail: 'studievertraging-neighbour-discovery', troubleshoot: 'studievertraging-foutzoeken-neighbour-discovery'
    },
    {
      nr: 8, id: 'acl', cat: 'Beveiliging', title: 'ACL\u2019s: de uitsmijter met de gastenlijst', time: '40 min', diff: 'gevorderd',
      summary: 'Verkeer filteren van boven naar beneden met impliciete deny, wildcardmasks, standaard vs. uitgebreid en in/out.',
      goals: ['Wildcardmask', 'Impliciete deny', 'in vs. out'],
      practice: 'studievertraging-oefenen-beveiliging', detail: 'studievertraging-acl', troubleshoot: 'studievertraging-foutzoeken-acl'
    },
    {
      nr: 9, id: 'stp', cat: 'Switching', title: 'STP: lussen voorkomen en de root bridge kiezen', time: '30 min', diff: 'gemiddeld',
      summary: 'Begrijpen waarom een lus tussen switches een broadcast storm geeft en hoe Spanning Tree \u00e9\u00e9n kabel afsluit en een root bridge kiest.',
      goals: ['Root bridge kiezen', 'Poortrollen lezen', 'PortFast & BPDU Guard'],
      practice: 'studievertraging-oefenen-stp', detail: 'cisco-stp-rstp-concepten-en-verkiezing', troubleshoot: 'studievertraging-foutzoeken-stp'
    },
    {
      nr: 10, id: 'etherchannel', cat: 'Switching', title: 'EtherChannel: kabels bundelen', time: '25 min', diff: 'gemiddeld',
      summary: 'Meerdere kabels tussen twee switches samenvoegen tot \u00e9\u00e9n snelle verbinding met LACP en controleren met show etherchannel summary.',
      goals: ['LACP active/passive', 'Port-channel trunk', 'Samenvatting lezen'],
      practice: 'studievertraging-oefenen-etherchannel', detail: 'cisco-etherchannel-lacp-configuratie', troubleshoot: 'studievertraging-foutzoeken-etherchannel'
    },
    {
      nr: 11, id: 'inter-vlan', cat: 'Routing', title: 'Inter-VLAN routing: router-on-a-stick', time: '30 min', diff: 'gemiddeld',
      summary: 'VLAN\u2019s met elkaar laten praten via een router met subinterfaces, dot1q-encapsulatie en een gateway per VLAN.',
      goals: ['Subinterfaces', 'encapsulation dot1q', 'Gateway per VLAN'],
      practice: 'studievertraging-oefenen-inter-vlan', detail: 'cisco-inter-vlan-routing-vergelijking', troubleshoot: 'studievertraging-foutzoeken-inter-vlan'
    },
    {
      nr: 12, id: 'statische-routes', cat: 'Routing', title: 'Statische routes en de default route', time: '30 min', diff: 'gemiddeld',
      summary: 'Een router de weg wijzen met ip route, een standaardroute instellen en niet vergeten dat het antwoord ook een weg terug nodig heeft.',
      goals: ['ip route', 'Default route', 'Terugroute'],
      practice: 'studievertraging-oefenen-statische-routes', detail: 'cisco-statische-routes-default-route', troubleshoot: 'studievertraging-foutzoeken-statische-routes'
    },
    {
      nr: 13, id: 'dhcp', cat: 'Diensten', title: 'DHCP: automatisch een IP-adres krijgen', time: '30 min', diff: 'gemiddeld',
      summary: 'Een DHCP-pool op een router maken, adressen uitsluiten en met ip helper-address ook een server in een ander netwerk gebruiken.',
      goals: ['DORA', 'DHCP-pool', 'ip helper-address'],
      practice: 'studievertraging-oefenen-dhcp', detail: 'cisco-dhcpv4-dora-server-relay-client', troubleshoot: 'studievertraging-foutzoeken-dhcp'
    },
    {
      nr: 14, id: 'port-security', cat: 'Beveiliging', title: 'Port security: alleen bekende apparaten', time: '30 min', diff: 'gemiddeld',
      summary: 'Een switchpoort beperken tot bekende MAC-adressen, een indringer laten blokkeren en een err-disabled poort herstellen.',
      goals: ['Sticky MAC', 'Violation-modes', 'Err-disabled herstellen'],
      practice: 'studievertraging-oefenen-port-security', detail: 'cisco-port-security-dhcp-snooping-dai', troubleshoot: 'studievertraging-foutzoeken-port-security'
    },
    {
      nr: 15, id: "binair-ip", cat: "Rekenen", title: "Binair rekenen en IPv4-adressen lezen", time: "30-45 min", diff: "beginner",
      summary: "Leer met 8 lichtschakelaars (128-64-32-16-8-4-2-1) hoe octetten werken en hoe je IPv4-adressen van en naar binair omrekent in Packet Tracer.",
      goals: ["Het rijtje van 8 bits (128-64-32-16-8-4-2-1) gebr…","Een IPv4-adres en /24-subnetmasker lezen en inste…","Verklaren waarom octetten tussen 0 en 255 liggen…"],
      practice: "studievertraging-oefenen-binair-ip", detail: "cisco-ipv4-adressering-subnetting-vlsm"
    },
    {
      nr: 16, id: "subnetten-basis", cat: "Rekenen", title: "Subnetten basis (/24, /25 en /26)", time: "35 min", diff: "beginner",
      summary: "Leer in eenvoudige taal een /24-netwerk opdelen in /25 en /26, bereken netwerk-, broadcast- en hostadressen en test dit direct in Packet Tracer.",
      goals: ["Uitleggen wat subnetmasker, netwerkadres, broadca…","Voor /24, /25 en /26 het masker, de blokgrootte e…","Twee /25- en /26-subnetten configureren en met pi…"],
      practice: "studievertraging-oefenen-subnetten-basis", detail: "cisco-ipv4-adressering-subnetting-vlsm"
    },
    {
      nr: 17, id: "vlsm", cat: "Rekenen", title: "VLSM: subnetten op maat knippen voor een IP-plan", time: "30 min", diff: "gemiddeld",
      summary: "Leer hoe je met VLSM subnetten van verschillende grootte knipt uit één IP-blok, instelt in Packet Tracer en overlap voorkomt.",
      goals: ["Een VLSM IP-plan (/26, /27 en /30) van groot naar…","De berekende VLSM-subnetten met statische routes…","De IOS-foutmelding 'overlaps with' herkennen en o…"],
      practice: "studievertraging-oefenen-vlsm", detail: "cisco-ipv4-adressering-subnetting-vlsm"
    },
    {
      nr: 18, id: "packet-tracer-simulatie", cat: "Lab", title: "Packet Tracer Simulation Mode: PDU's en OSI-lagen", time: "20-30 min", diff: "beginner",
      summary: "Volg PDU's stap voor stap in Packet Tracer Simulation Mode, bekijk OSI-lagen per apparaat en vind fouten via de Event List.",
      goals: ["De Event List filteren op ICMP/ARP en een Simple…","Per apparaat (pc, switch, router) de actieve OSI-…","Via een rood kruisje in de Event List en PDU Info…"],
      practice: "studievertraging-oefenen-packet-tracer-simulatie", detail: "cisco-troubleshooting-osi-methode"
    },
    {
      nr: 19, id: "ping-traceroute", cat: "Lab", title: "Ping & Traceroute: fouten opsporen met !, . en U", time: "25 min", diff: "beginner",
      summary: "Leer met ping en tracert/traceroute stap voor stap netwerkfouten vinden en begrijp wat !, . en U op een Cisco-router betekenen.",
      goals: ["Het verschil tussen ping en tracert/traceroute ui…","De Cisco IOS-symbolen !, . en U lezen en snappen…","Met tracert, traceroute en een mini-fout-experime…"],
      practice: "studievertraging-oefenen-ping-traceroute", detail: "cisco-ping-traceroute-uitvoer-lezen"
    },
    {
      nr: 20, id: "arp-mac-tabel", cat: "Switching", title: "ARP en MAC-adrestabel: hoe een switch leert", time: "30-45 min", diff: "beginner",
      summary: "Leer hoe een switch MAC-adressen leert, wat ARP doet met arp -a en show ip arp, en hoe flooding overgaat in unicast.",
      goals: ["Uitleggen hoe een switch MAC-adressen leert van h…","De MAC-adrestabel bekijken en legen met show mac…","De ARP-tabel uitlezen op een pc (arp -a) en op ee…"],
      practice: "studievertraging-oefenen-arp-mac-tabel", detail: "cisco-mac-adrestabel"
    },
    {
      nr: 21, id: "native-vlan-dtp", cat: "Switching", title: "Native VLAN en DTP veilig instellen", time: "20-30 min", diff: "gemiddeld",
      summary: "Zet DTP uit met switchport nonegotiate, stel een eigen native VLAN in, herken CDP-mismatchmeldingen en voorkom VLAN hopping.",
      goals: ["DTP uitschakelen op trunks met switchport nonegot…","Een eigen leeg native VLAN instellen en CDP-misma…","VLAN hopping (switch spoofing en double tagging)…"],
      practice: "studievertraging-oefenen-native-vlan-dtp", detail: "cisco-vlans-8021q-en-dtp-matrix"
    },
    {
      nr: 22, id: "layer3-switch-svi", cat: "Routing", title: "Layer-3 switch: SVI, ip routing en routed ports", time: "30 min", diff: "gemiddeld",
      summary: "Routeer direct op een Catalyst 3560/3650 tussen VLAN's met SVI's en ip routing, en maak met no switchport een routed port naar een router.",
      goals: ["Uitleggen hoe een Layer-3 switch tussen VLAN's ro…","SVI's (interface vlan X) en ip routing configurer…","Met no switchport een routed port maken richting…"],
      practice: "studievertraging-oefenen-layer3-switch-svi", detail: "cisco-layer3-switch-ip-routing-svi"
    },
    {
      nr: 23, id: "rapid-pvst", cat: "Switching", title: "Rapid PVST+, PortFast en BPDU Guard", time: "30-45 min", diff: "gemiddeld",
      summary: "Leer waarom Rapid PVST+ sneller herstelt dan klassiek STP, hoe poortrollen werken en hoe je PortFast met BPDU Guard instelt.",
      goals: ["Rapid PVST+ inschakelen met spanning-tree mode ra…","Uitleggen waarom Rapid PVST+ veel sneller herstel…","PortFast en BPDU Guard instellen op access-poorte…"],
      practice: "studievertraging-oefenen-rapid-pvst", detail: "cisco-stp-rapid-pvst-configureren"
    },
    {
      nr: 24, id: "vlan-troubleshooting", cat: "Switching", title: "VLAN-troubleshooting: problemen opsporen", time: "35 min", diff: "gemiddeld",
      summary: "Spoor als een detective VLAN-fouten op: verkeerd VLAN, inactieve poort en geblokkeerde trunk met show-commando's.",
      goals: ["Een poort in het verkeerde VLAN opsporen met show…","Een inactieve poort door een ontbrekend VLAN herk…","Een trunk met allowed vlan controleren met show i…"],
      practice: "studievertraging-oefenen-vlan-troubleshooting", detail: "cisco-diagnose-geen-verbinding-tussen-vlans"
    },
    {
      nr: 25, id: "ospf-single-area", cat: "Routing", title: "OSPF single-area: routers zelf de weg laten vinden", time: "30-45 min", diff: "gemiddeld",
      summary: "Stel OSPFv2 in area 0 in met router-id en passive-interface en controleer buren en geleerde routes in Packet Tracer.",
      goals: ["OSPFv2 single-area instellen met router ospf 1, r…","Buren en geleerde O-routes controleren met show i…","LAN-poorten op passive-interface zetten en de top…"],
      practice: "studievertraging-oefenen-ospf-single-area", detail: "cisco-single-area-ospfv2-configuratie"
    },
    {
      nr: 26, id: "ospf-dr-bdr", cat: "Routing", title: "OSPF: DR/BDR, timers & neighbor states", time: "25-35 min", diff: "gemiddeld",
      summary: "Oefen met OSPF Hello/Dead-timers, neighbor states, DR/BDR-verkiezing met ip ospf priority en waarom buren soms niet op Full komen.",
      goals: ["Uitleggen hoe Hello/Dead-timers, neighbor states…","De DR/BDR-verkiezing sturen met ip ospf priority…","Herkennen en oplossen waarom OSPF-buren soms niet…"],
      practice: "studievertraging-oefenen-ospf-dr-bdr", detail: "cisco-ospf-dr-bdr-verkiezing"
    },
    {
      nr: 27, id: "eigrp-basis", cat: "Routing", title: "EIGRP basis: buren maken en routes leren", time: "30 min", diff: "gemiddeld",
      summary: "Leer hoe routers met EIGRP 100 buren worden, routes delen met wildcard-maskers en onnodige Hello-berichten stoppen met passive-interface.",
      goals: ["EIGRP 100 instellen met no auto-summary en networ…","Buren, topology-tabel en EIGRP-routes controleren…","Onnodige Hello-berichten richting pc's stoppen me…"],
      practice: "studievertraging-oefenen-eigrp-basis", detail: "cisco-eigrp-configuratie-troubleshooting"
    },
    {
      nr: 28, id: "rip-v2", cat: "Routing", title: "RIPv2: automatisch routes delen met sprongen", time: "30 min", diff: "gemiddeld",
      summary: "Leer hoe RIPv2 automatisch routes deelt met version 2, network, no auto-summary, hop count max 15 en show ip protocols in Packet Tracer.",
      goals: ["Uitleggen hoe RIPv2 routes doorvertelt en waarom…","RIPv2 instellen met router rip, version 2, no aut…","De code R, hop count en show ip protocols uitleze…"],
      practice: "studievertraging-oefenen-rip-v2", detail: "cisco-ripv2-basis"
    },
    {
      nr: 29, id: "hsrp", cat: "Routing", title: "HSRP: twee routers delen één gateway", time: "30-45 min", diff: "gemiddeld",
      summary: "Leer hoe HSRP twee routers één virtueel gateway-IP laat delen met standby ip, priority, preempt en show standby brief.",
      goals: ["Uitleggen hoe HSRP werkt met een virtueel IP, Act…","Twee routers in Packet Tracer configureren met st…","Failover en herstel testen en de rollen controler…"],
      practice: "studievertraging-oefenen-hsrp", detail: "cisco-hsrp-configuratie-verificatie"
    },
    {
      nr: 30, id: "floating-static-route", cat: "Routing", title: "Floating static route en backup-route", time: "30-45 min", diff: "gemiddeld",
      summary: "Stel een reserve-route in met administratieve afstand (ip route ... 5) en test failover en failback in Packet Tracer.",
      goals: ["Uitleggen hoe een floating static route en admini…","Een hoofdroute (AD 1) en backup-route (ip route .…","Failover en failback testen met shutdown, show ip…"],
      practice: "studievertraging-oefenen-floating-static-route", detail: "cisco-floating-static-route"
    },
    {
      nr: 31, id: "gre-tunnel", cat: "Routing", title: "GRE-tunnel tussen twee routers", time: "25 min", diff: "gemiddeld",
      summary: "Bouw in Packet Tracer een GRE-tunnel tussen twee routers, controleer de tunnelstatus en routeer privé-netwerken over een openbare verbinding.",
      goals: ["Uitleggen hoe een GRE-tunnel werkt als privé-tunn…","Interface tunnel 0 instellen met tunnel source en…","Verkeer tussen twee LAN's over de tunnel routeren…"],
      practice: "studievertraging-oefenen-gre-tunnel", detail: "cisco-gre-tunnel-basis"
    },
    {
      nr: 32, id: "nat-pat", cat: "Diensten", title: "NAT en PAT (overload)", time: "45 min", diff: "gemiddeld",
      summary: "Leer met een receptioniste-vergelijking hoe statische NAT, dynamische NAT en PAT werken en hoe je dit instelt in Packet Tracer.",
      goals: ["Verschil uitleggen tussen statische NAT, dynamisc…","Statische NAT, dynamische NAT en PAT met inside/o…","Vertalingen en storingen controleren met show ip…"],
      practice: "studievertraging-oefenen-nat-pat", detail: "cisco-nat-ipv4-static-dynamic-pat"
    },
    {
      nr: 33, id: "ntp", cat: "Diensten", title: "NTP: alle netwerkklokken gelijk zetten", time: "20 min", diff: "beginner",
      summary: "Leer hoe je met clock set, ntp master en ntp server alle netwerkklokken gelijk zet en waarom dit onmisbaar is voor logs.",
      goals: ["Uitleggen wat NTP doet en waarom gelijke tijd bel…","De tijd instellen met clock set en controleren me…","Een NTP-master en NTP-client configureren en veri…"],
      practice: "studievertraging-oefenen-ntp", detail: "cisco-logging-klok-ntp"
    },
    {
      nr: 34, id: "syslog", cat: "Diensten", title: "Syslog en logging", time: "30 min", diff: "beginner",
      summary: "Verzamel router- en switchmeldingen centraal met Syslog, severity-levels 0–7, logging host, logging trap en tijdstempels.",
      goals: ["Uitleggen waarom een centrale Syslog-server via U…","Severity-levels 0 t/m 7 herkennen en instellen me…","Tijdstempels en logging host configureren in Pack…"],
      practice: "studievertraging-oefenen-syslog", detail: "cisco-syslog-severity-logging-host"
    },
    {
      nr: 35, id: "snmp", cat: "Diensten", title: "SNMP: apparaten uitlezen en bewaken", time: "30-45 min", diff: "beginner",
      summary: "Leer de basis van SNMP met community strings (RO/RW), traps via snmp-server host en waarom SNMPv3 veiliger is dan v1 en v2c.",
      goals: ["SNMP-basis (NMS, agent, Get, Trap) en verschil tu…","SNMPv2c en traps instellen met snmp-server commun…","Uitleggen waarom SNMPv3 (authPriv) veiliger is da…"],
      practice: "studievertraging-oefenen-snmp", detail: "cisco-snmp-v2c-v3-basis-waarschuwingen"
    },
    {
      nr: 36, id: "dns-router", cat: "Diensten", title: "DNS in een klein netwerk: namen naar IP-adressen", time: "30-45 min", diff: "beginner",
      summary: "Leer hoe DNS als telefoonboek werkt in Packet Tracer met A-records, nslookup, ip name-server, ip domain-lookup en ip host.",
      goals: ["Een DNS-server met A-records instellen in Packet…","Een Cisco-router koppelen aan DNS met ip domain-l…","Lokale namen instellen met ip host en DNS-fouten…"],
      practice: "studievertraging-oefenen-dns-router", detail: "cisco-ip-dns-server-router-forwarder"
    },
    {
      nr: 37, id: "tftp-backup", cat: "Beheer", title: "TFTP & configuratie back-uppen en herstellen", time: "30 min", diff: "beginner",
      summary: "Leer configuraties opslaan in NVRAM, back-uppen naar een TFTP-server, wissen met erase/reload en weer herstellen in Packet Tracer.",
      goals: ["Configuratie opslaan in NVRAM (copy running-confi…","Een reservekopie maken op een TFTP-server met cop…","Een router leegmaken (erase startup-config + relo…"],
      practice: "studievertraging-oefenen-tftp-backup", detail: "cisco-configuratie-opslaan-back-uppen"
    },
    {
      nr: 38, id: "wachtwoorden-banner", cat: "Beheer", title: "Wachtwoorden en banner: sloten en waarschuwingsborden", time: "25 min", diff: "beginner",
      summary: "Leer hoe je Cisco-apparaten op slot zet met enable secret, console/VTY-wachtwoorden, exec-timeout, versleuteling en een banner motd.",
      goals: ["Verschil tussen enable secret en enable password…","Console- en VTY-lijnen beveiligen met password, l…","Een banner motd instellen met een goed scheidings…"],
      practice: "studievertraging-oefenen-wachtwoorden-banner", detail: "cisco-enable-secret-type7-wachtwoorden"
    },
    {
      nr: 39, id: "aaa-lokaal", cat: "Beheer", title: "Lokale gebruikers en SSH-login (AAA)", time: "30 min", diff: "gemiddeld",
      summary: "Maak persoonlijke accounts aan met username secret en login local, en zet versleuteld beheer via SSH versie 2 aan.",
      goals: ["Persoonlijke lokale gebruikers aanmaken met usern…","Domeinnaam, RSA-sleutel (1024+ bits) en SSH versi…","Telnet blokkeren met transport input ssh, inlogge…"],
      practice: "studievertraging-oefenen-aaa-lokaal", detail: "cisco-ssh-inschakelen-stap-voor-stap"
    },
    {
      nr: 40, id: "password-recovery", cat: "Beheer", title: "Password Recovery (ROMMON & 0x2142)", time: "25 min", diff: "gemiddeld",
      summary: "Leer hoe je een vergeten routerwachtwoord herstelt met ROMMON en config-register 0x2142, en wat Packet Tracer wel en niet ondersteunt.",
      goals: ["Uitleggen wat ROMMON en config-register 0x2142/0x…","In Packet Tracer een vergeten routerwachtwoord he…","Het verschil tussen router- en switch-herstel ken…"],
      practice: "studievertraging-oefenen-password-recovery", detail: "cisco-wachtwoordherstel-rommon-concept"
    },
    {
      nr: 41, id: "ios-bestanden", cat: "Beheer", title: "IOS-bestanden: geheugen, flash en config-register", time: "30-45 min", diff: "beginner",
      summary: "Leer het verschil tussen RAM, NVRAM, flash en ROM, oefen met dir, show flash:, show version, copy en delete flash:vlan.dat, en test het config-register.",
      goals: ["Het verschil uitleggen tussen RAM, NVRAM, flash e…","Bestanden bekijken, opslaan en back-uppen met sho…","Switch-VLAN's wissen met delete flash:vlan.dat en…"],
      practice: "studievertraging-oefenen-ios-bestanden", detail: "cisco-bestandssystemen-verify-md5"
    },
    {
      nr: 42, id: "ipv6-basis", cat: "IPv6", title: "IPv6-basis: adressen lezen en instellen", time: "30 min", diff: "beginner",
      summary: "Leer IPv6-adressen lezen en afkorten met ::, stel Global Unicast, Link-Local (fe80) en ipv6 unicast-routing in en test met ping.",
      goals: ["IPv6-adressen lezen en afkorten met voorloopnulle…","Verschil uitleggen tussen Global Unicast (2001:db…","Router configureren met ipv6 unicast-routing en i…"],
      practice: "studievertraging-oefenen-ipv6-basis", detail: "cisco-ipv6-basis-unicast-routing-adressen"
    },
    {
      nr: 43, id: "ipv6-slaac", cat: "IPv6", title: "IPv6 SLAAC en EUI-64: zelf adressen maken", time: "30-45 min", diff: "gemiddeld",
      summary: "Leer hoe pc's en routers via Router Advertisements, SLAAC en EUI-64 zelf een uniek IPv6-adres maken zonder DHCP-server.",
      goals: ["Uitleggen hoe SLAAC werkt met Router Advertisemen…","Een Cisco-router met ipv6 unicast-routing en /64-…","Een IPv6-adres met EUI-64 en ipv6 address autocon…"],
      practice: "studievertraging-oefenen-ipv6-slaac", detail: "cisco-ipv6-adressering-slaac-subnetting"
    },
    {
      nr: 44, id: "ipv6-statische-routes", cat: "IPv6", title: "IPv6 statische routes en default route", time: "30-45 min", diff: "gemiddeld",
      summary: "Leer statische IPv6-routes en de default route ::/0 met link-local next-hop instellen en testen in Packet Tracer.",
      goals: ["IPv6-routing aanzetten en statische routes met li…","De IPv6 default route (::/0) configureren en test…","Statische IPv6-routes controleren en fouten opspo…"],
      practice: "studievertraging-oefenen-ipv6-statische-routes", detail: "cisco-statische-routing-ipv4-ipv6"
    },
    {
      nr: 45, id: "acl-uitgebreid", cat: "Beveiliging", title: "Uitgebreide ACL's (Extended)", time: "25 min", diff: "gemiddeld",
      summary: "Filter verkeer op protocol, bron, bestemming, poortnummer (80/22) en established met uitgebreide Cisco ACL's in Packet Tracer.",
      goals: ["Uitleggen hoe een uitgebreide ACL filtert op prot…","Een benoemde extended ACL met eq 80, eq 22 en est…","Met show access-lists match-tellers aflezen en ee…"],
      practice: "studievertraging-oefenen-acl-uitgebreid", detail: "cisco-acl-extended-regels-en-volgorde"
    },
    {
      nr: 46, id: "acl-vty", cat: "Beveiliging", title: "ACL op VTY: SSH-toegang beperken met access-class", time: "25 min", diff: "gemiddeld",
      summary: "Beperk SSH-beheer op VTY-lijnen met een standaard ACL en access-class, en test met een toegestane en geweigerde pc.",
      goals: ["Verschil tussen ip access-group en access-class u…","Standaard ACL maken met ip access-list standard e…","SSH-toegang in Packet Tracer testen met een toege…"],
      practice: "studievertraging-oefenen-acl-vty", detail: "cisco-acl-vty-access-class"
    },
    {
      nr: 47, id: "dhcp-snooping", cat: "Beveiliging", title: "DHCP Snooping: nep-DHCP-servers blokkeren", time: "30 min", diff: "gemiddeld",
      summary: "Leer in eenvoudige taal hoe DHCP Snooping een rogue DHCP-server blokkeert met trusted poorten en de binding-tabel.",
      goals: ["DHCP Snooping aanzetten met ip dhcp snooping en i…","Trusted en untrusted poorten instellen om een rog…","De snooping binding table uitlezen met show ip dh…"],
      practice: "studievertraging-oefenen-dhcp-snooping", detail: "cisco-dhcp-snooping-configureren"
    },
    {
      nr: 48, id: "storm-control-bpdu-guard", cat: "Beveiliging", title: "Storm-control, BPDU Guard en poortbeveiliging", time: "25–35 min", diff: "gemiddeld",
      summary: "Beveilig gebruikerspoorten met PortFast, BPDU Guard, switchport nonegotiate, storm-control en een blackhole-VLAN voor ongebruikte poorten.",
      goals: ["Gebruikerspoorten beveiligen met PortFast, BPDU G…","Ongebruikte switchpoorten afsluiten met shutdown…","Een err-disabled poort na een BPDU Guard-melding…"],
      practice: "studievertraging-oefenen-storm-control-bpdu-guard", detail: "cisco-loopbescherming-stp-storm-control"
    },
    {
      nr: 49, id: "switch-hardening", cat: "Beveiliging", title: "Switch hardenen: je switch op slot zetten", time: "30 min", diff: "gemiddeld",
      summary: "Leer een Cisco-switch hardenen: lege poorten uit, apart management-VLAN, SSH in plaats van Telnet, HTTP uit en een banner.",
      goals: ["Ongebruikte poorten in een parkeer-VLAN uitzetten…","SSHv2 configureren op de switch en onveilig Telne…","De HTTP-webserver uitschakelen en een zakelijke w…"],
      practice: "studievertraging-oefenen-switch-hardening", detail: "cisco-netwerkbeveiliging-basis-hardening"
    },
    {
      nr: 50, id: "wlan-basis", cat: "Draadloos", title: "WLAN basis: SSID, WPA2-PSK en kanalen 1/6/11", time: "30 min", diff: "beginner",
      summary: "Leer in eenvoudige taal een WLAN bouwen in Packet Tracer met Access Point-PT, SSID, WPA2-PSK, kanalen 1/6/11, laptop en DHCP.",
      goals: ["Access Point-PT instellen met SSID, WPA2-PSK en n…","Een laptop met WPC300N draadloos verbinden en aut…","Een WPA2-wachtwoordfout en APIPA-adres (169.254.x…"],
      practice: "studievertraging-oefenen-wlan-basis", detail: "cisco-wlan-wlc-capwap-en-beveiliging"
    }
  ];
  var SV_TROUBLESHOOT = [
    {
      nr: 1, key: "lab", title: "Fout zoeken: Lab, kabels en ping", time: "30-45 min", diff: "beginner",
      summary: "Repareer 5 kapotte Packet Tracer-netwerken met een vaste 4-stappen-aanpak en echte show-commando's.",
      goals: ["De vaste 4-stappen-aanpak voor foutzoeken toepassen","Met show ip interface brief en show interfaces st…","Veelvoorkomende lab-storingen (shutdown, verkeerd…"],
      slug: "studievertraging-foutzoeken-lab", detail: "cisco-diagnose-ping-werkt-niet"
    },
    {
      nr: 2, key: "basis", title: "Fout zoeken: Basisconfiguratie switch (5 cases)", time: "30 min", diff: "beginner",
      summary: "Repareer 5 kapotte switch-situaties met een vaste 4-stappen-aanpak: SVI, default gateway, SSH, console-login en opslaan.",
      goals: ["De 4-stappen-aanpak voor fout zoeken toepassen (k…","Een uitgeschakelde beheer-SVI (administratively d…","SSH-, console- en opslagfouten (transport input s…"],
      slug: "studievertraging-foutzoeken-basis", detail: "cisco-ios-switch-basis"
    },
    {
      nr: 3, key: "vlan", title: "Fout zoeken: 5 kapotte VLAN-netwerken repareren", time: "20 min", diff: "beginner",
      summary: "Los 5 herkenbare VLAN-storingen op met een vaste 4-stappen-aanpak en leer fouten herkennen met show vlan brief en show interfaces status.",
      goals: ["De 4-stappen-aanpak voor fout zoeken toepassen op…","Verkeerde VLAN-toewijzing, verwijderde VLAN's (in…","Uitgeschakelde switchpoorten en SVI's (administra…"],
      slug: "studievertraging-foutzoeken-vlan", detail: "cisco-vlan-aanmaken-toewijzen"
    },
    {
      nr: 4, key: "access-trunking", title: "Fout zoeken: Access en Trunk (5 kapotte netwerken)", time: "25-35 min", diff: "gemiddeld",
      summary: "Oefen met het opsporen en repareren van 5 veelvoorkomende storingen bij access-poorten, 802.1Q-trunks, native VLAN's en DTP in Packet Tracer.",
      goals: ["De 4-stappen-aanpak voor foutzoeken toepassen","Allowed VLAN- en native VLAN-fouten opsporen met…","Verkeerde poortmodi en DTP-problemen herkennen en…"],
      slug: "studievertraging-foutzoeken-access-trunking", detail: "cisco-trunk-8021q-native-vlan"
    },
    {
      nr: 5, key: "vtp", title: "Fout zoeken bij VTP: 5 kapotte netwerken repareren", time: "30-45 min", diff: "gemiddeld",
      summary: "Oefen in gewone taal met 5 kapotte VTP-netwerken en los fouten op in domeinnamen, trunks, VTP-modi en revisienummers.",
      goals: ["De 4-stappen-aanpak toepassen bij VTP-storingen","Fouten in VTP-domeinnaam, trunks en VTP-modi herk…","De revisienummer-valkuil herkennen en veilig hers…"],
      slug: "studievertraging-foutzoeken-vtp", detail: "cisco-vtp-vlan-trunking-protocol"
    },
    {
      nr: 6, key: "lldp", title: "Fout zoeken bij LLDP: 5 kapotte netwerken repareren", time: "25 min", diff: "gemiddeld",
      summary: "Oefen LLDP-storingen oplossen met een vaste 4-stappen-aanpak en 5 herkenbare kapotte situaties op Cisco-switches.",
      goals: ["De vaste 4-stappen-aanpak toepassen bij LLDP-stor…","Globaal uitgeschakeld LLDP, down-poorten en Tx/Rx…","CDP en LLDP uit elkaar houden en LLDP veilig uitz…"],
      slug: "studievertraging-foutzoeken-lldp", detail: "cisco-cdp-lldp"
    },
    {
      nr: 7, key: "neighbour-discovery", title: "Fout zoeken: Neighbour discovery (CDP en LLDP)", time: "25 min", diff: "gemiddeld",
      summary: "Repareer 5 kapotte netwerken waarin buren ontbreken bij CDP en LLDP met een vaste 4-stappen-aanpak in eenvoudige taal.",
      goals: ["De vaste 4-stappen-aanpak toepassen om ontbrekend…","CDP-fouten herkennen en repareren wanneer CDP glo…","LLDP-fouten bij niet-Cisco switches oplossen met…"],
      slug: "studievertraging-foutzoeken-neighbour-discovery", detail: "cisco-cdp-lldp"
    },
    {
      nr: 8, key: "acl", title: "Fout zoeken bij ACL: 5 kapotte netwerken repareren", time: "30-45 min", diff: "gemiddeld",
      summary: "Repareer 5 kapotte Cisco ACL-netwerken met een vaste 4-stappen-aanpak in eenvoudige taal.",
      goals: ["Kapotte ACL's systematisch opsporen met de 4-stap…","Met show access-lists en show ip interface fouten…","Fouten in regelvolgorde en wildcardmaskers veilig…"],
      slug: "studievertraging-foutzoeken-acl", detail: "cisco-acl-troubleshooting"
    },
    {
      nr: 9, key: "stp", title: "Fout zoeken bij STP: 5 kapotte netwerken repareren", time: "20-30 min", diff: "gemiddeld",
      summary: "Repareer 5 kapotte STP-netwerken in simpele taal met een 4-stappen-aanpak, show-commando's, voorbeelduitvoer en directe Cisco IOS-fixes.",
      goals: ["De 4-stappen-aanpak toepassen om STP-storingen me…","Een gestolen root bridge, ontbrekende PortFast en…","Trage PVST+ (ieee) omzetten naar Rapid-PVST+ (rst…"],
      slug: "studievertraging-foutzoeken-stp", detail: "cisco-stp-troubleshooting-topology-changes"
    },
    {
      nr: 10, key: "etherchannel", title: "Fout zoeken: EtherChannel", time: "30 min", diff: "gemiddeld",
      summary: "Repareer 5 kapotte EtherChannel-netwerken met een vaste 4-stappen-aanpak, echte show-uitvoer en simpele uitleg.",
      goals: ["De vaste 4-stappen-aanpak toepassen bij EtherChan…","Vlaggen SU, SD, P, I en s in show etherchannel su…","Fouten met modi, protocollen, snelheid en trunks…"],
      slug: "studievertraging-foutzoeken-etherchannel", detail: "cisco-etherchannel-troubleshooting-mismatch"
    },
    {
      nr: 11, key: "inter-vlan", title: "Fout zoeken: Inter-VLAN routing (router-on-a-stick)", time: "20-30 min", diff: "gemiddeld",
      summary: "Spoor 5 veelgemaakte router-on-a-stick-fouten op en los ze op met een vaste 4-stappen-aanpak en show-commando's.",
      goals: ["De vaste 4-stappen-aanpak toepassen bij storingen…","Een uitgeschakelde routerpoort en ontbrekende tru…","Een verkeerde dot1q-encapsulation, trunk allowed…"],
      slug: "studievertraging-foutzoeken-inter-vlan", detail: "cisco-inter-vlan-routing-troubleshooting"
    },
    {
      nr: 12, key: "statische-routes", title: "Fout zoeken: Statische routes (5 kapotte netwerken)", time: "30-45 min", diff: "gemiddeld",
      summary: "Repareer 5 kapotte netwerken met statische en default routes via een vaste 4-stappen-aanpak in Cisco Packet Tracer.",
      goals: ["De vaste 4-stappen-aanpak toepassen bij het opspo…","Ontbrekende terugroutes, foute next-hops, uitstaa…","Statische en default routes netjes corrigeren met…"],
      slug: "studievertraging-foutzoeken-statische-routes", detail: "cisco-troubleshooting-statische-en-default-routes"
    },
    {
      nr: 13, key: "dhcp", title: "Fout zoeken bij DHCP: 5 kapotte netwerken repareren", time: "25 min", diff: "gemiddeld",
      summary: "Oefen in eenvoudige taal met 5 veelvoorkomende DHCP-storingen op Cisco-routers: van APIPA-adressen en IP-conflicten tot een kapotte relay.",
      goals: ["DHCP-storingen aanpakken met de 4-stappenmethode…","Een verkeerd pool-netwerk, foute default-router e…","Relay-storingen (verkeerde ip helper-address inte…"],
      slug: "studievertraging-foutzoeken-dhcp", detail: "cisco-dhcpv4-dora-server-relay-client"
    },
    {
      nr: 14, key: "port-security", title: "Fout zoeken bij Port security: 5 kapotte netwerken", time: "25-35 min", diff: "gemiddeld",
      summary: "Oefen het opsporen en repareren van 5 port security-storingen op een Cisco-switch met een vaste 4-stappen-aanpak in eenvoudige taal.",
      goals: ["Met show-commando's een err-disabled poort herken…","Storingen oplossen bij dynamic auto-poorten, oude…","Controleren of maximum MAC-adressen en de hoofdsc…"],
      slug: "studievertraging-foutzoeken-port-security", detail: "cisco-port-security-basis-configuratie"
    }
  ];
  var svView = 'pad';
  var svFilter = 'Alles';
  var svDone = {};

  function svCountDone() {
    var n = 0;
    SV_PATH.forEach(function (s) { if (svDone[s.id]) n++; });
    return n;
  }

  function svNextStepId() {
    for (var i = 0; i < SV_PATH.length; i++) {
      if (!svDone[SV_PATH[i].id]) return SV_PATH[i].id;
    }
    return '';
  }

  function renderSvVisualPath() {
    var doneCount = svCountDone();
    var nextId = svNextStepId();
    var cats = ['Alles', 'Lab', 'Basis', 'Rekenen', 'Switching', 'Routing', 'Diensten', 'Beheer', 'IPv6', 'Ontdekking', 'Beveiliging', 'Draadloos'];
    var h = '<section class="sv-roadmap" aria-label="Visueel studiepad en losse oefeningen">';
    h += '<div class="sv-head"><div><h2 class="sv-title">Studievertraging-uur: eenvoudige taal studiepad &amp; losse oefeningen</h2>' +
      '<p class="sv-sub">Volg alle ' + SV_PATH.length + ' onderwerpen stap voor stap in zo simpel mogelijke taal, of kies direct een losse oefening of fout-zoeken opdracht (los van de theorie-artikelen).</p></div>' +
      '<a class="btn sv-plan-link" href="#/a/studievertraging-studieplan">Volledig studieplan</a></div>';

    h += '<div class="sv-tabs" role="tablist" aria-label="Weergave kiezen">' +
      '<button type="button" role="tab" class="sv-tab' + (svView === 'pad' ? ' is-active' : '') + '" data-act="sv-view" data-view="pad" aria-selected="' + (svView === 'pad' ? 'true' : 'false') + '">Visueel studiepad <span class="sv-pill-cnt">' + SV_PATH.length + '</span></button>' +
      '<button type="button" role="tab" class="sv-tab' + (svView === 'oefeningen' ? ' is-active' : '') + '" data-act="sv-view" data-view="oefeningen" aria-selected="' + (svView === 'oefeningen' ? 'true' : 'false') + '">Losse oefeningen <span class="sv-pill-cnt">' + SV_PATH.length + '</span></button>' +
      '<button type="button" role="tab" class="sv-tab' + (svView === 'foutzoeken' ? ' is-active' : '') + '" data-act="sv-view" data-view="foutzoeken" aria-selected="' + (svView === 'foutzoeken' ? 'true' : 'false') + '">Fout zoeken (kapotte netwerken) <span class="sv-pill-cnt">' + SV_TROUBLESHOOT.length + '</span></button>' +
      '</div>';

    if (svView === 'foutzoeken') {
      h += '<p class="sv-sub sv-sub-gap">Losse troubleshooting-oefeningen zonder eerst theorie te lezen: repareer per onderwerp 5 kapotte Packet Tracer-netwerken met een vaste 4-stappen-aanpak.</p>';
      h += '<ul class="sv-grid">';
      SV_TROUBLESHOOT.forEach(function (t) {
        h += '<li class="sv-card">';
        h += '<div class="sv-meta"><span class="sv-cat">Fout zoeken</span>' + dBadge(t.diff) + '<span class="sv-time">' + esc(t.time) + '</span></div>';
        h += '<h3 class="sv-card-title"><a href="#/a/' + esc(encodeURIComponent(t.slug)) + '">' + t.nr + '. ' + esc(t.title) + '</a></h3>';
        h += '<p class="sv-card-desc">' + esc(t.summary) + '</p>';
        h += '<ul class="sv-goals">' + t.goals.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>';
        h += '<div class="sv-actions">' +
          '<a class="btn btn-primary" href="#/a/' + esc(encodeURIComponent(t.slug)) + '">Start fout zoeken →</a>' +
          '<a class="btn" href="#/a/' + esc(encodeURIComponent(t.detail)) + '">Achtergrond</a>' +
          '</div></li>';
      });
      h += '</ul></section>';
      return h;
    }

    if (svView === 'pad') {
      h += '<div class="sv-progress-wrap"><div class="sv-progress-meta"><span><strong>' + doneCount + ' van ' + SV_PATH.length + '</strong> onderwerpen afgevinkt</span>' +
        (doneCount ? '<button type="button" class="linkbtn small" data-act="sv-reset">Vinkjes wissen</button>' : '<span class="muted small">Klik per stap op “Afvinken” zodra je het snapt</span>') +
        '</div><div class="sv-pips" role="list" aria-label="Voortgang per onderwerp">' +
        SV_PATH.map(function (s) {
          var cls = 'sv-pip' + (svDone[s.id] ? ' is-done' : (s.id === nextId ? ' is-next' : ''));
          return '<button type="button" class="' + cls + '" data-act="sv-toggle" data-step="' + esc(s.id) + '" title="Stap ' + s.nr + ': ' + esc(s.title) + '" aria-label="Stap ' + s.nr + ' ' + esc(s.title) + (svDone[s.id] ? ' (afgevinkt)' : '') + '"><span>' + s.nr + '</span></button>';
        }).join('') + '</div></div>';
    }

    h += '<div class="sv-filters" role="group" aria-label="Filter op onderwerpcategorie">' + cats.map(function (cat) {
      var cnt = cat === 'Alles' ? SV_PATH.length : SV_PATH.filter(function (s) { return s.cat === cat; }).length;
      if (cnt === 0) return '';
      var active = svFilter === cat;
      return '<button type="button" class="sv-pill' + (active ? ' is-active' : '') + '" data-act="sv-filter" data-cat="' + esc(cat) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + esc(cat) + ' <span class="sv-pill-cnt">' + cnt + '</span></button>';
    }).join('') + '</div>';

    var visible = svFilter === 'Alles' ? SV_PATH : SV_PATH.filter(function (s) { return s.cat === svFilter; });

    if (svView === 'oefeningen') {
      h += '<p class="sv-sub sv-sub-gap">Alle ' + SV_PATH.length + ' losse eenvoudige taal oefengidsen op een rij — direct starten in Packet Tracer, helemaal los van de theorie-artikelen.</p>';
      h += '<ul class="sv-grid">';
      visible.forEach(function (s) {
        var isDone = !!svDone[s.id];
        h += '<li class="sv-card">';
        h += '<div class="sv-meta"><span class="sv-cat">' + esc(s.cat) + '</span>' + dBadge(s.diff) + '<span class="sv-time">' + esc(s.time) + '</span></div>';
        h += '<h3 class="sv-card-title"><a href="#/a/' + esc(encodeURIComponent(s.practice)) + '">' + s.nr + '. ' + esc(s.title) + '</a></h3>';
        h += '<p class="sv-card-desc">' + esc(s.summary) + '</p>';
        h += '<div class="sv-actions">' +
          '<a class="btn btn-primary" href="#/q/' + esc(encodeURIComponent(s.practice)) + '">Start oefening →</a>' +
          (s.troubleshoot ? '<a class="btn" href="#/a/' + esc(encodeURIComponent(s.troubleshoot)) + '">Fout zoeken</a>' : '') +
          '<button type="button" class="btn sv-check' + (isDone ? ' is-done' : '') + '" data-act="sv-toggle" data-step="' + esc(s.id) + '">' + (isDone ? '✓ Klaar' : 'Afvinken') + '</button>' +
          '</div></li>';
      });
      h += '</ul></section>';
      return h;
    }

    h += '<ol class="sv-steps">';
    visible.forEach(function (s) {
      var isDone = !!svDone[s.id];
      var isNext = !isDone && s.id === nextId;
      var cls = 'sv-step' + (isDone ? ' is-done' : '') + (isNext ? ' is-next' : '');
      h += '<li class="' + cls + '">';
      h += '<div class="sv-rail"><button type="button" class="sv-node" data-act="sv-toggle" data-step="' + esc(s.id) + '" aria-label="' + (isDone ? 'Afgevinkt: ' : 'Afvinken: ') + esc(s.title) + '">' + (isDone ? '✓' : s.nr) + '</button></div>';
      h += '<div class="sv-card">';
      h += '<div class="sv-meta"><span class="sv-cat">' + esc(s.cat) + '</span>' + dBadge(s.diff) + '<span class="sv-time">' + esc(s.time) + '</span>' + (isNext ? '<span class="sv-next-tag">Volgende stap</span>' : '') + '</div>';
      h += '<h3 class="sv-card-title"><a href="#/a/' + esc(encodeURIComponent(s.practice)) + '">' + s.nr + '. ' + esc(s.title) + '</a></h3>';
      h += '<p class="sv-card-desc">' + esc(s.summary) + '</p>';
      h += '<ul class="sv-goals">' + s.goals.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>';
      h += '<div class="sv-actions">' +
        '<a class="btn btn-primary" href="#/q/' + esc(encodeURIComponent(s.practice)) + '">Start oefening →</a>' +
        (s.troubleshoot ? '<a class="btn" href="#/a/' + esc(encodeURIComponent(s.troubleshoot)) + '">Fout zoeken (5 cases)</a>' : '') +
        '<a class="btn" href="#/a/' + esc(encodeURIComponent(s.detail)) + '">Uitgebreide uitleg</a>' +
        '<button type="button" class="btn sv-check' + (isDone ? ' is-done' : '') + '" data-act="sv-toggle" data-step="' + esc(s.id) + '">' + (isDone ? '✓ Afgevinkt' : 'Afvinken') + '</button>' +
        '</div>';
      h += '</div></li>';
    });
    h += '</ol></section>';
    return h;
  }

  function renderSvArticleNav(slug) {
    var idx = -1, mode = 'practice';
    for (var i = 0; i < SV_PATH.length; i++) {
      if (SV_PATH[i].practice === slug) { idx = i; mode = 'practice'; break; }
      if (SV_PATH[i].detail === slug) { idx = i; mode = 'detail'; break; }
      if (SV_PATH[i].troubleshoot === slug) { idx = i; mode = 'troubleshoot'; break; }
    }
    if (idx < 0) return '';
    var cur = SV_PATH[idx];
    var prev = idx > 0 ? SV_PATH[idx - 1] : null;
    var next = idx < SV_PATH.length - 1 ? SV_PATH[idx + 1] : null;
    var isDone = !!svDone[cur.id];
    var h = '<nav class="sv-stepnav" aria-label="Navigatie in het visueel studiepad">';
    h += '<div class="sv-stepnav-top"><span>Visueel studiepad · <strong>Onderwerp ' + cur.nr + ' van ' + SV_PATH.length + '</strong> (' + esc(cur.cat) + (mode === 'troubleshoot' ? ' · Fout zoeken' : '') + ')</span>' +
      '<button type="button" class="btn sv-check' + (isDone ? ' is-done' : '') + '" data-act="sv-toggle" data-step="' + esc(cur.id) + '">' + (isDone ? '✓ Onderwerp afgevinkt' : 'Onderwerp afvinken') + '</button></div>';
    h += '<div class="sv-stepnav-links">';
    var linkFor = function (item) {
      if (mode === 'detail') return item.detail;
      if (mode === 'troubleshoot' && item.troubleshoot) return item.troubleshoot;
      return item.practice;
    };
    h += prev ? '<a class="btn" href="#/a/' + esc(encodeURIComponent(linkFor(prev))) + '">← ' + prev.nr + '. ' + esc(prev.title) + '</a>' : '<span></span>';
    h += '<a class="btn" href="#/c/studievertraging-uur">Terug naar overzicht</a>';
    if (mode === 'practice' && cur.troubleshoot) {
      h += '<a class="btn" href="#/a/' + esc(encodeURIComponent(cur.troubleshoot)) + '">Fout zoeken →</a>';
    } else if (mode === 'troubleshoot') {
      h += '<a class="btn" href="#/a/' + esc(encodeURIComponent(cur.practice)) + '">Oefengids openen</a>';
    }
    h += next ? '<a class="btn btn-primary" href="#/a/' + esc(encodeURIComponent(linkFor(next))) + '">' + next.nr + '. ' + esc(next.title) + ' →</a>' : '<span></span>';
    h += '</div></nav>';
    return h;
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
    if (id === 'studievertraging-uur') h += renderSvVisualPath();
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
    if (!a) {
      if (!DATA_READY) return { title: 'Laden…', html: skeletonHtml('', 3) };
      return notFound('Artikel niet gevonden', 'Er bestaat geen artikel met de naam “' + esc(slug || '') + '”.');
    }
    if (typeof a.content !== 'string') {
      loadCategory(a.category, a.slug).then(function () {
        var cur = KB.parseRoute(location.hash);
        if (cur.name === 'article' && cur.slug === slug && typeof BYSLUG[slug].content === 'string') render();
      });
      return { title: a.title, html: skeletonHtml(a.title, 3) };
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
    if (a.labs && a.labs.length) rows.push(['Benodigd', esc(a.labs.join(', '))]);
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
    var same = ALL.filter(function (x) { return x.category === a.category && x.slug !== a.slug; }).sort(byTitle);
    h += '<div class="btn-row"><button type="button" class="btn" data-act="pdf">Download als PDF</button></div>';
    h += '<p class="muted small">Kies in de printdialoog “Opslaan als PDF”.</p>';
    h += '<div class="btn-row compare-row"><label for="cmp-with">Vergelijk met</label><select id="cmp-with">' + same.map(function (x) { return '<option value="' + esc(x.slug) + '">' + esc(x.title) + '</option>'; }).join('') + '</select><button type="button" class="btn" data-act="compare" data-slug="' + esc(slug) + '"' + (same.length ? '' : ' disabled') + '>Vergelijk</button></div>';
    if (a.category === 'studievertraging-uur') h += renderSvArticleNav(slug);
    h += '</article>' + (hasToc ? tocHtml(md.toc, slug, 'toc-aside') : '') + '</div>';
    return { title: a.title, html: h };
  }

  /* ---------- interactieve oefening (#/q/<slug>): meerkeuze en invul ---------- */
  var QUIZ = null, quizLoading = false, LS_QUIZ = 'tkb.quiz.v1';
  function quizAll() {
    try { return JSON.parse(lsGet(LS_QUIZ) || '{}') || {}; } catch (e) { return {}; }
  }
  function quizNorm(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim(); }
  function quizCorrect(v, given) {
    if (v.type === 'meerkeuze') return given === v.antwoord;
    return v.antwoord.some(function (x) { return quizNorm(x) === quizNorm(given); });
  }
  function viewQuiz(slug) {
    activeNav = '';
    var a = BYSLUG[slug];
    if (!a) return notFound('Oefening niet gevonden', 'Er bestaat geen oefening met de naam “' + esc(slug || '') + '”.');
    if (!QUIZ) {
      if (!quizLoading) {
        quizLoading = true;
        fetchJson('quiz.json').then(function (d) { QUIZ = d || {}; quizLoading = false; render(); },
          function () { QUIZ = {}; quizLoading = false; render(); });
      }
      return { title: a.title, html: '<h1>' + esc(a.title) + '</h1><p class="muted">Oefening laden…</p>' };
    }
    var qz = QUIZ[slug];
    var h = '<nav class="breadcrumb" aria-label="Broodkruimel"><ol><li><a href="#/">Start</a></li><li><a href="#/c/' + esc(a.category) + '">' + esc(catLabel(a.category)) + '</a></li><li aria-current="page">Oefening: ' + esc(a.title) + '</li></ol></nav>';
    h += '<div class="article-layout"><article class="article"><h1>Oefening: ' + esc(a.title) + '</h1>';
    if (!qz || !qz.vragen || !qz.vragen.length) {
      h += '<p class="muted">Voor deze oefening zijn nog geen vragen gemaakt.</p>';
      h += '<p><a class="btn" href="#/a/' + esc(encodeURIComponent(slug)) + '">Naar de uitleg</a></p></article></div>';
      return { title: a.title, html: h };
    }
    var st = quizAll()[slug] || {};
    var checked = st.checked || {}, given = st.answers || {};
    var nDone = 0, nGoed = 0;
    h += '<p class="article-desc">Beantwoord elke vraag en controleer hem. Je krijgt direct uitleg. <a href="#/a/' + esc(encodeURIComponent(slug)) + '">Lees eerst de uitleg</a> als je wilt.</p>';
    h += '<form class="quiz" id="quiz-form" autocomplete="off">';
    qz.vragen.forEach(function (v, i) {
      var isChecked = !!checked[i];
      if (isChecked) { nDone++; if (quizCorrect(v, given[i])) nGoed++; }
      h += '<fieldset class="quiz-q' + (isChecked ? (quizCorrect(v, given[i]) ? ' is-goed' : ' is-fout') : '') + '" data-i="' + i + '"><legend>' + (i + 1) + '. ' + esc(v.vraag) + '</legend>';
      if (v.type === 'meerkeuze') {
        h += '<div class="quiz-opties">' + v.opties.map(function (o, j) {
          return '<label class="quiz-optie"><input type="radio" name="q' + i + '" value="' + j + '"' + (given[i] === j ? ' checked' : '') + '> ' + esc(o) + '</label>';
        }).join('') + '</div>';
      } else {
        h += '<label class="quiz-invul">Jouw antwoord: <input type="text" name="q' + i + '" value="' + esc(typeof given[i] === 'string' ? given[i] : '') + '"></label>';
      }
      h += '<div class="btn-row"><button type="button" class="btn quiz-check" data-i="' + i + '">Controleer</button></div>';
      if (isChecked) {
        var ok = quizCorrect(v, given[i]);
        var juist = v.type === 'meerkeuze' ? v.opties[v.antwoord] : v.antwoord[0];
        h += '<div class="quiz-feedback" aria-live="polite"><strong>' + (ok ? 'Goed.' : 'Niet helemaal. Het juiste antwoord: ' + esc(juist) + '.') + '</strong> ' + esc(v.uitleg) + '</div>';
      } else {
        h += '<div class="quiz-feedback" aria-live="polite"></div>';
      }
      h += '</fieldset>';
    });
    h += '</form>';
    var total = qz.vragen.length;
    h += '<div class="quiz-summary" id="quiz-summary">' + (nDone === total
      ? '<p><strong>Klaar: ' + nGoed + ' van de ' + total + ' goed.</strong></p>'
      : '<p class="muted">' + nDone + ' van de ' + total + ' gecontroleerd, ' + nGoed + ' goed.</p>') + '</div>';
    h += '<div class="btn-row"><button type="button" class="btn" data-quiz-reset="' + esc(slug) + '">Opnieuw beginnen</button>';
    h += '<a class="btn" href="#/a/' + esc(encodeURIComponent(slug)) + '">Naar de uitleg</a></div>';
    h += '</article></div>';
    return {
      title: a.title,
      html: h,
      after: function () {
        var form = document.getElementById('quiz-form');
        if (!form) return;
        form.addEventListener('click', function (e) {
          var btn = e.target.closest('.quiz-check');
          if (!btn) return;
          var i = Number(btn.getAttribute('data-i'));
          var v = qz.vragen[i], val;
          if (v.type === 'meerkeuze') {
            var sel = form.querySelector('input[name="q' + i + '"]:checked');
            if (!sel) { btn.textContent = 'Kies eerst een antwoord'; return; }
            val = Number(sel.value);
          } else {
            val = form.querySelector('input[name="q' + i + '"]').value;
            if (!quizNorm(val)) { btn.textContent = 'Vul eerst een antwoord in'; return; }
          }
          var all = quizAll(), s = all[slug] || { answers: {}, checked: {} };
          s.answers[i] = val; s.checked[i] = true; all[slug] = s;
          lsSet(LS_QUIZ, JSON.stringify(all));
          render();
        });
        var reset = document.querySelector('[data-quiz-reset]');
        if (reset) reset.addEventListener('click', function () {
          var all = quizAll(); delete all[slug]; lsSet(LS_QUIZ, JSON.stringify(all)); render();
        });
      }
    };
  }

  var glossCache = null, pathCache = null;
  function fetchJson(file) {
    return fetch('data/' + file).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function viewGlossary() {
    activeNav = 'glossary';
    if (!glossCache) {
      fetchJson('woordenlijst.json').then(function (j) { glossCache = Array.isArray(j) ? j : []; render(); }, function () { glossCache = []; render(); });
      return { title: 'Woordenlijst', html: '<h1>Woordenlijst</h1><p class="muted">Laden…</p>' };
    }
    var list = glossCache.slice().sort(function (a, b) { return a.term.localeCompare(b.term, 'nl'); });
    var h = '<h1>Woordenlijst</h1><p class="lead">Korte uitleg van begrippen die in de artikelen voorkomen.</p>' +
      '<div class="gloss-search"><label for="gloss-q">Zoek in de woordenlijst</label>' +
      '<input type="search" id="gloss-q" autocomplete="off" spellcheck="false" placeholder="Typ een begrip, bijvoorbeeld DNS of VLAN">' +
      '<p class="muted small" id="gloss-count" aria-live="polite">' + list.length + ' begrippen</p></div>' +
      '<dl class="gloss-list" id="gloss-list">' +
      list.map(function (x) {
        var key = esc(glossFold(x.term + ' ' + x.uitleg));
        return '<div class="gloss-item" data-key="' + key + '"><dt>' + esc(x.term) + '</dt><dd>' + esc(x.uitleg) + '</dd></div>';
      }).join('') + '</dl><p class="muted" id="gloss-none" hidden>Geen begrippen gevonden.</p>';
    return { title: 'Woordenlijst', html: h };
  }
  function glossFold(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function glossFilter(q) {
    var list = document.getElementById('gloss-list');
    if (!list) return;
    var words = glossFold(q).split(/\s+/).filter(Boolean), shown = 0;
    Array.prototype.forEach.call(list.querySelectorAll('.gloss-item'), function (el) {
      var key = el.getAttribute('data-key') || '';
      var hit = words.every(function (w) { return key.indexOf(w) >= 0; });
      el.hidden = !hit;
      if (hit) shown++;
    });
    var total = list.querySelectorAll('.gloss-item').length;
    var cnt = document.getElementById('gloss-count');
    if (cnt) cnt.textContent = words.length ? shown + ' van ' + total + ' begrippen' : total + ' begrippen';
    var none = document.getElementById('gloss-none');
    if (none) none.hidden = shown > 0;
  }
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'gloss-q') glossFilter(e.target.value);
  });
  function viewPaths() {
    activeNav = 'paths';
    if (!pathCache) {
      fetchJson('leerpaden.json').then(function (j) { pathCache = Array.isArray(j) ? j : []; render(); }, function () { pathCache = []; render(); });
      return { title: 'Leerpaden', html: '<h1>Leerpaden</h1><p class="muted">Laden…</p>' };
    }
    var h = '<h1>Leerpaden</h1><p class="lead">Volg de artikelen in deze volgorde.</p>';
    pathCache.forEach(function (p) {
      h += '<section class="path"><h2>' + esc(p.titel) + ' <span class="muted small">(' + esc(p.niveau) + ')</span></h2><p>' + esc(p.beschrijving) + '</p><ol class="path-steps">';
      (p.stappen || []).forEach(function (s) {
        var a = BYSLUG[s];
        h += '<li>' + (a ? '<a href="#/a/' + esc(encodeURIComponent(s)) + '">' + esc(a.title) + '</a>' : '<span class="muted">' + esc(s) + ' (niet gevonden)</span>') + '</li>';
      });
      h += '</ol></section>';
    });
    return { title: 'Leerpaden', html: h };
  }
  function viewCompare(sa, sb) {
    activeNav = '';
    var A = BYSLUG[sa], B = BYSLUG[sb];
    if (!A || !B) return notFound('Vergelijking niet mogelijk', 'Een of beide artikelen bestaan niet.');
    var need = [A, B].filter(function (x) { return typeof x.content !== 'string'; });
    if (need.length) {
      Promise.all(need.map(function (x) { return loadCategory(x.category, x.slug); })).then(function () {
        var cur = KB.parseRoute(location.hash);
        if (cur.name === 'compare' && cur.a === sa && cur.b === sb) render();
      });
      return { title: 'Vergelijken', html: skeletonHtml('Vergelijken', 2) };
    }
    function col(a) {
      var md = KB.renderMarkdown(a.content);
      return '<section class="compare-col"><h2><a href="#/a/' + esc(encodeURIComponent(a.slug)) + '">' + esc(a.title) + '</a></h2>' +
        '<p class="article-desc">' + esc(a.description) + '</p><div class="article-body">' + md.html + '</div></section>';
    }
    return { title: 'Vergelijken: ' + A.title + ' en ' + B.title, html: '<h1>Vergelijken</h1><div class="compare-grid">' + col(A) + col(B) + '</div>' };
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

    h += '<h2>Downloaden</h2><p>Artikelen zijn alleen als PDF te downloaden: open een artikel en kies “Download als PDF”.</p>';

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
    else if (act === 'pdf') window.print();
    else if (act === 'compare') {
      var o = document.getElementById('cmp-with');
      if (o && o.value) go('#/vergelijk/' + encodeURIComponent(b.getAttribute('data-slug')) + '/' + encodeURIComponent(o.value));
    } else if (act === 'sv-view') {
      svView = b.getAttribute('data-view') || 'pad';
      render();
    } else if (act === 'sv-filter') {
      svFilter = b.getAttribute('data-cat') || 'Alles';
      render();
    } else if (act === 'sv-toggle') {
      var sid = b.getAttribute('data-step');
      if (sid) {
        svDone[sid] = !svDone[sid];
        render();
      }
    } else if (act === 'sv-reset') {
      svDone = {};
      render();
      toast('Voortgang in het visueel studiepad gewist.');
    }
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
        case "quiz": v = viewQuiz(r.slug); break;
        case 'search': v = viewSearch(r.params); break;
        case 'wp': v = r.code ? viewWp(r.code) : viewWpList(); break;
        case 'new':
        case 'edit': activeNav = ''; v = notFound('Alleen-lezen', 'Artikelen toevoegen of bewerken kan niet in deze kennisbank. Wijzigingen lopen via de beheerder van de repository.'); break;
        case 'manage': v = viewManage(); break;
        case 'commands': v = viewCommands(r.params); break;
        case 'command': v = viewCommand(r.id); break;
        case 'compare': v = viewCompare(r.a, r.b); break;
        case 'glossary': v = viewGlossary(); break;
        case 'paths': v = viewPaths(); break;
        default: activeNav = ''; v = notFound('Pagina niet gevonden', 'Deze pagina bestaat niet.');
      }
    } catch (err) {
      activeNav = '';
      v = { title: 'Fout', html: '<h1>Er ging iets mis</h1><p>' + esc(err && err.message) + '</p><p><a href="#/">Naar het overzicht</a></p>' };
    }
    main.innerHTML = v.html;
    if (lastHash !== location.hash) {
      main.classList.remove('is-enter');
      void main.offsetWidth;
      main.classList.add('is-enter');
    }
    document.title = (v.title ? v.title + ' – ' : '') + siteName();
    renderSidebar();
    qEl.value = r.name === 'search' ? (r.params.q || '') : '';
    if (v.after) v.after();
    if (lastHash !== location.hash) window.scrollTo(0, 0);
    lastHash = location.hash;
    updateScrollUi();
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

  /* ---------- start, hover-prefetch & scroll-UI ---------- */
  var scrollRaf = 0;
  function updateScrollUi() {
    var top = window.scrollY || document.documentElement.scrollTop || 0;
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var rp = $('#readProgress');
    if (rp) {
      var isArt = KB.parseRoute(location.hash).name === 'article' && max > 240;
      rp.classList.toggle('is-visible', isArt);
      rp.style.transform = 'scaleX(' + Math.min(1, Math.max(0, top / max)).toFixed(4) + ')';
    }
    var bt = $('#backTop');
    if (bt) bt.hidden = top < 420;
  }
  window.addEventListener('scroll', function () {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(function () { scrollRaf = 0; updateScrollUi(); });
  }, { passive: true });
  var backTopBtn = $('#backTop');
  if (backTopBtn) {
    backTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  function onLinkHover(e) {
    var a = e.target && e.target.closest && e.target.closest('a[href^="#/a/"]');
    if (!a) return;
    var r = KB.parseRoute(a.getAttribute('href'));
    if (r && r.name === 'article' && r.slug) prefetchArticle(r.slug);
  }
  document.addEventListener('pointerenter', onLinkHover, true);
  document.addEventListener('focusin', onLinkHover, true);

  var hashBound = false;
  function finishBoot() {
    DATA_READY = true;
    dataVersion = DATA ? (DATA.version || '') : '';
    updateBanner();
    recompute();
    if (!hashBound) { window.addEventListener('hashchange', render); hashBound = true; }
    render();
  }
  var initTheme = getTheme();
  /* ---------- sneltoetsen en codeblokken ---------- */
  var LS_CODE = 'tkb.code', gPending = 0;
  function applyCode(mode) { document.documentElement.setAttribute('data-code', mode); }
  function toggleCode() {
    var m = document.documentElement.getAttribute('data-code') === 'dark' ? 'light' : 'dark';
    lsSet(LS_CODE, m); applyCode(m);
    toast('Codeblokken: ' + (m === 'dark' ? 'donker' : 'licht'));
  }
  document.addEventListener('keydown', function (e) {
    var t = e.target, tag = t && t.tagName;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    var now = Date.now();
    if (gPending && now - gPending < 1500) {
      gPending = 0;
      if (e.key === 'o') { e.preventDefault(); go('#/'); return; }
      if (e.key === 'c') { e.preventDefault(); go('#/commandos'); return; }
    }
    gPending = 0;
    if (e.key === 'g') gPending = now;
    else if (e.key === '?') toast('Sneltoetsen: / of Ctrl+K zoeken · g o overzicht · g c commando’s · k codeblokken donker/licht · Ctrl+P als PDF');
    else if (e.key === 'k') toggleCode();
  });
  applyCode(lsGet(LS_CODE) === 'dark' ? 'dark' : 'light');
  applyTheme(initTheme);
  if (DATA) {
    finishBoot();
  } else if (/^https?:$/.test(location.protocol) && window.fetch) {
    main.innerHTML = skeletonHtml(siteName(), 6);
    setLoading(1);
    // Fase 1: razendsnelle 2 KB boot.json voor directe eerste weergave.
    fetch('data/boot.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (b) {
      if (b && !DATA_READY) {
        BOOT = b;
        CMDS_COUNT = typeof b.commandsCount === 'number' ? b.commandsCount : 0;
        if (!hashBound) { window.addEventListener('hashchange', render); hashBound = true; }
        render();
      }
    }).catch(function () {});
    // Fase 2: compacte index.json op de achtergrond voor zoeken en alle categorieën.
    fetch('data/index.json').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      var list = unpackIndex(j);
      if (list.length) {
        DATA = j;
        BUILTIN = list;
        CMDS_COUNT = typeof j.commandsCount === 'number' ? j.commandsCount : CMDS_COUNT;
        CMDS_LOADED = false;
        FULL_LOADED = false;
      }
      setLoading(-1);
      finishBoot();
    }).catch(function () {
      fetch('data/articles.json').then(function (r) { return r.json(); }).then(function (j) {
        if (j && Array.isArray(j.articles)) {
          DATA = j;
          BUILTIN = j.articles;
          CMDS = Array.isArray(j.commands) ? j.commands : [];
          CMDS_COUNT = CMDS.length;
          CMDS_LOADED = true;
          FULL_LOADED = true;
        }
        setLoading(-1);
        finishBoot();
      }).catch(function () { setLoading(-1); finishBoot(); });
    });
  } else {
    // Direct geopend via file:// — laad data/articles.js als klassiek script.
    main.innerHTML = skeletonHtml(siteName(), 6);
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
