// Furia a tempo, armi da lontano, gemme e supereroi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, BTN, WEAPONS, FURY_T } from '../web/js/sim.js';
import { EROI, EROI_IDS, EROE_T, ARMI_EROI } from '../web/js/eroi.js';
import { Match } from '../web/js/match.js';

const ARENA = { name: 'prova', theme: 'righe', solids: [{ x: 0, y: 900, w: 1920, h: 180 }], plats: [], spikes: [], inkY: null, spawns: [[600, 900], [760, 900], [1500, 900], [1700, 900]] };
const seme = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const run = (s, n) => { for (let i = 0; i < n; i++) s.step(); };
const scena = (n = 2, o = {}) => { const s = new Sim(ARENA, { rng: seme(7), ...o }); s.nextDrop = 1e9; for (let i = 0; i < n; i++) s.addFighter(i); run(s, 60); s.pickups = []; s.drain(); const [a, b] = s.fighters; a.facing = 1; a.aimX = 1; return { s, a, b }; };

test('furia: dura cinque secondi, poi si riparte da zero', () => {
  const { s, a } = scena(); a.fury = 100; run(s, FURY_T * 60 - 10); assert.equal(a.fury, 100); run(s, 20); assert.equal(a.fury, 0); assert.ok(s.drain().some((e) => e.type === 'furyout'));
});

test('armi da lontano: tutte colpiscono un bersaglio a distanza', () => {
  for (const k of ['revolver', 'cecchino', 'granate', 'elettro', 'stelle', 'gelo', 'ricerca']) {
    const { s, a, b } = scena(); b.x = b.px = a.x + 380; b.invuln = 0; a.weapon = { kind: k, ammo: WEAPONS[k].ammo }; const hp = b.hp;
    for (let i = 0; i < 150; i++) { s.setInput(0, 0, 0, i % 40 < 20 ? BTN.ATK : 0); s.step(); } assert.ok(b.hp < hp || !b.alive, k);
  }
});

test('gemma: arriva dopo un po’, ha una vita e chi la rompe si trasforma per un minuto', () => {
  const Q = { t: 2, bag: ['drago'] }, { s, a } = scena(2, { gemme: Q }); run(s, 90); const G = s.gemma; assert.ok(G && G.hp > 0); assert.equal(G.eroe, 'drago'); run(s, 40);
  s.colpisciGemma(10, 0, G.x, G.y); assert.equal(G.hp, G.hpMax - 10); assert.equal(a.eroe, null); s.colpisciGemma(999, 0, G.x, G.y);
  assert.equal(s.gemma, null); assert.equal(a.eroe, 'drago'); assert.ok(Math.abs(a.eroeT - EROE_T) < 0.1); assert.equal(a.hp, EROI.drago.hp); a.eroeT = 0.05; run(s, 40); assert.equal(a.eroe, null); assert.ok(a.hp <= a.hpMax && a.hpMax === 100);
});

test('gemme: una per volta, e se nessuno la rompe se ne va', () => {
  const { s } = scena(2, { gemme: { t: 2, bag: [] } }); let n = 0, via = 0; for (let i = 0; i < 60 * 30; i++) { s.step(); for (const e of s.drain()) { if (e.type === 'gemma') n++; if (e.type === 'gemmavia') via++; } if (via) break; } assert.equal(n, 1); assert.equal(via, 1);
});

test('gemme: solo in tutti contro tutti, e si possono spegnere', () => {
  const nata = (gioco, on) => { const m = new Match({ rng: seme(3) }); m.setGioco(gioco); m.gemme = on; for (let i = 0; i < 4; i++) m.addBot(); m.start(); for (let i = 0; i < 400; i++) m.tick(); return !!m.sim.gemme; };
  assert.equal(nata('botte', true), true); assert.equal(nata('botte', false), false); assert.equal(nata('corsa', true), false); assert.equal(nata('cattedra', true), false);
});

test('supereroi: ognuno ha arma e abilità che funzionano, con la ricarica', () => {
  for (const id of EROI_IDS) for (const [k, b, c] of [['m', BTN.MOVE, 'mcd'], ['l', BTN.THROW, 'lcd']]) {
    const { s, a, b: o } = scena(); s.trasforma(a, id); assert.equal(a.weapon?.kind ?? null, EROI[id].arma ?? null); if (EROI[id].arma) assert.ok(ARMI_EROI[EROI[id].arma]);
    o.x = o.px = a.x + 110; o.invuln = 0; s.setInput(0, 0, 0, b); s.step(); assert.ok(a[c] > 0, `${id} ${k}`); assert.ok(s.drain().some((e) => e.type === 'potere')); s.setInput(0, 0, 0, 0); run(s, 150); assert.ok(Number.isFinite(a.x + a.y + a.hp), id); assert.equal(a.eroe, id);
  }
});

test('supereroi: vola tenendo premuto Salta, e la padella rimanda i proiettili', () => {
  const { s, a } = scena(); s.trasforma(a, 'cosmo'); const y = a.y; for (let i = 0; i < 90; i++) { s.setInput(0, 0, 0, BTN.JUMP); s.step(); } assert.ok(y - a.y > 350, String(y - a.y));
  const { s: t, a: c, b } = scena(); t.trasforma(c, 'chef'); c.invuln = 0; c.x = c.px = 700; b.x = b.px = 1000; t.setInput(0, 0, 0, BTN.BLOCK); run(t, 40); t.shots.push({ id: 999, kind: 'colpo', x: 850, y: c.y - 50, vx: -900, vy: 0, owner: 1, dmg: 10, kb: 100, r: 4, life: 2, grav: 0 }); run(t, 14); assert.equal(c.hp, EROI.chef.hp); assert.ok(t.shots.some((q) => q.owner === 0 && q.vx > 0) || b.hp < 100);
});
