'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const KB = require('../js/core.js');

test('route: home', () => {
  assert.deepEqual(KB.parseRoute(''), { name: 'home', params: {} });
  assert.equal(KB.parseRoute('#/').name, 'home');
});
test('route: categorie', () => assert.deepEqual(KB.parseRoute('#/c/linux'), { name: 'category', id: 'linux', params: {} }));
test('route: artikel', () => assert.deepEqual(KB.parseRoute('#/a/dns-cache-legen-windows'), { name: 'article', slug: 'dns-cache-legen-windows', params: {} }));
test('route: zoeken met parameters', () => {
  const r = KB.parseRoute('#/search?q=ipconfig%20%2Fflushdns&os=Windows');
  assert.equal(r.name, 'search');
  assert.equal(r.params.q, 'ipconfig /flushdns');
  assert.equal(r.params.os, 'Windows');
});
test('route: werkproces', () => assert.deepEqual(KB.parseRoute('#/wp/B1-K1-W1'), { name: 'wp', code: 'B1-K1-W1', params: {} }));
test('route: nieuw, bewerken, beheer', () => {
  assert.equal(KB.parseRoute('#/new').name, 'new');
  assert.deepEqual(KB.parseRoute('#/edit/mijn-slug'), { name: 'edit', slug: 'mijn-slug', params: {} });
  assert.equal(KB.parseRoute('#/beheer').name, 'manage');
});
test('route: onbekend', () => assert.equal(KB.parseRoute('#/onzin').name, 'notfound'));
test('route: ongeldige percent-codering crasht niet', () => assert.equal(KB.parseRoute('#/a/%E0%A4%A').slug, '%E0%A4%A'));
