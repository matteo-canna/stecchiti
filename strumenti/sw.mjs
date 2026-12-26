// Prepara web/sw.js, che tiene il gioco salvato sul dispositivo: node strumenti/sw.mjs   (da rifare a ogni modifica in web/; npm test controlla)
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web'), all = (d) => readdirSync(path.join(WEB, d)).sort().flatMap((n) => { const p = d ? `${d}/${n}` : n; return statSync(path.join(WEB, p)).isDirectory() ? all(p) : [p]; });
// jsQR pesa e serve solo per inquadrare il QR da dentro la pagina: si scarica quando occorre.
export function prepara() {
  const files = all('').filter((f) => f !== 'sw.js' && f !== 'vendor/jsqr.min.js' && !f.endsWith('.md')), h = createHash('sha256'); for (const f of files) h.update(f + '\0').update(readFileSync(path.join(WEB, f)));
  return `// Generato da strumenti/sw.mjs: non modificare a mano.
// Il gioco si apre dalla copia salvata sul dispositivo; una versione nuova si scarica tutta insieme e si usa dalla volta dopo.
const V = 'stecchiti-${h.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('stecchiti-') && k !== V).map((k) => caches.delete(k))))));
self.addEventListener('message', (e) => { if (e.data === 'vai') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), base = new URL('./', self.location.href); if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const f = u.pathname.slice(base.pathname.length) || 'index.html'; if (!FILES.includes(f)) return;
  e.respondWith(caches.open(V).then((c) => c.match(new URL(f, base).href)).then((r) => r || fetch(e.request)));
});
`;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) writeFileSync(path.join(WEB, 'sw.js'), prepara());
