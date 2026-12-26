import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, BTN, WEAPONS, ITEMS, FURY_NEED, FURY_DMG, CHARGE } from '../web/js/sim.js';
import { Match } from '../web/js/match.js';
import { cleanArt, ART, LESSONS } from '../web/js/looks.js';
import { cleanDraft, buildArena, blank, LIMITS } from '../web/js/custom.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const flat = { name: 't', theme: 'righe', solids: [{ x: 0, y: 700, w: 1600, h: 200 }], plats: [{ x: 700, y: 560, w: 200 }], spikes: [], inkY: null, spawns: [[400, 700], [460, 700], [1000, 700], [1200, 700]] };
const run = (s, n) => { for (let i = 0; i < n; i++) s.step(); };
const tap = (s, slot, b, x = 0) => { s.setInput(slot, x, 0, b); s.setInput(slot, x, 0, 0); s.step(); };
const duel = () => { const s = new Sim(flat, { rng: rng(1) }); s.nextDrop = 1e9; const a = s.addFighter(0), b = s.addFighter(1); run(s, 60); s.drain(); return { s, a, b }; };

test('furia: si carica col danno fatto, anche con le armi, e non con quello subito', () => {
  const { s, a, b } = duel();
  s.hurt(b, 0, 28, 0, 0); assert.ok(Math.abs(a.fury - 2800 / FURY_NEED) < 0.01); assert.equal(b.fury, 0);
  b.hp = 10; s.hurt(b, 0, 60, 0, 0); assert.ok(Math.abs(a.fury - 3800 / FURY_NEED) < 0.01, 'conta solo la vita tolta davvero');
  const f = a.fury; s.hurt(a, 0, 20, 0, 0); s.hurt(a, null, 20, 0, 0); assert.equal(a.fury, f, 'farsi male da soli non conta');
});

test('furia piena: il primo colpo a mani nude toglie il 90%, poi si svuota', () => {
  const { s, a, b } = duel(); a.fury = 100;
  tap(s, 0, BTN.ATK, 0.5); run(s, 40);
  assert.equal(b.hp, 100 - FURY_DMG); assert.equal(a.fury, 0);
  assert.ok(s.drain().some((e) => e.type === 'fury' && e.res === 'colpito'));
});

test('furia: con un’arma in mano non scatta; una parata la ferma', () => {
  let { s, a, b } = duel(); a.fury = 100; a.weapon = { kind: 'spada', ammo: 5 };
  tap(s, 0, BTN.ATK, 0.5); run(s, 25);
  assert.equal(b.hp, 100 - WEAPONS.spada.melee.dmg); assert.equal(a.fury, 100);
  ({ s, a, b } = duel()); a.fury = 100; b.facing = -1; s.setInput(1, 0, 0, BTN.BLOCK); run(s, 20);
  tap(s, 0, BTN.ATK, 0.5); run(s, 20);
  assert.equal(b.hp, 100); assert.ok(b.broken > 0); assert.equal(a.fury, 0);
});

test('schivata: doppio colpetto, attraversa i colpi e ha una ricarica', () => {
  const { s, a } = duel();
  const flick = (x) => { s.setInput(0, x, 0, 0); run(s, 4); s.setInput(0, 0, 0, 0); run(s, 4); };
  flick(1); const x0 = a.x; s.setInput(0, 1, 0, 0); s.step();
  assert.ok(a.dash > 0); assert.equal(s.hurt(a, 1, 20, 0, 0), null); s.setInput(0, 0, 0, 0); run(s, 11); assert.ok(a.x - x0 > 150, String(a.x - x0));
  flick(1); flick(1); assert.equal(s.drain().filter((e) => e.type === 'dash').length, 1);
  run(s, 60); flick(1); flick(-1); assert.equal(s.drain().filter((e) => e.type === 'dash').length, 0, 'due direzioni diverse non sono una schivata');
});

test('colpo caricato: tenere premuto e lasciare; un tocco normale resta un pugno', () => {
  const { s, a, b } = duel(); b.x = 1500;
  s.setInput(0, 0, 0, BTN.ATK); run(s, 20 + Math.ceil(CHARGE * 60) + 10); assert.ok(a.charge >= CHARGE);
  b.x = a.x + 50; a.facing = 1; s.setInput(0, 0, 0, 0); run(s, 20);
  assert.equal(b.hp, 76); assert.equal(a.charge, 0);
});

test('squadre: niente fuoco amico, il round finisce quando resta una squadra', () => {
  const m = new Match({ rng: rng(3) }); m.replays = false;
  for (let i = 0; i < 4; i++) m.addBot(); m.setTeams(true);
  assert.deepEqual(m.players.map((p) => p.team), [0, 1, 0, 1]);
  m.target = 1; assert.ok(m.start()); while (m.phase !== 'fight') m.tick();
  const s = m.sim, [a, b, c, d] = s.fighters; for (const f of s.fighters) f.invuln = 0;
  assert.equal(s.hurt(c, 0, 20, 0, 0), null); assert.equal(s.hurt(b, 0, 20, 0, 0), 'colpito');
  s.kill(a, 'colpo'); m.tick(); assert.equal(m.phase, 'fight');
  s.kill(b, 'colpo'); s.kill(d, 'colpo'); m.tick();
  assert.equal(m.phase, 'end'); assert.ok(m.isWinner(0) && m.isWinner(2) && !m.isWinner(1));
  while (m.phase !== 'final') m.tick(); assert.deepEqual(m.players.map((p) => p.wins), [1, 0, 1, 0]);
  m.toLobby(); for (const p of m.players) if (p.team === 1) m.swapTeam(p.slot); assert.equal(m.start(), false, 'una squadra vuota non parte');
});

test('oggetti: gomma, colla, calamita e caffè', () => {
  let { s, a, b } = duel(); const p = s.allPlats[0];
  a.weapon = { kind: 'gomma', ammo: 3 }; a.x = 800; b.x = 1400; s.setInput(0, 0, -1, BTN.ATK); run(s, 20);
  assert.ok(p.gone > 0 && !s.plats.includes(p)); run(s, 60 * 8); assert.equal(p.gone, 0);
  ({ s, a, b } = duel()); s.glue.push({ id: 1, x: b.x, y: 700, w: 170, rest: flat.solids[0], life: 5, owner: 0, team: null });
  a.x = 200; const x = b.x; s.setInput(1, 1, 0, 0); run(s, 30); assert.ok(b.glued > 0 && b.x - x < 80, String(b.x - x));
  ({ s, a, b } = duel()); b.x = 800; b.weapon = { kind: 'mitra', ammo: 9 }; s.take(a, { kind: 'calamita' }); assert.equal(b.weapon, null); run(s, 90); assert.equal(a.weapon?.kind, 'mitra');
  ({ s, a, b } = duel()); s.take(a, { kind: 'caffe' }); s.setInput(0, 1, 0, 0); run(s, 40); assert.ok(a.vx > 550);
  assert.ok(ITEMS.caffe);
});

test('replay: si rivede il KO, poi si va avanti; si può saltare o spegnere', () => {
  for (const mode of ['tutto', 'salta', 'spento']) {
    const ev = [], m = new Match({ rng: rng(8), onEvent: (e) => ev.push(e) }); m.replays = mode !== 'spento'; m.keepBest = () => 99;
    m.addBot(); m.addBot(); m.start(); while (m.phase !== 'fight') m.tick();
    for (let i = 0; i < 60; i++) m.tick();
    if (m.phase === 'fight') { m.sim.kill(m.sim.fighters[1], 'colpo'); }
    const before = m.players.reduce((n, p) => n + p.kos, 0);
    while (m.phase === 'fight' || m.phase === 'end') m.tick();
    if (mode === 'spento') { assert.equal(m.phase, 'count'); continue; }
    assert.equal(m.phase, 'replay'); assert.ok(m.view.fighters.length === 2);
    if (mode === 'salta') { m.skipReplay(); assert.equal(m.phase, 'count'); continue; }
    let n = 0; while (m.phase === 'replay' && n++ < 2000) m.tick();
    assert.ok(n > 80 && n < 260, String(n)); assert.ok(ev.some((e) => e.type === 'ko' && e.replay)); assert.equal(m.view, null);
    assert.equal(m.players.reduce((k, p) => k + p.kos, 0), before, 'il replay non conta due volte');
  }
});

test('pausa: tutto si ferma e riparte', () => {
  const m = new Match({ rng: rng(4) }); m.addBot(); m.addBot(); m.pause('X'); assert.equal(m.paused, null, 'in classe non serve');
  m.start(); while (m.phase !== 'fight') m.tick();
  m.pause('Anna'); const t = m.sim.time; for (let i = 0; i < 99; i++) m.tick(); assert.equal(m.sim.time, t); assert.equal(m.paused.name, 'Anna');
  m.resume(); for (let i = 0; i < 99; i++) m.tick(); assert.ok(m.sim.time > t);
});

test('pagella: un voto a testa, titoli tutti diversi, il campione almeno 8; la furia passa al round dopo', () => {
  for (let seed = 1; seed < 5; seed++) {
    const m = new Match({ rng: rng(seed * 13) }); for (let i = 0; i < 4; i++) m.addBot(); m.target = 3; m.start();
    let n = 0, carried = false, last = 1; while (m.phase !== 'final' && n++ < 60 * 60 * 20) { m.tick(); if (m.round !== last) { last = m.round; carried ||= m.sim.fighters.some((f) => f.fury > 0); } }
    const g = [...m.grades.values()]; assert.equal(g.length, 4); assert.ok(carried);
    const t = g.map((x) => x.titolo).filter((x) => x !== 'Presente'); assert.equal(new Set(t).size, t.length);
    for (const x of g) assert.ok(x.voto >= 3 && x.voto <= 10 && x.nota); assert.ok(m.grades.get(m.champion).voto >= 8);
    if (process.env.V) console.log(g.map((x) => `${x.voto} ${x.titolo}: ${x.nota}`).join(' | '));
  }
});

test('prove in classe: ogni mossa viene riconosciuta', () => {
  const m = new Match({ rng: rng(2) }), p = m.add({ type: 'phone', name: 'A', pid: 'a' }), go = (x, y, b, n) => { m.input(p.slot, x, y, b); for (let i = 0; i < n; i++) m.tick(); };
  go(0, 0, 0, 60); assert.equal(m.lesson(p), 0);
  go(1, 0, 0, 20); go(0, 0, 0, 40); go(0, 0, 1, 4); go(0, 0, 0, 6); go(0, 0, 1, 4); go(0, 0, 0, 60); go(0, 0, 2, 3); go(0, 0, 0, 30); go(0, 0, 2, 60); go(0, 0, 0, 30); go(0, 0, 4, 30); go(0, 0, 0, 20);
  go(-1, 0, 0, 4); go(0, 0, 0, 4); go(-1, 0, 0, 4); go(0, 0, 0, 30); m.sim.fighters[0].weapon = { kind: 'spada', ammo: 3 }; go(0, 0, 8, 3); go(0, 0, 0, 30); go(0, 0, 16, 3);
  assert.deepEqual([...p.learned].sort(), LESSONS.map((l) => l.id).sort()); assert.equal(m.lesson(p), LESSONS.length);
});

test('disegni e arene malformati vengono ripuliti', () => {
  assert.equal(cleanArt(null), null); assert.equal(cleanArt({ s: 'x' }), null); assert.equal(cleanArt({ s: [[0]] }), null);
  const big = cleanArt({ s: Array.from({ length: 90 }, () => [99, ...Array.from({ length: 80 }, () => 1e9)]) });
  assert.ok(big.s.reduce((n, t) => n + (t.length - 1) / 2, 0) <= ART.maxPoints && big.s.length <= ART.maxStrokes && big.s[0][0] === 0 && big.s[0][1] === ART.size);
  assert.ok(JSON.stringify(big).length < 3500);
  for (const v of [null, 5, {}, { solids: 'x', plats: [null, 3, { x: NaN }], spawns: [[1e9, -5]] }, { solids: Array(99).fill({ x: 0, y: 0, w: 9e9, h: 9e9 }) }]) { const d = cleanDraft(v); assert.ok(d.solids.length <= LIMITS.solids && d.spawns.length === 4); buildArena(v); }
  assert.equal(buildArena({ ...blank(), solids: [], plats: [] }), null, 'senza appoggi non si gioca');
});

test('arene disegnate: si nasce sempre su un appoggio e i bot ci giocano', () => {
  const drafts = [blank(), { ...blank(), closed: true, solids: [], plats: [] }, { ...blank(), spawns: [[20, 700], [20, 700], [20, 700], [20, 700]], ink: true, spikes: [{ x: 700, y: 720, w: 200 }], spinners: [{ x: 800, y: 400 }] }, { ...blank(), theme: 'lavagna', plats: [{ x: 500, y: 500, w: 200, kind: 'mobile' }, { x: 900, y: 500, w: 200, kind: 'crepato' }] }];
  for (const d of drafts) {
    const s = new Sim(buildArena(d), { rng: rng(1) }); for (let i = 0; i < 4; i++) s.addFighter(i); run(s, 40);
    for (const f of s.fighters) assert.ok(f.alive && f.onGround && f.hp === 100, `${drafts.indexOf(d)} ${f.slot} ${f.x},${f.y}`);
  }
  const m = new Match({ rng: rng(6) }); m.custom = drafts.map(buildArena); m.mode = 'mie'; m.first = 2; m.target = 3; m.ripari = false; for (let i = 0; i < 4; i++) m.addBot(); m.start();
  assert.equal(m.sim.arena, m.custom[2]); let n = 0; while (m.phase !== 'final' && n++ < 60 * 60 * 20) m.tick(); assert.equal(m.phase, 'final');
});
