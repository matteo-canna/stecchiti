// Server locale: serve i file del gioco e fa da ponte WebSocket tra schermo e telefoni.
// Non conosce le regole del gioco: smista solo messaggi. L'app Mac potrà riusarlo tale e quale.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'web');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const ROOM = /^[A-Z0-9]{4,8}$/;
const MAX_PADS = 30; // quattro giocano, gli altri stanno nel pubblico

export function lanAddress() {
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) for (const i of list || []) {
    if (i.family !== 'IPv4' || i.internal || i.address.startsWith('169.254.')) continue;
    let score = /^192\.168\./.test(i.address) ? 3 : /^10\./.test(i.address) ? 2 : /^172\.(1[6-9]|2\d|3[01])\./.test(i.address) ? 1 : 0;
    if (/^(en|eth|wlan|wl)/i.test(name)) score += 4;
    if (/^(utun|tun|tap|docker|br-|veth|vmnet|bridge)/i.test(name)) score -= 5;
    found.push({ address: i.address, score });
  }
  return found.sort((a, b) => b.score - a.score)[0]?.address || null;
}

export function createServer() {
  const rooms = new Map(); // codice -> { host, key, pads: Map(id -> ws) }
  let nextId = 1;

  const server = http.createServer(async (req, res) => {
    let p;
    try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
    if (p === '/api/info') {
      const ip = lanAddress(), port = server.address().port;
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ app: 'stecchiti', lan: ip ? `http://${ip}:${port}` : null }));
      return;
    }
    if (p === '/salute') { res.writeHead(200, { 'content-type': 'text/plain' }).end('ok'); return; } // per i servizi di hosting
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT + path.sep) || !MIME[path.extname(file)]) { res.writeHead(404).end('Non trovato'); return; }
    try {
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[path.extname(file)], 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }).end(data);
    } catch { res.writeHead(404).end('Non trovato'); }
  });

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 65536 }); // lo schermo manda anche la foto ricordo; ai telefoni bastano 8 KB
  const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };

  wss.on('connection', (ws, req) => {
    const q = new URL(req.url, 'http://x').searchParams, code = q.get('room') || '';
    ws.on('error', () => {});
    ws.alive = true; ws.on('pong', () => { ws.alive = true; });
    if (!ROOM.test(code)) return ws.close(4000, 'codice');
    if (q.get('role') === 'host') {
      const key = q.get('key') || '', old = rooms.get(code);
      if (!key || (old && old.key !== key)) return ws.close(4001, 'occupata');
      const room = old || { key, pads: new Map() };
      clearTimeout(room.gone);
      const prev = room.host; room.host = ws; rooms.set(code, room);
      if (prev) prev.close(4002, 'sostituito');
      for (const id of room.pads.keys()) send(ws, { c: id, e: 'open' });
      ws.on('message', (raw) => {
        let m; try { m = JSON.parse(raw); } catch { return; }
        const pad = room.pads.get(m?.c); if (!pad) return;
        if (m.e === 'close') pad.close(4003, 'chiuso'); else send(pad, JSON.stringify(m.d ?? null));
      });
      ws.on('close', () => {
        if (room.host !== ws) return;
        room.host = null;
        room.gone = setTimeout(() => { for (const p of room.pads.values()) p.close(4004, 'finita'); rooms.delete(code); }, 15000);
        room.gone.unref?.();
      });
    } else {
      const room = rooms.get(code);
      if (!room) return ws.close(4004, 'inesistente');
      if (room.pads.size >= MAX_PADS) return ws.close(4005, 'piena');
      const id = nextId++;
      room.pads.set(id, ws);
      send(room.host, { c: id, e: 'open' });
      let budget = 240, t = Date.now();
      ws.on('message', (raw) => {
        const now = Date.now(); budget = Math.min(240, budget + ((now - t) / 1000) * 120); t = now;
        if (budget < 1 || raw.length > 8192) return; budget--;
        let d; try { d = JSON.parse(raw); } catch { return; }
        send(room.host, { c: id, e: 'msg', d });
      });
      ws.on('close', () => { room.pads.delete(id); send(room.host, { c: id, e: 'close' }); });
    }
  });

  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 10000);
  beat.unref?.();
  server.on('close', () => clearInterval(beat));
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000, server = createServer();
  server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `La porta ${port} è occupata. Prova: PORT=3001 npm start` : e.message); process.exit(1); });
  server.listen(port, '0.0.0.0', () => {
    const ip = lanAddress();
    console.log(`\n  STECCHITI!\n\n  Apri sul grande schermo:  http://localhost:${port}\n  I telefoni entrano da:    ${ip ? `http://${ip}:${port}` : '(nessuna rete trovata: collega il computer al Wi-Fi)'}\n\n  Computer e telefoni devono stare sulla stessa rete Wi-Fi. Ctrl+C per chiudere.\n`);
  });
}
