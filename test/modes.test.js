import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, DT } from '../web/js/sim.js';
import { EASY, HARD, MODES } from '../web/js/arenas.js';
import { Match } from '../web/js/match.js';
import { layout, pick, slide, cleanCfg, DEFAULTS, MIN_GAP, onStickSide } from '../web/js/padlayout.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

test('facile: da nessuna arena si può uscire, nemmeno provandoci', () => {
  for (const ar of EASY) for (let seed = 1; seed <= 3; seed++) {
    const r = rng(seed * 31), s = new Sim(ar, { rng: r, suddenAt: 1e9 });
    for (let i = 0; i < 4; i++) s.addFighter(i);
    for (let n = 0; n < 60 * 60; n++) {
      if (n % 7 === 0) for (const f of s.fighters) s.setInput(f.slot, seed === 1 ? (f.slot % 2 ? 1 : -1) : r() * 2 - 1, r() * 2 - 1, Math.floor(r() * 16));
      for (const f of s.fighters) { f.hp = 100; if (n % 90 === 0) { f.vx = (r() - 0.5) * 6000; f.vy = -2500; } }
      s.step();
      for (const f of s.fighters) assert.ok(f.alive && f.x > 0 && f.x < 1600 && f.y < 800, `${ar.name}: ${f.x},${f.y}`);
    }
    assert.ok(!s.drain().some((e) => e.type === 'ko'));
  }
});

test('ogni modalità: si nasce su un appoggio e i bot finiscono la partita', () => {
  for (const [mode, M] of Object.entries(MODES)) {
    for (const ar of M.arenas) { const s = new Sim(ar, { rng: rng(3) }); for (let i = 0; i < 4; i++) s.addFighter(i); for (let i = 0; i < 50; i++) s.step(); for (const f of s.fighters) assert.ok(f.alive && f.onGround, `${ar.name} ${f.slot}`); }
    const seen = {};
    for (let seed = 1; seed <= 4; seed++) {
      const m = new Match({ rng: rng(seed * 91), onEvent: (e) => { const k = e.type === 'ko' ? 'ko-' + e.cause : e.type; seen[k] = (seen[k] || 0) + 1; } });
      m.mode = mode; m.target = 3; for (let i = 0; i < 4; i++) m.addBot(); m.start();
      let n = 0; while (m.phase !== 'final' && n++ < 60 * 60 * 25) m.tick();
      assert.equal(m.phase, 'final', `${mode} ${seed}`);
      if (process.env.V) console.log(mode, seed, 'round', m.round, 's/round', (n * DT / m.round).toFixed(1));
    }
    if (process.env.V) console.log(mode, JSON.stringify(seen));
    if (mode === 'facile') assert.equal(seen['ko-vuoto'], undefined);
    if (mode === 'difficile') assert.ok(seen.crumble && seen.warn);
  }
});

test('i righelli crepati cedono e poi ritornano', () => {
  const s = new Sim(HARD[0], { rng: rng(1) }), f = s.addFighter(0), p = s.allPlats[1];
  s.nextDrop = 1e9; f.x = p.x + 80; f.y = p.y - 5; f.vy = 0;
  for (let i = 0; i < 30; i++) s.step();
  assert.equal(f.plat, p);
  for (let i = 0; i < 40; i++) s.step();
  assert.ok(p.gone > 0 && f.y > p.y);
  for (let i = 0; i < 200; i++) s.step();
  assert.equal(p.gone, 0); assert.ok(s.plats.includes(p));
});

test('matite dal cielo e compassi fanno male', () => {
  let s = new Sim(HARD[1], { rng: () => 0.5 }), f = s.addFighter(0); s.nextDrop = 1e9;
  for (let i = 0; i < 300; i++) s.step();
  assert.ok(f.hp < 100);
  s = new Sim(HARD[3], { rng: rng(1) }); f = s.addFighter(0); s.nextDrop = 1e9;
  for (let i = 0; i < 60; i++) s.step();
  for (let i = 0; i < 240 && f.hp === 100; i++) { f.x = 540 + 70; f.y = 510; f.vx = f.vy = 0; s.step(); }
  assert.ok(f.hp < 100);
});

const SCREENS = [['iPhone SE oriz.', 667, 331, 0], ['iPhone SE vecchio', 568, 232, 0], ['iPhone 13 Safari', 844, 342, 47], ['iPhone Pro Max', 932, 430, 59], ['Android', 800, 360, 0], ['Android barra', 740, 312, 24], ['iPad', 1024, 700, 0], ['iPhone vert.', 390, 664, 0], ['SE vert.', 320, 460, 0], ['Android vert.', 360, 640, 0]];
test('pulsanti: distanziati, dentro lo schermo e lontani dalla levetta, su ogni telefono e impostazione', () => {
  for (const [name, W, H, side] of SCREENS) for (const swap of [false, true]) for (const size of [0, 50, 100]) for (const dist of [0, 50, 100]) for (const sens of [0, 50, 100]) {
    const g = layout(W, H, { t: 0, b: side ? 21 : 0, l: side, r: side }, { ...DEFAULTS, swap, size, dist, sens }), id = `${name} ${JSON.stringify({ swap, size, dist, sens })}`;
    for (const b of g.btns) {
      assert.ok(b.x - b.r >= side && b.x + b.r <= W - side && b.y - b.r >= 44 && b.y + b.r <= H, `fuori: ${id} ${b.name}`);
      assert.ok(b.r >= 22, `piccolo: ${id} ${b.r}`);
      assert.ok(!onStickSide(g, b.x), `lato: ${id}`); assert.equal(pick(g, b.x, b.y), b.b);
      for (const o of g.btns) if (o !== b) assert.ok(Math.hypot(o.x - b.x, o.y - b.y) - o.r - b.r >= MIN_GAP - 0.5, `attaccati: ${id} ${b.name}/${o.name}`);
    }
    assert.ok(onStickSide(g, g.stick.x) && g.stick.x - 20 > side - 1 && g.stick.x + 20 < W - side + 1 && g.stick.y > 60, `levetta: ${id}`);
  }
});

test('sensibilità: più alta, meno corsa; dito che scivola non molla il pulsante', () => {
  const L = (sens) => layout(844, 342, { t: 0, b: 0, l: 47, r: 47 }, { ...DEFAULTS, sens }).throwR;
  assert.ok(L(0) > L(50) * 1.4 && L(50) > L(100) * 1.4);
  const g = layout(844, 342, { t: 0, b: 0, l: 47, r: 47 }, DEFAULTS), [a, j] = g.btns;
  assert.equal(slide(g, a.x + a.r + 12, a.y, a.b), a.b); assert.equal(slide(g, j.x, j.y, a.b), j.b);
  assert.deepEqual(cleanCfg({ sens: 'x', size: 900, dist: -4, swap: 'si', vibe: 0 }), { sens: 50, size: 100, dist: 0, swap: false, vibe: true, suoni: true });
  assert.deepEqual(cleanCfg(null), DEFAULTS);
});
