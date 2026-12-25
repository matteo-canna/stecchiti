// Quanto vale ogni arma: duelli tra bot uguali, uno armato e uno a mani nude, e quanto danno fa ogni raccolta in quattro.
// node test/armi.mjs [duelli] [round] [seme]
import { Sim, DT, WEAPONS, WEAPON_KINDS } from '../web/js/sim.js';
import { Bot } from '../web/js/bot.js';
import { MODES } from '../web/js/arenas.js';

const [D, R, S] = [200, 150, 1].map((v, i) => Number(process.argv[2 + i] ?? v));
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const arenas = [...MODES.facile.arenas, ...MODES.normale.arenas];
function play(seed, n, opts, before = () => {}, on = () => {}) {
  const r = rng(seed * 7919 + 13); for (let i = 0; i < 20; i++) r(); const sim = new Sim(arenas[seed % arenas.length], { rng: r, crazy: false, suddenAt: 45, ...opts }), bots = [];
  for (let i = 0; i < n; i++) { sim.addFighter(i, {}); bots.push(new Bot(i, r, ['attacca', 'para', 'ruba', 'attacca'][n === 2 ? 0 : i])); }
  before(sim);
  for (let t = 0; t < 60 * 90 && sim.alive().length > 1; t++) { bots.forEach((b, i) => { const q = b.think(sim, DT, 0.7); sim.setInput(i, q.x, q.y, q.held, true); if (q.dash) sim.fighters[i].wantDash = q.dash; }); sim.step(); for (const e of sim.drain()) on(e, sim); }
  return sim;
}
const out = [];
for (const k of WEAPON_KINDS) {
  let w = 0, tot = 0; for (let i = 0; i < D; i++) { const a = i % 2, s = play(i + S * 1000, 2, {}, (sim) => { sim.nextDrop = 1e9; sim.fighters[a].weapon = { kind: k, ammo: WEAPONS[k].ammo }; }); const l = s.alive()[0]; if (l) { tot++; w += +(l.slot === a); } }
  out.push({ k, duello: Math.round((w * 100) / tot) });
}
const use = {}, held = [];
for (let i = 0; i < R; i++) { held.length = 0; play(i + S * 5000, 4, {}, () => {}, (e) => {
  if (e.type === 'pickup') { (use[e.weapon] ||= { n: 0, d: 0, ko: 0 }).n++; }
  if ((e.type === 'shoot' || e.type === 'swing') && e.weapon) held[e.slot] = e.weapon; if (e.type === 'swing' && !e.weapon) held[e.slot] = null;
  if (e.type === 'hit' && e.by !== null && e.by !== e.slot && held[e.by] && !e.bare) (use[held[e.by]] ||= { n: 0, d: 0, ko: 0 }).d += e.dealt;
  if (e.type === 'ko' && e.by !== null && held[e.by]) (use[held[e.by]] ||= { n: 0, d: 0, ko: 0 }).ko++;
}); }
for (const o of out.sort((a, b) => b.duello - a.duello)) { const u = use[o.k] || { n: 1, d: 0, ko: 0 }; console.log(`${o.k.padEnd(13)} duello ${String(o.duello).padStart(3)}%   danno a raccolta ${(u.d / u.n).toFixed(0).padStart(3)}   KO a raccolta ${(u.ko / u.n).toFixed(2)}   raccolte ${u.n}`); }
