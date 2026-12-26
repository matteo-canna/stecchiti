// Sfida del giorno: la stessa per tutti, ricavata dalla data. Il risultato si può mandare agli amici.
import { EASY, ARENAS, KING } from './arenas.js';
import { MUTATORS } from './sim.js';
import { PROFS } from './boss.js';

export const seeded = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const TIPI = [
  { tipo: 'ondate', nota: 'Stendete tutte e tre le ondate, più in fretta che potete', make: (r) => ({ arena: EASY[Math.floor(r() * EASY.length)], ondate: [[2, 55], [3, 60], [4, 60]] }) },
  { tipo: 'cattedra', nota: 'Tenete la cattedra prima che lo facciano loro', make: (r) => ({ arena: KING.facile[Math.floor(r() * 2)], nemici: 2, hp: 80, goal: 20 }) },
  { tipo: 'zaino', nota: 'Portate a casa tre zaini prima di loro', make: (r) => ({ arena: [EASY[0], EASY[2], EASY[3]][Math.floor(r() * 3)], nemici: 2, hp: 80, goal: 3 }) },
  { tipo: 'resisti', nota: 'Resistete sotto la pioggia di matite', make: (r) => ({ arena: { ...EASY[Math.floor(r() * EASY.length)], rain: { every: 0.7 } }, nemici: 2, hp: 60, secs: 50 }) },
  { tipo: 'boss', nota: 'Mandate il prof al tappeto', make: (r) => ({ prof: Object.keys(PROFS)[Math.floor(r() * 4)], arena: undefined }) },
];
export function sfidaDelGiorno(d = new Date()) {
  const key = dayKey(d), seed = hash('stecchiti ' + key), r = seeded(seed), T = TIPI[Math.floor(r() * TIPI.length)], M = T.make(r);
  const pool = Object.keys(MUTATORS).filter((k) => !['cecchini', 'esplosivi', 'colposolo'].includes(k) && !(k === 'buio' && T.tipo === 'resisti') && !(k === 'minuscoli' && T.tipo === 'boss')), mut = [];
  for (let n = r() < 0.4 ? 2 : 1; mut.length < n;) { const k = pool[Math.floor(r() * pool.length)]; if (!mut.includes(k) && !(mut.includes('giganti') && k === 'minuscoli') && !(mut.includes('minuscoli') && k === 'giganti')) mut.push(k); }
  return { key, seed, tipo: T.tipo, titolo: 'Sfida del giorno', nota: T.nota, mut, ...M };
}

/** Punti: vincere vale 1000, poi contano le vite rimaste e la fretta. Chi perde prende qualcosa per quanto ha resistito. */
export function punteggio(M, won, secs, lives) {
  if (!won) return Math.min(600, Math.round(secs * 8));
  return 1000 + Math.max(0, lives) * 150 + (M.tipo === 'resisti' ? 0 : Math.max(0, Math.round((150 - secs) * 5)));
}
export function cleanGiorno(v, key = dayKey()) { let s = null; try { s = JSON.parse(v); } catch { /* prima volta */ } return s?.key === key && Number.isFinite(s.best) ? { key, best: Math.max(0, Math.round(s.best)), ...(Number.isInteger(s.n) && { n: Math.max(1, Math.min(8, s.n)) }), tries: Math.max(1, Math.round(s.tries) || 1) } : { key, best: 0, tries: 0 }; }
