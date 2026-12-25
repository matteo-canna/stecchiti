// Classifica mondiale della sfida del giorno. Niente testi liberi: il nome della squadra si compone da due elenchi, e si mandano solo numeri.
import { MONDO } from './config.js';

export const NOMI = [['Gomme', 'Erasers'], ['Penne', 'Pens'], ['Matite', 'Pencils'], ['Merende', 'Snacks'], ['Cartelle', 'Satchels'], ['Lavagne', 'Blackboards'], ['Squadrette', 'Set Squares'], ['Forbici', 'Scissors'], ['Cattedre', 'Desks'], ['Campanelle', 'Bells'], ['Graffette', 'Paperclips'], ['Virgole', 'Commas'], ['Frazioni', 'Fractions'], ['Pagelle', 'Report Cards'], ['Scarpe', 'Shoes'], ['Calcolatrici', 'Calculators']];
export const DOTI = [['Furiose', 'Furious'], ['Volanti', 'Flying'], ['Stonate', 'Off-Key'], ['Ribelli', 'Rebel'], ['Distratte', 'Distracted'], ['Leggendarie', 'Legendary'], ['Bocciate', 'Failed'], ['Invisibili', 'Invisible'], ['Spuntate', 'Blunt'], ['Rumorose', 'Noisy'], ['Giganti', 'Giant'], ['Storte', 'Crooked'], ['Affamate', 'Hungry'], ['Elettriche', 'Electric'], ['Smarrite', 'Lost'], ['Invincibili', 'Invincible']];
export const MAX_PUNTI = 3200;
export const giornoN = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); // numero del giorno, col calendario di chi gioca
export const nomeSquadra = (a, b, en = false) => { const n = NOMI[a] || NOMI[0], d = DOTI[b] || DOTI[0]; return en ? `${d[1]} ${n[1]}` : `${n[0]} ${d[0]}`; };
export const aCaso = (rng = Math.random) => ({ a: Math.floor(rng() * NOMI.length), b: Math.floor(rng() * DOTI.length) });
export const nuovoId = () => { const a = new Uint32Array(4); crypto.getRandomValues(a); return [...a].map((v) => v.toString(36).padStart(7, '0')).join(''); };
const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
export const pulita = (e) => !!e && int(e.p, MAX_PUNTI) && int(e.n, 8) && e.n > 0 && int(e.a, NOMI.length - 1) && int(e.b, DOTI.length - 1);

export class Mondo {
  constructor(url = globalThis.STECCHITI_MONDO ?? MONDO, f = (...a) => fetch(...a)) { this.url = String(url || '').replace(/\/+$/, ''); this.f = f; }
  get on() { return /^https?:\/\//.test(this.url); }
  async ask(path, o = {}) { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); try { const r = await this.f(`${this.url}/${path}`, { ...o, signal: c.signal }); return { ok: r.ok, j: await r.json().catch(() => null) }; } finally { clearTimeout(t); } }
  /** Manda il punteggio di oggi: vale solo se migliora quello già mandato da questo computer. */
  async send(g, id, { p, n, a, b }) { const e = { p, n, a, b, g }; if (!pulita(e)) return false; return (await this.ask(`giorno/${g}/${id}.json`, { method: 'PUT', body: JSON.stringify({ ...e, t: { '.sv': 'timestamp' } }) })).ok; }
  /** I primi cento di quel giorno, dal migliore. */
  async top(g) { const r = await this.ask(`giorno/${g}.json?orderBy=${encodeURIComponent('"p"')}&limitToLast=100`); if (!r.ok) throw new Error('classifica'); return Object.entries(r.j || {}).filter(([, e]) => pulita(e)).map(([id, e]) => ({ id, ...e })).sort((x, y) => y.p - x.p || (x.t || 0) - (y.t || 0)); }
}
