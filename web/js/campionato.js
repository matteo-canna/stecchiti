// Campionato: squadre con nome e stemma che restano da una serata all'altra. Tre punti a chi vince la partita, uno alla seconda.
export const COLORI = ['#1d3fc4', '#d3202f', '#0c7f45', '#d96200', '#7d2bb5', '#00808c'];
export const MAX_SQUADRE = 6;
const num = (v, max = 1e6) => (Number.isFinite(v) && v > 0 ? Math.min(max, Math.round(v)) : 0);
const nome = (v) => Array.from(String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, '').replace(/\s+/g, ' ').trim()).slice(0, 14).join('');

export class Campionato {
  constructor(saved) {
    let s = null; try { s = JSON.parse(saved); } catch { /* si parte da zero */ }
    this.squadre = (Array.isArray(s?.squadre) ? s.squadre : []).slice(0, MAX_SQUADRE).map((q) => ({ id: num(q?.id), n: nome(q?.n), s: num(q?.s, 7), c: num(q?.c, COLORI.length - 1), pt: num(q?.pt), v: num(q?.v), g: num(q?.g) })).filter((q) => q.id && q.n);
    const ok = new Set(this.squadre.map((q) => q.id)); this.membri = Object.fromEntries(Object.entries(s?.membri && typeof s.membri === 'object' ? s.membri : {}).filter(([k, v]) => k && ok.has(v)).slice(0, 80)); this.serate = (Array.isArray(s?.serate) ? s.serate : []).map((d) => String(d).slice(0, 10)).slice(-60);
  }
  toJSON() { return { squadre: this.squadre, membri: this.membri, serate: this.serate }; }
  get on() { return this.squadre.length >= 2; }
  get(id) { return this.squadre.find((q) => q.id === id) || null; }
  of(pid) { return this.get(this.membri[pid]); }
  add(n) {
    n = nome(n); if (!n || this.squadre.length >= MAX_SQUADRE || this.squadre.some((q) => q.n.toLowerCase() === n.toLowerCase())) return null; const free = (k, max) => { for (let i = 0; i < max; i++) if (!this.squadre.some((q) => q[k] === i)) return i; return 0; };
    const q = { id: Math.max(0, ...this.squadre.map((x) => x.id)) + 1, n, s: free('s', 8), c: free('c', COLORI.length), pt: 0, v: 0, g: 0 }; this.squadre.push(q); return q;
  }
  remove(id) { this.squadre = this.squadre.filter((q) => q.id !== id); for (const k of Object.keys(this.membri)) if (this.membri[k] === id) delete this.membri[k]; }
  /** Passa alla squadra dopo, poi a nessuna. */
  next(pid) { const l = [...this.squadre.map((q) => q.id), null], i = l.indexOf(this.membri[pid] ?? null), v = l[(i + 1) % l.length]; if (v === null) delete this.membri[pid]; else this.membri[pid] = v; return this.get(v); }
  get table() { return [...this.squadre].sort((a, b) => b.pt - a.pt || b.v - a.v || a.g - b.g || a.id - b.id); }

  /** players: [{ pid, gain, champ }]. Conta solo se in partita ci sono almeno due squadre. Ritorna i punti dati: Map(id -> punti), o null. */
  close(players, day) {
    const g = new Map(); for (const p of players) { const q = this.of(p.pid); if (!q) continue; const a = g.get(q.id) || { id: q.id, tot: 0, n: 0, w: 0 }; a.tot += p.gain; a.n++; if (p.champ) a.w = 1; g.set(q.id, a); }
    if (g.size < 2) return null; const l = [...g.values()].sort((a, b) => b.w - a.w || b.tot / b.n - a.tot / a.n), out = new Map();
    l.forEach((a, i) => { const q = this.get(a.id), pt = i === 0 ? 3 : i === 1 ? 1 : 0; q.pt += pt; q.g++; if (!i) q.v++; out.set(a.id, pt); }); if (day && this.serate.at(-1) !== day) this.serate.push(day); return out;
  }
  /** Due squadre presenti: a quale delle due parti del campo va ciascuno (0 o 1), altrimenti null. */
  sides(pids) { const ids = [...new Set(pids.map((p) => this.of(p)?.id).filter(Boolean))].sort((a, b) => a - b); return ids.length === 2 ? new Map(pids.map((p) => [p, ids.indexOf(this.of(p)?.id)])) : null; }
  clear() { for (const q of this.squadre) q.pt = q.v = q.g = 0; this.serate = []; }
}
