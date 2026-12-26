import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, BTN, DT, WEAPON_KINDS } from '../web/js/sim.js';
import { Match, GUIDA, ZAINO_GOAL } from '../web/js/match.js';
import { ANNO, MESI, cleanAnno, reached, votoAnno, waveSize, arenaOf } from '../web/js/anno.js';
import { Boss, PROFS, PROF, BOSS_SLOT } from '../web/js/boss.js';
import { Diario } from '../web/js/diario.js';
import { addMatch, cleanCareer, top } from '../web/js/carriera.js';
import { TALENTI, cleanTal } from '../web/js/looks.js';
import { LINES } from '../web/js/commento.js';
import { AULA, ZAINO } from '../web/js/arenas.js';
import { buildArena, blank } from '../web/js/custom.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const flat = { name: 't', theme: 'righe', solids: [{ x: 0, y: 700, w: 1600, h: 200 }], plats: [], spikes: [], inkY: null, spawns: [[400, 700], [460, 700], [1000, 700], [1200, 700]] };
const run = (s, n) => { for (let i = 0; i < n; i++) s.step(); };
const people = (n, o = {}) => { const m = new Match({ rng: rng(5) }); Object.assign(m, o); if (o.gioco) m.setGioco(o.gioco); for (let i = 0; i < n; i++) m.add({ type: 'phone', name: 'g' + i, ink: i, pid: 'g' + i, tal: o.tal }); assert.ok(m.start()); while (m.phase !== 'fight') m.tick(); m.sim.nextDrop = 1e9; return m; };

test('anno scolastico: due anni di dieci mesi, tutti giocabili, un mese alla volta', () => {
  assert.equal(ANNO.length, 2 * MESI); for (const M of ANNO) { assert.ok(arenaOf(M).spawns.length >= 2); assert.ok(['ondate', 'boss', 'cattedra', 'resisti', 'zaino'].includes(M.tipo)); if (M.prof) assert.ok(PROFS[M.prof]); if (M.prof2) assert.ok(PROFS[M.prof2]); }
  assert.equal(reached(cleanAnno(null)), 0); assert.equal(reached(cleanAnno('{"voti":[7,8]}')), 2); assert.equal(reached(cleanAnno('{"voti":[7,0,9]}')), 1, 'niente salti'); assert.equal(reached({ voti: Array(20).fill(8) }), 19); assert.equal(reached(cleanAnno(JSON.stringify({ voti: Array(10).fill(8) }))), 10, 'chi ha finito il primo anno passa al secondo');
  for (const bad of ['', '{', '[]', '{"voti":"x"}', '{"voti":[99,-1]}']) assert.equal(reached(cleanAnno(bad)), 0);
  assert.equal(votoAnno(2, 2), 10); assert.equal(votoAnno(0, 2), 6); assert.equal(votoAnno(0, 0), 10);
});

test('ondate: arrivano una dopo l’altra, e si vince stesa l’ultima', () => {
  const m = people(2, { gioco: 'anno', mese: 0 }); assert.equal(m.wave, 1); assert.equal(m.foes().length, waveSize(2, 2)); for (const f of m.foes()) { assert.equal(f.team, 1); assert.equal(m.get(f.slot).name, 'Bullo'); }
  assert.equal(m.sim.hurt(m.sim.fighters[0], 1, 10, 0, 0), null, 'niente fuoco amico');
  for (const f of m.foes()) m.sim.kill(f, 'colpo'); m.tick(); assert.equal(m.phase, 'fight'); for (let i = 0; i < 120; i++) { for (const f of m.sim.fighters) if (!f.foe) f.hp = 100; m.tick(); } assert.equal(m.wave, 2);
  for (const f of m.foes()) m.sim.kill(f, 'colpo'); m.tick(); assert.equal(m.phase, 'end'); assert.equal(m.bossWon, true); assert.ok(m.votoMese >= 6); assert.ok(m.players.every((p) => m.isChamp(p)));
});

test('resisti e cattedra di classe: si vince col tempo, si perde se lo fanno loro', () => {
  let m = people(1, { gioco: 'anno', mese: 6 }); m.sim.time = m.sfida.secs - 0.01; m.tick(); m.tick(); assert.equal(m.bossWon, true);
  m = people(2, { gioco: 'anno', mese: 1 }); const foe = m.foes()[0]; m.sim.kill(foe, 'colpo'); assert.ok(foe.back, 'qui i nemici tornano'); assert.equal(m.sim.lives, m.lives0); foe.king = m.sfida.goal; m.tick(); assert.equal(m.bossWon, false);
  m = people(2, { gioco: 'anno', mese: 1 }); m.sim.fighters[0].king = 10; m.sim.fighters[1].king = 8.1; m.tick(); assert.equal(m.bossWon, true); assert.equal(m.players[0].wins, 18);
});

test('professori: ogni mossa di ognuno si annuncia, finisce e fa il suo effetto', () => {
  for (const [k, P] of Object.entries(PROFS)) for (const move of Object.keys(P.moves)) {
    const m = people(1, { gioco: 'prof', profKind: k }), s = m.sim, f = s.fighters.find((x) => x.boss), p = s.fighters[0]; p.x = f.x - 300; p.y = f.y; const B = m.boss; B.target = p; s.drain();
    B.begin(s, f, move); assert.ok(s.drain().some((e) => e.type === 'prof' && e.k === move)); assert.equal(f.tele, move);
    let told = 0, seen = { hurt: false, shots: false, rain: false, call: false }; B.choose = () => {};
    for (let i = 0; i < 60 * 7; i++) { B.think(s, DT); s.step(); p.hp = p.hpMax; if (B.act) told = i; if (s.shots.length) seen.shots = true; if (s.rain.length) seen.rain = true; for (const e of s.drain()) { if (e.type === 'hit' && e.slot === 0) seen.hurt = true; if (e.type === 'convoca') seen.call = true; } assert.ok(Number.isFinite(f.x + f.y)); }
    assert.equal(B.act, null, `${k} ${move} finisce`); assert.ok(told > 5); if (!['righello', 'nota', 'timbro', 'verifica', 'pioggia'].includes(move)) assert.ok(seen.hurt || seen.call, `${k} ${move} si sente`); else assert.ok(seen.hurt || seen.rain || seen.shots || move === 'righello', `${k} ${move}`);
  }
  const m = people(3, { gioco: 'prof', profKind: 'preside' }); m.boss.begin(m.sim, m.sim.fighters.find((x) => x.boss), 'convoca'); for (let i = 0; i < 90; i++) m.tick(); assert.ok(m.foes().length >= 1, 'arrivano i bidelli'); m.sim.kill(m.sim.fighters.find((x) => x.slot === BOSS_SLOT), 'colpo'); m.tick(); assert.equal(m.bossWon, true);
});

test('professore di ginnastica: contro il muro resta stordito', () => {
  const m = people(1, { gioco: 'prof', profKind: 'ginna' }), s = m.sim, f = s.fighters.find((x) => x.boss); s.fighters[0].y = 300; s.fighters[0].x = 1500; m.boss.target = { x: 1500, alive: true, slot: 0 }; m.boss.begin(s, f, 'corsa'); let dizzy = 0; for (let i = 0; i < 200; i++) { m.boss.think(s, DT); s.step(); s.fighters[0].y = 300; s.fighters[0].vy = 0; dizzy = Math.max(dizzy, f.broken); } assert.ok(dizzy > 0.9);
});

test('zaino: due squadre per forza, si prende, si perde, si riporta, si segna', () => {
  const m = people(4, { gioco: 'zaino' }), s = m.sim, [a, b, c] = s.fighters, put = (f, x, y) => Object.assign(f, { x, y, px: x, py: y, vx: 0, vy: 0, stun: 0, invuln: 9 }); m.eventi = false;
  assert.deepEqual(m.players.map((p) => p.team), [0, 1, 0, 1]); assert.equal(m.goal, ZAINO_GOAL[5]); for (const f of s.fighters) assert.ok(f.team ? f.x > 800 : f.x < 800, 'si nasce dalla propria parte');
  const [mine, theirs] = s.bags; put(b, 800, 300); put(a, theirs.hx, theirs.hy); s.step(); assert.equal(theirs.by, a.slot); assert.ok(s.carries(a));
  put(a, 800, 640); s.step(); s.kill(a, 'colpo'); s.step(); assert.equal(theirs.by, null); assert.ok(theirs.t > 0); put(c, theirs.x, theirs.y); s.step(); assert.equal(theirs.by, c.slot, 'lo raccoglie un compagno');
  put(c, mine.hx, mine.hy); s.step(); assert.deepEqual(s.score, [1, 0]); assert.equal(theirs.x, theirs.hx); m.tick(); assert.equal(m.players[0].wins, 1); assert.equal(m.players[1].wins, 0);
  s.score[1] = m.goal; m.tick(); assert.equal(m.phase, 'end'); assert.ok(m.isChamp(m.players[1])); assert.ok(!m.isChamp(m.players[0])); m.toLobby(); m.setGioco('botte'); assert.equal(m.players[0].team, null, 'fuori dallo zaino le squadre spariscono');
  for (const l of Object.values(ZAINO)) for (const A of l) assert.ok(A.spawns[0][0] < 800 && A.spawns[1][0] > 800);
});

test('talenti', () => {
  const s = new Sim(flat, { rng: rng(1) }); s.nextDrop = 1e9; const f = Object.fromEntries(TALENTI.map((t, i) => [t.id, s.addFighter(i, { tal: t.id })])), z = s.addFighter(7); run(s, 40);
  assert.equal(f.roccia.hp, 118); assert.equal(f.molla.jumps, 2); assert.equal(z.jumps, 1); s.take(f.mani, s.pickup('spada', 9, 0, 0)); assert.equal(f.mani.weapon.ammo, 16); s.take(f.mani, s.pickup('spada', 9, 0, 0, true)); assert.equal(f.mani.weapon.ammo, 9, 'solo la prima volta');
  s.hurt(z, f.testa.slot, 14, 0, 0); z.hp = 100; z.invuln = 0; const a = f.testa.fury; s.hurt(z, f.roccia.slot, 14, 0, 0); assert.ok(a > f.roccia.fury * 1.5); assert.equal(cleanTal('boh'), TALENTI[0].id);
  const m = people(2, { tal: 'roccia' }); assert.equal(m.sim.fighters[0].hpMax, 118); const n = people(2, { tal: 'roccia', talenti: false }); assert.equal(n.sim.fighters[0].hpMax, 100);
});

test('fantasmi: chi è steso vola e spaventa, ma non toglie vita e non conta come vivo', () => {
  const m = people(3); m.replays = false; const s = m.sim, [a, b] = s.fighters; s.evAt = 1e9; s.kill(a, 'colpo'); for (let i = 0; i < 70; i++) m.tick(); assert.ok(a.ghost); assert.equal(m.phase, 'fight');
  s.setInput(0, 1, -1, 0); const x = a.x; run(s, 30); assert.ok(a.x > x + 60); a.x = b.x - 40; a.y = b.y - 40; b.vx = 0; b.invuln = 0; s.setInput(0, 0, 0, BTN.ATK); s.step(); assert.ok(b.vx > 100); assert.equal(b.hp, b.hpMax); assert.ok(a.boo > 3);
  const n = people(3, { ghosts: false }); n.sim.kill(n.sim.fighters[0], 'colpo'); for (let i = 0; i < 90; i++) n.tick(); assert.ok(!n.sim.fighters[0].ghost);
});

test('imprevisti: ognuno fa qualcosa, poi passa', () => {
  for (const k of ['luce', 'incendio', 'merenda', 'verifica', 'bidello']) { const s = new Sim(AULA, { rng: rng(3), eventi: true }); s.nextDrop = 1e9; s.evAt = 1e9; for (let i = 0; i < 4; i++) s.addFighter(i); run(s, 30); s.surprise(k); assert.ok(s.darkT > 0 || s.wetT > 0 || s.pickups.length || s.rain.length || s.mop, k); run(s, 60 * 12); assert.ok(!s.darkT && !s.wetT && !s.rain.length && !s.mop, k + ' finisce'); assert.ok(LINES[k]); }
  const s = new Sim(flat, { rng: rng(3), eventi: true }); s.addFighter(0); let n = 0; for (let i = 0; i < 60 * 40; i++) { s.step(); n += s.drain().filter((e) => e.type === 'evento').length; } assert.ok(n >= 1 && n <= 3);
});

test('cattedra: trasloca portandosi dietro chi c’è sopra', () => {
  const m = people(2, { gioco: 'cattedra', mode: 'facile', eventi: false }), s = m.sim, d = s.desk, a = s.fighters[0]; s.evAt = 1e9; const x0 = d.x; Object.assign(a, { x: d.x + 100, y: d.y, vx: 0, vy: 0 }); s.step(); s.deskT = 0.01; run(s, 60 * 5); assert.notEqual(Math.round(d.x), Math.round(x0)); assert.ok(Math.abs(a.x - d.x - 100) < 6); assert.equal(a.y, d.y); assert.equal(s.king, 0);
  const again = people(2, { gioco: 'cattedra', mode: 'facile' }); assert.ok(again.sim.desk !== d);
});

test('gioca subito: una cosa nuova a ogni round', () => {
  const m = people(2, { guida: true, eventi: true }); m.replays = false; assert.equal(m.goal, 3); assert.ok(m.sim.mut.has('pugni')); assert.equal(m.sim.arena.hint, GUIDA[0].note); assert.equal(m.sim.evAt, Infinity);
  m.sim.kill(m.sim.fighters[1], 'colpo'); while (m.round < 2) m.tick(); assert.deepEqual(m.sim.kinds, GUIDA[1].kinds); for (let i = 0; i < 60; i++) { m.sim.pickups = []; m.sim.dropWeapon(); assert.ok(GUIDA[1].kinds.includes(m.sim.pickups[0].kind)); }
  for (const g of GUIDA) for (const k of g.kinds || []) assert.ok(WEAPON_KINDS.includes(k)); m.toLobby(); assert.equal(m.guida, false);
});

test('le mie arene con la cattedra valgono per il re della cattedra', () => {
  const m = new Match({ rng: rng(1) }); m.custom = [buildArena(blank()), buildArena({ ...blank(), name: 'Mia', desk: { x: 660, y: 620, w: 280, h: 100 } })]; m.setGioco('cattedra'); m.mode = 'mie'; assert.deepEqual(m.rules.arenas.map((a) => a.name), ['Mia']);
});

test('diario e record: numeri giusti, niente nomi, e reggono dati rovinati', () => {
  const d = new Diario('rotto'), m = new Match({ rng: rng(6), onEvent: (e) => d.on(e, m), onPhase: (p) => { if (p === 'end') d.endRound(m); } }); m.replays = false; m.target = 3; for (let i = 0; i < 3; i++) m.addBot(); m.start(); let t = 0; while (m.phase !== 'final' && t++ < 60 * 400) m.tick();
  assert.equal(d.text(), ''); const names = m.players.map((p) => p.name); d.endMatch(m, [{ avg: 31.4, max: 80 }], 16.71); const x = d.text(); assert.match(x, /1 partita/); assert.match(x, /31\/80/); assert.match(x, /Armi/); for (const n of names) assert.ok(!x.includes(n)); assert.equal(new Diario(JSON.stringify(d.list)).text(), x);
  let c = addMatch(null, { id: 'a', voto: 8.5, armi: { spada: 40, mani: 12 }, vittime: { Bruno: 2 } }).career; c = addMatch(c, { id: 'b', voto: 6, armi: { mani: 50 }, vittime: { Bruno: 1, Carla: 2 } }).career; assert.deepEqual(top(c.armi), ['mani', 62]); assert.deepEqual(top(c.vittime), ['Bruno', 3]); assert.equal(c.meglio, 17); assert.equal(cleanCareer({ armi: 5, vittime: ['x'] }).ultima, ''); assert.equal(top(cleanCareer(null).armi), null);
  const st = m.players.flatMap((p) => Object.values(p.st.w)); assert.ok(st.length); assert.ok(Math.abs(st.reduce((a, b) => a + b, 0) - m.players.reduce((a, p) => a + p.st.dmg, 0)) < 0.01);
});
