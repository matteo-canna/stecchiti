// Comandi dal telefono allo schermo. Ogni messaggio porta un numero e gli ultimi tre stati: viaggia su due canali,
// uno veloce che può perdere pezzi e uno sicuro. Vale il primo che arriva, e un tocco rapido non si perde mai.
const STORIA = 3;
export class Invio {
  constructor() { this.n = 0; this.h = []; }
  /** Prepara il messaggio per il nuovo stato: levetta e pulsanti. */
  stato(x, y, b) { this.h.push([x, y, b]); if (this.h.length > STORIA) this.h.shift(); return { t: 'in', s: ++this.n, h: this.h.map((q) => [...q]) }; }
}
/** Gli stati nuovi da applicare, dal più vecchio; `pad.seq` ricorda l'ultimo numero visto. Accetta anche il formato di prima. */
export function nuovi(pad, m) {
  if (m.h === undefined) return [[m.x, m.y, m.b]];
  if (!Number.isInteger(m.s) || m.s < 1 || !Array.isArray(m.h) || !m.h.length) return []; const last = pad.seq || 0; if (m.s <= last) return [];
  pad.seq = m.s; return m.h.slice(-Math.min(STORIA, m.s - last)).filter((q) => Array.isArray(q) && q.length === 3);
}
