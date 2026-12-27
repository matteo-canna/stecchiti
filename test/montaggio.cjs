// Montaggio dei KO. Accetta lan oppure un URL pubblico.
const { chromium, devices } = require('playwright'), assert = require('assert');
const mode = process.argv[2] || 'lan', ok = (t) => console.log(`  ok  [${mode.replace(/^https?:\/\//, '')}] ${t}`);
(async () => {
  let base = mode, stop = () => {};
  if (mode === 'lan') { const { createServer } = await import('../server.js'); const s = createServer(); await new Promise((r) => s.listen(0, r)); base = `http://localhost:${s.address().port}/`; stop = () => { s.closeAllConnections?.(); s.close(); }; }
  const browser = await chromium.launch(), errors = [];
  const open = async (o, name) => { const p = await (await browser.newContext(o)).newPage(); p.setDefaultTimeout(15000); p.on('pageerror',e=>console.log(e.message,e.stack));p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); return p; };
  try {
    const host = await open({ viewport: { width: 1280, height: 720 }, locale: 'it-IT' }, 'schermo'); await host.goto(base); await host.waitForFunction(() => window.__stecchiti?.net.url);
    await host.evaluate(()=>{
      const m=__stecchiti.match;
      m.addBot();m.addBot();m.target=3;m.start();
      for(let i=0;i<5000&&m.phase!=='final';i++){
        if(m.phase==='fight'&&m.sim.time>1.3&&m.sim.alive().length===2){
          const f=m.sim.alive()[1];f.lastHit=0;f.lastHitT=0;m.sim.kill(f,'colpo');
        }
        m.tick();
      }
      if(m.highlights.length<2)throw Error('Manca la seconda azione');
    });
    await host.click('#b-verticale');
    await host.waitForFunction(()=>document.querySelector('#foto video')?.videoHeight===1280,null,{timeout:36000});
    const dim=await host.locator('#foto video').evaluate(v=>[v.videoWidth,v.videoHeight]);
    assert.deepEqual(dim,[720,1280]);assert.deepEqual(errors,[]);ok('Montaggio verticale 720×1280');
  } finally {await browser.close();stop();}
})().catch(e=>{console.error(e);process.exitCode=1;});
