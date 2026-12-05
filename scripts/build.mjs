// Bouwt data/articles.js en data/articles.json uit content/*.md
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const KB = require('../js/core.js');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'content');
const today = process.env.KB_TODAY || new Date().toISOString().slice(0, 10);

const regFile = path.join(root, 'data', 'added.json');
let registry = {};
try { registry = JSON.parse(fs.readFileSync(regFile, 'utf8')); } catch (e) { registry = {}; }
const slugFile = {};
const articles = [];
const problems = [];
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
for (const f of files) {
  const p = KB.parseBundle(fs.readFileSync(path.join(dir, f), 'utf8'), f);
  p.errors.forEach((e) => problems.push(e));
  p.items.forEach((meta, i) => {
    const b = KB.buildArticle(meta, { today });
    if (b.errors.length) problems.push(`${f} artikel ${i + 1} (${meta.title || '?'}): ${b.errors.join('; ')}`);
    else { articles.push(b.article); slugFile[b.article.slug] = f; }
    b.warnings.forEach((w) => console.warn(`waarschuwing ${f} artikel ${i + 1}: ${w}`));
  });
}
KB.checkSet(articles).forEach((x) => problems.push(x));

// Commandolijst voor de pagina Commando's (#/commandos)
const cmdFile = path.join(dir, 'commands.txt');
let commands = [];
if (fs.existsSync(cmdFile)) {
  const pc = KB.parseCommands(fs.readFileSync(cmdFile, 'utf8'));
  pc.errors.forEach((e) => problems.push('commands.txt ' + e));
  commands = pc.items;
}

articles.forEach((a) => {
  if (!a.sources.length && a.verification !== 'unverified') problems.push(`${a.slug}: geen bron en niet gemarkeerd als unverified`);
});

if (problems.length) {
  console.error('BUILD MISLUKT:\n - ' + problems.join('\n - '));
  process.exit(1);
}

// Tijdstip van toevoegen: eerste keer dat een slug gebouwd wordt, wordt het vastgelegd in data/added.json
// (eerste registratie gebruikt de wijzigingstijd van het bronbestand). Daarna blijft het stabiel.
const nowIso = new Date().toISOString();
articles.forEach((a) => {
  if (!registry[a.slug]) {
    let t = nowIso;
    try { t = fs.statSync(path.join(dir, slugFile[a.slug])).mtime.toISOString(); } catch (e) { /* nu */ }
    registry[a.slug] = t;
  }
  a.createdAt = registry[a.slug];
  if (String(a.updatedAt).length <= 10) a.updatedAt = a.createdAt;
});
Object.keys(registry).forEach((s) => { if (!slugFile[s]) delete registry[s]; });
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(regFile, JSON.stringify(registry, null, 1) + String.fromCharCode(10));

articles.sort((a, b) => a.title.localeCompare(b.title, 'nl'));
const payload = {
  schema: KB.SCHEMA,
  generatedAt: new Date().toISOString(),
  version: Date.now().toString(36),
  articles: articles.map(KB.toExport),
  commands
};
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data', 'articles.json'), JSON.stringify(payload, null, 1));
fs.writeFileSync(path.join(root, 'data', 'articles.js'), 'window.KB_DATA = ' + JSON.stringify(payload) + ';\n');
const per = {};
articles.forEach((a) => { per[a.category] = (per[a.category] || 0) + 1; });
console.log(`OK: ${articles.length} artikelen uit ${files.length} bestanden, ${commands.length} commando's`);
console.log(per);
