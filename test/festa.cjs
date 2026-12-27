// Gemme, supereroi e Furia a tempo, con lo schermo e due telefoni veri (di Playwright). `node test/e2e7.cjs lan` oppure un indirizzo. FOTO=cartella salva le schermate.
const { chromium, devices } = require('playwright'), assert = require('assert');
const mode = process.argv[2] || 'lan', ok = (t) => console.log(`  ok  [${mode.replace(/^https?:\/\//, '')}] ${t}`);
(async () => {
  let base = mode, stop = () => {};
  if (mode === 'lan') { const { createServer } = await import('../server.js'); const s = createServer(); await new Promise((r) => s.listen(0, r)); base = `http://localhost:${s.address().port}/`; stop = () => { s.closeAllConnections?.(); s.close(); }; }
  const browser = await chromium.launch(), errors = [];
  const open = async (o, name) => { const p = await (await browser.newContext(o)).newPage(); p.setDefaultTimeout(15000); p.on('pageerror',e=>console.log(e.message,e.stack));p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); return p; };
  try {
    const host = await open({ viewport: { width: 1280, height: 720 }, locale: 'it-IT' }, 'schermo'); await host.goto(base); await host.waitForFunction(() => window.__stecchiti?.net.url);
    const phone=await open({...devices['iPhone 13 landscape'],locale:'it-IT'},'telefono');
    await phone.goto(base+'pad.html#'+await host.evaluate(()=>__stecchiti.net.url.split('#')[1]));
    await phone.fill('#nome','Ada');await phone.click('#b-entra');await phone.waitForSelector('#comandi:visible');
    await host.click('#b-festa');await host.selectOption('dialog[open] select','bomba');
    await host.getByText('10 min',{exact:true}).click();
    await phone.locator('aside button').filter({hasText:'Scudo'}).click();
    await host.waitForFunction(()=>__stecchiti.match.festa.usate.size===1);
    await host.evaluate(()=>{const m=__stecchiti.match;for(const f of m.sim.alive().slice(1))m.sim.kill(f,'colpo');});
    await phone.locator('aside button').first().click();
    await host.waitForFunction(()=>__stecchiti.match.festa.voti.size===1);
    await host.waitForFunction(()=>__stecchiti.match.festa.turno===2,null,{timeout:21000});
    await host.locator('aside button').filter({hasText:'Fine festa'}).click();
    await host.evaluate(()=>{const m=__stecchiti.match;for(let i=0;i<18000&&m.phase!=='final';i++)m.tick();});
    await host.getByText('Mostra pagella',{exact:true}).click();
    await host.click('#b-lobby');assert.deepEqual(errors,[]);ok('Festa, carta privata, voto, cambio prova e podio');
  } finally {await browser.close();stop();}
})().catch(e=>{console.error(e);process.exitCode=1;});
