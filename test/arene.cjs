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
    const foto=async name=>{if(process.env.FOTO){await host.waitForTimeout(500);await host.screenshot({path:process.env.FOTO+'/'+name+'.png'});}};
    await foto('Ingresso');
    await host.click('#b-scuola');await foto('Mappe');
    assert.equal(await host.locator('.mappe button').count(),10);
    await host.locator('.mappe button').first().click();
    await host.evaluate(()=>{const m=__stecchiti.match;for(let i=0;i<8;i++)m.addBot();});
    await foto('Otto');
    for(let i=0;i<10;i++){
      await host.click('#b-scuola');await host.locator('.mappe button').nth(i).click();
      const id=await host.evaluate(()=>{
        const m=__stecchiti.match;
        m.start();for(let i=0;i<190;i++)m.tick();
        if(m.scuola!==m.sim.arena.idScuola)throw Error('Mappa inattesa');
        return m.scuola;
      });
      await host.waitForTimeout(180);await foto(id);
      await host.evaluate(()=>__stecchiti.match.toLobby());ok(id);
    }
    await host.click('#b-festa');await foto('MenuFesta');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();stop()}
})().catch(e=>{console.error(e);process.exitCode=1;});
