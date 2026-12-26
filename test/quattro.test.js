import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Match, GUIDA, CONTAGIO_T } from '../web/js/match.js';
import { Sim, BTN, WEAPONS } from '../web/js/sim.js';
import { CORSA } from '../web/js/arenas.js';
import { PROFS, MOSSE, MOSSE_NOMI } from '../web/js/boss.js';
import { encodeProf, decodeProf, cleanProf, setMio, MOSSE_PROF } from '../web/js/professori.js';
import { decodeArena, encodeArena, blank } from '../web/js/custom.js';
import { Imprese, FIGURINE, cleanAlbum } from '../web/js/album.js';
import { Campionato } from '../web/js/campionato.js';
import { ARMI_BOT, cleanArma } from '../web/js/armi.js';
import { HATS } from '../web/js/looks.js';
import { prepara } from '../strumenti/sw.mjs';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const mk = (gioco, n, o = {}) => { const m = new Match({ rng: rng(o.seed || 5), onEvent: o.on }); m.replays = false; Object.assign(m, { mode: 'facile', target: 3 }, o.set); m.setGioco(gioco); for (let i = 0; i < n; i++) m.add({ type: 'phone', name: 'g' + i, ink: i, pid: 'g' + i, mossa: 'gancio' }); return m; };
const fight = (m) => { assert.ok(m.start()); while (m.phase !== 'fight') m.tick(); m.sim.nextDrop = 1e9; m.sim.evAt = 1e9; return m; };

test('contagio: si comincia con un malato, chi viene steso cambia parte, vince l’ultimo sano', () => {
  assert.ok(!mk('contagio', 2).canStart()); const m = fight(mk('contagio', 4)); const S = m.sim, sick = () => S.fighters.filter((f) => f.malato), ok = () => S.fighters.filter((f) => f.team === 0); assert.equal(sick().length, 1); assert.equal(sick()[0].team, 1);
  const z = sick()[0], [a, b, c] = ok(); assert.ok(!S.foes(a, b) && S.foes(a, z)); z.weapon = null; S.pickups.push(S.pickup('spada', 9, z.x, z.y - 10)); m.tick(); assert.equal(z.weapon, null, 'i malati non prendono armi');
  a.lastHit = z.slot; a.lastHitT = 0; S.kill(a, 'colpo'); for (let i = 0; i < 200; i++) m.tick(); assert.ok(a.alive && a.malato && a.hpMax === 60); S.kill(z, 'colpo'); for (let i = 0; i < 200; i++) m.tick(); assert.ok(z.alive, 'i malati tornano sempre'); assert.equal(m.phase, 'fight');
  S.kill(b, 'vuoto'); m.tick(); assert.equal(m.phase, 'end'); assert.equal(m.winner, c.slot); assert.equal(m.get(c.slot).wins, 1); assert.equal(m.get(a.slot).wins, 0);
});
test('contagio: se il tempo scade vincono tutti i sani; comincia malato uno diverso', () => {
  const m = fight(mk('contagio', 4)), first = []; for (let r = 0; r < 4; r++) { first.push(m.sim.fighters.find((f) => f.malato).slot); m.sim.time = CONTAGIO_T; m.tick(); assert.equal(m.phase, 'end'); assert.equal(m.vincitori.size, 3); if (m.champion !== null) break; while (m.phase !== 'fight') m.tick(); } assert.equal(new Set(first).size, first.length); assert.ok(m.players.filter((p) => p.wins).length >= 3);
});

test('corsa: ogni percorso si può finire, si riparte dal proprio piano e vince chi arriva primo', () => {
  for (const [mode, list] of Object.entries(CORSA)) for (let k = 0; k < list.length; k++) { const A = list[k]; assert.equal(A.piani.length, 4); assert.ok(A.solids.every((s) => s.w > 0 && s.h > 0), A.name);
    const m = new Match({ rng: rng(k + 3) }); m.replays = false; m.mode = mode; m.setGioco('corsa'); m.addBot(); m.addBot(); m.start(); m.bag = [k]; m.round = 0; m.nextRound(); assert.equal(m.sim.arena.name, A.name); let t = 0; while (m.phase !== 'end' && t++ < 60 * 60) m.tick(); assert.equal(m.phase, 'end', A.name); assert.equal(m.winner, m.sim.arrivi[0]); }
  const m = fight(mk('corsa', 2)), f = m.sim.fighters[0], P = m.sim.piani; assert.equal(m.sim.W, 1600); f.x = f.px = 600; f.y = f.py = P[2].y; f.vy = 0; m.tick(); assert.equal(f.piano, 2); m.sim.kill(f, 'colpo'); for (let i = 0; i < 90; i++) m.tick(); assert.ok(f.alive && Math.abs(f.y - P[2].y) < 8, 'riparte dal secondo piano');
  const g = m.sim.fighters[1]; g.x = g.px = m.sim.meta.x; g.y = g.py = m.sim.meta.y; m.tick(); m.tick(); assert.equal(m.winner, g.slot); const q = mk('corsa', 6); fight(q); assert.equal(q.sim.W, 1600, 'il percorso non si allarga: i salti resterebbero corti');
});
test('punte: pungono chi ci sta sopra, non chi passa al piano di sotto', () => { const s = new Sim({ ...CORSA.facile[0] }, { rng: rng(1) }), f = s.addFighter(0); const q = s.arena.spikes[0]; f.x = f.px = q.x + 20; f.y = f.py = 830; f.invuln = 0; for (let i = 0; i < 20; i++) { f.x = q.x + 20; s.step(); } assert.equal(f.hp, 100); });

test('professori inventati: codice andata e ritorno, dati strani rifiutati, lotta vera', () => {
  const d = cleanProf({ n: 'Pierferdi', i: 4, m: ['timbro', 'corsa', 'gessi', 'convoca'], a: { eyes: false, s: [[3, 10, 20, 30, 40, 50, 60], [0, 5, 5]] } }), c = encodeProf(d); assert.deepEqual(decodeProf(c), d); assert.deepEqual(decodeProf('https://x.y/#prof=' + c), d); assert.deepEqual(decodeProf(encodeProf({ ...d, a: null })).a, null);
  const big = cleanProf({ ...d, a: { eyes: true, s: Array.from({ length: 40 }, () => [1, ...Array.from({ length: 400 }, (_, i) => i % 120)]) } }); assert.deepEqual(decodeProf(encodeProf(big)), big); assert.ok(encodeProf(big).length < 1500);
  for (const bad of [null, '', c.slice(0, -3), c.replace(/^./, 'Z'), 'x'.repeat(5000), encodeArena(blank())]) assert.equal(decodeProf(bad), null); assert.equal(decodeArena(c), null); assert.equal(cleanProf({ n: 'A', m: ['corsa', 'corsa', 'gessi', 'boh'] }), null); assert.equal(cleanProf({ n: '', m: d.m }), null);
  const keys = Object.keys(PROFS); setMio(d); assert.deepEqual(Object.keys(PROFS), keys, 'non compare tra i professori di scuola'); assert.deepEqual(MOSSE.mio, d.m); const seen = new Set(), m = new Match({ rng: rng(4), onEvent: (e) => e.type === 'prof' && seen.add(e.k) }); m.replays = false; m.setGioco('prof'); m.profKind = 'mio'; for (let i = 0; i < 4; i++) m.addBot(); m.start(); assert.equal(m.prof.name, 'Pierferdi'); assert.ok(m.prof.art); let t = 0; while (m.phase !== 'final' && t++ < 60 * 200) m.tick(); assert.equal(m.phase, 'final'); for (const k of seen) assert.ok(k === 'rabbia' || d.m.includes(k), k); assert.ok(seen.size >= 4);
  for (const k of MOSSE_PROF) assert.ok(MOSSE_NOMI[k], k); for (let i = 0; i < MOSSE_PROF.length; i += 3) { const four = [0, 1, 2, 3].map((j) => MOSSE_PROF[(i + j) % MOSSE_PROF.length]); setMio({ ...d, m: four }); const q = new Match({ rng: rng(i + 1) }); q.replays = false; q.setGioco('prof'); q.profKind = 'mio'; q.addBot(); q.addBot(); q.start(); for (let k = 0; k < 60 * 40 && q.phase !== 'final'; k++) q.tick(); } assert.equal(setMio(null), null); assert.equal(PROFS.mio, undefined);
});

test('album: le imprese si riconoscono, ognuna una volta', () => {
  const run = (gioco, n, f) => { const I = new Imprese(); let m = null; m = mk(gioco, n, { on: (e) => m && I.on(e, m) }); I.start(); fight(m); f(m, I); return I; };
  let I = run('botte', 3, (m) => { const [a, b, c] = m.sim.fighters; for (const o of [b, c]) { o.lastHit = a.slot; o.lastHitT = 0; m.sim.kill(o, 'colpo'); } m.tick(); }); assert.ok(I.list(0).includes('doppietta')); assert.deepEqual(I.list(1), []);
  I = run('botte', 2, (m, J) => { const [a, b] = m.sim.fighters; a.hp = 3; b.invuln = 0; m.emote(b.slot, 'dormi'); m.tick(); b.lastHit = a.slot; b.lastHitT = 0; m.sim.kill(b, 'colpo'); m.tick(); assert.equal(m.phase, 'end'); J.endRound(m); m.emote(a.slot, 'balla'); for (let i = 0; i < 20; i++) m.tick(); }); assert.ok(I.list(1).includes('sonno')); for (const k of ['pelo', 'intatto', 'ballo']) assert.ok(I.list(0).includes(k), k);
  I = run('corsa', 2, (m) => { const g = m.sim.fighters[1]; g.x = g.px = m.sim.meta.x; g.y = g.py = m.sim.meta.y; m.tick(); m.tick(); }); assert.deepEqual(I.list(1), ['campanella']);
  I = run('contagio', 5, (m, J) => { const z = m.sim.fighters.find((f) => f.malato); for (const o of m.sim.fighters.filter((f) => !f.malato).slice(0, 3)) { o.lastHit = z.slot; o.lastHitT = 0; m.sim.kill(o, 'colpo'); m.tick(); } J.z = z.slot; m.tick(); J.endRound(m); }); assert.ok(I.list(I.z).includes('untore')); assert.equal([0, 1, 2, 3, 4].filter((s) => I.list(s).includes('sano')).length, 1);
  assert.deepEqual(cleanAlbum(['pelo', 'pelo', 'boh', 5]), ['pelo']); assert.deepEqual(cleanAlbum('x'), []); assert.equal(new Set(FIGURINE.map((f) => f.id)).size, FIGURINE.length); for (const f of FIGURINE) assert.ok(f.ic || f.gem !== undefined || (f.om && HATS[f.om[1]]), f.id);
});

test('campionato: squadre, punti, parti del campo e memoria', () => {
  const c = new Campionato(null); assert.ok(!c.on); const g = c.add('  Gatti '), l = c.add('Lupi'); assert.equal(c.add('gatti'), null); assert.equal(c.add(''), null); assert.ok(c.on && g.s !== l.s && g.c !== l.c); assert.equal(c.next('p1').n, 'Gatti'); c.next('p2'); c.next('p2'); assert.equal(c.of('p2').n, 'Lupi'); assert.equal(c.next('p2'), null); c.next('p2'); c.next('p2'); c.next('p3');
  assert.equal(c.close([{ pid: 'p1', gain: 3 }, { pid: 'p3', gain: 9 }], 'x'), null, 'una squadra sola non conta'); c.close([{ pid: 'p1', gain: 1 }, { pid: 'p2', gain: 4, champ: true }, { pid: 'p3', gain: 0 }, { pid: 'zz', gain: 9 }], '2026-12-26'); assert.deepEqual(c.table.map((q) => [q.n, q.pt, q.v, q.g]), [['Lupi', 3, 1, 1], ['Gatti', 1, 0, 1]]);
  assert.deepEqual([...c.sides(['p1', 'p2', 'p3'])], [['p1', 0], ['p2', 1], ['p3', 0]]); assert.equal(c.sides(['p1', 'p3']), null); const d = new Campionato(JSON.stringify(c)); assert.deepEqual(JSON.stringify(d), JSON.stringify(c)); assert.deepEqual(new Campionato('{"squadre":[{"n":5},null],"membri":7}').squadre, []); d.remove(g.id); assert.equal(d.of('p1'), null); d.clear(); assert.equal(d.table[0].pt, 0);
});

test('gioca subito: al terzo round c’è la mossa speciale, al quarto le armi disegnate', () => {
  const m = new Match({ rng: rng(2) }); m.addBot(); m.addBot(); m.guida = true; m.start(); assert.ok(m.sim.fighters.every((f) => !f.mossa)); m.nextRound(); m.nextRound(); assert.match(m.sim.arena.hint, /Mossa/); assert.ok(m.sim.fighters.every((f) => f.mossa)); assert.deepEqual(m.sim.mie, []); m.nextRound(); assert.match(m.sim.arena.hint, /armi disegnate/); assert.equal(m.sim.mie.length, 2); assert.equal(GUIDA.length, 8); for (const a of ARMI_BOT) assert.ok(cleanArma(a)); assert.ok(WEAPONS.mia0.melee.dmg > 10);
});

test('sw.js è aggiornato (altrimenti: node strumenti/sw.mjs)', () => { assert.equal(readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8'), prepara()); });
