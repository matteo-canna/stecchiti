// Quinta prova con browser veri (tenuta): scheda nascosta, schermo ricaricato a metà partita, errori, canale veloce, telefono a riposo. node test/e2e5.cjs p2p | https://indirizzo/
const { chromium, devices } = require('playwright'), assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const mode = process.argv[2] || 'p2p', ok = (t) => console.log(`  ok  [${mode.replace(/^https?:\/\//, '')}] ${t}`);

(async () => {
  let base = mode, po = null; const closers = [];
  if (mode === 'p2p') {
    const root = path.join(__dirname, '../web'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
    const s = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }).end(d))); });
    await new Promise((r) => s.listen(0, r)); base = `http://localhost:${s.address().port}/`; closers.push(() => { s.closeAllConnections(); s.close(); });
    const { PeerServer } = require('peer'); let srv; await new Promise((r) => { PeerServer({ port: 9919, host: '127.0.0.1', path: '/x' }, (v) => { srv = v; r(); }); }); po = { host: '127.0.0.1', port: 9919, path: '/x', secure: false, config: { iceServers: [] } }; closers.push(() => srv.close());
  }
  const browser = await chromium.launch(), errors = [], { defaultBrowserType, ...d } = devices['iPhone 13 landscape']; closers.push(() => browser.close());
  const open = async (o, name) => { const c = await browser.newContext({ locale: 'it-IT', ...o }); await c.addInitScript((p) => { if (p) window.STECCHITI_PEER = p; const C = RTCPeerConnection.prototype, f = C.createDataChannel; C.createDataChannel = function (n, k) { const ch = f.call(this, n, k); if (n === 'comandi') { window.__svelto = ch; window.__arrivi = 0; ch.addEventListener('message', () => { window.__arrivi++; }); } return ch; }; }, po); const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); return p; };
  try {
    const host = await open({ viewport: { width: 1280, height: 720 } }, 'schermo'); await host.goto(base); await host.waitForFunction(() => window.__stecchiti?.net.url);
    const S = (f, a) => host.evaluate(f, a), until = (f, a) => host.waitForFunction(f, a, { timeout: 20000 }), code = await S(() => __stecchiti.net.code);
    const phone = async (name) => { const p = await open(d, name); await p.goto(`${base}pad.html#${code}`); await p.waitForSelector('#p-crea:not([hidden])'); await p.fill('#nome', name); await p.locator('#nome').blur(); await p.click('#b-entra'); await p.waitForSelector('#comandi:not([hidden])'); return p; };
    const [a, b] = await Promise.all([phone('Anna'), phone('Bruno')]); await until(() => __stecchiti.match.players.length === 2);
    await a.waitForFunction(() => window.__svelto?.readyState === 'open'); const spot = await a.evaluate(async () => { const m = await import('./js/padlayout.js'), q = document.getElementById('tasti').getBoundingClientRect(); return m.layout(q.width, q.height, { t: 0, r: 0, b: 0, l: 0 }, m.cleanCfg(null)).btns.find((k) => k.name === 'Salta'); });
    await S(() => { window.__salti = 0; const f = __stecchiti.match.onEvent; __stecchiti.match.onEvent = (e) => { if (e.type === 'jump') window.__salti++; f(e); }; }); for (let i = 0; i < 5; i++) { await a.touchscreen.tap(spot.x, spot.y); await a.waitForTimeout(700); } assert.equal(await S(() => window.__salti), 5); assert.ok(await S(() => window.__arrivi) >= 5); ok('canale veloce: cinque tocchi, cinque salti, nessun doppione');

    const disegni = await a.evaluate(async () => { const c = document.getElementById('tasti').getContext('2d'), f = c.clearRect; let n = 0; c.clearRect = function (...q) { n++; return f.apply(this, q); }; await new Promise((r) => setTimeout(r, 1000)); c.clearRect = f; return n; }); assert.ok(disegni < 5, `${disegni} disegni in un secondo`); ok('telefono fermo: non ridisegna niente');

    await a.click('text=Sono pronto'); await b.click('text=Sono pronto'); await until(() => __stecchiti.match.phase === 'fight'); await S(() => { __stecchiti.match.sim.fighters.forEach((f) => { f.invuln = 60; }); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await until(() => !!__stecchiti.match.paused); await S(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await a.click('text=Riprendi'); await until(() => !__stecchiti.match.paused); ok('scheda nascosta: il gioco va in pausa da solo');

    await S(() => { const m = __stecchiti.match; m.replays = false; const w = m.players.find((p) => p.name === 'Anna'), o = m.sim.fighters.find((f) => f.slot !== w.slot); w.wins = 1; m.sim.kill(o, 'colpo'); }); await until(() => __stecchiti.match.round === 2 && __stecchiti.match.phase === 'count');
    await host.reload(); await until(() => window.__stecchiti?.match.players.length === 2); assert.match(await host.textContent('#b-ripresa'), /Riprendi la partita: Anna 2/); await host.click('#b-ripresa'); await until(() => __stecchiti.match.phase === 'fight'); assert.deepEqual(await S(() => __stecchiti.match.players.map((p) => [p.name, p.wins]).sort()), [['Anna', 2], ['Bruno', 0]]); assert.equal(await S(() => __stecchiti.match.round), 2); ok('schermo ricaricato a metà partita: si riprende con gli stessi punti');

    await S(() => { const R = __stecchiti.renderer, f = R.draw.bind(R); let n = 0; R.draw = (...q) => { if (n++ < 10) throw new Error('prova'); return f(...q); }; }); const t0 = await S(() => __stecchiti.match.sim.time); await until((t) => __stecchiti.match.phase !== 'fight' || __stecchiti.match.sim.time > t + 0.5, t0); await until(() => __stecchiti.diario.text().includes('prova')); ok('un errore nel disegno non ferma il gioco, e finisce nel riepilogo');
    assert.deepEqual(errors, []); ok('nessun errore JavaScript');
  } finally { for (const f of closers.reverse()) await f(); }
  process.exit(0);
})().catch((e) => { console.error(`  FALLITO [${mode}]`, e.message.slice(0, 700)); process.exit(1); });
