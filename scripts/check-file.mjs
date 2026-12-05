// Gebruik: node scripts/check-file.mjs <content/bestand.md>
// Controleert één bestand: parse/validatie, dubbele slugs of titels t.o.v. ALLE andere bestanden, dangling related.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const KB = require('../js/core.js');
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'content');
const target = path.basename(process.argv[2] || '');
if (!target) { console.error('gebruik: check-file <bestand.md>'); process.exit(2); }
const all = {}, mine = [];
let bad = 0;
const norm = (t) => KB.fold(t).replace(/[^a-z0-9]+/g, ' ').trim();
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
  const p = KB.parseBundle(fs.readFileSync(path.join(dir, f), 'utf8'), f);
  if (f === target) p.errors.forEach((e) => { bad++; console.log('PARSE  ' + e); });
  p.items.forEach((m, i) => {
    const slug = m.id || m.slug || KB.slugify(m.title || '');
    (all[slug] = all[slug] || []).push({ f, title: m.title });
    if (f === target) mine.push({ m, i, slug });
  });
}
const titles = {};
Object.values(all).flat().forEach((x) => { const k = norm(x.title || ''); (titles[k] = titles[k] || []).push(x.f); });
mine.forEach(({ m, i, slug }) => {
  const b = KB.buildArticle(m);
  b.errors.forEach((e) => { bad++; console.log(`FOUT   #${i + 1} ${slug}: ${e}`); });
  if (all[slug].length > 1) { bad++; console.log(`DUBBEL #${i + 1} slug ${slug} staat ook in: ` + all[slug].filter((x) => x.f !== target).map((x) => x.f).join(', ')); }
  const t = titles[norm(m.title || '')];
  if (t && t.length > 1) { bad++; console.log(`DUBBEL #${i + 1} titel "${m.title}" komt vaker voor`); }
  (b.article ? b.article.relatedArticles : []).forEach((r) => { if (!all[r]) { bad++; console.log(`RELATED #${i + 1} ${slug}: bestaat niet: ${r}`); } });
  if (b.article && !b.article.sources.length && b.article.verification !== 'unverified') { bad++; console.log(`BRON   #${i + 1} ${slug}: geen bron en niet unverified`); }
});
console.log(`${target}: ${mine.length} artikelen, ${bad} problemen`);
process.exit(bad ? 1 : 0);
