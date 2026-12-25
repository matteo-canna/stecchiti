// Dal computer ai telefoni il video viaggia a pezzi, come testo.
export const nomeVideo = (mime) => `stecchiti-ko.${/mp4/.test(mime) ? 'mp4' : 'webm'}`;
export const PEZZO = 24000, MAX_PEZZI = 400;
export async function aPezzi(blob) { const b = new Uint8Array(await blob.arrayBuffer()), out = []; const n = (PEZZO / 4) * 3; for (let i = 0; i < b.length; i += n) { let s = ''; for (let j = i; j < Math.min(b.length, i + n); j += 4096) s += String.fromCharCode(...b.subarray(j, Math.min(j + 4096, i + n, b.length))); out.push(btoa(s)); } return out; }
export class Rimonta {
  constructor() { this.p = []; this.n = 0; }
  /** Ritorna un Blob quando ci sono tutti i pezzi. */
  add({ i, n, d, m }) {
    if (!Number.isInteger(n) || n < 1 || n > MAX_PEZZI || !Number.isInteger(i) || i < 0 || i >= n || typeof d !== 'string' || d.length > PEZZO) return null;
    if (i === 0) { this.p = []; this.n = n; } if (n !== this.n) return null; this.p[i] = d; this.fatti = this.p.filter((x) => x !== undefined).length;
    if (this.fatti < n) return null; const parts = this.p.map((x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0))); this.p = []; this.n = 0; return new Blob(parts, { type: /^video\/(mp4|webm)$/.test(m) ? m : 'video/webm' });
  }
}
