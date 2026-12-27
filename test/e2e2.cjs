// Seconda prova con browser veri (le novità più recenti): node test/e2e2.cjs lan | https://indirizzo/   (serve Playwright)
const { chromium, devices } = require('playwright'), assert = require('node:assert/strict');
const mode = process.argv[2] || 'lan', ok = (t) => console.log(`  ok  [${mode.replace(/^https?:\/\//, '')}] ${t}`);

(async () => {
  let base = mode, stop = () => {};
  if (mode === 'lan') { const { createServer } = await import('../server.js'); const s = createServer(); await new Promise((r) => s.listen(0, r)); base = `http://localhost:${s.address().port}/`; stop = () => { s.closeAllConnections(); s.close(); }; }
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }), errors = [];
  const open = async (o, name) => { const c = await browser.newContext(o), p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); return p; };
  try {
    const host = await open({ viewport: { width: 1280, height: 720 }, locale: 'it-IT' }, 'schermo'); await host.goto(base); await host.waitForFunction(() => window.__stecchiti?.net.url);
    const gioco = async (g, k) => { await host.click(`#gruppi [data-k=${k}]`); await host.click(`#giochi [data-g=${g}]`); };
    const S = (f, a) => host.evaluate(f, a), until = (f, a) => host.waitForFunction(f, a, { timeout: 15000 }), real = await S(() => __stecchiti.net.url), url = base + 'pad.html' + real.slice(real.indexOf('#'));
    const { defaultBrowserType, ...d } = devices['iPhone 13 landscape'];
    const phone = async (name, locale) => { const p = await open({ ...d, locale, permissions: ['microphone'] }, name); await p.goto(url); await p.waitForSelector('#p-crea:not([hidden])'); await p.fill('#nome', name); await p.locator('#nome').blur(); return p; };
    const [a, b] = await Promise.all([phone('Anna', 'it-IT'), phone('Bob', 'en-US')]);
    assert.equal(await b.textContent('#b-entra'), 'Join the class'); assert.equal(await a.textContent('#b-entra'), 'Entra in classe'); ok('ogni telefono parla la sua lingua');
    await a.click('#tab-addosso'); await a.locator('#vesti button').nth(1).click(); await a.locator('#vesti button').nth(8).click(); assert.match(await a.textContent('#cappello'), /Ali: batti 5 professori/); await a.click('#b-entra'); await b.click('#b-entra');
    await until(() => __stecchiti.match.players.length === 2); assert.equal(await S(() => __stecchiti.match.players.find((p) => p.name === 'Anna').veste), 1); ok('vestito scelto, quelli col lucchetto no');

    await a.click('#b-imp'); await a.click('#schede [data-s=suoni]'); await a.click('#u-rec'); await until(() => __stecchiti.match.players.find((p) => p.name === 'Anna').urlo?.length > 2000); await a.uncheck('#u-invia');
    await until(() => !__stecchiti.match.players.find((p) => p.name === 'Anna').urlo);
    await a.check('#u-invia');
    await until(() => __stecchiti.match.players.find((p) => p.name === 'Anna').urlo?.length > 2000);
    await a.click('#u-via'); await until(() => !__stecchiti.match.players.find((p) => p.name === 'Anna').urlo); await a.click('#f-imp .entra'); ok('urlo registrato, arrivato allo schermo e cancellato');
    await a.click('#t-nome'); await until(() => [...__stecchiti.renderer.spots.values()].some((t) => t > 0)); ok('tocco il mio nome e lo schermo mi indica');

    await gioco('prof', 'insieme'); await host.click('#b-umano'); await a.click('text=Sono pronto'); await b.click('text=I’m ready'); await until(() => __stecchiti.match.phase === 'fight');
    const who = await S(() => __stecchiti.match.get(__stecchiti.match.umano).name), [prof, altro] = who === 'Anna' ? [a, b] : [b, a]; await prof.waitForSelector(who === 'Anna' ? 'text=/Il professore sei tu/' : 'text=/You’re the teacher/'); assert.ok(await S(() => __stecchiti.match.sim.fighters.length === 2 && __stecchiti.match.boss.human));
    const spot = await prof.evaluate(async () => { const m = await import('./js/padlayout.js'), r = document.getElementById('tasti').getBoundingClientRect(), g = m.layout(r.width, r.height, { t: 0, r: 0, b: 0, l: 0 }, m.cleanCfg(null)); return g.btns.find((q) => q.name === 'Salta'); });
    await S(() => { window.__mosse = []; const f = __stecchiti.match.onEvent; __stecchiti.match.onEvent = (e) => { if (e.type === 'prof') window.__mosse.push(e.k); f(e); }; for (const q of __stecchiti.match.sim.fighters) if (!q.boss) q.invuln = 60; }); await prof.touchscreen.tap(spot.x, spot.y); await until(() => window.__mosse.includes('salto')); ok('uno fa il professore, con le sue mosse sui pulsanti');
    await S(() => { const s = __stecchiti.match.sim; s.lives = 0; for (const f of s.fighters) if (!f.boss) { s.kill(f, 'colpo'); f.back = false; } }); await until(() => ['replay', 'final'].includes(__stecchiti.match.phase)); await S(() => __stecchiti.match.skipReplay()); await prof.waitForSelector(who === 'Anna' ? 'text=/Hai vinto tu/' : 'text=/You won/'); await altro.waitForSelector(who === 'Anna' ? 'text=/You failed/' : 'text=/Bocciati/');
    await S(() => document.getElementById('b-again').click()); await until((w) => __stecchiti.match.phase === 'fight' && __stecchiti.match.get(__stecchiti.match.umano).name !== w, who); ok('chi perde lo vede, e alla rivincita tocca a un altro');

    await S(() => __stecchiti.match.toLobby()); await gioco('giorno', 'insieme'); assert.match(await host.textContent('#gioco-nota'), /Regole di oggi: .+Oggi non l’avete ancora provata/); await host.click('#b-start'); await until(() => __stecchiti.match.phase === 'fight');
    await S(() => { const m = __stecchiti.match; m.over = () => ({ slot: 0, team: 0, boss: true }); }); await until(() => ['replay', 'final'].includes(__stecchiti.match.phase)); await S(() => { delete __stecchiti.match.over; __stecchiti.match.skipReplay(); }); await host.waitForSelector('#b-risultato:not([hidden])'); await a.waitForSelector('text=/record di oggi/'); await b.waitForSelector('text=/Your best today/'); ok('sfida del giorno: punti, record e risultato da mandare');

    await S(() => { __stecchiti.match.toLobby(); __stecchiti.anno.persi[0] = 1; }); await gioco('anno', 'insieme'); await host.click('#b-start'); await until(() => __stecchiti.match.phase === 'fight'); await S(() => { const s = __stecchiti.match.sim; s.lives = 0; for (const f of s.fighters) if (!f.foe) { s.kill(f, 'colpo'); f.back = false; } }); await until(() => ['replay', 'final'].includes(__stecchiti.match.phase)); await S(() => __stecchiti.match.skipReplay());
    const before = await S(() => __stecchiti.match.lives0); await a.click('text=Riprovate con un aiuto'); await until((n) => __stecchiti.match.phase === 'fight' && __stecchiti.match.lives0 >= n + 2, before); ok('dopo due bocciature il gioco offre un aiuto');

    await S(() => { __stecchiti.match.toLobby(); __stecchiti.match.setGioco('botte'); __stecchiti.match.eventi = false; __stecchiti.match.start(); }); await until(() => __stecchiti.match.phase === 'fight'); await S(() => { const s = __stecchiti.match.sim; s.nextDrop = 1e9; s.fighters.forEach((f, i) => { f.x = f.px = 700 + i * 120; f.invuln = 60; }); }); await until(() => __stecchiti.renderer.cam.z > 1.15); ok('la telecamera si stringe su chi lotta');

    await host.evaluate(() => __stecchiti.match.toLobby()); await host.click('#b-opzioni'); await host.click('#b-lang'); await host.waitForFunction(() => window.__stecchiti?.net.url && document.documentElement.lang === 'en'); assert.equal((await host.textContent('#giochi [data-g=botte]')).trim(), 'Brawl'); await until(() => __stecchiti.match.players.length === 2); ok('schermo in inglese, e i telefoni rientrano');
    for (const f of ['controller.webmanifest', 'schermo.webmanifest', 'icone/180.png', 'icone/192.png', 'icone/512.png']) { const r = await host.request.get(base + f); assert.equal(r.status(), 200, f); if (f.endsWith('manifest')) JSON.parse(await r.text()); }
    const last = await a.context().newPage(); await last.goto(base + 'pad.html'); await last.waitForSelector('#comandi:not([hidden])', { timeout: 15000 }); ok('aperto dall’icona, il controller ritrova l’ultima partita');
    assert.deepEqual(errors, []); ok('nessun errore JavaScript');
  } finally { await browser.close(); stop(); }
  process.exit(0);
})().catch((e) => { console.error(`  FALLITO [${mode}]`, e.message.slice(0, 700)); process.exit(1); });
