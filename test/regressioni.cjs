// Regressioni del report. Ogni pagina usa un profilo temporaneo isolato.
const assert = require('node:assert/strict');
const engine = process.argv[2] || 'chromium';
const { [engine]: browserType } = require('playwright');

(async () => {
  const { createServer } = await import('../server.js');
  const server = createServer(), errors = [];
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await browserType.launch();
  const ok = (text) => console.log('  ok  [' + engine + '] ' + text);
  async function page(mobile = false) {
    const p = await browser.newPage({ locale: 'it-IT', isMobile: mobile, hasTouch: mobile,
      viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 } });
    p.setDefaultTimeout(18000);
    p.on('pageerror', (e) => { errors.push(e.message); console.error(e); });
    return p;
  }
  try {
    const h = await page();
    await h.addInitScript(() => {
      if (sessionStorage.seeded) return;
      sessionStorage.seeded = 1;
      localStorage.setItem('stecchiti.classifica', JSON.stringify({ rows: [{ name: 'Tina', id: 'localtest', pts: 7, won: 2 }] }));
      localStorage.setItem('stecchiti.campionato', JSON.stringify({ squadre: [{ n: 'Alfa', id: 1, pt: 9 }, { n: 'Beta', id: 2, pt: 4 }] }));
    });
    await h.goto(base);
    await h.waitForFunction(() => window.__stecchiti);
    const scores = await h.evaluate(() => {
      const click = (id) => document.getElementById(id).click(), { season, camp } = __stecchiti;
      click('b-altro'); click('b-classifica'); click('b-cl-via'); click('b-cl-ok');
      click('b-altro'); click('b-camp'); click('ca-via'); click('ca-ok');
      const out = [season.rows.length, camp.squadre[0].pt];
      click('b-altro'); click('b-classifica'); click('b-cl-via'); out.push(season.rows.length);
      click('b-cl-via'); out.push(season.rows.length); click('b-cl-ok');
      click('b-altro'); click('b-camp'); click('ca-via'); out.push(camp.squadre[0].pt);
      click('ca-via'); out.push(camp.squadre[0].pt); click('ca-ok');
      return out;
    });
    assert.deepEqual(scores, [1, 9, 1, 0, 9, 0]);
    ok('il primo clic non cancella mai i punti, neppure dopo aver riaperto il pannello');
    await h.focus('#b-regole'); await h.keyboard.press('Enter');
    for (const key of ['Shift+Tab', 'Tab', 'Tab']) {
      await h.keyboard.press(key);
      assert.ok(await h.evaluate(() => document.getElementById('regole').contains(document.activeElement)));
    }
    await h.keyboard.press('Escape');
    assert.equal(await h.evaluate(() => document.activeElement.id), 'b-regole');
    ok('focus dentro Regole e ritorno al pulsante');
    const edit = async () => { await h.click('#b-altro'); await h.click('#b-arene'); };
    await edit(); await h.fill('#ed-nome', 'Alfa'); await h.click('#ed-fatto'); await edit();
    assert.equal(await h.inputValue('#ed-nome'), 'Alfa');
    await h.click('#ed-nuova'); await h.fill('#ed-nome', 'Beta'); await h.click('#ed-elimina');
    await h.selectOption('#ed-lista', '0'); await h.click('#ed-elimina');
    const arene = () => h.evaluate(() => __stecchiti.editor.list.map((d) => d.name));
    assert.deepEqual(await arene(), ['Alfa', 'Beta']);
    await h.click('#ed-elimina'); assert.deepEqual(await arene(), ['Beta']);
    await h.click('#ed-fatto');
    ok('prima arena salvata e conferma vincolata alla selezione');
    const prof = (n, i) => h.evaluate(async ([n, i]) => {
      const { encodeProf } = await import('./js/professori.js');
      const ready = new Promise((done) => addEventListener('hashchange', () => done(), { once: true }));
      location.hash = 'prof=' + encodeProf({ n, i, m: ['righello', 'salto', 'gessi', 'nota'] });
      await ready;
    }, [n, i]);
    const elenco = () => h.evaluate(() => JSON.parse(localStorage.getItem('stecchiti.professori')).map((d) => [d.n, d.i]));
    await prof('Alfa', 0); await prof('Alfa', 5); await h.click('#ip-no');
    assert.deepEqual(await elenco(), [['Alfa', 0]]);
    await prof('Alfa', 5); await h.click('#ip-copia');
    assert.deepEqual(await elenco(), [['Alfa', 0], ['Alfa 2', 5]]);
    for (let i = 3; i <= 8; i++) await prof('Prof' + i, 1);
    const prima = await elenco();
    await prof('Ultimo', 3); assert.ok(await h.isHidden('#ip-copia')); assert.ok(await h.isDisabled('#ip-cambia'));
    assert.deepEqual(await elenco(), prima);
    await h.selectOption('#ip-quale', '3'); await h.click('#ip-cambia');
    prima[3] = ['Ultimo', 3]; assert.deepEqual(await elenco(), prima);
    ok('professori omonimi e archivio pieno, annullamento, copia e sostituzione esplicita');
    await h.click('#gruppi [data-k=soli]'); await h.click('#giochi [data-g=contagio]'); await h.click('#b-regole');
    assert.ok(await h.isHidden('#r-teams')); await h.click('#b-regole-ok'); await h.click('#giochi [data-g=botte]');
    assert.equal(await h.evaluate(() => __stecchiti.match.teams), false);
    await h.click('#b-key');
    for (let i = 1; i < 8; i++) await h.click('#b-bot');
    await h.click('#b-regole');
    for (const max of [4, 6]) assert.ok(await h.isDisabled('[data-regola=max] [data-v="' + max + '"]'));
    await h.click('#b-regole-ok'); assert.equal(await h.textContent('#quanti'), '8 di 8');
    ok('Contagio e limite dei posti');
    await h.evaluate(() => { const m = __stecchiti.match; for (const p of m.players.slice(2)) m.remove(p.slot); });
    await h.click('#b-subito'); await h.click('#b-opzioni');
    const stato = () => h.evaluate(() => { const m = __stecchiti.match; return [m.id, m.phase, m.players.map((p) => p.name), !!m.paused]; });
    const primaLingua = await stato(); assert.ok(primaLingua[3]);
    await h.click('#b-lang'); assert.deepEqual(await stato(), primaLingua);
    assert.equal(await h.textContent('#giochi [data-g=botte]'), 'Brawl');
    await h.click('#b-lang'); assert.equal(await h.textContent('#giochi [data-g=botte]'), 'Botte');
    await h.click('#b-op-ok'); await h.click('#b-lascia');
    await h.click('#b-start');
    await h.evaluate(() => { const m = __stecchiti.match; m.players[0].wins = 2; m.nextRound(); });
    await h.reload(); await h.click('#b-ripresa');
    assert.deepEqual(await h.evaluate(() => __stecchiti.match.players.map((p) => [p.type, p.wins])), [['key', 2], ['bot', 0], ['bot', 0]]);
    await h.evaluate(() => __stecchiti.match.toLobby());
    ok('cambio di lingua senza ricarica e ripresa con tastiera e bot');
    await h.setViewportSize({ width: 390, height: 844 }); assert.ok(await h.isVisible('#usa-pad'));
    await h.close();

    const p = await page(true);
    for (const [file, input, form, error] of [['guarda', '#g-cod', '#g-form', '#g-errore'], ['pad', '#codice', '#f-codice .cod', '#in-nota']]) {
      await p.goto(base + file + '.html'); await p.fill(input, 'ABC'); await p.click(form + ' button');
      assert.match(await p.textContent(error), /BCDFG|cinque lettere/); await p.fill(input, 'ABCD'); assert.equal(await p.textContent(error), '');
    }
    assert.doesNotMatch(await p.getAttribute('meta[name=viewport]', 'content'), /maximum-scale|user-scalable/);
    ok('codice incompleto segnalato su entrambi i moduli e zoom abilitato');

    const host = await page();
    await host.goto(base); await host.waitForFunction(() => window.__stecchiti?.net.url);
    const url = base + 'pad.html#' + await host.evaluate(() => __stecchiti.net.code);
    async function join(q, name, late = false) {
      await q.goto(url); await q.waitForSelector('#p-crea:visible'); await q.fill('#nome', name); await q.locator('#nome').blur();
      await q.tap('#b-entra'); await q.waitForSelector(late ? '#p-pubblico:visible' : '#comandi:visible');
    }
    await p.evaluate(async () => {
      const { encodeVoce } = await import('./js/voce.js');
      localStorage.setItem('stecchiti.urlo', encodeVoce(new Float32Array(4000).fill(0.5)));
    });
    await p.reload();
    await join(p, 'Prova'); await host.click('#b-bot');
    assert.ok(await host.evaluate(() => !__stecchiti.match.players[0].urlo));
    await p.tap('#b-imp'); await p.tap('#schede [data-s=suoni]'); await p.check('#u-invia');
    await host.waitForFunction(() => __stecchiti.match.players[0].urlo?.length > 0);
    await p.tap('#f-imp .entra');
    await p.getByText('Sono pronto', { exact: true }).tap();
    const fight = () => host.waitForFunction(() => __stecchiti.match.phase === 'fight');
    await fight(); await p.tap('#b-pausa'); await host.waitForSelector('#pausa:visible');
    await p.getByText('Riprendi', { exact: true }).tap(); await host.waitForSelector('#pausa', { state: 'hidden' });
    await host.evaluate(() => {
      const m = __stecchiti.match; m.replays = false; m.target = 3; m.players[0].wins = 1; m.sim.kill(m.sim.fighters[1], 'colpo');
    });
    await host.waitForFunction(() => __stecchiti.match.round === 2);
    const roster = () => host.evaluate(() => __stecchiti.match.players.map((p) => [p.name, p.wins, p.ink, p.bot?.char]));
    const iniziale = await roster();
    await host.reload(); await host.click('#b-ripresa'); assert.deepEqual(await roster(), iniziale);
    await fight(); await host.evaluate(() => { const m = __stecchiti.match; m.replays = false; m.sim.kill(m.sim.fighters[1], 'colpo'); });
    await host.waitForFunction(() => __stecchiti.match.phase === 'final');
    await p.getByText('Foto ricordo', { exact: true }).tap(); await p.waitForSelector('#foto img'); await p.locator('#foto').getByText('Chiudi', { exact: true }).tap();
    ok('voce facoltativa, pausa, ripresa telefono e bot con punti e foto');
    await host.click('#b-lobby'); await host.click('#b-regole'); await host.click('[data-regola=max] [data-v="4"]'); await host.click('#b-regole-ok');
    await host.click('#b-bot'); await host.click('#b-bot'); await host.click('#b-start'); await fight();
    await host.evaluate(() => {
      const m = __stecchiti.match; m.replays = false; m.target = 3;
      const win = m.players[1]; win.wins = 2;
      for (const f of m.sim.fighters) if (f.slot !== win.slot) m.sim.kill(f, 'colpo');
    });
    await host.waitForFunction(() => __stecchiti.match.phase === 'final');
    const foto = async () => {
      await host.click('#b-foto');
      const png = await host.locator('#foto img').evaluate(async (img) => {
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        return c.toDataURL();
      });
      await host.click('#foto >> text=Chiudi');
      return png;
    };
    const fine = await roster(), titolo = await host.textContent('#fin-t'), fotoPrima = await foto();
    const q = await page(true); await join(q, 'SoloOra', true);
    await host.waitForFunction(() => __stecchiti.match.crowd.size === 1);
    assert.deepEqual(await roster(), fine); assert.equal(await host.textContent('#fin-t'), titolo);
    assert.ok(fotoPrima === await foto(), 'foto invariata dopo il nuovo ingresso');
    assert.ok(await q.evaluate(() => !JSON.parse(localStorage.getItem('stecchiti.carriera'))?.partite && !JSON.parse(localStorage.getItem('stecchiti.album'))?.length));
    await p.reload(); await p.waitForSelector('#comandi:visible');
    assert.deepEqual(await roster(), fine);
    ok('risultati bloccati, nessuna vincita o figurina al nuovo telefono, rientro del titolare');
    await host.click('#b-lobby');
    await q.tap('#pu-gioca'); await q.tap('#b-entra'); await q.waitForSelector('#comandi:visible');
    if (engine === 'chromium') {
      await host.click('#b-regole'); await host.click('[data-regola=max] [data-v="8"]'); await host.click('#b-regole-ok');
      await host.evaluate(() => { const m = __stecchiti.match; for (const p of m.players.slice()) if (p.bot) m.remove(p.slot); });
      const all = [p, q];
      for (let i = 3; i <= 8; i++) { const pad = await page(true); await join(pad, 'Pad' + i); all.push(pad); }
      await Promise.all(all.map((pad) => pad.getByText('Sono pronto', { exact: true }).tap()));
      await fight();
      assert.equal(await host.evaluate(() => __stecchiti.match.sim.fighters.length), 8);
      await all[6].tap('#b-pausa'); await host.waitForSelector('#pausa:visible');
      await all[2].getByText('Riprendi', { exact: true }).tap(); await host.waitForSelector('#pausa', { state: 'hidden' });
      ok('otto controller in partita, pausa e ripresa da due telefoni diversi');
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
})().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
