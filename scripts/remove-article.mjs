// Gebruik: node scripts/remove-article.mjs <bestand.md> <slug> [<vervangende-slug>]
// Verwijdert het artikel en zet verwijzingen (related) in andere artikelen om naar de vervanger.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'content');
const [file, slug, repl] = process.argv.slice(2);
if (!file || !slug) { console.error('gebruik: remove-article <bestand> <slug> [vervanger]'); process.exit(2); }
const fp = path.join(dir, file);
const lines = fs.readFileSync(fp, 'utf8').replace(/\r\n?/g, '\n').split('\n');
// artikelblokken: start bij een '---' die een frontmatter opent (teller oneven)
const starts = []; let n = 0;
lines.forEach((l, i) => { if (l === '---') { n++; if (n % 2 === 1) starts.push(i); } });
let removed = false;
for (let k = 0; k < starts.length; k++) {
  const s = starts[k], e = k + 1 < starts.length ? starts[k + 1] : lines.length;
  const id = lines.slice(s, e).find((l) => /^id:\s*/.test(l));
  if (id && id.replace(/^id:\s*/, '').trim() === slug) { lines.splice(s, e - s); removed = true; break; }
}
if (!removed) { console.error('artikel niet gevonden: ' + slug); process.exit(1); }
fs.writeFileSync(fp, lines.join('\n'));
let fixed = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md'))) {
  const p = path.join(dir, f);
  const t = fs.readFileSync(p, 'utf8');
  const u = t.split('\n').map((l) => {
    if (!/^related:/.test(l) || !l.includes(slug)) return l;
    const items = l.replace(/^related:\s*\[?|\]?\s*$/g, '').split(',').map((x) => x.trim()).filter(Boolean);
    const out = []; items.forEach((x) => { const y = x === slug ? repl : x; if (y && !out.includes(y)) out.push(y); });
    fixed++; return 'related: [' + out.join(', ') + ']';
  }).join('\n');
  if (u !== t) fs.writeFileSync(p, u);
}
console.log('verwijderd uit ' + file + ': ' + slug + '; related aangepast in ' + fixed + ' regel(s)');
