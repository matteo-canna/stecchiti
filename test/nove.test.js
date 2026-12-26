// Vita dei supereroi, caccia in tanti, oggetti da lanciare, scorta la gemma, duello, Supplente, premi, editor con ripari e porte, eroi in un link.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, BTN, WEAPONS, WEAPON_KINDS, OGGETTI } from '../web/js/sim.js';
import { EROI } from '../web/js/eroi.js';
import { encodeEroe, decodeEroe } from '../web/js/tuoi.js';
import { Match } from '../web/js/match.js';
import { Boss, BOSS_SLOT, PROF } from '../web/js/boss.js';
import { AULA } from '../web/js/arenas.js';
import { newStats, premi } from '../web/js/pagella.js';
import { blank, buildArena, cleanDraft, encodeArena, decodeArena } from '../web/js/custom.js';

const ARENA = { name: 'prova', theme: 'righe', solids: [{ x: 0, y: 800, w: 1600, h: 100 }], plats: [], spikes: [], inkY: null, spawns: [[400, 800], [1200, 800], [100, 800], [1500, 800]] };
const seme = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const run = (s, n) => { for (let i = 0; i < n; i++) s.step(); };
const scena = (n = 2, o = {}, A = ARENA) => { const s = new Sim(A, { rng: seme(7), ...o }); s.nextDrop = 1e9; for (let i = 0; i < n; i++) s.addFighter(i); run(s, 60); s.drain(); return { s, a: s.fighters[0], b: s.fighters[1] }; };
const partita = (gioco, n, o = {}) => { const m = new Match({ rng: seme(5) }); m.setGioco(gioco); Object.assign(m, { replays: false, eventi: false }, o); for (let i = 0; i < n; i++) m.addBot(); assert.ok(m.start()); while (m.phase !== 'fight') m.tick(); return m; };
const premi1 = (s, slot, b) => { s.setInput(slot, 0, 0, b); s.step(); s.setInput(slot, 0, 0, 0); s.step(); };

test('supereroi: tengono la vita che avevano, e picchiano un po’ meno', () => {
  const { s, a, b } = scena(); a.hp = 30; s.trasforma(a, 'drago'); assert.equal(a.hp, Math.round(EROI.drago.hp * 0.4)); b.invuln = 0; s.hurt(b, 0, 20, 0, 0); assert.equal(b.hp, 84);
  s.capo(b, 'cosmo', 3); assert.equal(b.hp, b.hpMax);
});
test('caccia in tanti: due eroi insieme, dalla stessa parte', () => {
  const m = partita('caccia', 8), E = m.sim.fighters.filter((f) => f.capo); assert.equal(E.length, 2); assert.equal(m.sim.foes(E[0], E[1]), false); assert.notEqual(E[0].eroe, E[1].eroe); m.sim.kill(E[0], 'colpo'); m.tick(); assert.equal(m.phase, 'fight', 'ne resta uno'); m.sim.kill(E[1], 'colpo'); m.tick(); assert.equal(m.phase, 'end'); assert.equal(m.vincitori.size, 6); assert.equal(partita('caccia', 6).prede.length, 1);
});
test('oggetti: si prendono solo con Lancia, si tirano una volta e si rompono', () => {
  assert.ok(OGGETTI.every((k) => !WEAPON_KINDS.includes(k)));
  for (const k of OGGETTI) { const { s, a, b } = scena(); s.pickups = [Object.assign(s.pickup(k, 1, a.x, 796), { life: 1e9, fisso: true })]; run(s, 20); assert.equal(a.weapon, null, 'passarci sopra non basta'); premi1(s, 0, BTN.THROW); assert.equal(a.weapon?.kind, k); run(s, 15); b.x = b.px = a.x + 330; b.invuln = 0; a.facing = 1; premi1(s, 0, k === 'sedia' ? BTN.THROW : BTN.ATK); assert.equal(a.weapon, null); run(s, 60); assert.ok(b.hp < 100, k); run(s, 260); assert.ok(!s.shots.length, k); assert.ok(!s.pickups.some((p) => p.kind === k), k); }
  const m = partita('botte', 4); assert.equal(m.sim.pickups.filter((p) => WEAPONS[p.kind]?.oggetto).length > 0, true); assert.equal(partita('botte', 4, { oggetti: false }).sim.pickups.some((p) => WEAPONS[p.kind]?.oggetto), false);
});
test('scorta la gemma: si prende, si va piano, non si spara, si lascia e si segna', () => {
  const m = partita('scorta', 4), s = m.sim, T = s.tesoro, f = s.fighters.find((q) => q.team === 0); s.nextDrop = 1e9; for (const o of s.fighters) { o.invuln = 1e9; if (o !== f) { o.x = o.px = 60; } } f.weapon = { kind: 'pistola', ammo: 5 }; f.x = f.px = T.x; f.y = f.py = T.y; s.step(); assert.equal(T.by, f.slot); assert.equal(f.weapon, null);
  f.weapon = { kind: 'pistola', ammo: 5 }; s.shots = []; premi1(s, f.slot, BTN.ATK); assert.equal(s.shots.filter((q) => q.owner === f.slot).length, 0); premi1(s, f.slot, BTN.THROW); assert.equal(T.by, null); run(s, 70); f.x = f.px = T.x; f.y = f.py = T.y; s.step(); assert.equal(T.by, f.slot);
  [f.x, f.y] = T.basi[0]; f.px = f.x; f.py = f.y; m.tick(); m.tick(); assert.equal(s.score[0], 1); assert.equal(T.by, null); assert.ok(Math.abs(T.x - T.hx) < 1); assert.ok(m.players.filter((p) => p.team === 0).every((p) => p.wins === 1));
});
test('duello finale: arena speciale, niente gemme né mutatori, solo quando in due sono a un punto', () => {
  const m = partita('botte', 3, { target: 3, mut: 1 }); assert.equal(m.duello, false); m.players[0].wins = 2; m.nextRound(); assert.equal(m.duello, false); m.players[1].wins = 2; m.nextRound(); assert.equal(m.duello, true); assert.equal(m.sim.arena.name, 'Duello finale'); assert.equal(m.sim.gemme, null); assert.equal(m.sim.mut.size, 0); assert.equal(m.sim.ripari.length, 1); m.mode = 'facile'; m.nextRound(); assert.ok(m.sim.arena.closed); for (const f of m.sim.fighters) assert.ok(f.alive && f.onGround);
});
test('il Supplente: a metà vita rompe una gemma e usa i superpoteri', () => {
  const s = new Sim(AULA, { rng: seme(3), respawn: 3 }); s.nextDrop = 1e9; for (let i = 0; i < 3; i++) s.addFighter(i, { team: 0, hp: 1e6 }); const f = s.addFighter(BOSS_SLOT, { K: 2.05, hp: 900, boss: true, team: 1 }), b = new Boss(seme(9), PROF.normale, 'supplente'); const ev = []; const vai = (n) => { for (let i = 0; i < n; i++) { b.think(s, 1 / 60); s.step(); ev.push(...s.drain()); } };
  vai(300); assert.equal(f.eroe, null); f.hp = 400; vai(1500); assert.ok(f.eroe); assert.ok(ev.some((e) => e.type === 'eroe' && e.slot === BOSS_SLOT)); assert.ok(ev.some((e) => e.type === 'potere')); assert.ok(f.alive && Number.isFinite(f.x + f.hp)); s.hurt(f, 0, 1e6, 0, 0); assert.equal(f.alive, false);
});
test('premi: al massimo tre, a persone diverse quando si può', () => {
  const p = (slot, o) => ({ slot, st: { ...newStats(), ...o } }); assert.deepEqual(premi([p(0, {}), p(1, {})]), []); const r = premi([p(0, { lontano: 400, eroi: 3, falls: 1 }), p(1, { falls: 4 }), p(2, { gemme: 2 })]); assert.equal(r.length, 3); assert.equal(new Set(r.map((q) => q.slot)).size, 3); assert.equal(premi([p(0, { lontano: 400, eroi: 3, falls: 4 })]).length, 3);
});
test('editor: ripari e porte finiscono nell’arena e nel codice, e i codici vecchi valgono ancora', () => {
  const d = cleanDraft({ ...blank(), ripari: [{ x: 700, y: 720, k: 'banco' }, { x: 900, y: 500, k: 'zz' }], porte: [[360, 720], [1240, 720]], desk: null }), A = buildArena(d); assert.equal(A.ripari.length, 2); assert.equal(A.ripari[1].y, 720, 'cade sul pavimento'); assert.equal(A.porte.length, 2); const s = new Sim(A, { rng: seme(1) }); assert.equal(s.ripari.length, 2); assert.ok(s.porte);
  for (const q of [d, { ...d, desk: { x: 600, y: 640, w: 300, h: 80 } }, { ...d, porte: [] }, blank(), { ...blank(), fans: [{ x: 400, y: 300, w: 200, h: 300, dir: 'dx' }] }]) assert.deepEqual(decodeArena(encodeArena(q)), cleanDraft(q)); assert.equal(buildArena({ ...d, porte: [[360, 720]] }).porte, undefined); assert.deepEqual(cleanDraft({ ...blank(), ripari: 'x', porte: [5, null, [1]] }).ripari, []);
});
test('eroi in un link: andata e ritorno, e i codici rovinati si rifiutano', () => {
  const e = { n: 'Zoè', i: 4, w: 'padella', m: 'cosmo.m', l: 'drago.l', a: { eyes: false, s: [[3, 10, 20, 30, 40], [0, 60, 60, 70, 90]] } }, c = encodeEroe(e); assert.deepEqual(decodeEroe('https://x.it/pad.html#eroe=' + c), e); assert.deepEqual(decodeEroe(encodeEroe({ ...e, a: null, w: '' })), { ...e, a: null, w: '' }); assert.equal(decodeEroe(c.slice(0, -3) + 'AAA'), null); assert.equal(decodeEroe('boh'), null); assert.equal(encodeEroe({ n: '' }), null);
});
