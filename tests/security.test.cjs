// Beveiligingstests: de site is alleen-lezen, heeft een strikte CSP, de lokale server
// serveert niets buiten de projectmap en de repository bevat geen geheimen.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const appJs = read('js/app.js');
const indexHtml = read('index.html');

test('alleen-lezen: geen editor, verwijderen of import in de interface', () => {
  for (const needle of ['viewEditor', 'saveEditor', 'deleteArticle', 'data-act="delete"', 'imp-file', 'applyImport', "'#/new'", 'Nieuw artikel', 'tkb.user.v1', '#/edit/']) {
    assert.ok(!appJs.includes(needle), 'js/app.js bevat nog: ' + needle);
  }
});

test('alleen-lezen: #/new en #/edit tonen een melding in plaats van een formulier', () => {
  assert.match(appJs, /case 'new':\s*case 'edit':[^\n]*Alleen-lezen/);
});

test('alleen-lezen: lokale opslag alleen voor stijl, zoekgeschiedenis en meldingen', () => {
  const keys = new Set([...appJs.matchAll(/'(tkb\.[a-z.0-9]+)'/g)].map((m) => m[1]));
  assert.deepEqual([...keys].sort(), ['tkb.auth.v1', 'tkb.code', 'tkb.history.v1', 'tkb.more.v1', 'tkb.probe', 'tkb.quiz.v1', 'tkb.seen.v1', 'tkb.theme', 'tkb.unlocked.v1']);
});

test('CSP: strikte policy zonder inline scripts of eval', () => {
  const m = indexHtml.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(m, 'CSP-meta ontbreekt');
  const csp = m[1];
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'none'/);
  assert.ok(!/unsafe-inline|unsafe-eval|\*/.test(csp), 'CSP bevat unsafe-inline, unsafe-eval of *');
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(indexHtml), 'index.html bevat een inline script');
  assert.ok(!/\son[a-z]+\s*=/i.test(indexHtml), 'index.html bevat een inline event-handler');
});

test('frontend gebruikt geen eval of inline style-attributen', () => {
  for (const f of ['js/app.js', 'js/core.js', 'js/theme-init.js']) {
    const src = read(f);
    assert.ok(!/\beval\s*\(|new Function\s*\(/.test(src), f + ' gebruikt eval');
    assert.ok(!/style="/.test(src), f + ' maakt inline style-attributen (geblokkeerd door de CSP)');
  }
});

test('.gitignore houdt lokale en gevoelige bestanden buiten Git', () => {
  const gi = read('.gitignore');
  for (const p of ['.claude/', '.impeccable/', '.env', '*.pem', '*.key', 'node_modules/']) assert.ok(gi.includes(p), '.gitignore mist ' + p);
});

test('geheimenscan: vindt echte tokenformaten en negeert voorbeeldwaarden', async () => {
  const { scanText } = await import(pathToFileURL(path.join(root, 'scripts/scan-secrets.mjs')).href);
  const fake = 'ghp_' + 'a'.repeat(36);
  assert.ok(scanText('token: ' + fake).some((h) => h.rule === 'github-token'));
  assert.ok(scanText('AWS=' + 'AKIA' + 'ABCDEFGHIJKLMNOP').some((h) => h.rule === 'aws-access-key'));
  assert.ok(!scanText(fake).some((h) => h.sample.includes(fake)), 'de scan toont het geheim ongemaskeerd');
  assert.equal(scanText('DB_PASSWORD=kies-een-sterk-wachtwoord').length, 0);
  assert.equal(scanText('postgresql://app:VervangDoorSecret@db:5432/x').length, 0);
});

test('lokale server: geen paden buiten de projectmap, geen verborgen of interne mappen', async () => {
  const { resolveRequestPath } = await import(pathToFileURL(path.join(root, 'scripts/serve.mjs')).href);
  const sibling = '/..%2f' + encodeURIComponent(path.basename(root) + '-kopie') + '%2fgeheim.txt';
  for (const bad of [sibling, '/..%2f..%2fwindows%2fwin.ini', '/.claude/launch.json', '/.git/config', '/scripts/serve.mjs', '/tests/security.test.cjs', '/%00index.html']) {
    assert.equal(resolveRequestPath(bad), null, 'zou geweigerd moeten worden: ' + bad);
  }
  assert.equal(resolveRequestPath('/'), path.join(root, 'index.html'));
  assert.equal(resolveRequestPath('/data/articles.js'), path.join(root, 'data', 'articles.js'));
});

test('lokale server: weigert schrijfmethoden en stuurt beveiligingsheaders', async () => {
  const { createServer } = await import(pathToFileURL(path.join(root, 'scripts/serve.mjs')).href);
  const srv = createServer();
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  try {
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
      const res = await fetch(base + '/data/articles.json', { method, body: method === 'DELETE' ? undefined : '{}' });
      assert.equal(res.status, 405, method + ' moet 405 geven');
    }
    const res = await fetch(base + '/');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    const hidden = await fetch(base + '/.claude/launch.json');
    assert.equal(hidden.status, 403);
  } finally {
    srv.close();
  }
});

test('geen RSA of andere cryptografie-API in de site (er is niets te versleutelen)', () => {
  for (const f of ['js/app.js', 'js/core.js', 'js/theme-init.js', 'sw.js', 'scripts/serve.mjs']) {
    const src = read(f);
    assert.ok(!/RSA-OAEP|RSASSA|crypto\.subtle|createCipher|generateKeyPair|privateEncrypt|publicEncrypt/i.test(src), f + ' gebruikt cryptografie');
  }
});
