import {seeded} from '../web/js/giorno.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../web/js/match.js';
import {Festa,prove,bilancia} from '../web/js/festa.js';
for(const id of Object.keys(prove))test('Festa · '+id,()=>{
  const rng=seeded(718);const m=new Match({rng});for(let i=0;i<4;i++)m.addBot();
  const f=m.festa=new Festa(10,rng);assert.ok(f.avvia(m,id));
  for(let i=0;i<18000&&m.phase!=='final';i++)m.tick();
  assert.equal(m.phase,'final');f.chiudi(m);if(!m.coop||m.bossWon)assert.ok(f.punti.some(x=>x>=3));
  assert.equal(new Set(f.opzioni).size,3);
  f.azione(m,1,{turno:1,i:2});assert.equal(f.scelta(),f.opzioni[2]);
  f.azione(m,1,{turno:0,i:1});assert.equal(f.scelta(),f.opzioni[2]);
});
test('Squadre e punti',()=>{
 const ps=[0,1,2,3].map(slot=>({slot}));bilancia(ps,[9,8,7,6]);
 assert.deepEqual(ps.map(p=>p.team),[0,1,1,0]);
});
import {obiettivi} from '../web/js/profilo.js';
test('Obiettivi giornalieri e settimanali senza duplicati al rientro',()=>{
 let r;const d=new Date(2026,1,2);
 for(let i=1;i<=3;i++)r=obiettivi(r,{id:i,ko:5},d);
 assert.equal(r.premi,200);
 assert.deepEqual(obiettivi(r,{id:3,ko:5},d),r);
 assert.equal(obiettivi(r,null,new Date(2026,1,3)).oggi,0);
 assert.equal(obiettivi(r,null,new Date(2026,1,9)).settimana,0);
});
