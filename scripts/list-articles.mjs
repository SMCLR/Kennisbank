// Gebruik: node scripts/list-articles.mjs [zoekterm] -> slug | categorie | titel (uit alle content/*.md)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const KB = require('../js/core.js');
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'content');
const q = KB.fold(process.argv.slice(2).join(' '));
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort())
  KB.parseBundle(fs.readFileSync(path.join(dir, f), 'utf8'), f).items.forEach((m) => {
    const line = `${m.id || m.slug || KB.slugify(m.title)} | ${m.category} | ${m.title} | ${f}`;
    if (!q || KB.fold(line).includes(q)) console.log(line);
  });
