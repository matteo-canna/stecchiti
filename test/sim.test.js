import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, BTN, WEAPONS, DT } from '../web/js/sim.js';
import { ARENAS, LOBBY } from '../web/js/arenas.js';
import { Match } from '../web/js/match.js';
import { cleanName } from '../web/js/looks.js';

function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
const flat = { name: 't', theme: 'righe', solids: [{ x: 0, y: 700, w: 1600, h: 200 }], plats: [{ x: 700, y: 560, w: 200 }], spikes: [], inkY: null, spawns: [[400, 700], [460, 700], [1000, 700], [1200, 700]] };
const duel = (o = {}) => {
  const s = new Sim(flat, { rng: rng(1), ...o });
  s.nextDrop = 1e9;
  const a = s.addFighter(0), b = s.addFighter(1);
  run(s, 60);
  return { s, a, b };
};
const run = (s, n) => { for (let i = 0; i < n; i++) s.step(); };
const tap = (s, slot, btn, x = 0, y = 0) => { s.setInput(slot, x, y, btn); s.setInput(slot, x, y, 0); s.step(); };

test('i lottatori stanno a terra e in ogni arena nascono su un appoggio', () => {
  for (const ar of [...ARENAS, LOBBY]) {
    const s = new Sim(ar, { rng: rng(2) });
    for (let i = 0; i < 4; i++) s.addFighter(i);
    run(s, 90);
    for (const f of s.fighters) { assert.ok(f.alive && f.onGround, `${ar.name} slot ${f.slot} y=${f.y}`); assert.equal(f.hp, 100); }
  }
});

test('un tocco più breve di un passo salta comunque', () => {
  const { s, a } = duel();
  tap(s, 0, BTN.JUMP);
  assert.ok(a.vy < 0);
});

test('doppio salto sì, triplo no', () => {
  const { s, a } = duel();
  let n = 0;
  for (let k = 0; k < 4; k++) { tap(s, 0, BTN.JUMP); n += s.drain().filter((e) => e.type === 'jump').length; run(s, 9); }
  assert.equal(n, 2);
});

test('il pugno toglie vita e spinge', () => {
  const { s, a, b } = duel();
  tap(s, 0, BTN.ATK, 0.5);
  run(s, 15);
  assert.equal(b.hp, 93);
  assert.ok(b.x > 460);
});

test('parata perfetta stordisce, parata normale consuma la guardia', () => {
  let { s, a, b } = duel();
  s.setInput(1, 0, 0, BTN.BLOCK); b.facing = -1;
  tap(s, 0, BTN.ATK, 0.5); run(s, 10);
  assert.equal(b.hp, 100); assert.ok(a.stun > 0);
  ({ s, a, b } = duel());
  s.setInput(1, 0, 0, BTN.BLOCK); b.facing = -1; run(s, 20);
  const g = b.guard;
  tap(s, 0, BTN.ATK, 0.5); run(s, 10);
  assert.equal(b.hp, 100); assert.ok(b.guard < g - 5); assert.equal(a.stun, 0);
});

test('ogni arma fa danno e si esaurisce', () => {
  for (const kind of Object.keys(WEAPONS).filter((k) => !WEAPONS[k].boss)) {
    const { s, a, b } = duel();
    b.x = 600;
    a.weapon = { kind, ammo: WEAPONS[kind].ammo };
    let hurt = false;
    for (let i = 0; i < 1500 && (a.weapon || s.shots.length || a.atk); i++) {
      b.hp = 100; b.x = WEAPONS[kind].melee ? a.x + 60 : a.x + ({ motosega: 60, lanciafiamme: 120, mine: 10 }[kind] ?? 260); b.y = 700; b.vx = b.vy = 0; b.alive = true; b.invuln = 0; a.hp = 100;
      s.setInput(0, 0.3, 0, i % 4 < 2 ? BTN.ATK : 0);
      s.step();
      if (s.drain().some((e) => e.type === 'hit' && e.slot === 1)) hurt = true;
    }
    assert.ok(hurt, kind + ' non colpisce'); assert.equal(a.weapon, null, kind + ' non si esaurisce');
  }
});

test('lancio: arma scagliata colpisce e poi si può raccogliere', () => {
  const { s, a, b } = duel();
  b.x = 700; a.weapon = { kind: 'spada', ammo: 5 };
  tap(s, 0, BTN.THROW, 0.5); s.setInput(0, 0, 0, 0);
  let hit = false;
  for (let i = 0; i < 60; i++) { s.step(); hit ||= s.drain().some((e) => e.type === 'hit' && e.slot === 1); }
  assert.ok(hit); assert.equal(a.weapon, null);
  assert.ok(s.pickups.length === 1 || b.weapon);
});

test('si scende dalle piattaforme sottili', () => {
  const { s, a } = duel();
  a.x = 800; a.y = 555; a.vy = 0; run(s, 20);
  assert.equal(a.y, 560);
  s.setInput(0, 0, 1, 0); run(s, 40);
  assert.equal(a.y, 700);
});

test('input malformati non rompono la simulazione', () => {
  const { s, a } = duel();
  for (const v of [NaN, Infinity, 'x', null, undefined, {}, 1e9]) { s.setInput(0, v, v, v); s.step(); }
  assert.ok(Number.isFinite(a.x) && Number.isFinite(a.y));
});

test('allo scadere sale l’inchiostro e il round finisce comunque', () => {
  const { s } = duel({ suddenAt: 1 });
  run(s, 60 * 60);
  assert.ok(s.sudden); assert.ok(s.alive().length < 2);
});

test('partite intere tra 4 bot arrivano a un campione', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const seen = {};
    const m = new Match({ rng: rng(seed * 77), onEvent: (e) => { seen[e.type] = (seen[e.type] || 0) + 1; } });
    m.max = 4; for (let i = 0; i < 4; i++) assert.ok(m.addBot());
    assert.equal(m.addBot(), null);
    assert.equal(new Set(m.players.map((p) => p.ink)).size, 4);
    m.target = 3; m.start();
    let n = 0;
    while (m.phase !== 'final' && n++ < 60 * 60 * 20) {
      m.tick();
      for (const f of m.sim.fighters) assert.ok(Number.isFinite(f.x + f.y + f.vx + f.vy + f.hp));
    }
    assert.equal(m.phase, 'final', 'seed ' + seed);
    if (process.env.V) console.log(seed, 'round', m.round, 'sec/round', (n * DT / m.round).toFixed(1), JSON.stringify(seen));
  }
});

test('un telefono prende il posto di un bot; chi si scollega esce al round dopo', () => {
  const m = new Match({ rng: rng(5) }); m.max = 4;
  for (let i = 0; i < 4; i++) m.addBot();
  const p = m.add({ type: 'phone', name: 'Anna', ink: 1, hat: 2, pid: 'a' });
  assert.ok(p); assert.equal(m.players.length, 4);
  m.start(); p.connected = false; m.nextRound();
  assert.equal(m.players.length, 3);
});

test('nomi ripuliti', () => {
  assert.equal(cleanName('  a\u202e\n b  '), 'a b');
  assert.equal(cleanName('123456789012345'), '123456789012');
  assert.equal(cleanName(null), '');
});

test('chi tiene premuta la levetta durante il conto alla rovescia parte al via', () => {
  const m = new Match({ rng: rng(9) });
  const a = m.add({ type: 'phone', name: 'A', ink: 0, hat: 0, pid: 'a' }); m.add({ type: 'phone', name: 'B', ink: 1, hat: 0, pid: 'b' });
  m.start(); m.input(a.slot, 1, 0, 0);
  const f = m.sim.fighters[0], x = f.x;
  while (m.phase === 'count') m.tick();
  assert.equal(f.x, x); assert.ok(f.onGround);
  for (let i = 0; i < 10; i++) m.tick();
  assert.ok(f.x > x + 10);
});
