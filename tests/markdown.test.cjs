'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const KB = require('../js/core.js');

test('markdown: HTML en script worden geescaped', () => {
  const { html } = KB.renderMarkdown('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>');
  assert.ok(!/<script/i.test(html));
  assert.ok(!/<img/i.test(html));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('markdown: javascript:-links worden verwijderd', () => {
  const { html } = KB.renderMarkdown('[klik](javascript:alert(1))');
  assert.ok(!/href="javascript/i.test(html));
  assert.ok(html.includes('klik'));
});

test('markdown: https-link krijgt rel noopener', () => {
  const { html } = KB.renderMarkdown('[doc](https://example.com/a)');
  assert.ok(html.includes('href="https://example.com/a"'));
  assert.ok(html.includes('noopener'));
});

test('markdown: tabellen', () => {
  const { html } = KB.renderMarkdown('| A | B |\n|---|---|\n| 1 | 2 |');
  assert.ok(html.includes('<table>'));
  assert.ok(html.includes('<th>A</th>'));
  assert.ok(html.includes('<td>2</td>'));
});

test('markdown: codeblok-badges en taal', () => {
  const safe = KB.renderMarkdown('```powershell safe\nGet-Date\n```').html;
  assert.ok(safe.includes('b-safe'));
  assert.ok(safe.includes('powershell'));
  const danger = KB.renderMarkdown('```bash danger admin\nrm -r x\n```').html;
  assert.ok(danger.includes('b-danger'));
  assert.ok(danger.includes('b-admin'));
  assert.ok(KB.renderMarkdown('```cmd change\nset X=1\n```').html.includes('b-change'));
  assert.ok(KB.renderMarkdown('```output\nresultaat\n```').html.includes('is-output'));
});

test('markdown: code-inhoud wordt geescaped', () => {
  const { html } = KB.renderMarkdown('```bash\necho "<b>x</b>"\n```');
  assert.ok(!html.includes('<b>x</b>'));
});

test('markdown: TOC bevat h2 en h3 met unieke ids', () => {
  const { toc, html } = KB.renderMarkdown('## Een\n\ntekst\n\n### Sub\n\n## Een\n\n#### Niet');
  assert.equal(toc.length, 3);
  assert.equal(new Set(toc.map((t) => t.id)).size, 3);
  toc.forEach((t) => assert.ok(html.includes('id="' + t.id + '"')));
});

test('markdown: callouts', () => {
  const { html } = KB.renderMarkdown('> [!WAARSCHUWING] Pas op');
  assert.ok(html.includes('callout-warn'));
  assert.ok(html.includes('Pas op'));
});

test('markdown: lijsten', () => {
  const { html } = KB.renderMarkdown('- a\n- b\n\n1. x\n2. y');
  assert.ok(html.includes('<ul>'));
  assert.ok(html.includes('<ol>'));
});
