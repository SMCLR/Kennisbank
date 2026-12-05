'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const KB = require('../js/core.js');

const base = () => ({
  title: 'Testartikel', category: 'windows', description: 'Korte beschrijving', content: '## Stap\n\n```cmd safe\nipconfig /all\n```',
  difficulty: 'beginner', kind: 'command', tags: ['test', 'ip'], workProcesses: ['B1-K1-W1'], verification: 'unverified',
  errorCodes: ['0x80070005'], sources: [{ title: 'Bron', url: 'https://example.com/x', type: 'general', accessed: '2026-01-01' }]
});

test('import: geldige JSON', () => {
  const r = KB.parseImportText(JSON.stringify({ schema: KB.SCHEMA, articles: [base()] }), 'x.json');
  assert.equal(r.errors.length, 0);
  assert.equal(r.articles.length, 1);
  assert.equal(r.articles[0].slug, 'testartikel');
});

test('import: geldige Markdown', () => {
  const md = '---\ntitle: MD artikel\ncategory: linux\ndescription: Beschrijving\ndifficulty: beginner\nstatus: unverified\n---\n## Kop\n\ntekst\n';
  const r = KB.parseImportText(md, 'a.md');
  assert.equal(r.errors.length, 0);
  assert.equal(r.articles[0].category, 'linux');
});

test('import: ongeldige JSON wordt netjes afgewezen', () => {
  const r = KB.parseImportText('{kapot', 'x.json');
  assert.equal(r.articles.length, 0);
  assert.equal(r.errors.length, 1);
});

test('import: ontbrekende titel, onbekende categorie, slechte URL, ongeldig werkproces', () => {
  const b = base();
  delete b.title; b.category = 'bestaatniet'; b.sources[0].url = 'ftp://x'; b.workProcesses = ['X9-K9-W9'];
  const r = KB.buildArticle(b);
  assert.equal(r.article, null);
  const joined = r.errors.join(' | ');
  assert.match(joined, /title ontbreekt/);
  assert.match(joined, /category onbekend/);
  assert.match(joined, /url moet met http/);
  assert.match(joined, /Onbekend werkproces/);
});

test('import: foute artikelen komen als errors, goede blijven over', () => {
  const bad = base(); bad.title = 'Slecht'; bad.category = 'nope';
  const r = KB.parseImportText(JSON.stringify([base(), bad]), 'x.json');
  assert.equal(r.articles.length, 1);
  assert.equal(r.errors.length, 1);
});

test('import: dubbele slug in bestand wordt afgewezen', () => {
  const r = KB.parseImportText(JSON.stringify([base(), base()]), 'x.json');
  assert.equal(r.articles.length, 1);
  assert.equal(r.errors.length, 1);
});

test('import: verkeerde vorm JSON', () => {
  assert.equal(KB.parseImportText('{"a":1}', 'x.json').errors.length, 1);
});

test('JSON-roundtrip', () => {
  const a = KB.buildArticle(base(), { today: '2026-01-01' }).article;
  const r = KB.parseImportText(KB.exportJson([a]), 'x.json');
  assert.equal(r.errors.length, 0);
  const b = r.articles[0];
  ['title', 'slug', 'category', 'description', 'content', 'difficulty', 'kind', 'verification'].forEach((k) => assert.equal(b[k], a[k], k));
  assert.deepEqual(b.tags, a.tags);
  assert.deepEqual(b.sources, a.sources);
  assert.deepEqual(b.workProcesses, a.workProcesses);
  assert.deepEqual(b.errorCodes, a.errorCodes);
});

test('Markdown-roundtrip via exportMarkdown + parseBundle + buildArticle', () => {
  const a = KB.buildArticle(base(), { today: '2026-01-01' }).article;
  const p = KB.parseBundle(KB.exportMarkdown(a), 'x.md');
  assert.equal(p.errors.length, 0);
  assert.equal(p.items.length, 1);
  const r = KB.buildArticle(p.items[0]);
  assert.deepEqual(r.errors, []);
  const b = r.article;
  ['title', 'slug', 'category', 'description', 'content', 'difficulty', 'kind', 'verification'].forEach((k) => assert.equal(b[k], a[k], k));
  assert.deepEqual(b.tags, a.tags);
  assert.deepEqual(b.sources, a.sources);
  assert.deepEqual(b.workProcesses, a.workProcesses);
});

test('<script> in content: waarschuwing, import ok, render veilig', () => {
  const b = base(); b.content = 'Tekst <script>alert(1)</script>';
  const r = KB.buildArticle(b);
  assert.ok(r.article);
  assert.ok(r.warnings.length > 0);
  assert.ok(!/<script/i.test(KB.renderMarkdown(r.article.content).html));
});

test('checkSet: dubbele slug en onbekend gerelateerd artikel', () => {
  const a = KB.buildArticle(base()).article;
  const b = KB.buildArticle(Object.assign(base(), { relatedArticles: ['bestaat-niet'] })).article;
  const issues = KB.checkSet([a, b]);
  assert.ok(issues.some((x) => /Dubbele slug/.test(x)));
  assert.ok(issues.some((x) => /bestaat niet/.test(x)));
});
