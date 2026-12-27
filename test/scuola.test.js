import test from 'node:test';
import assert from 'node:assert/strict';
import { SCUOLA } from '../web/js/scuola.js';
import { Match } from '../web/js/match.js';
import { seeded } from '../web/js/giorno.js';
import { prove } from '../web/js/festa.js';
import { cerca } from '../web/js/lingua.js';
import { ZAINO } from '../web/js/arenas.js';
import { Sim } from '../web/js/sim.js';
test('Tutti i titoli e le istruzioni della Festa sono tradotti',()=>{
 for(const testo of [...Object.values(prove).flat(),...Object.values(SCUOLA).map(a=>a.name)])assert.ok(cerca(testo),testo);
});
test('Scorta · presa, rilascio, passaggio al compagno e punto con Furia su tutte le mappe',()=>{
 for(const a of Object.values(ZAINO).flat()){
   const sim=new Sim(a,{tesoro:true,rng:seeded(200)});
   const t=sim.tesoro;
   const f=sim.addFighter(0,{team:0}),g=sim.addFighter(1,{team:0});
   for(const q of [f,g])assert.ok(Math.hypot(q.x-t.hx,q.y-t.hy)>110,a.name);
   Object.assign(f,{fury:100,furyT:8,x:t.x,y:t.y});sim.stepTesoro();
   assert.equal(t.by,0,a.name);sim.molla(f);sim.stepTesoro();assert.equal(t.by,null);
   g.x=t.x;g.y=t.y;sim.stepTesoro();assert.equal(t.by,1);
   [g.x,g.y]=t.basi[0];sim.stepTesoro();assert.equal(t.by,null);assert.deepEqual(sim.score,[1,0]);
 }
});
for(const id of Object.keys(SCUOLA))test('Ambiente · '+id,()=>{
 for(const n of [2,8]){
   const m=new Match({rng:seeded(312+n)});m.scuola=id;m.target=1;
   for(let i=0;i<n;i++)m.addBot();
   assert.ok(m.start());assert.equal(m.sim.arena.idScuola,id);
   for(const f of m.sim.fighters)assert.ok(!m.sim.bodyHits(f,f.x,f.y),id+' '+f.slot);
   for(let i=0;i<18000&&m.phase!=='final';i++)m.tick();
   assert.equal(m.phase,'final');
 }
});
