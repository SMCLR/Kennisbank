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

test('data: unieke slugs', () => {
  const s = articles.map((a) => a.slug);
  assert.equal(new Set(s).size, s.length);
});

test('data: gerelateerde artikelen bestaan', () => {
  const s = new Set(articles.map((a) => a.slug));
  const bad = [];
  articles.forEach((a) => a.relatedArticles.forEach((r) => { if (!s.has(r)) bad.push(a.slug + ' -> ' + r); }));
  assert.deepEqual(bad, []);
});

test('data: werkproces-codes geldig', () => {
  const codes = new Set(KB.WORKPROCESSES.map((w) => w.code));
  const bad = [];
  articles.forEach((a) => a.workProcesses.forEach((w) => { if (!codes.has(w)) bad.push(a.slug + ': ' + w); }));
  assert.deepEqual(bad, []);
});

test('data: elke categorie heeft minstens 1 artikel', () => {
  const empty = KB.CATEGORIES.filter((c) => !articles.some((a) => a.category === c.id)).map((c) => c.id);
  assert.deepEqual(empty, []);
});

test('data: elk artikel heeft een bron of status unverified', () => {
  const bad = articles.filter((a) => !a.sources.length && a.verification !== 'unverified').map((a) => a.slug);
  assert.deepEqual(bad, []);
});

test('data: elk codeblok heeft een taal (of is uitvoer)', () => {
  const flags = ['safe', 'change', 'danger', 'admin'];
  const bad = [];
  articles.forEach((a) => {
    let open = false;
    a.content.split('\n').forEach((l, n) => {
      const m = /^```\s*(.*)$/.exec(l);
      if (!m) return;
      if (!open) {
        open = true;
        const info = m[1].trim().split(/\s+/).filter(Boolean);
        if (!info.length || flags.includes(info[0].toLowerCase())) bad.push(a.slug + ':' + (n + 1));
      } else open = false;
    });
    if (open) bad.push(a.slug + ': codeblok niet afgesloten');
  });
  assert.deepEqual(bad, []);
});

test('data: verplichte velden aanwezig', () => {
  articles.forEach((a) => {
    assert.ok(a.title && a.description && a.content, a.slug);
    assert.ok(KB.CATEGORIES.some((c) => c.id === a.category), a.slug);
  });
});

test('data: leerpaden bevatten alleen geldige artikelen en unieke id\'s', () => {
  const s = new Set(articles.map((a) => a.slug));
  const paths = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'leerpaden.json'), 'utf8'));
  assert.ok(Array.isArray(paths) && paths.length > 0);
  const ids = new Set();
  const bad = [];
  paths.forEach((p) => {
    assert.ok(p.id && p.titel && p.beschrijving && p.niveau, p.id || '(geen id)');
    assert.ok(!ids.has(p.id), 'dubbel leerpad-id: ' + p.id);
    ids.add(p.id);
    (p.stappen || []).forEach((st) => {
      if (!s.has(st)) bad.push(p.id + ' -> ' + st);
    });
  });
  assert.deepEqual(bad, []);
});
