// Zoekt dubbele artikelen: zelfde slug (hard) en bijna-gelijke titels (waarschuwing).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const KB = require('../js/core.js');
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'content');
const items = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
  KB.parseBundle(fs.readFileSync(path.join(dir, f), 'utf8'), f).items.forEach((m, i) => items.push({ f, i, slug: m.id || m.slug || KB.slugify(m.title || ''), title: m.title || '', t: KB.fold(m.title || '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2) }));
}
const bySlug = {};
items.forEach((x) => (bySlug[x.slug] = bySlug[x.slug] || []).push(x));
let hard = 0, soft = 0;
Object.entries(bySlug).filter(([, v]) => v.length > 1).forEach(([s, v]) => { hard++; console.log('SLUG  ' + s + ' -> ' + v.map((x) => x.f).join(', ')); });
const sim = (a, b) => { const A = new Set(a.t), B = new Set(b.t); let n = 0; A.forEach((w) => B.has(w) && n++); return n / Math.max(1, Math.min(A.size, B.size)); };
for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
  if (items[a].slug === items[b].slug) continue;
  const A = items[a], B = items[b];
  if (A.t.length >= 3 && B.t.length >= 3 && (KB.fold(A.title) === KB.fold(B.title) || sim(A, B) >= 0.85)) { soft++; console.log('TITEL ' + A.slug + ' (' + A.f + ') ~ ' + B.slug + ' (' + B.f + ')'); }
}
console.log(`${items.length} artikelen; ${hard} dubbele slugs; ${soft} verdachte titelparen`);
process.exit(hard ? 1 : 0);
