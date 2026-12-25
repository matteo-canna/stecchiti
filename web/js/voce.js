// L'urlo del giocatore: un secondo di voce, ridotto a 8 kHz e 8 bit (mu-law) per viaggiare come testo.
export const RATE = 8000, MAX_SECS = 1.1, CHUNK = 5000;
const MAX = Math.round(RATE * MAX_SECS);

export function encodeVoce(f32) {
  const n = Math.min(MAX, f32.length), b = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const v = Math.max(-1, Math.min(1, f32[i] || 0)), m = Math.log1p(255 * Math.abs(v)) / Math.log(256); b[i] = Math.round((v < 0 ? -m : m) * 127) + 128; }
  let s = ''; for (let i = 0; i < n; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(s);
}
export function decodeVoce(t) {
  if (typeof t !== 'string' || t.length < 100 || t.length > Math.ceil((MAX * 4) / 3) + 8) return null;
  let s; try { s = atob(t); } catch { return null; }
  const f = new Float32Array(s.length); for (let i = 0; i < s.length; i++) { const m = (s.charCodeAt(i) - 128) / 127; f[i] = (Math.sign(m) * (256 ** Math.abs(m) - 1)) / 255; } return f;
}
export const pezzi = (t) => Array.from({ length: Math.ceil(t.length / CHUNK) }, (_, i) => t.slice(i * CHUNK, (i + 1) * CHUNK));
/** Rimonta i pezzi in arrivo; ritorna il testo completo quando ci sono tutti. */
export class Pezzi {
  constructor() { this.p = []; this.n = 0; }
  add(i, n, d) { if (!Number.isInteger(n) || n < 1 || n > 4 || !Number.isInteger(i) || i < 0 || i >= n || typeof d !== 'string' || d.length > CHUNK) return null; if (n !== this.n || i === 0) { this.p = []; this.n = n; } this.p[i] = d; for (let k = 0; k < n; k++) if (this.p[k] === undefined) return null; const t = this.p.join(''); this.p = []; this.n = 0; return t; }
}

/** Toglie il silenzio in testa, porta il volume al massimo e sfuma la coda. */
export function pulisci(f32) {
  let max = 0; for (const v of f32) max = Math.max(max, Math.abs(v)); if (max < 0.02) return null;
  let i = 0; while (i < f32.length && Math.abs(f32[i]) < max * 0.12) i++;
  const out = f32.slice(Math.max(0, i - 80), Math.max(0, i - 80) + MAX), k = 0.95 / max; for (let j = 0; j < out.length; j++) out[j] *= k * Math.min(1, (out.length - j) / 400); return out;
}

/** Registra dal microfono (serve una pagina sicura, https). Ritorna il testo codificato, o null se non si è sentito niente. */
export async function registra(ac, onStart) {
  const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true } });
  try {
    const rec = new MediaRecorder(st), parts = []; rec.ondataavailable = (e) => parts.push(e.data); const done = new Promise((ok) => { rec.onstop = ok; });
    rec.start(); onStart?.(); await new Promise((ok) => setTimeout(ok, 1700)); rec.stop(); await done;
    const buf = await ac.decodeAudioData(await new Blob(parts, { type: rec.mimeType }).arrayBuffer()), off = new OfflineAudioContext(1, Math.ceil(buf.duration * RATE), RATE), src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
    const f = pulisci((await off.startRendering()).getChannelData(0)); return f ? encodeVoce(f) : null;
  } finally { for (const t of st.getTracks()) t.stop(); }
}
export function suona(ac, out, f32, gain = 0.9) { const b = ac.createBuffer(1, f32.length, RATE); b.copyToChannel(f32, 0); const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = gain; s.buffer = b; s.connect(g).connect(out); s.start(); }
