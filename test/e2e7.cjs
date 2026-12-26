// Gemme, supereroi e Furia a tempo, con lo schermo e due telefoni veri (di Playwright). `node test/e2e7.cjs lan` oppure un indirizzo. FOTO=cartella salva le schermate.
const { chromium, devices } = require('playwright'), assert = require('assert');
const mode = process.argv[2] || 'lan', ok = (t) => console.log(`  ok  [${mode.replace(/^https?:\/\//, '')}] ${t}`);
(async () => {
  let base = mode, stop = () => {};
  if (mode === 'lan') { const { createServer } = await import('../server.js'); const s = createServer(); await new Promise((r) => s.listen(0, r)); base = `http://localhost:${s.address().port}/`; stop = () => { s.closeAllConnections?.(); s.close(); }; }
  const browser = await chromium.launch(), errors = [];
  const open = async (o, name) => { const p = await (await browser.newContext(o)).newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); return p; };
  try {
    const host = await open({ viewport: { width: 1280, height: 720 }, locale: 'it-IT' }, 'schermo'); await host.goto(base); await host.waitForFunction(() => window.__stecchiti?.net.url);
    const S = (f, a) => host.evaluate(f, a), until = (f, a) => host.waitForFunction(f, a, { timeout: 15000 }), real = await S(() => __stecchiti.net.url), url = base + 'pad.html' + real.slice(real.indexOf('#'));
    const { defaultBrowserType, ...d } = devices['iPhone 13 landscape'], foto = async (p, n) => { if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}/${n}.png` }); };
    const phone = async (name, locale) => { const p = await open({ ...d, locale }, name); await p.goto(url); await p.waitForSelector('#p-crea:not([hidden])'); await p.fill('#nome', name); await p.click('#b-entra'); return p; };
    const [a, b] = await Promise.all([phone('Anna', 'it-IT'), phone('Bob', 'en-US')]); await until(() => __stecchiti.match.players.length === 2);
    await S(() => { const q = __stecchiti.match.sim, [f, g] = q.fighters; g.invuln = 0; q.hurt(g, f.slot, 24, 0, 0); }); await until(() => [...__stecchiti.renderer.vite.values()].some((v) => v.perso === 24)); await host.waitForTimeout(150); await foto(host, 'attesa'); ok('prima della partita: vita sopra la testa e danno appena preso');
    await S(() => { const m = __stecchiti.match; m.setGioco('botte'); m.eventi = false; m.replays = false; m.guida = false; m.start(); m.scorta.t = 0.5; m.scorta.bag = ['chef']; }); await until(() => __stecchiti.match.phase === 'fight' && __stecchiti.match.sim.gemma?.t > 0.8); ok('la gemma arriva nell’arena'); await foto(host, 'gemma');
    const slot = await S(() => __stecchiti.match.players.find((p) => p.name === 'Anna').slot), bob = await S(() => __stecchiti.match.players.find((p) => p.name === 'Bob').slot);
    await S(([s]) => { const m = __stecchiti.match, G = m.sim.gemma; m.sim.suddenAt = 1e9; for (const f of m.sim.fighters) f.invuln = 600; m.sim.colpisciGemma(999, s, G.x, G.y); }, [slot]); await until((s) => __stecchiti.match.sim.fighters.find((f) => f.slot === s).eroe === 'chef', slot);
    await a.waitForFunction(() => /Chef Padella \d+″/.test(document.getElementById('t-arma').textContent)); ok('chi la rompe diventa un supereroe, e il telefono lo dice'); await host.waitForTimeout(500); await foto(host, 'eroe'); await foto(a, 'telefono');
    const spot = await a.evaluate(async () => { const m = await import('./js/padlayout.js'), { BTN } = await import('./js/sim.js'), r = document.getElementById('tasti').getBoundingClientRect(), g = m.layout(r.width, r.height, { t: 0, r: 0, b: 0, l: 0 }, m.cleanCfg(null)), k = g.btns.find((q) => q.b === BTN.THROW); return [r.left + k.x, r.top + k.y]; });
    if (spot) { await a.touchscreen.tap(...spot); await until((s) => __stecchiti.match.sim.fighters.find((f) => f.slot === s).lcd > 0, slot); ok('il pulsante Lancia usa l’abilità dell’eroe'); } else throw new Error('pulsante Lancia non trovato');
    for (const id of await S(async () => (await import('./js/eroi.js')).EROI_IDS)) { await S(([s, k]) => { const q = __stecchiti.match.sim, f = q.fighters.find((g) => g.slot === s); q.trasforma(f, k); f.x = f.px = 700; q.special(f); }, [slot, id]); await host.waitForTimeout(330); await S((s) => { const q = __stecchiti.match.sim, f = q.fighters.find((g) => g.slot === s); f.sp = null; q.throwOrSwap(f); }, slot); await host.waitForTimeout(250); if (['cosmo', 'temporale', 'drago', 'polpo'].includes(id)) await foto(host, 'usa-' + id); } ok('tutti gli eroi disegnati mentre usano le abilità');
    await S((s) => { const f = __stecchiti.match.sim.fighters.find((g) => g.slot === s); f.eroeT = 0.05; }, slot); await until((s) => !__stecchiti.match.sim.fighters.find((f) => f.slot === s).eroe, slot); ok('finito il tempo si torna omini');
    await S((s) => { const f = __stecchiti.match.sim.fighters.find((g) => g.slot === s); f.weapon = null; f.fury = 100; f.furyT = 0; }, bob); await b.waitForSelector('text=/Rage: \\d seconds, hit!/'); await foto(host, 'furia'); await until((s) => __stecchiti.match.sim.fighters.find((f) => f.slot === s).fury === 0, bob); ok('la Furia scade dopo cinque secondi');
    const L = async (p) => p.evaluate(async () => [...(await import('./js/lingua.js')).mancano]); assert.deepEqual((await L(b)).filter((t) => t !== 'ABCDE'), []); ok('niente testi senza traduzione sul telefono');
    assert.deepEqual(errors, []); ok('nessun errore JavaScript');
  } finally { await browser.close(); stop(); }
  process.exit(0);
})().catch((e) => { console.error(`  FALLITO [${mode}]`, e.message.slice(0, 700)); process.exit(1); });
