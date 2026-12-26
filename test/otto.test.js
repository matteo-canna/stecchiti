// Ripari, porte, linea di mira, gemme maledette e di squadra, caccia all'eroe, armeria, mutatori d'armi, eroi inventati.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, BTN, WEAPONS, WEAPON_KINDS, FURY_T } from '../web/js/sim.js';
import { EROI, EROI_IDS } from '../web/js/eroi.js';
import { cleanEroe, setEroe, ABILITA, ARMI_TUE } from '../web/js/tuoi.js';
import { Match, CACCIA_T } from '../web/js/match.js';
import { MODES, TIRO, W } from '../web/js/arenas.js';

const ARENA = { name: 'prova', theme: 'righe', solids: [{ x: 0, y: 800, w: 1600, h: 100 }], plats: [], spikes: [], inkY: null, spawns: [[400, 800], [1200, 800], [100, 800], [1500, 800]] };
const seme = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const run = (s, n) => { for (let i = 0; i < n; i++) s.step(); };
const scena = (n = 2, o = {}, A = ARENA) => { const s = new Sim(A, { rng: seme(7), ...o }); s.nextDrop = 1e9; for (let i = 0; i < n; i++) s.addFighter(i); run(s, 60); s.drain(); return { s, a: s.fighters[0], b: s.fighters[1] }; };
const arma = (f, k) => { f.weapon = { kind: k, ammo: WEAPONS[k].ammo }; f.facing = 1; f.aimX = 1; f.aimY = 0; };
const spara = (s, n) => { for (let i = 0; i < n; i++) { s.setInput(0, 0, 0, i % 30 < 15 ? BTN.ATK : 0); s.step(); } };
const partita = (gioco, n, o = {}) => { const m = new Match({ rng: seme(5) }); m.setGioco(gioco); Object.assign(m, { replays: false, eventi: false }, o); for (let i = 0; i < n; i++) m.addBot(); assert.ok(m.start()); while (m.phase !== 'fight') m.tick(); return m; };

test('ripari: fermano i colpi, si rompono, e chi ci sta attaccato spara oltre', () => {
  const { s, a, b } = scena(2, { ripari: 1 }); assert.equal(s.ripari.length, 1); const r = s.ripari[0]; assert.ok(s.arena.solids.includes(r)); assert.ok(!ARENA.solids.includes(r), 'l’arena di partenza non si tocca');
  a.x = a.px = r.x - 200; b.x = b.px = r.x + r.w + 200; arma(a, 'pistola'); b.invuln = 0; const hp = b.hp; spara(s, 40); assert.equal(b.hp, hp); assert.ok(r.hp < r.hpMax);
  a.x = a.px = r.x - 30; a.vx = 0; arma(a, 'pistola'); b.invuln = 0; spara(s, 40); assert.ok(b.hp < hp, 'sporgendosi si colpisce'); s.colpisciRiparo(r, 999, r.x, r.y); assert.equal(s.ripari.length, 0); assert.ok(!s.arena.solids.includes(r)); assert.ok(s.drain().some((e) => e.type === 'riparorotto'));
});
test('ripari: mai addosso a una partenza, in nessuna arena', () => {
  let tot = 0; for (const M of Object.values(MODES)) for (const A of M.arenas) for (let k = 0; k < 6; k++) { const s = new Sim(A, { rng: seme(k * 31 + 3), ripari: 3 }); tot += s.ripari.length; for (const r of s.ripari) { assert.ok(!s.spawns.some(([x, y]) => x + 17 > r.x && x - 17 < r.x + r.w && Math.abs(y - r.y - r.h) < 60), A.name); assert.ok(r.x > 0 && r.x + r.w < s.W, A.name); } } assert.ok(tot > 60, String(tot));
});
test('porte: si entra da una e si esce dall’altra, una volta sola; anche i colpi', () => {
  const { s, a, b } = scena(2, {}, { ...ARENA, porte: [[300, 800], [1300, 800]] }); a.x = a.px = 340; s.setInput(0, -1, 0, 0); run(s, 12); assert.ok(a.x > 1200 && a.x < 1330, String(a.x)); s.setInput(0, 0, 0, 0); run(s, 60); assert.ok(a.x > 1100); assert.equal(s.drain().filter((e) => e.type === 'porta').length, 1);
  a.x = a.px = 700; a.inPorta = false; b.x = b.px = 1500; b.invuln = 0; const hp = b.hp; s.shots.push({ id: 99, kind: 'colpo', x: 360, y: 750, vx: -900, vy: 0, owner: 0, dmg: 10, kb: 0, r: 4, life: 2, grav: 0 }); run(s, 10); const q = s.shots.find((z) => z.id === 99); assert.ok(q.x > 1000 && q.porta); assert.equal(b.hp, hp);
});
test('arene per sparare: più larghe, con partenze buone e porte a coppie', () => {
  for (const A of Object.values(TIRO).flat()) { const s = new Sim(A, { rng: seme(2) }); assert.ok(s.W > W); assert.equal(s.spawns.length, 8); if (A.porte) assert.equal(A.porte.length, 2); for (let i = 0; i < 8; i++) s.addFighter(i); run(s, 90); for (const f of s.fighters) assert.ok(f.alive && f.onGround, `${A.name} ${f.slot}`); }
});
test('linea di mira: finisce dove arriva il colpo, e solo con armi che sparano', () => {
  const { s, a } = scena(1); a.x = a.px = 400; assert.equal(s.traiettoria(a), null); arma(a, 'spada'); assert.equal(s.traiettoria(a), null); arma(a, 'granate'); const p = s.traiettoria(a, 2000), [x] = p[p.length - 1];
  s.setInput(0, 0, 0, BTN.ATK); let e = null; for (let i = 0; i < 200 && !e; i++) { s.step(); e = s.drain().find((q) => q.type === 'explode'); } assert.ok(Math.abs(e.x - x) < 45, `${e.x} ${x}`);
});
test('stendere un supereroe riempie la Furia', () => {
  const { s, a, b } = scena(); s.trasforma(b, 'drago'); b.invuln = 0; b.hp = 5; s.hurt(b, 0, 20, 0, 0); assert.equal(b.alive, false); assert.equal(a.fury, 100); assert.ok(Math.abs(a.furyT - FURY_T) < 0.01);
});
test('gemma maledetta: più forte, ma si perde vita e poi passa', () => {
  const Q = { t: 0, bag: ['drago'], male: 1, n: 0, eroeT: 5, gemmaT: 12 }, { s, a, b } = scena(2, { gemme: Q }); const G = s.gemma; assert.ok(G.male && G.eroe === null); assert.equal(G.lifeMax, 12); run(s, 30); s.colpisciGemma(999, 0, G.x, G.y); assert.ok(a.male > 4.9); assert.equal(a.eroe, null);
  b.invuln = 0; s.hurt(b, 0, 10, 0, 0); assert.equal(b.hp, 84); run(s, 5 * 60 + 20); assert.equal(a.male, 0); assert.ok(a.hp < 80 && a.hp > 60, String(a.hp)); a.hp = 6; a.male = 5; run(s, 200); assert.ok(a.hp >= 4 && a.alive);
});
test('gemme a squadre: si trasforma uno a caso di chi l’ha rotta', () => {
  const chi = new Set(); for (let k = 0; k < 20; k++) { const { s } = scena(4, { rng: seme(k * 91 + 1), gemme: { t: 0, bag: ['drago'] } }); s.fighters.forEach((f, i) => { f.team = i % 2; }); run(s, 40); const G = s.gemma; s.colpisciGemma(999, 0, G.x, G.y); const e = s.fighters.filter((f) => f.eroe); assert.equal(e.length, 1); assert.equal(e[0].team, 0); chi.add(e[0].slot); } assert.deepEqual([...chi].sort(), [0, 2]);
});
test('armeria: le armi tolte non cadono, e la durata si sceglie', () => {
  const solo = ['spada', 'revolver', 'mitra'], s = scena(2, { vietate: WEAPON_KINDS.filter((k) => !solo.includes(k)), crazy: false }).s, v = new Set(); for (let i = 0; i < 200; i++) { s.pickups = []; s.dropWeapon(); v.add(s.pickups[0].kind); } assert.deepEqual([...v].sort(), [...solo].sort());
  const t = scena(2, { vietate: WEAPON_KINDS, crazy: false }).s; t.pickups = []; for (let i = 0; i < 20; i++) t.dropWeapon(); assert.equal(t.pickups.length, 0);
  const m = partita('botte', 3, { eroeT: 20, gemmaT: 25, ritmo: 1.7 }); assert.equal(m.sim.gemme.eroeT, 20); assert.equal(m.sim.gemme.gemmaT, 25); assert.equal(m.sim.ritmo, 1.7);
});
test('mutatori d’armi: tutti armati uguale, e un colpo solo basta', () => {
  let s = scena(4, { mut: ['cecchini'] }).s; assert.ok(s.fighters.every((f) => f.weapon.kind === 'cecchino')); for (let i = 0; i < 40; i++) { s.pickups = []; s.dropWeapon(); assert.equal(s.pickups[0].kind, 'cecchino'); }
  s = scena(4, { mut: ['esplosivi'] }).s; assert.ok(s.fighters.every((f) => ['granate', 'bazooka', 'bombe', 'ricerca'].includes(f.weapon.kind)));
  const { s: q, b } = scena(2, { mut: ['colposolo'] }); b.invuln = 0; q.hurt(b, 0, 1, 0, 0); assert.equal(b.alive, false);
});
test('eroi inventati: puliti, giocabili con ogni arma e abilità, e fuori dagli elenchi', () => {
  assert.equal(cleanEroe({ n: 'Ugo', m: 'cosmo.m', l: 'cosmo.m' }), null); assert.equal(cleanEroe({ n: '', m: 'cosmo.m', l: 'drago.l' }), null); assert.equal(cleanEroe({ n: 'Ugo', m: 'x.y', l: 'drago.l' }), null); assert.equal(cleanEroe({ n: 'Ugo', m: 'constructor', l: 'drago.l' }), null);
  const K = Object.keys(ABILITA); assert.equal(K.length, 20);
  K.forEach((k, i) => { const id = setEroe(3, { n: 'Ugo', i: 2, w: ARMI_TUE[i % ARMI_TUE.length], m: k, l: K[(i + 7) % 20], a: null }), { s, a, b } = scena(); s.trasforma(a, id); assert.equal(a.eroe, 'tuo3'); b.x = b.px = a.x + 110; b.invuln = 0; for (const [t, c] of [[BTN.MOVE, 'mcd'], [BTN.THROW, 'lcd']]) { s.setInput(0, 0, 0, t); s.step(); assert.ok(a[c] > 0, k); s.setInput(0, 0, 0, 0); run(s, 150); assert.ok(Number.isFinite(a.x + a.y + a.hp)); } });
  assert.ok(!EROI_IDS.includes('tuo3')); assert.ok(!Object.keys(EROI).includes('tuo3')); setEroe(3, null); assert.equal(EROI.tuo3, undefined);
  const m = partita('botte', 2); m.players[0].eroeMio = { n: 'Ugo', i: 1, w: '', m: 'cosmo.m', l: 'drago.l', a: null }; m.nextRound(); assert.deepEqual(m.scorta.tuoi, ['tuo' + m.players[0].slot]);
});
test('caccia all’eroe: uno contro tutti, a turno, e vale doppio', () => {
  const m = partita('caccia', 4), chi = new Set(), S = () => m.sim.fighters; assert.equal(m.sim.gemme, null); let e = S().find((f) => f.eroe); assert.equal(S().filter((f) => f.eroe).length, 1); assert.ok(e.capo && e.hpMax > 180); chi.add(e.slot);
  e.invuln = 0; e.lastHit = S().find((f) => !f.eroe).slot; e.lastHitT = 0; m.sim.kill(e, 'colpo'); m.tick(); assert.equal(m.phase, 'end'); assert.equal(m.players.find((p) => p.slot === e.slot).wins, 0); assert.ok(m.players.filter((p) => p.slot !== e.slot).every((p) => p.wins === 1));
  while (m.phase !== 'fight') m.tick(); e = S().find((f) => f.eroe); assert.ok(!chi.has(e.slot)); chi.add(e.slot); const prima = m.get(e.slot).wins; m.sim.time = CACCIA_T + 0.1; m.tick(); assert.equal(m.phase, 'end'); assert.equal(m.get(e.slot).wins, prima + 2); const n = new Match({ rng: seme(1) }); n.setGioco('caccia'); n.addBot(); n.addBot(); assert.equal(n.canStart(), false);
});
