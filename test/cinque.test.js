import test from 'node:test';
import assert from 'node:assert/strict';
import { Invio, nuovi } from '../web/js/comandi.js';
import { Ritmo, GRADINI } from '../web/js/ritmo.js';
import { Diario } from '../web/js/diario.js';
import { Match, BELLO } from '../web/js/match.js';
import { Sim, BTN } from '../web/js/sim.js';
import { EASY } from '../web/js/arenas.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const duo = () => { const s = new Sim(EASY[0], { rng: rng(3) }); s.nextDrop = 1e9; const a = s.addFighter(0), b = s.addFighter(1); for (let i = 0; i < 40; i++) s.step(); a.invuln = b.invuln = 0; return { s, a, b }; };

test('comandi: due canali, perdite e ritardi, e nessun tocco va perso', () => {
  const r = rng(9); for (let giro = 0; giro < 200; giro++) {
    const I = new Invio(), pad = {}, coda = []; let t = 0, prima = 0, premuti = 0; for (let i = 0; i < 60; i++) { t += 1 + Math.floor(r() * 3); const b = r() < 0.5 ? BTN.ATK : 0; if (b && !prima) premuti++; prima = b; const m = JSON.stringify(I.stato(0, 0, b)); if (r() > 0.3) coda.push([t + 1 + r() * 3, m]); coda.push([t + 4 + (giro % 2 ? 0 : r() * 0.5), m]); }
    coda.sort((x, y) => x[0] - y[0]); let held = 0, visti = 0; for (const [, m] of coda) for (const [, , b] of nuovi(pad, JSON.parse(m))) { if (b & ~held) visti++; held = b; } assert.equal(held, prima); assert.equal(visti, premuti);
  }
  assert.deepEqual(nuovi({}, { x: 1, y: 0, b: 2 }), [[1, 0, 2]], 'formato di prima'); for (const m of [{ s: 'x', h: [[0, 0, 0]] }, { s: 1, h: 5 }, { s: 1, h: [] }, { s: 1, h: [7] }]) assert.deepEqual(nuovi({}, m), []);
});

test('ritmo: abbassa la qualità solo se serve, e torna indietro se non aiuta', () => {
  const gira = (R, ms, n) => { for (let i = 0; i < n; i++) R.passo(typeof ms === 'function' ? ms(R) : ms); return R; }; assert.equal(gira(new Ritmo(), 16.7, 3000).k, 0); const a = gira(new Ritmo(), (R) => [40, 28, 18, 16][R.k], 3000); assert.equal(a.k, 2); assert.equal(GRADINI[a.k].lite, true);
  const b = gira(new Ritmo(), 33.3, 3000); assert.equal(b.k, 0, 'schermo a 30: non è colpa della qualità'); assert.ok(b.fermo); const c = gira(new Ritmo(), 5000, 50); assert.equal(c.k, 0);
});

test('colpi a raffica: lo stordimento cala e alla fine c’è un attimo di respiro', () => {
  const { s, a, b } = duo(); let max = 0, run = 0, colpi = 0; for (let i = 0; i < 60 * 6; i++) { b.hp = 100; b.x = 800; b.y = Math.min(b.y, EASY[0].solids[0].y); if (b.stun <= 0.05 && b.invuln <= 0) { s.hurt(b, a.slot, 7, 300, -100); colpi++; } s.step(); if (b.stun > 0) max = Math.max(max, ++run); else run = 0; } assert.ok(max / 60 < 1.6, `fermo per ${max / 60}s`); assert.ok(colpi > 8);
});
test('fermo-immagine: in otto non si somma; la Furia lo ha sempre', () => { const { s } = duo(); let fermi = 0; for (let i = 0; i < 600; i++) { if (i % 6 === 0) s.stop(4); if (s.freeze > 0) fermi++; s.step(); } assert.ok(fermi < 80, String(fermi)); s.stop(15, true); assert.equal(s.freeze, 15); });

test('ritardo del telefono: allarga salto e parata, ma non all’infinito', () => {
  const { s, a, b } = duo(); s.setLag(0, 120); assert.ok(Math.abs(a.lag - 0.06) < 1e-9); s.setLag(0, 1e6); assert.equal(a.lag, 0.08); s.setLag(0, 'x'); assert.equal(a.lag, 0); s.setLag(7, 50);
  const para = (lag) => { a.lag = lag; a.guard = 100; a.blocking = true; a.blockT = 0.18; a.facing = Math.sign(b.x - a.x) || 1; a.invuln = 0; return s.hurt(a, 1, 10, 10, 0, { from: b.x }); }; assert.equal(para(0), 'bloccato'); assert.equal(para(0.06), 'parata');
});

test('replay: tra un round e l’altro solo i colpi belli; quello finale sempre', () => {
  const run = (prep) => { const m = new Match({ rng: rng(4) }); for (let i = 0; i < 2; i++) m.add({ type: 'phone', name: 'g' + i, ink: i, pid: 'g' + i }); m.start(); while (m.phase !== 'fight') m.tick(); m.sim.nextDrop = m.sim.evAt = 1e9; for (let i = 0; i < 60; i++) m.tick(); prep(m); while (m.phase === 'fight' || m.phase === 'end') m.tick(); return m.phase; };
  const ko = (m) => { const [a, b] = m.sim.fighters; b.lastHit = a.slot; b.lastHitT = 0; m.sim.kill(b, 'colpo'); }; assert.equal(run(ko), 'count'); assert.equal(run((m) => { m.sim.emit('fury', { slot: 0, on: 1, res: 'colpito' }); ko(m); }), 'replay'); assert.equal(run((m) => { m.players[0].wins = 4; ko(m); }), 'replay'); assert.ok(BELLO > 40);
});

test('partita ripresa: i punti tornano a chi c’era', () => { const m = new Match({ rng: rng(2) }); m.add({ type: 'phone', name: 'A', ink: 0, pid: 'a' }); m.add({ type: 'phone', name: 'B', ink: 1, pid: 'b' }); m.addBot(); assert.ok(m.riprendi({ round: 4, punti: { a: 3, b: 99, z: 2 } })); assert.deepEqual(m.players.map((p) => p.wins), [3, 4, 0]); assert.equal(m.round, 4); assert.equal(m.phase, 'count'); });

test('riepilogo: gli errori ci finiscono una volta sola, senza indirizzi lunghi', () => { const d = new Diario(null, null), e = new Error('ahi'); assert.equal(d.guaio(e, 'fotogramma'), true); assert.equal(d.guaio(e, 'fotogramma'), false); assert.match(d.text(), /Errori: .+fotogramma: ahi \(.*\) x2/); assert.ok(!d.text().includes('file:')); const q = new Diario(null, JSON.stringify(d.guai)); assert.equal(q.guai.length, 1); assert.deepEqual(new Diario(null, '7').guai, []); });
