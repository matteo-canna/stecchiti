// Ogni gioco e difficoltà arriva in fondo, da 2 a 8 giocatori. Il giro è lungo: sta in due file (giochi1 e giochi2) che vanno in parallelo.
import assert from 'node:assert/strict';
import { Match, GIOCHI } from '../../web/js/match.js';
import { MODES } from '../../web/js/arenas.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const play = (o, n, limit) => { const m = new Match({ rng: rng(o.seed) }); Object.assign(m, { replays: false, target: 3, ...o }); m.setGioco(o.gioco); for (let i = 0; i < n; i++) assert.ok(m.addBot()); assert.ok(m.start()); let t = 0; while (m.phase !== 'final' && t++ < limit) { m.tick(); for (const f of m.sim.fighters) assert.ok(Number.isFinite(f.x + f.y + f.vx + f.vy + f.hp)); } return m; };
export function giro(resto) {
  Object.keys(GIOCHI).filter((_, i) => i % 2 === resto).forEach((gioco) => { for (const mode of Object.keys(MODES)) for (const n of [['contagio', 'caccia'].includes(gioco) ? 3 : 2, 8]) { const m = play({ gioco, mode, seed: n * 31 }, n, 60 * (gioco === 'contagio' ? 900 : 420)); assert.equal(m.phase, 'final', `${gioco} ${mode} ${n}`); assert.equal(m.grades.size, n); } });
}
