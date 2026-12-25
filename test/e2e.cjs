// Prova completa con browser veri: node test/e2e.cjs lan | p2p | online | https://indirizzo/   (serve Playwright)
const { chromium, devices } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const jsQR = require('jsqr'), { PNG } = require('pngjs');
const mode = process.argv[2] || 'lan';
const ok = (t) => console.log(`  ok  [${mode}] ${t}`);

(async () => {
  const closers = []; let base, peerOpt = null;
  if (mode.startsWith('http')) base = mode; // sito già pubblicato
  else if (mode === 'lan') {
    const { createServer } = await import('../server.js'); const s = createServer();
    await new Promise((r) => s.listen(0, r)); base = `http://localhost:${s.address().port}/`; closers.push(() => { s.closeAllConnections(); s.close(); });
  } else { // sito statico puro, come online
    const root = path.join(__dirname, '../web'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
    const s = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }).end(d))); });
    await new Promise((r) => s.listen(0, r)); base = `http://localhost:${s.address().port}/`; closers.push(() => { s.closeAllConnections(); s.close(); });
    if (mode === 'p2p') { const { PeerServer } = require('peer'); let srv; await new Promise((r) => { PeerServer({ port: 9917, host: '127.0.0.1', path: '/x' }, (v) => { srv = v; r(); }); }); peerOpt = { host: '127.0.0.1', port: 9917, path: '/x', secure: false, config: { iceServers: [] } }; closers.push(() => srv.close()); }
  }
  const browser = await chromium.launch(); closers.push(() => browser.close());
  const errors = [];
  const watch = (p, n) => p.on('pageerror', (e) => errors.push(`${n}: ${e.message}`));
  const prep = async (ctx) => { if (peerOpt) await ctx.addInitScript((o) => { window.STECCHITI_PEER = o; }, peerOpt); return ctx; };
  try {
    const hc = await prep(await browser.newContext({ viewport: { width: 1280, height: 720 } })), host = await hc.newPage(); watch(host, 'schermo');
    await host.goto(base); await host.waitForFunction(() => window.__stecchiti?.net.url, null, { timeout: 15000 });
    const S = (fn, a) => host.evaluate(fn, a), until = (fn, a) => host.waitForFunction(fn, a, { timeout: 12000 });
    await host.waitForTimeout(300);
    const real = await S(() => __stecchiti.net.url), png = PNG.sync.read(await host.screenshot()), qr = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
    assert.equal(qr?.data, real); ok('il QR sullo schermo si legge e porta a ' + real.replace(/#.*/, '#…'));
    const url = base + 'pad.html' + real.slice(real.indexOf('#'));

    const phone = async (name) => {
      const { defaultBrowserType, ...d } = devices['iPhone 13 landscape']; const c = await prep(await browser.newContext(d)), p = await c.newPage(); watch(p, name); p.setDefaultTimeout(15000);
      await p.goto(url); await p.waitForSelector('#p-crea:not([hidden])'); await p.fill('#nome', name); await p.click('#b-entra'); return p;
    };
    const [a, b] = await Promise.all([phone('Anna'), phone('Bruno')]);
    await until(() => __stecchiti.match.players.length === 2); await a.waitForSelector('#comandi:not([hidden])'); await b.waitForSelector('#comandi:not([hidden])');
    assert.equal(await S(() => new Set(__stecchiti.match.players.map((p) => p.ink)).size), 2); ok('due telefoni entrano, con inchiostri diversi');

    // multitouch vero: levetta + salto insieme
    const slot = await S(() => __stecchiti.match.players.find((p) => p.name === 'Anna').slot);
    const cdp = await a.context().newCDPSession(a), vp = a.viewportSize();
    const btn = await a.evaluate(() => { const c = document.getElementById('tasti').getBoundingClientRect(), R = Math.min(c.height * 0.155, c.width * 0.075, 64), gap = R * 1.55; return { x: c.width - gap - R - 28, y: c.height * 0.58, gap }; });
    const F = (s) => S((q) => { const f = __stecchiti.match.sim.fighters.find((g) => g.slot === q); return { x: f.x, y: f.y, vx: f.vx, vy: f.vy }; }, s);
    const L = { x: 120, y: vp.height * 0.6, id: 1 }, before = await F(slot);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [L] });
    const L2 = { ...L, x: L.x + 90 }; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [L2] });
    await until(([s, x]) => __stecchiti.match.sim.fighters.find((g) => g.slot === s).x > x + 60, [slot, before.x]);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [L2, { x: btn.x, y: btn.y + btn.gap, id: 2 }] });
    await until((s) => __stecchiti.match.sim.fighters.find((g) => g.slot === s).y < 740, slot);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await until((s) => Math.abs(__stecchiti.match.sim.fighters.find((g) => g.slot === s).vx) < 5, slot); ok('levetta e salto insieme muovono l’omino; al rilascio si ferma');


    const [c, d] = await Promise.all([phone('Carla'), phone('Dino')]); await until(() => __stecchiti.match.players.length === 4);
    const e = await phone('Elena'); await e.waitForFunction(() => /piena/.test(document.getElementById('nota').textContent)); assert.equal(await S(() => __stecchiti.match.players.length), 4); ok('quattro dentro, il quinto viene avvisato');
    await e.context().close(); await c.context().close(); await d.context().close();
    await host.waitForFunction(() => __stecchiti.match.players.length === 2, null, { timeout: 20000 }); ok('chi se ne va libera il posto');

    await a.click('text=Sono pronto'); await b.click('text=Sono pronto');
    await until(() => __stecchiti.match.phase === 'fight'); ok('tutti pronti: la partita parte da sola');

    await S(() => { __stecchiti.match.get(__stecchiti.match.players[0].slot).wins = 2; });
    await a.reload(); await a.waitForSelector('#comandi:not([hidden])');
    assert.deepEqual(await S(() => __stecchiti.match.players.map((p) => [p.name, p.connected]).sort()), [['Anna', true], ['Bruno', true]]); assert.equal(await S(() => __stecchiti.match.players[0].wins), 2); ok('telefono ricaricato: rientra nello stesso posto con i suoi punti');

    await S(() => { const m = __stecchiti.match; m.target = 3; m.sim.kill(m.sim.fighters[1], 'colpo'); });
    await until(() => __stecchiti.match.phase === 'final'); await a.click('text=Rivincita'); await until(() => __stecchiti.match.phase === 'fight'); ok('vittoria, schermata finale e rivincita dal telefono');

    await host.reload(); await until(() => window.__stecchiti?.match.players.length === 2);
    assert.equal(await S(() => __stecchiti.net.url), real); ok('schermo ricaricato: stesso codice, i telefoni rientrano da soli');
    assert.deepEqual(errors, []); ok('nessun errore JavaScript');
  } finally { for (const f of closers.reverse()) await f(); }
  process.exit(0);
})().catch((e) => { console.error(`  FALLITO [${mode}]`, e.message); process.exit(1); });
