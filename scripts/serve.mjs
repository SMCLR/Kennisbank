// Minimale statische server zonder dependencies: node scripts/serve.mjs [poort]
// Alleen voor lokaal gebruik (luistert op 127.0.0.1). Alleen-lezen: alleen GET en HEAD.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] || process.env.PORT || 8080);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8', '.png': 'image/png' };

// Dezelfde CSP als de meta-tag in index.html, plus frame-ancestors (werkt alleen als header).
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const SECURITY_HEADERS = {
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin'
};
// Mappen die nooit geserveerd worden.
const BLOCKED = /[\\/](node_modules|tests|scripts|secrets)([\\/]|$)/;

function send(res, status, body, extra) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' }, SECURITY_HEADERS, extra || {}));
  res.end(body);
}

export function resolveRequestPath(url) {
  let p;
  try { p = decodeURIComponent(new URL(url, 'http://x').pathname); } catch (e) { return null; }
  if (p.includes('\0')) return null;
  if (p.endsWith('/')) p += 'index.html';
  const file = path.resolve(root, '.' + path.sep + p);
  // Het pad moet binnen de projectmap blijven (niet alleen met dezelfde naam beginnen).
  if (file !== root && !file.startsWith(root + path.sep)) return null;
  const rel = path.relative(root, file);
  // Verborgen bestanden en mappen (.git, .claude, .env, ...) en interne mappen blokkeren.
  if (rel.split(path.sep).some((part) => part.startsWith('.'))) return null;
  if (BLOCKED.test(path.sep + rel)) return null;
  return file;
}

export function createServer() {
  return http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
    const file = resolveRequestPath(req.url);
    if (!file) return send(res, 403, 'Forbidden');
    fs.readFile(file, (err, buf) => {
      if (err) return send(res, 404, 'Not found');
      res.writeHead(200, Object.assign({ 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }, SECURITY_HEADERS));
      res.end(req.method === 'HEAD' ? undefined : buf);
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createServer().listen(port, '127.0.0.1', () => console.log(`Technical Reference op http://localhost:${port}/`));
}
