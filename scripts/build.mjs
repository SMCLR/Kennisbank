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

// Lichtgewicht gesplitste bestanden voor razendsnelle laadtijd op GitHub Pages / HTTP:
// 1. data/version.json (~90 B) voor live-update polling.
fs.writeFileSync(path.join(root, 'data', 'version.json'), JSON.stringify({
  schema: payload.schema,
  generatedAt: payload.generatedAt,
  version: payload.version,
  articles: exported.length,
  commands: commands.length
}));

// 2. data/boot.json (~2-3 KB): direct de startpagina + zijbalk tonen binnen <50 ms.
const catCounts = {};
exported.forEach((a) => { catCounts[a.category] = (catCounts[a.category] || 0) + 1; });
const recent8 = exported.slice()
  .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)) || a.title.localeCompare(b.title, 'nl'))
  .slice(0, 8)
  .map((a) => ({ slug: a.slug, title: a.title, description: a.description, category: a.category, updatedAt: a.updatedAt }));
fs.writeFileSync(path.join(root, 'data', 'boot.json'), JSON.stringify({
  schema: payload.schema,
  generatedAt: payload.generatedAt,
  version: payload.version,
  articlesCount: exported.length,
  commandsCount: commands.length,
  catCounts,
  recent: recent8
}));

// 3. data/cat/<categorie>-<bucket>.json: kleine artikel-buckets (~200-450 KB i.p.v. 3,8 MB)
// zodat elk artikel on-demand razendsnel opent en via hover-prefetch direct klaarstaat.
function slugBucket(slug, n) {
  if (n <= 1) return 0;
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % n;
}
const catDir = path.join(root, 'data', 'cat');
fs.mkdirSync(catDir, { recursive: true });
for (const old of fs.readdirSync(catDir)) {
  if (old.endsWith('.json')) fs.unlinkSync(path.join(catDir, old));
}
const byCat = {};
exported.forEach((a) => {
  if (!byCat[a.category]) byCat[a.category] = [];
  byCat[a.category].push(a);
});
const bucketCounts = {};
for (const [catId, list] of Object.entries(byCat)) {
  const n = list.length > 120 ? 8 : 1;
  bucketCounts[catId] = n;
  const buckets = Array.from({ length: n }, () => ({}));
  list.forEach((a) => { buckets[slugBucket(a.slug, n)][a.slug] = a; });
  buckets.forEach((map, idx) => {
    fs.writeFileSync(path.join(catDir, `${catId}-${idx}.json`), JSON.stringify({
      version: payload.version,
      articles: map
    }));
  });
}

// 4. data/index.json (v: 2): compacte lookup-gecodeerde metadata voor zoeken & categorieën.
function makeTable() {
  const arr = [], map = new Map();
  return {
    arr,
    id(v) {
      const s = v == null ? '' : String(v);
      let i = map.get(s);
      if (i === undefined) { i = arr.length; map.set(s, i); arr.push(s); }
      return i;
    }
  };
}
const tCat = makeTable(), tSub = makeTable(), tKind = makeTable(), tPlat = makeTable(),
  tDiff = makeTable(), tVer = makeTable(), tWp = makeTable();

const compactRows = exported.map((a) => {
  const cmdLines = [];
  const seenCmd = new Set();
  (a.commands || []).forEach((c) => {
    String(c.code || '').split('\n').forEach((l) => {
      const t = l.trim();
      if (t && t.charAt(0) !== '#' && !seenCmd.has(t)) {
        seenCmd.add(t);
        cmdLines.push(t.length > 80 ? t.slice(0, 80) : t);
      }
    });
  });
  return [
    a.slug,
    a.title,
    tCat.id(a.category),
    tSub.id(a.subcategory),
    tKind.id(a.kind),
    tPlat.id(a.platform),
    tDiff.id(a.difficulty),
    tVer.id(a.verification),
    (a.workProcesses || []).map((w) => tWp.id(w)),
    a.tags || [],
    a.tech || [],
    a.errorCodes || [],
    a.description || '',
    a.createdAt || '',
    a.updatedAt || '',
    cmdLines.slice(0, 6)
  ];
});
fs.writeFileSync(path.join(root, 'data', 'index.json'), JSON.stringify({
  v: 2,
  schema: payload.schema,
  generatedAt: payload.generatedAt,
  version: payload.version,
  commandsCount: commands.length,
  buckets: bucketCounts,
  t: { c: tCat.arr, s: tSub.arr, k: tKind.arr, p: tPlat.arr, d: tDiff.arr, v: tVer.arr, w: tWp.arr },
  rows: compactRows
}));

// 5. data/commands.json: losse commandolijst + vooraf berekende exacte artikel-matches per commando.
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

// Woordenlijst en leerpaden: losse JSON uit content/, gecontroleerd tegen de artikelen.
const slugSet = new Set(articles.map((a) => a.slug));
const gloss = JSON.parse(fs.readFileSync(path.join(root, "content", "woordenlijst.json"), "utf8"));
if (!Array.isArray(gloss) || gloss.some((x) => !x || !x.term || !x.uitleg)) problems.push("woordenlijst.json: elk item heeft term en uitleg nodig");
const paths = JSON.parse(fs.readFileSync(path.join(root, "content", "leerpaden.json"), "utf8"));
if (!Array.isArray(paths)) problems.push("leerpaden.json: moet een array zijn");
else paths.forEach((p) => (p.stappen || []).forEach((st) => { if (!slugSet.has(st)) problems.push("leerpaden.json: onbekend artikel " + st); }));
fs.writeFileSync(path.join(root, "data", "woordenlijst.json"), JSON.stringify(gloss));
fs.writeFileSync(path.join(root, "data", "leerpaden.json"), JSON.stringify(paths));

// Interactieve oefeningen (#/q/<slug>): content/quiz/<slug>.json -> data/quiz.json
const quizProblems = [];
const quizDir = path.join(root, "content", "quiz");
const quiz = {};
if (fs.existsSync(quizDir)) {
  for (const f of fs.readdirSync(quizDir).filter((x) => x.endsWith(".json")).sort()) {
    const slug = f.replace(/\.json$/, "");
    let q;
    try { q = JSON.parse(fs.readFileSync(path.join(quizDir, f), "utf8")); } catch (e) { quizProblems.push(`quiz/${f}: ongeldige JSON`); continue; }
    if (!slugSet.has(slug)) quizProblems.push(`quiz/${f}: geen artikel met slug ${slug}`);
    if (!Array.isArray(q.vragen) || !q.vragen.length) { quizProblems.push(`quiz/${f}: geen vragen`); continue; }
    q.vragen.forEach((v, i) => {
      const where = `quiz/${f} vraag ${i + 1}`;
      if (!v.vraag || !v.uitleg) quizProblems.push(where + ": vraag of uitleg ontbreekt");
      if (v.type === "meerkeuze") {
        if (!Array.isArray(v.opties) || v.opties.length < 2) quizProblems.push(where + ": minstens 2 opties nodig");
        else if (!Number.isInteger(v.antwoord) || v.antwoord < 0 || v.antwoord >= v.opties.length) quizProblems.push(where + ": antwoord-index ongeldig");
      } else if (v.type === "invul") {
        if (!Array.isArray(v.antwoord) || !v.antwoord.length || v.antwoord.some((x) => typeof x !== "string" || !x.trim())) quizProblems.push(where + ": antwoord moet een lijst met tekst zijn");
      } else quizProblems.push(where + ': onbekend type "' + v.type + '"');
    });
    quiz[slug] = { vragen: q.vragen };
  }
}
if (quizProblems.length) { console.error("QUIZ MISLUKT:\n - " + quizProblems.join("\n - ")); process.exit(1); }
fs.writeFileSync(path.join(root, "data", "quiz.json"), JSON.stringify(quiz));

const per = {};
articles.forEach((a) => { per[a.category] = (per[a.category] || 0) + 1; });
console.log(`OK: ${articles.length} artikelen uit ${files.length} bestanden, ${commands.length} commando's`);
console.log(per);
