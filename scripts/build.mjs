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
const exported = articles.map(KB.toExport);
const payload = {
  schema: KB.SCHEMA,
  generatedAt: new Date().toISOString(),
  version: Date.now().toString(36),
  articles: exported,
  commands
};
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data', 'articles.json'), JSON.stringify(payload));
fs.writeFileSync(path.join(root, 'data', 'articles.js'), 'window.KB_DATA = ' + JSON.stringify(payload) + ';\n');

// Lichtgewicht gesplitste bestanden voor snelle laadtijd op GitHub Pages / HTTP:
// 1. data/version.json (~90 B) voor live-update polling zonder 17 MB te downloaden.
fs.writeFileSync(path.join(root, 'data', 'version.json'), JSON.stringify({
  schema: payload.schema,
  generatedAt: payload.generatedAt,
  version: payload.version,
  articles: exported.length,
  commands: commands.length
}));

// 2. data/index.json: alleen metadata + korte commando-regels voor startpagina, categorieën en zoeken.
const indexArticles = exported.map((a) => {
  const cmdLines = [];
  const seenCmd = new Set();
  (a.commands || []).forEach((c) => {
    String(c.code || '').split('\n').forEach((l) => {
      const t = l.trim();
      if (t && t.charAt(0) !== '#' && !seenCmd.has(t)) {
        seenCmd.add(t);
        cmdLines.push(t);
      }
    });
  });
  return {
    slug: a.slug,
    title: a.title,
    category: a.category,
    subcategory: a.subcategory,
    kind: a.kind,
    platform: a.platform,
    difficulty: a.difficulty,
    verification: a.verification,
    workProcesses: a.workProcesses,
    tags: a.tags,
    tech: a.tech,
    errorCodes: a.errorCodes,
    description: a.description,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    commands: cmdLines.slice(0, 12).map((l) => (l.length > 160 ? l.slice(0, 160) : l))
  };
});
fs.writeFileSync(path.join(root, 'data', 'index.json'), JSON.stringify({
  schema: payload.schema,
  generatedAt: payload.generatedAt,
  version: payload.version,
  commandsCount: commands.length,
  articles: indexArticles
}));

// 3. data/commands.json: losse commandolijst + vooraf berekende exacte artikel-matches per commando.
const normCmd = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const cmdToSlugs = new Map();
exported.forEach((a) => {
  (a.commands || []).forEach((b) => {
    String(b.code || '').split('\n').forEach((l) => {
      const k = normCmd(l);
      if (!k || k.charAt(0) === '#') return;
      let list = cmdToSlugs.get(k);
      if (!list) { list = []; cmdToSlugs.set(k, list); }
      if (list[list.length - 1] !== a.slug) list.push(a.slug);
    });
  });
});
const commandsWithRefs = commands.map((c) => {
  const first = normCmd(String(c.cmd || '').split('\n')[0]);
  const refs = cmdToSlugs.get(first);
  return refs && refs.length ? Object.assign({}, c, { articles: refs }) : c;
});
fs.writeFileSync(path.join(root, 'data', 'commands.json'), JSON.stringify({
  version: payload.version,
  commands: commandsWithRefs
}));

// 4. data/cat/<categorie>.json: volledige artikelen per categorie (on-demand geladen bij openen artikel).
const catDir = path.join(root, 'data', 'cat');
fs.mkdirSync(catDir, { recursive: true });
const byCat = {};
exported.forEach((a) => {
  if (!byCat[a.category]) byCat[a.category] = {};
  byCat[a.category][a.slug] = a;
});
for (const [catId, map] of Object.entries(byCat)) {
  fs.writeFileSync(path.join(catDir, catId + '.json'), JSON.stringify({
    version: payload.version,
    articles: map
  }));
}

// Woordenlijst en leerpaden: losse JSON uit content/, gecontroleerd tegen de artikelen.
const slugSet = new Set(articles.map((a) => a.slug));
const gloss = JSON.parse(fs.readFileSync(path.join(root, "content", "woordenlijst.json"), "utf8"));
if (!Array.isArray(gloss) || gloss.some((x) => !x || !x.term || !x.uitleg)) problems.push("woordenlijst.json: elk item heeft term en uitleg nodig");
const paths = JSON.parse(fs.readFileSync(path.join(root, "content", "leerpaden.json"), "utf8"));
if (!Array.isArray(paths)) problems.push("leerpaden.json: moet een array zijn");
else paths.forEach((p) => (p.stappen || []).forEach((st) => { if (!slugSet.has(st)) problems.push("leerpaden.json: onbekend artikel " + st); }));
fs.writeFileSync(path.join(root, "data", "woordenlijst.json"), JSON.stringify(gloss));
fs.writeFileSync(path.join(root, "data", "leerpaden.json"), JSON.stringify(paths));

const per = {};
articles.forEach((a) => { per[a.category] = (per[a.category] || 0) + 1; });
console.log(`OK: ${articles.length} artikelen uit ${files.length} bestanden, ${commands.length} commando's`);
console.log(per);
