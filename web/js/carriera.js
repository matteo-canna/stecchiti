// Carriera sul telefono: quello che combini nelle partite sblocca cappelli nuovi.
import { HATS } from './looks.js';

const KEYS = ['partite', 'vinte', 'ko', 'danni', 'furia', 'parate', 'schivate', 'versi', 'bei', 'tornei', 'prof'];
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.min(1e7, Math.round(v)) : 0);

export function cleanCareer(c) {
  const o = c && typeof c === 'object' ? c : {}, out = { ultima: String(o.ultima ?? '').slice(0, 40) };
  for (const k of KEYS) out[k] = num(o[k]);
  return out;
}
/** Aggiunge una partita finita. Ogni partita conta una volta sola, anche se il telefono si ricollega. */
export function addMatch(career, f) {
  const c = cleanCareer(career);
  if (!f || typeof f !== 'object' || !f.id || String(f.id).slice(0, 40) === c.ultima) return { career: c, news: [] };
  const before = HATS.map((_, i) => unlocked(i, c));
  c.ultima = String(f.id).slice(0, 40); c.partite++;
  if (f.vinto) c.vinte++;
  if (f.torneo) c.tornei++;
  if (f.prof) c.prof++;
  if (num(f.voto) >= 9) c.bei++;
  for (const k of ['ko', 'danni', 'furia', 'parate', 'schivate', 'versi']) c[k] = num(c[k] + num(f[k]));
  return { career: c, news: HATS.map((_, i) => i).filter((i) => !before[i] && unlocked(i, c)) };
}
export const unlocked = (i, c) => !!HATS[i] && (!HATS[i].k || c[HATS[i].k] >= HATS[i].n);
export const progress = (i, c) => { const h = HATS[i]; return `${h.name}: ${h.how}${h.n > 1 ? ` (${Math.min(h.n, c[h.k])} di ${h.n})` : ''}`; };
