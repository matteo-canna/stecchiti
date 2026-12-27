// Quarta prova con browser veri (contagio, corsa, professori inventati, campionato, album, copia salvata): node test/e2e4.cjs lan | https://indirizzo/
const { chromium, devices } = require('playwright'), assert = require('node:assert/strict');
const mode = process.argv[2] || 'lan', ok = (t) => console.log(`  ok  [${mode.replace(/^https?:\/\//, '')}] ${t}`);

(async () => {
  let base = mode, stop = () => {};
  if (mode === 'lan') { const { createServer } = await import('../server.js'); const s = createServer(); await new Promise((r) => s.listen(0, r)); base = `http://localhost:${s.address().port}/`; stop = () => { s.closeAllConnections(); s.close(); }; }
  const browser = await chromium.launch(), errors = [], { defaultBrowserType, ...d } = devices['iPhone 13 landscape'];
  const open = async (o, name) => { const c = await browser.newContext({ locale: 'it-IT', ...o }); await c.addInitScript(() => { window.STECCHITI_SW = 1; }); const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); return p; };
  try {
    const host = await open({ viewport: { width: 1280, height: 720 }, permissions: ['clipboard-read', 'clipboard-write'] }, 'schermo'); await host.goto(base); await host.waitForFunction(() => window.__stecchiti?.net.url);
    const S = (f, a) => host.evaluate(f, a), until = (f, a) => host.waitForFunction(f, a, { timeout: 15000 }), code = await S(() => __stecchiti.net.code), gioco = async (g, k) => { await host.click(`#gruppi [data-k=${k}]`); await host.click(`#giochi [data-g=${g}]`); };
    const phone = async (name) => { const p = await open(d, name); await p.goto(`${base}pad.html#${code}`); await p.waitForSelector('#p-crea:not([hidden])'); await p.fill('#nome', name); await p.locator('#nome').blur(); await p.click('#b-entra'); await p.waitForSelector('#comandi:not([hidden])'); return p; };
    const [a, b] = await Promise.all([phone('Anna'), phone('Bruno')]); await until(() => __stecchiti.match.players.length === 2);

    await host.click('#b-altro'); await host.click('#b-camp'); for (const n of ['Gatti', 'Lupi']) { await host.fill('#ca-nome', n); await host.click('#ca-form button'); } await host.click('#ca-ok');
    await a.click('text=Scegli la squadra'); await b.click('text=Scegli la squadra'); await until(() => Object.keys(__stecchiti.camp.membri).length === 2); await b.click('text=Cambia squadra · Gatti');
    await b.waitForSelector('text=Cambia squadra · Lupi');
    await host.click('#b-altro'); await host.click('#b-camp');
    assert.match(await host.locator('#ca-chi li:has-text("Bruno") .btn').textContent(), /Lupi/); assert.deepEqual(await S(() => __stecchiti.match.players.map((p) => __stecchiti.camp.of(p.pid).n).sort()), ['Gatti', 'Lupi']); await host.click('#ca-ok'); ok('campionato: squadre create sullo schermo e scelte dal telefono');

    await gioco('corsa', 'soli'); await a.click('text=Sono pronto'); await b.click('text=Sono pronto'); await until(() => __stecchiti.match.phase === 'fight' && __stecchiti.match.sim.meta); await S(() => { const m = __stecchiti.match, s = m.sim, f = s.fighters.find((q) => m.get(q.slot).name === 'Anna'); m.target = 1; f.x = f.px = s.meta.x + 90; f.y = f.py = s.meta.y; m.input(f.slot, -1, 0, 0); });
    await until(() => __stecchiti.match.phase === 'final'); await a.waitForSelector('text=/Nuova figurina: Primo a uscire/'); await b.waitForSelector('text=/Campionato: Gatti 3, Lupi 1/'); assert.equal(await S(() => JSON.parse(localStorage.getItem('stecchiti.campionato')).squadre[0].pt), 3); ok('corsa: chi tocca la campanella vince, prende la figurina e i punti del campionato');

    await a.click('text=Torna in classe'); await a.click('#b-imp'); await a.click('#schede [data-s=altro]'); await a.click('#b-album'); assert.equal(await a.locator('#al-lista .presa').count(), 1); assert.equal(await a.textContent('#al-n'), '1 di 20'); await a.click('#al-ok');
    await a.click('#b-prof'); await a.fill('#pr-nome', 'Zorro'); await a.locator('#pr-nome').blur(); await a.click('#f-prof .entra'); assert.match(await a.textContent('#pr-nota'), /quattro mosse/); await a.click('#pr-faccia'); const r = await a.locator('#tela').boundingBox(); await a.mouse.move(r.x + r.width * 0.3, r.y + r.height * 0.6); await a.mouse.down(); await a.mouse.move(r.x + r.width * 0.7, r.y + r.height * 0.6, { steps: 6 }); await a.mouse.up(); await a.click('#d-fatto');
    for (const k of ['salto', 'corsa', 'nube', 'timbro']) await a.click(`#pr-mosse [data-k=${k}]`); await a.click('#f-prof .entra'); await until(() => __stecchiti.match.profKind === 'mio' && __stecchiti.match.gioco === 'prof'); assert.equal((await host.textContent('#profs [aria-pressed=true]')).trim(), 'Zorro');
    await host.click('#b-prof-link'); await host.click('#co-link'); const link = await S(() => navigator.clipboard.readText()); assert.match(link, /#prof=/); await host.click('#co-ok'); await S(() => __stecchiti.match.start()); await until(() => __stecchiti.match.phase === 'fight' && __stecchiti.match.prof?.name === 'Zorro' && !!__stecchiti.match.prof.art); ok('professore inventato sul telefono: entra in classe e si può mandare con un link');
    const altro = await open({ viewport: { width: 1280, height: 720 } }, 'altro schermo'); await altro.goto(base + link.slice(link.indexOf('#'))); await altro.waitForFunction(() => window.__stecchiti?.match.profKind === 'mio' && __stecchiti.match.gioco === 'prof'); assert.match(await altro.textContent('#avviso'), /Zorro è arrivato/); ok('il link aggiunge il professore su un altro computer');

    await S(() => { const m = __stecchiti.match; m.toLobby(); m.addBot(); }); await gioco('contagio', 'soli'); await host.click('#b-start'); await until(() => __stecchiti.match.phase === 'fight' && __stecchiti.match.sim.fighters.some((f) => f.malato)); await S(() => { const m = __stecchiti.match, s = m.sim, f = s.fighters.find((q) => m.get(q.slot).name === 'Anna'); if (!f.malato) { for (const q of s.fighters) q.malato = false, q.team = 0; s.ammala(f); } }); await a.waitForSelector('text=/Sei contagiato/'); ok('contagio: chi è malato lo sa dal telefono');

    if (await host.evaluate(() => 'serviceWorker' in navigator)) { await altro.evaluate(() => navigator.serviceWorker.ready); await altro.reload(); await altro.waitForFunction(() => !!navigator.serviceWorker.controller); await altro.context().setOffline(true); await altro.reload(); await altro.waitForFunction(() => document.querySelectorAll('#giochi button').length === 11 && document.fonts.check('20px "Patrick Hand"')); await altro.context().setOffline(false); ok('senza rete il gioco si apre dalla copia salvata'); }
    assert.deepEqual(errors, []); ok('nessun errore JavaScript');
  } finally { await browser.close(); stop(); }
  process.exit(0);
})().catch((e) => { console.error(`  FALLITO [${mode}]`, e.message.slice(0, 700)); process.exit(1); });
