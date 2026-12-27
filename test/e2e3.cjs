// Terza prova con browser veri (case diverse, video del KO, mosse, armi disegnate, palla avvelenata, classifica mondiale): node test/e2e3.cjs p2p | https://indirizzo/
const { chromium, devices } = require('playwright'), assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const mode = process.argv[2] || 'p2p', ok = (t) => console.log(`  ok  [${mode.replace(/^https?:\/\//, '')}] ${t}`);

(async () => {
  let base = mode, po = null; const closers = [];
  // classifica mondiale finta: stesso linguaggio del database vero
  const db = {}, W = http.createServer((q, r) => { const h = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, PUT', 'content-type': 'application/json' }; if (q.method === 'OPTIONS') return r.writeHead(204, h).end(); const p = q.url.split('?')[0].replace(/^\/|\.json$/g, '').split('/'); let b = ''; q.on('data', (d) => { b += d; }); q.on('end', () => { if (q.method === 'PUT') { if (db[p[1]]?.[p[2]]?.p >= JSON.parse(b).p) return r.writeHead(403, h).end('{}'); (db[p[1]] ||= {})[p[2]] = { ...JSON.parse(b), t: Date.now() }; r.writeHead(200, h).end(b); } else r.writeHead(200, h).end(JSON.stringify(db[p[1]] || null)); }); });
  await new Promise((r) => W.listen(0, r)); closers.push(() => { W.closeAllConnections(); W.close(); });
  if (mode === 'p2p') {
    const root = path.join(__dirname, '../web'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
    const s = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }).end(d))); });
    await new Promise((r) => s.listen(0, r)); base = `http://localhost:${s.address().port}/`; closers.push(() => { s.closeAllConnections(); s.close(); });
    const { PeerServer } = require('peer'); let srv; await new Promise((r) => { PeerServer({ port: 9918, host: '127.0.0.1', path: '/x' }, (v) => { srv = v; r(); }); }); po = { host: '127.0.0.1', port: 9918, path: '/x', secure: false, config: { iceServers: [] } }; closers.push(() => srv.close());
  }
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errors = []; closers.push(() => browser.close());
  const open = async (o, name) => { const c = await browser.newContext({ locale: 'it-IT', ...o }); await c.addInitScript(([p, m]) => { if (p) window.STECCHITI_PEER = p; window.STECCHITI_MONDO = m; }, [po, `http://localhost:${W.address().port}`]); const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); return p; };
  try {
    const host = await open({ viewport: { width: 1280, height: 720 } }, 'schermo'); await host.goto(base); await host.waitForFunction(() => window.__stecchiti?.net.url);
    const S = (f, a) => host.evaluate(f, a), until = (f, a) => host.waitForFunction(f, a, { timeout: 15000 }), code = await S(() => __stecchiti.net.code), { defaultBrowserType, ...d } = devices['iPhone 13 landscape'];
    const gioco = async (g, k) => { await host.click(`#gruppi [data-k=${k}]`); await host.click(`#giochi [data-g=${g}]`); };
    const phone = async (name) => { const p = await open(d, name); await p.goto(`${base}pad.html#${code}`); await p.waitForSelector('#p-crea:not([hidden])'); await p.fill('#nome', name); await p.locator('#nome').blur(); return p; };
    const [a, b] = await Promise.all([phone('Anna'), phone('Bruno')]);
    await a.click('#b-talento'); await a.click('#speciali [data-t=schianto]'); await a.click('#ta-ok'); assert.equal(await a.textContent('#b-talento'), 'Molla + Schianto');
    await a.click('#b-arma'); const r = await a.locator('#tela2').boundingBox(), seg = async (x1, y1, x2, y2) => { await a.mouse.move(r.x + r.width * x1, r.y + r.height * y1); await a.mouse.down(); await a.mouse.move(r.x + r.width * x2, r.y + r.height * y2, { steps: 8 }); await a.mouse.up(); };
    await seg(0.1, 0.5, 0.12, 0.5); await a.click('#a-fatto'); assert.match(await a.textContent('#a-nota'), /Troppo piccola/); await seg(0.1, 0.5, 0.9, 0.45); await seg(0.8, 0.2, 0.85, 0.8); await a.click('#a-fatto'); assert.equal(await a.textContent('#b-arma'), 'Ritocca l’arma');
    await a.click('#b-entra'); await b.click('#b-entra'); await until(() => __stecchiti.match.players.length === 2); assert.deepEqual(await S(() => { const p = __stecchiti.match.players.find((q) => q.name === 'Anna'); return [p.mossa, p.arma.s.length, __stecchiti.match.players.find((q) => q.name === 'Bruno').arma]; }), ['schianto', 3, null]); ok('mossa speciale e arma disegnata arrivano sullo schermo');

    await a.waitForSelector('#comandi:not([hidden])'); const spot = await a.evaluate(async () => { const m = await import('./js/padlayout.js'), q = document.getElementById('tasti').getBoundingClientRect(); return m.layout(q.width, q.height, { t: 0, r: 0, b: 0, l: 0 }, m.cleanCfg(null)).btns.find((k) => k.name === 'Mossa'); });
    await S(() => { const f = __stecchiti.match.onEvent; window.__ev = []; __stecchiti.match.onEvent = (e) => { window.__ev.push(e.type + (e.id || '')); f(e); }; }); await a.touchscreen.tap(spot.x, spot.y); await until(() => window.__ev.includes('mossaschianto') && window.__ev.includes('slam')); ok('il pulsante Mossa fa partire la mossa');

    await host.click('#b-altro'); await host.click('#b-lontani'); assert.match(await host.textContent('#lontani'), /Da case diverse/);
    const far = await open({ viewport: { width: 1280, height: 720 } }, 'lontano'); await far.goto(`${base}guarda.html#${code}`); await far.waitForFunction(() => __guarda.film.videoWidth > 300 && !__guarda.film.paused && __guarda.film.currentTime > 0.3); await host.waitForSelector('text=Schermi collegati: 1'); await host.click('#lo-ok');
    assert.equal(await far.textContent('#g-codice'), code); assert.equal(await far.locator('#g-posti li').count(), 2); assert.ok(await far.evaluate(() => __guarda.film.srcObject.getAudioTracks().length === 1)); ok('schermo in un’altra casa: vede l’arena, chi c’è e il codice, con la traccia audio');

    await gioco('palla', 'squadre'); await a.click('text=Sono pronto'); await b.click('text=Sono pronto'); await until(() => __stecchiti.match.phase === 'fight' && __stecchiti.match.sim.palla.on); await a.waitForSelector('text=/Colpisci tira la palla/'); assert.ok(await S(() => __stecchiti.match.sim.pickups.filter((p) => p.kind === 'palla').length >= 3)); await far.waitForFunction(() => document.getElementById('g-lobby').hidden && document.body.classList.contains('lotta'));
    await S(() => { const m = __stecchiti.match, s = m.sim, [x, y] = s.fighters; m.target = 1; s.pickups = []; for (const f of s.fighters) { f.invuln = 0; f.y = f.py = s.arena.solids[0].y; } const L = x.team ? y : x, R = x.team ? x : y; L.x = L.px = 560; R.x = R.px = 980; L.weapon = { kind: 'palla', ammo: 1 }; L.facing = 1; R.facing = -1; s.setInput(L.slot, 1, 0, 2); });
    await until(() => ['end', 'replay', 'final'].includes(__stecchiti.match.phase)); await until(() => __stecchiti.match.phase === 'replay'); await S(() => __stecchiti.match.skipReplay()); await until(() => __stecchiti.match.phase === 'final'); await far.waitForSelector('#g-finale:not([hidden])'); assert.match(await far.textContent('#g-t'), /Vincono le (Penne|Matite)!/); ok('palla avvelenata: colpito vuol dire fuori, e il risultato si vede anche lontano');

    await S(() => {
      const original = HTMLCanvasElement.prototype.captureStream;
      HTMLCanvasElement.prototype.captureStream = function () {
        HTMLCanvasElement.prototype.captureStream = original;
        throw new Error('prova di errore video');
      };
    });
    await a.click('text=Video del KO'); await a.waitForSelector('text=Il video non è riuscito');
    await a.click('text=Riprova'); await a.waitForSelector('#foto video', { timeout: 30000 }); await a.waitForFunction(() => { const v = document.querySelector('#foto video'); return v.readyState >= 2 && v.videoWidth === 1280; }); await a.click('#foto >> text=Chiudi'); await host.click('#b-video'); await host.waitForSelector('#foto video'); await host.click('#foto >> text=Chiudi'); ok('video del KO sul telefono e sullo schermo');

    await S(() => __stecchiti.match.toLobby()); await gioco('giorno', 'insieme'); await host.click('#b-start'); await until(() => __stecchiti.match.phase === 'fight'); await S(() => { const m = __stecchiti.match; m.over = () => ({ slot: 0, team: 0, boss: true }); }); await until(() => ['replay', 'final'].includes(__stecchiti.match.phase)); await S(() => { delete __stecchiti.match.over; __stecchiti.match.skipReplay(); });
    await host.click('#b-mondo2'); await host.waitForSelector('text=/siete i primi/'); await host.click('#mo-manda'); await host.waitForSelector('text=/Siete al posto 1 su 1/'); assert.equal(await host.locator('#mo-lista .io').count(), 1); const e = Object.values(Object.values(db)[0])[0]; assert.deepEqual(Object.keys(e).sort(), ['a', 'b', 'g', 'n', 'p', 't']); assert.ok(Object.values(e).every(Number.isInteger)); ok('classifica mondiale: si mandano solo numeri');
    await host.click('#mo-manda');
    await host.waitForSelector('text=/Invio rifiutato/');
    assert.equal(await host.isEnabled('#mo-manda'), true);
    assert.equal(Object.values(Object.values(db)[0])[0].p, e.p);
    ok('un invio rifiutato è visibile e il record resta invariato');

    await S(() => __stecchiti.match.toLobby()); await a.click('#b-imp'); for (const s of ['suoni', 'altro', 'comandi']) { await a.click(`#schede [data-s=${s}]`); assert.equal(await a.locator(`#f-imp [data-in]:not([data-in=${s}]):visible`).count(), 0); } ok('impostazioni divise in tre schede');
    assert.deepEqual(errors, []); ok('nessun errore JavaScript');
  } finally { for (const f of closers.reverse()) await f(); }
  process.exit(0);
})().catch((e) => { console.error(`  FALLITO [${mode}]`, e.message.slice(0, 700)); process.exit(1); });
