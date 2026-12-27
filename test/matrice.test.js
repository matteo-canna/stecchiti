import test from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../web/js/match.js';
import {seeded} from '../web/js/giorno.js';
import {EROI_IDS} from '../web/js/eroi.js';
import {MUTATORS,WEAPONS,WEAPON_KINDS} from '../web/js/sim.js';
test('Compatibilità armi, eroi e mutatori con ritardo variabile',t=>{
  let n=0,steps=0;
  const start=performance.now();
  for(const mut of Object.keys(MUTATORS))for(const id of EROI_IDS)for(const kind of WEAPON_KINDS){
    const m=new Match({rng:seeded(++n+40000)});
    m.mut=2;m.picked=[mut];m.addBot();m.addBot();m.start();
    const s=m.sim,[a,b]=s.fighters;
    b.x=a.x+110;b.y=a.y;a.invuln=b.invuln=0;
    s.trasforma(b,id,10);a.weapon={kind,ammo:WEAPONS[kind].ammo};
    s.attack(a);s.attack(b);
    for(let i=0;i<32;i++){
      if(i%8===0)s.setLag(0,[20,240,900,60][i/8]);
      s.step();steps++;
    }
    assert.ok([a.x,a.y,a.hp,b.x,b.y,b.hp].every(Number.isFinite),[mut,id,kind].join('/'));
  }
  t.diagnostic(n+' combinazioni, '+steps+' passi, '+Math.round(performance.now()-start)+' ms');
  assert.ok(n>1000);
});
