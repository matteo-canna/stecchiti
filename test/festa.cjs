// Festa con schermo e telefono. Accetta lan oppure un URL pubblico.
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
    await phone.click('#b-imp');
    // Chromium senza sensori. Simuliamo entrambe le risposte del sistema operativo.
    const autorizza=stato=>phone.evaluate(r=>Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:async()=>r}),stato);
    await autorizza('denied');await phone.click('#inclina');
    await phone.waitForFunction(()=>document.querySelector('#inclina').textContent==='Sensore non disponibile');
    await autorizza('granted');await phone.click('#inclina');
    await phone.waitForFunction(()=>document.querySelector('#inclina').textContent==='Usa la levetta');
    await phone.evaluate(()=>document.querySelector('#f-imp').requestSubmit());
    const inclina=angle=>phone.evaluate(a=>dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:a,gamma:a})),angle);
    await phone.waitForSelector('#comandi:visible');
    await inclina(0);await phone.waitForTimeout(100);await inclina(20);
    await host.waitForFunction(()=>Math.abs(__stecchiti.match.players[0].inp[0])>.5);
    await inclina(0);await host.waitForFunction(()=>__stecchiti.match.players[0].inp[0]===0);
    ok('Inclinazione simulata e ritorno al centro');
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
    await host.locator('dialog[open] button').first().click();
    if(await host.isVisible('#b-lobby'))await host.click('#b-lobby');assert.deepEqual(errors,[]);ok('Festa, carta privata, voto, cambio prova e podio');
  } finally {await browser.close();stop();}
})().catch(e=>{console.error(e);process.exitCode=1;});
