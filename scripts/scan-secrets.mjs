// Eenvoudige geheimenscanner zonder dependencies: node scripts/scan-secrets.mjs [map]
// Zoekt naar patronen van echte sleutels en tokens. Exitcode 1 bij een vondst.
// Vondsten worden gemaskeerd getoond, zodat de scan zelf geen geheim lekt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] || path.join(here, '..'));
const SKIP_DIRS = new Set(['.git', 'node_modules', '.claude', '.impeccable']);
const SKIP_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.ico', '.webp', '.woff', '.woff2', '.zip']);

// Patronen van bekende tokenformaten. Voorbeeldwaarden in artikelen met <placeholder> of xxx vallen er niet onder.
export const RULES = [
  { id: 'private-key', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED |PGP )?PRIVATE KEY(?: BLOCK)?-----\s*\n\s*[A-Za-z0-9+/=]{40,}/ },
  { id: 'aws-access-key', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { id: 'github-token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{60,}\b/ },
  { id: 'slack-token', re: /\bxox[abprs]-[A-Za-z0-9-]{20,}\b/ },
  { id: 'google-api-key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: 'stripe-live-key', re: /\b(?:sk|rk)_live_[0-9A-Za-z]{20,}\b/ },
  { id: 'jwt', re: /\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{20,}\b/ },
  { id: 'connection-string-password', re: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^\s:@/]+:(?!<|\$\{|\{\{|\*|x{3})[^\s@/]{8,}@/i },
  { id: 'env-assignment', re: /^\s*(?:export\s+)?[A-Z0-9_]*(?:SECRET|PASSWORD|PASSWD|API_KEY|ACCESS_KEY|PRIVATE_KEY|TOKEN)[A-Z0-9_]*\s*=\s*['"]?(?!<|\$|\{|changeme|example|voorbeeld|xxx|\*)[A-Za-z0-9+/_\-.]{16,}['"]?\s*$/m }
];

// Voorbeeldwaarden in artikelen (bijv. "VervangDoorSecret", "kies-een-sterk-wachtwoord" of een
// bestandspad zoals /run/secrets/db) zijn geen echte geheimen en worden overgeslagen.
const PLACEHOLDER = /vervang|kies-een|voorbeeld|example|placeholder|your[-_]|jouw|changeme|dummy|redacted|<[^>]+>/i;
function isPlaceholder(match) {
  const value = match.replace(/^[^=]*=\s*['"]?/, '');
  return PLACEHOLDER.test(match) || value.startsWith('/');
}

function mask(s) {
  const t = s.trim();
  return t.length <= 8 ? '***' : t.slice(0, 4) + '…' + t.slice(-2) + ` (${t.length} tekens)`;
}

export function scanText(text) {
  const hits = [];
  for (const rule of RULES) {
    const re = new RegExp(rule.re.source, rule.re.flags.includes('g') ? rule.re.flags : rule.re.flags + 'g');
    let m;
    while ((m = re.exec(text))) {
      if (m[0].length === 0) { re.lastIndex++; continue; }
      if (isPlaceholder(m[0])) continue;
      const line = text.slice(0, m.index).split('\n').length;
      hits.push({ rule: rule.id, line, sample: mask(m[0]) });
    }
  }
  return hits;
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) yield* walk(path.join(dir, e.name)); }
    else if (e.isFile() && !SKIP_EXT.has(path.extname(e.name).toLowerCase())) yield path.join(dir, e.name);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let total = 0, files = 0;
  for (const f of walk(root)) {
    files++;
    const rel = path.relative(root, f);
    // Bestanden die zelf geheimen zouden kunnen bevatten, mogen niet eens bestaan in de repository.
    if (/^\.env(\.|$)/.test(path.basename(f)) || /\.(pem|key|p12|pfx)$/i.test(f)) {
      console.error(`GEVONDEN ${rel}: gevoelig bestandstype; hoort niet in de repository`);
      total++;
      continue;
    }
    let text;
    try { text = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
    for (const h of scanText(text)) {
      console.error(`GEVONDEN ${rel}:${h.line} [${h.rule}] ${h.sample}`);
      total++;
    }
  }
  if (total) { console.error(`\n${total} mogelijk geheim(en) in ${files} bestanden. Verwijder ze, en trek ze in als ze ooit gedeeld zijn.`); process.exit(1); }
  console.log(`Geheimenscan OK: ${files} bestanden, geen vondsten.`);
}
