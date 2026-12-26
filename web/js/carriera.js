// Carriera sul telefono: quello che combini nelle partite sblocca cappelli nuovi.
import { HATS, VESTI } from './looks.js';

const KEYS = ['partite', 'vinte', 'ko', 'danni', 'furia', 'parate', 'schivate', 'versi', 'bei', 'tornei', 'prof', 'mani', 'zaini', 'mesi', 'prese', 'mosse', 'contagi', 'corse', 'mie'];
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.min(1e7, Math.round(v)) : 0);

export function cleanCareer(c) {
  const o = c && typeof c === 'object' ? c : {}, out = { ultima: String(o.ultima ?? '').slice(0, 40) };
  for (const k of [...KEYS, 'meglio']) out[k] = num(o[k]);
  for (const [k, len] of [['armi', 14], ['vittime', 12]]) out[k] = Object.fromEntries(Object.entries(o[k] && typeof o[k] === 'object' ? o[k] : {}).filter(([n, v]) => n && Array.from(n).length <= len && num(v)).map(([n, v]) => [n, num(v)]).sort((a, b) => b[1] - a[1]).slice(0, 30));
  return out;
}
/** Aggiunge una partita finita. Ogni partita conta una volta sola, anche se il telefono si ricollega. */
export function addMatch(career, f) {
  const c = cleanCareer(career);
  if (!f || typeof f !== 'object' || !f.id || String(f.id).slice(0, 40) === c.ultima) return { career: c, news: [], vesti: [] };
  const before = HATS.map((_, i) => unlocked(i, c)), beforeV = VESTI.map((_, i) => unlocked(i, c, VESTI));
  c.ultima = String(f.id).slice(0, 40); c.partite++;
  if (f.vinto) c.vinte++;
  if (f.torneo) c.tornei++;
  if (f.prof) c.prof++;
  if (f.mese) c.mesi++;
  if (num(f.voto) >= 9) c.bei++;
  c.meglio = Math.max(c.meglio, Math.min(20, num(f.voto * 2))); // in mezzi voti
  for (const k of ['armi', 'vittime']) for (const [n, v] of Object.entries(f[k] && typeof f[k] === 'object' ? f[k] : {})) c[k][n] = num((Object.hasOwn(c[k], n) ? c[k][n] : 0) + num(v));
  for (const k of ['ko', 'danni', 'furia', 'parate', 'schivate', 'versi', 'mani', 'zaini', 'prese', 'mosse', 'contagi', 'corse', 'mie']) c[k] = num(c[k] + num(f[k]));
  return { career: cleanCareer(c), news: HATS.map((_, i) => i).filter((i) => !before[i] && unlocked(i, c)), vesti: VESTI.map((_, i) => i).filter((i) => !beforeV[i] && unlocked(i, c, VESTI)) };
}
export const unlocked = (i, c, L = HATS) => !!L[i] && (!L[i].k || c[L[i].k] >= L[i].n);
export const progress = (i, c, L = HATS) => { const h = L[i]; return `${h.name}: ${h.how}${h.n > 1 ? ` (${Math.min(h.n, c[h.k])} di ${h.n})` : ''}`; };

export const top = (map) => Object.entries(map).sort((a, b) => b[1] - a[1])[0] ?? null;
