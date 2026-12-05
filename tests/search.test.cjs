'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const KB = require('../js/core.js');
const ROOT = path.resolve(__dirname, '..');

function loadArticles() {
  const f = path.join(ROOT, 'data', 'articles.json');
  if (!fs.existsSync(f)) execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build.mjs')], { cwd: ROOT, stdio: 'pipe' });
  return JSON.parse(fs.readFileSync(f, 'utf8')).articles;
}

const articles = loadArticles();
const index = KB.buildIndex(articles);
const top = (q, f, n) => KB.search(index, q, f, { limit: n || 10 }).map((r) => r.article.slug);

test('zoeken: exacte commandoquery staat bovenaan', () => {
  assert.equal(top('ipconfig /flushdns')[0], 'dns-cache-legen-windows');
});

test('zoeken: "dns werkt niet" geeft diagnosepad in top 3', () => {
  assert.ok(top('dns werkt niet', null, 3).includes('dns-werkt-niet-diagnosepad'));
});

test('zoeken: gedeeltelijke term "flush" vindt de DNS-cache-pagina', () => {
  assert.ok(top('flush').includes('dns-cache-legen-windows'));
});

test('zoeken: op tag', () => {
  const art = articles.find((a) => a.tags.length);
  assert.ok(art, 'minstens een artikel met tags');
  assert.ok(top(art.tags[0], null, 50).includes(art.slug));
});

test('zoeken: op foutcode', () => {
  const art = articles.find((a) => a.errorCodes.length);
  assert.ok(art, 'minstens een artikel met foutcode');
  assert.ok(top(art.errorCodes[0], null, 50).includes(art.slug));
});

test('zoeken: op commando-inhoud', () => {
  const art = articles.find((a) => a.commands.length);
  assert.ok(art, 'minstens een artikel met commando');
  const first = art.commands[0].code.split('\n')[0];
  assert.ok(top(first, null, 50).includes(art.slug));
});

test('zoeken: filters op categorie, moeilijkheid en soort', () => {
  const cat = KB.CATEGORIES[0].id;
  assert.ok(KB.search(index, '', { category: cat }).every((r) => r.article.category === cat));
  assert.ok(KB.search(index, '', { difficulty: 'beginner' }).every((r) => r.article.difficulty === 'beginner'));
  assert.ok(KB.search(index, '', { kind: 'troubleshooting' }).every((r) => r.article.kind === 'troubleshooting'));
});

test('zoeken: filter combineert met query', () => {
  const res = KB.search(index, 'dns', { category: 'linux' });
  assert.ok(res.every((r) => r.article.category === 'linux'));
});

test('zoeken: niets gevonden geeft lege lijst', () => {
  assert.deepEqual(KB.search(index, 'qqzzxxnietbestaand'), []);
});

test('zoeken: lege query geeft alle artikelen', () => {
  assert.equal(KB.search(index, '').length, articles.length);
});
