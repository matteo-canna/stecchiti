// Misura l'equilibrio facendo giocare i bot: node test/bilancia.mjs [armi|mutatori|arene|prof|anno|cattedra|zaino|caratteri] [partite] [seme]
import { Match, GIOCHI } from '../web/js/match.js';
import { MUTATORS, WEAPONS, ITEMS } from '../web/js/sim.js';
import { MODES } from '../web/js/arenas.js';
import { PROFS } from '../web/js/boss.js';
import { ANNO } from '../web/js/anno.js';

const [what = 'armi', N = '60', seed = '1'] = process.argv.slice(2), n = Number(N);
let q = Number(seed) * 7919 + 13; const rng = () => { q = (q + 0x6d2b79f5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '-').padStart(8);

function play({ bots = 4, gioco = 'botte', mode = 'normale', target = 3, mut = [], on = () => {}, setup = null, limit = 600, ...more }) {
  const m = new Match({ rng, onEvent: (e) => on(e, m) }); Object.assign(m, { gioco, mode, target, replays: false, mut: mut.length ? 2 : 0, picked: mut, ...more }); m.setGioco(gioco);
  for (let i = 0; i < bots; i++) m.addBot();
  setup?.(m); m.start(); let t = 0; const rounds = []; let r = m.round;
  while (m.phase !== 'final' && t < limit * 60) { m.tick(); t++; if (m.phase === 'end' && rounds.length < m.round) rounds.push(m.sim.time); if (m.round !== r) { r = m.round; on({ type: 'nuovo' }, m); } }
  return { m, secs: t / 60, rounds, done: m.phase === 'final' };
}

if (what === 'armi') {
  const st = Object.fromEntries([...Object.keys(WEAPONS), 'mani'].map((k) => [k, { picks: 0, dmg: 0, kos: 0, swings: 0 }]));
  const held = new Map(), rich = {};
  for (let i = 0; i < n; i++) {
    held.clear();
    play({ mode: Object.keys(MODES)[i % 3], on: (e, m) => {
      if (e.type === 'nuovo') held.clear();
      if (m.phase !== 'fight') return;
      if (e.type === 'pickup') { st[e.weapon].picks++; held.set(e.slot, [e.weapon, m.sim.time]); }
      if (e.type === 'hit') delete rich[e.slot];
      if (e.type === 'hit' && e.by !== null && e.by !== e.slot && !e.fury) { const h = held.get(e.by), k = e.bare ? 'mani' : h && m.sim.time - h[1] < 25 ? h[0] : null; if (k) { st[k].dmg += e.dealt; rich[e.slot] = k; } }
      if (e.type === 'ko' && e.by !== null && rich[e.slot]) st[rich[e.slot]].kos++;
    } });
  }
  console.log('arma'.padEnd(14), ['raccolte', 'danno/r', 'ko/r'].map((s) => s.padStart(8)).join(''));
  for (const [k, v] of Object.entries(st).filter(([, v]) => v.dmg || v.picks).sort((a, b) => b[1].dmg / (b[1].picks || 1e9) - a[1].dmg / (a[1].picks || 1e9))) console.log(k.padEnd(14), f(v.picks, 0) + f(v.dmg / v.picks) + f(v.kos / v.picks, 2));
}
if (what === 'mutatori') for (const k of ['nessuno', ...Object.keys(MUTATORS)]) {
  let secs = 0, rounds = 0, falls = 0, kos = 0, late = 0;
  for (let i = 0; i < n; i++) { const r = play({ mut: k === 'nessuno' ? [] : [k], mode: Object.keys(MODES)[i % 3], on: (e, m) => { if (e.type === 'ko' && m.phase === 'fight') { kos++; if (e.cause === 'vuoto') falls++; } if (e.type === 'sudden') late++; } }); rounds += r.rounds.length; secs += r.rounds.reduce((a, b) => a + b, 0); }
  console.log(k.padEnd(12), 'round', f(secs / rounds), 's  cadute', f((100 * falls) / kos, 0), '%  campanella', f((100 * late) / rounds, 0), '%');
}
if (what === 'arene') for (const bots of [4, 8]) for (const [mode, M] of Object.entries(MODES)) M.arenas.forEach((A, i) => {
  let secs = 0, rounds = 0, falls = 0, kos = 0, late = 0; const wins = Array(bots).fill(0);
  const m0 = []; for (let j = 0; j < Math.max(4, n / 6); j++) { const keep = M.arenas; M.arenas = [A]; const r = play({ bots, mode, on: (e, m) => { if (e.type === 'ko' && m.phase === 'fight') { kos++; if (e.cause === 'vuoto') falls++; } if (e.type === 'sudden') late++; } }); M.arenas = keep; rounds += r.rounds.length; secs += r.rounds.reduce((a, b) => a + b, 0); r.m.players.forEach((p) => { wins[p.slot] += p.wins; }); }
  console.log(`${bots} ${mode.padEnd(10)} ${A.name.padEnd(24)}`, f(secs / rounds), 's cadute', f((100 * falls) / kos, 0), '% campanella', f((100 * late) / rounds, 0), '%  posti', wins.join(' '));
});
for (const [gioco, key, list] of [['prof', 'profKind', Object.keys(PROFS)], ['anno', 'mese', ANNO.map((_, i) => i)]]) if (what === gioco) for (const id of list.filter((_, i) => !process.env.SOLO || process.env.SOLO.split(',').includes(String(i)))) for (const mode of Object.keys(MODES)) for (const bots of [1, 2, 4, 8]) {
  let win = 0, secs = 0, left = 0, stuck = 0; const k = Math.max(4, Math.round(n / 4));
  for (let i = 0; i < k; i++) { const r = play({ gioco, mode, bots, [key]: id }); if (!r.done) stuck++; if (r.m.bossWon) win++; else left += (r.m.sim.fighters.find((x) => x.boss)?.hp ?? 0) / (r.m.sim.fighters.find((x) => x.boss)?.hpMax ?? 1); secs += r.secs; }
  console.log(String(id).padEnd(8), mode.padEnd(10), bots, 'vinte', f((100 * win) / k, 0), '%  durata', f(secs / k), 's  vita rimasta', f((100 * left) / Math.max(1, k - win), 0), '% ', stuck ? `BLOCCATE ${stuck}` : '');
}
for (const gioco of ['cattedra', 'zaino']) if (what === gioco) for (const mode of Object.keys(MODES)) for (const bots of [2, 4, 8]) {
  let secs = 0, stuck = 0, kos = 0; const k = Math.max(6, Math.round(n / 5)), second = [];
  for (let i = 0; i < k; i++) { const r = play({ gioco, mode, bots, target: 5, on: (e) => { if (e.type === 'ko') kos++; } }); if (!r.done) stuck++; secs += r.secs; second.push(r.m.players.map((p) => p.wins).sort((a, b) => b - a)[1]); }
  console.log(mode.padEnd(10), bots, 'durata', f(secs / k), 's  KO', f(kos / k), ' secondo', f(second.reduce((a, b) => a + b, 0) / k), stuck ? `BLOCCATE ${stuck}` : '');
}
if (what === 'caratteri') {
  const w = {}; for (let i = 0; i < n; i++) { const r = play({ mode: Object.keys(MODES)[i % 3] }); const c = r.m.get(r.m.champion); if (c) w[c.bot.char] = (w[c.bot.char] || 0) + 1; } console.log(w);
}
