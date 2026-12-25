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
    const hc = await prep(await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'it-IT' })), host = await hc.newPage(); watch(host, 'schermo');
    await host.goto(base); await host.waitForFunction(() => window.__stecchiti?.net.url, null, { timeout: 15000 });
    const gioco = async (g, k) => { await host.click(`#gruppi [data-k=${k}]`); await host.click(`#giochi [data-g=${g}]`); };
    const S = (fn, a) => host.evaluate(fn, a), until = (fn, a) => host.waitForFunction(fn, a, { timeout: 12000 });
    await host.waitForTimeout(300);
    const real = await S(() => __stecchiti.net.url), png = PNG.sync.read(await host.screenshot()), qr = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
    assert.equal(qr?.data, real); ok('il QR sullo schermo si legge e porta a ' + real.replace(/#.*/, '#…'));
    const url = base + 'pad.html' + real.slice(real.indexOf('#'));

    await host.click('#b-regole'); await host.click('[data-regola=max] [data-v="4"]'); await host.click('#b-regole-ok');
    const phone = async (name) => {
      const { defaultBrowserType, ...d } = devices['iPhone 13 landscape']; const c = await prep(await browser.newContext({ ...d, locale: 'it-IT' })), p = await c.newPage(); watch(p, name); p.setDefaultTimeout(15000);
      await p.goto(url); await p.waitForSelector('#p-crea:not([hidden])'); await p.fill('#nome', name);
      if (name === 'Anna') { await p.click('#b-disegna'); const r = await p.locator('#tela').boundingBox(); await p.mouse.move(r.x + r.width * 0.3, r.y + r.height * 0.3); await p.mouse.down(); await p.mouse.move(r.x + r.width * 0.7, r.y + r.height * 0.4, { steps: 6 }); await p.mouse.up(); await p.click('#d-fatto'); }
      await p.click('#b-entra'); return p;
    };
    const [a, b] = await Promise.all([phone('Anna'), phone('Bruno')]);
    await until(() => __stecchiti.match.players.length === 2); await a.waitForSelector('#comandi:not([hidden])'); await b.waitForSelector('#comandi:not([hidden])');
    assert.equal(await S(() => new Set(__stecchiti.match.players.map((p) => p.ink)).size), 2); ok('due telefoni entrano, con inchiostri diversi');
    assert.ok(await S(() => { const [x, y] = ['Anna', 'Bruno'].map((n) => __stecchiti.match.players.find((p) => p.name === n)); return x.art.s[0].length > 7 && y.art === null; })); ok('la faccia disegnata sul telefono arriva sullo schermo');

    // multitouch vero: levetta + salto insieme
    const slot = await S(() => __stecchiti.match.players.find((p) => p.name === 'Anna').slot);
    const cdp = await a.context().newCDPSession(a), vp = a.viewportSize();
    const spots = (pg) => pg.evaluate(async () => { const m = await import('./js/padlayout.js'); const r = document.getElementById('tasti').getBoundingClientRect(); let cfg = null; try { cfg = JSON.parse(localStorage.getItem('stecchiti.comandi')); } catch { /* */ } const g = m.layout(r.width, r.height, { t: 0, r: 0, b: 0, l: 0 }, m.cleanCfg(cfg)); return { stick: g.stick, throwR: g.throwR, jump: g.btns.find((b) => b.name === 'Salta') }; });
    const btn = (await spots(a)).jump;
    const F = (s) => S((q) => { const f = __stecchiti.match.sim.fighters.find((g) => g.slot === q); return { x: f.x, y: f.y, vx: f.vx, vy: f.vy }; }, s);
    const L = { x: 120, y: vp.height * 0.6, id: 1 }, before = await F(slot);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [L] });
    const L2 = { ...L, x: L.x + 90 }; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [L2] });
    await until(([s, x]) => __stecchiti.match.sim.fighters.find((g) => g.slot === s).x > x + 60, [slot, before.x]);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [L2, { x: btn.x, y: btn.y, id: 2 }] });
    await until((s) => __stecchiti.match.sim.fighters.find((g) => g.slot === s).y < 740, slot);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await until((s) => Math.abs(__stecchiti.match.sim.fighters.find((g) => g.slot === s).vx) < 5, slot); await a.waitForFunction(() => /Prova 2 di 8/.test(document.getElementById('prova').textContent)); ok('levetta e salto insieme muovono l’omino; al rilascio si ferma');


    // impostazioni: levetta a destra, poi il lato destro muove e il sinistro salta
    await a.click('#b-imp'); await a.click('#i-dx'); await a.fill('#i-sens', '100'); await a.click('#f-imp .entra');
    const sp = await spots(a); assert.ok(sp.stick.x > vp.width / 2 && sp.jump.x < vp.width / 2);
    const b2 = await F(slot), R1 = { x: sp.stick.x, y: sp.stick.y, id: 1 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [R1] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...R1, x: R1.x - 40 }] });
    await until(([s, x]) => __stecchiti.match.sim.fighters.find((g) => g.slot === s).x < x - 60, [slot, b2.x]);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...R1, x: R1.x - 40 }, { x: sp.jump.x, y: sp.jump.y, id: 2 }] });
    await until((s) => __stecchiti.match.sim.fighters.find((g) => g.slot === s).y < 740, slot);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); ok('impostazioni: comandi invertiti e sensibilità cambiata');

    const [c, d] = await Promise.all([phone('Carla'), phone('Dino')]); await until(() => __stecchiti.match.players.length === 4);
    const e = await phone('Elena'); await e.waitForSelector('#p-pubblico:not([hidden])'); assert.equal(await S(() => __stecchiti.match.players.length), 4);
    await until(() => __stecchiti.match.crowd.size === 1); ok('quattro dentro, il quinto va nel pubblico');
    await c.context().close(); await d.context().close();
    await host.waitForFunction(() => __stecchiti.match.players.length === 2, null, { timeout: 20000 }); ok('chi se ne va libera il posto');
    await a.click('#b-emo'); await a.click('text=Balla'); await until((s) => __stecchiti.match.sim.fighters.find((g) => g.slot === s).emo === 'balla', slot); ok('provocazione dal telefono');
    await host.click('#b-regole'); await host.click('[data-regola=tour] [data-v="3"]'); await host.click('[data-regola=mut] [data-v="2"]'); await host.click('#mutatori [data-k=giganti]'); await host.click('#b-regole-ok');

    await host.click('#modi button[data-m=facile]'); await host.click('#modi button[data-m=difficile]');
    await a.click('text=Sono pronto'); await b.click('text=Sono pronto');
    await until(() => __stecchiti.match.phase === 'fight'); assert.ok(await S(() => !!__stecchiti.match.sim.arena.hint && __stecchiti.match.sim.K === 1.5)); ok('tutti pronti: la partita parte da sola, in modalità difficile');

    await a.click('#b-pausa'); await until(() => __stecchiti.match.paused?.name === 'Anna'); await host.waitForSelector('#pausa:not([hidden])'); const t0 = await S(() => __stecchiti.match.sim.time);
    await b.click('text=Riprendi'); await until((t) => __stecchiti.match.sim.time > t, t0); ok('pausa da un telefono, ripresa dall’altro');
    await S(() => { const m = __stecchiti.match; m.openBallot(); m.ballot.o[1] = 'merenda'; m.sim.fighters.forEach((f) => { f.invuln = 60; }); }); await e.click('.voto:nth-child(2)');
    await until(() => __stecchiti.match.sim.pickups.some((p) => p.kind === 'merenda')); ok('il pubblico vota e l’oggetto cade');

    await S(() => { __stecchiti.match.get(__stecchiti.match.players[0].slot).wins = 2; __stecchiti.match.sim.fighters[0].fury = 100; });
    await a.reload(); await a.waitForSelector('#comandi:not([hidden])');
    assert.deepEqual(await S(() => __stecchiti.match.players.map((p) => [p.name, p.connected]).sort()), [['Anna', true], ['Bruno', true]]); assert.equal(await S(() => __stecchiti.match.players[0].wins), 2); ok('telefono ricaricato: rientra nello stesso posto con i suoi punti');

    await S(() => { const m = __stecchiti.match; m.target = 3; m.sim.kill(m.sim.fighters[1], 'colpo'); });
    await until(() => __stecchiti.match.phase === 'replay'); await b.click('text=Salta'); await until(() => __stecchiti.match.phase === 'final'); await a.waitForSelector('text=/Il tuo voto/'); await a.waitForSelector('text=/Torneo, partita 1 di 3/');
    await a.waitForFunction(() => JSON.parse(localStorage.getItem('stecchiti.carriera')).partite === 1); await a.click('text=Prossima partita'); await until(() => __stecchiti.match.phase === 'fight'); ok('vittoria, replay saltato, pagella e rivincita dal telefono');
    await a.waitForFunction(() => document.getElementById('t-segnale').dataset.n); assert.ok(await S(() => [...__stecchiti.pads.values()].every((p) => Number.isFinite(p.rtt)))); ok('il telefono misura il collegamento');

    await S(() => __stecchiti.match.toLobby()); await gioco('prof', 'insieme'); await a.click('text=Sono pronto'); await b.click('text=Sono pronto'); await until(() => __stecchiti.match.phase === 'fight' && __stecchiti.match.sim.fighters.some((f) => f.boss));
    await a.waitForSelector('text=/Vite: 2/'); await S(() => { const s = __stecchiti.match.sim; s.kill(s.fighters.find((f) => f.boss), 'colpo'); }); await until(() => __stecchiti.match.phase === 'replay'); await a.click('text=Salta >> nth=0'); await a.waitForSelector('text=/Promossi/'); ok('tutti contro il Professore');
    await a.click('text=Foto ricordo'); await a.waitForSelector('#foto img'); assert.ok(await a.evaluate(() => document.querySelector('#foto img').naturalWidth === 1080)); await a.click('#foto >> text=Chiudi'); ok('foto ricordo sul telefono');

    await S(() => __stecchiti.match.toLobby()); await gioco('anno', 'insieme'); await host.click('#b-mese'); assert.equal(await host.locator('#mesi button:not([disabled])').count(), 1); await host.click('#b-anno-ok');
    await S(() => __stecchiti.match.start()); await until(() => __stecchiti.match.phase === 'fight' && __stecchiti.match.foes().length); await S(() => { const m = __stecchiti.match; m.wave = 9; for (const f of m.foes()) m.sim.kill(f, 'colpo'); });
    await until(() => __stecchiti.match.phase === 'replay'); await a.click('text=Salta >> nth=0'); await a.click('text=Avanti: Ottobre'); await until(() => __stecchiti.match.mese === 1 && __stecchiti.match.phase === 'fight'); ok('anno scolastico: superato settembre si passa a ottobre');
    await S(() => __stecchiti.match.toLobby()); await host.click('#b-subito'); await a.waitForSelector('text=/Solo pugni e calci/'); await until(() => __stecchiti.match.phase === 'fight');
    await S((s) => { const M = __stecchiti.match; M.addBot(); M.guida = false; M.gioco = 'botte'; M.round = 0; M.nextRound(); }); await until(() => __stecchiti.match.phase === 'fight'); await S((s) => { const m = __stecchiti.match; m.sim.fighters.forEach((f) => { f.invuln = 30; }); m.sim.kill(m.sim.fighters.find((f) => f.slot === s), 'colpo'); }, slot); await a.waitForSelector('text=/fantasma/'); ok('gioca subito e fantasma');

    await host.reload(); await until(() => window.__stecchiti?.match.players.length === 2 && __stecchiti.match.crowd.size === 1);
    assert.equal(await S(() => __stecchiti.net.url), real); assert.equal(await S(() => __stecchiti.match.mode), 'difficile'); ok('schermo ricaricato: stesso codice, i telefoni rientrano da soli');
    assert.deepEqual(await S(() => [__stecchiti.season.tour.n, __stecchiti.match.picked]), [1, ['giganti']]); ok('torneo e regole restano dopo la ricarica');
    const link = await S(async () => { const c = await import('./js/custom.js'); return '#arena=' + c.encodeArena({ ...c.blank(), name: 'Regalo' }); });
    await S((h) => { location.hash = h; }, link); await until(() => __stecchiti.match.custom.some((q) => q.name === 'Regalo') && __stecchiti.match.mode === 'mie'); ok('arena ricevuta con un link');
    assert.deepEqual(errors, []); ok('nessun errore JavaScript');
  } finally { for (const f of closers.reverse()) await f(); }
  process.exit(0);
})().catch((e) => { console.error(`  FALLITO [${mode}]`, e.message); process.exit(1); });
