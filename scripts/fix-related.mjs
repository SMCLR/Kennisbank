// Verwijdert related-slugs die niet (meer) bestaan uit content/*.md. Gebruik: node scripts/fix-related.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const KB = require('../js/core.js');
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'content');
const files = fs.readdirSync(dir).filter((x) => x.endsWith('.md'));
const ids = new Set();
files.forEach((f) => KB.parseBundle(fs.readFileSync(path.join(dir, f), 'utf8'), f).items.forEach((m) => ids.add(m.id || m.slug || KB.slugify(m.title || ''))));
let removed = 0;
files.forEach((f) => {
  const p = path.join(dir, f), t = fs.readFileSync(p, 'utf8');
  const u = t.split('\n').map((l) => {
    if (!/^related:/.test(l)) return l;
    const items = l.replace(/^related:\s*\[?|\]?\s*$/g, '').split(',').map((x) => x.trim()).filter(Boolean);
    const keep = items.filter((x) => ids.has(x));
    if (keep.length === items.length) return l;
    removed += items.length - keep.length;
    return 'related: [' + keep.join(', ') + ']';
  }).join('\n');
  if (u !== t) fs.writeFileSync(p, u);
});
console.log('verwijderde dangling related-verwijzingen: ' + removed);
