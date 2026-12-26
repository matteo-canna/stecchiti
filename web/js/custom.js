// Arene disegnate da chi gioca: pulizia dei dati e conversione in arene giocabili.
import { W, H, CLOSED } from './arenas.js';

export const THEME_NAMES = { quadretti: 'Quadretti', righe: 'Righe', millimetrata: 'Millimetrata', protocollo: 'Protocollo', lavagna: 'Lavagna' };
export const LIMITS = { solids: 16, plats: 18, spikes: 8, spinners: 4, fans: 4, ripari: 6 };
const DIRS = ['su', 'dx', 'sx'], PLATS = ['fisso', 'crepato', 'mobile', 'banco'];
export const GRID = 20;
const TOP = 160, BOTTOM = 860;
const num = (v, a, b) => { const n = Math.round((Number(v) || 0) / GRID) * GRID; return Math.max(a, Math.min(b, n)); };
const list = (v, n) => (Array.isArray(v) ? v.filter((o) => o && typeof o === 'object').slice(0, n) : []);

export const blank = () => ({
  name: 'La mia arena', theme: 'quadretti', closed: false, ink: false,
  solids: [{ x: 300, y: 720, w: 1000, h: 180 }], plats: [{ x: 400, y: 560, w: 200, kind: 'fisso' }, { x: 1000, y: 560, w: 200, kind: 'fisso' }],
  spikes: [], spinners: [], fans: [], ripari: [], porte: [], wiper: null, desk: null, spawns: [[380, 720], [1220, 720], [640, 720], [960, 720]],
});

export function cleanDraft(a) {
  const d = a && typeof a === 'object' ? a : blank();
  return {
    name: Array.from(String(d.name ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, '').trim()).slice(0, 24).join('') || 'La mia arena',
    theme: Object.hasOwn(THEME_NAMES, d.theme) ? d.theme : 'quadretti', closed: d.closed === true, ink: d.ink === true,
    solids: list(d.solids, LIMITS.solids).map((s) => { const x = num(s.x, 0, W - 40), y = num(s.y, TOP + 40, BOTTOM); return { x, y, w: num(s.w, 40, W - x), h: num(s.h, 40, H - y) }; }),
    plats: list(d.plats, LIMITS.plats).map((p) => { const x = num(p.x, 0, W - 80); return { x, y: num(p.y, TOP + 40, BOTTOM - 20), w: num(p.w, 80, Math.min(700, W - x)), kind: PLATS.includes(p.kind) ? p.kind : 'fisso' }; }),
    fans: list(d.fans, LIMITS.fans).map((f) => { const x = num(f.x, 0, W - 80), y = num(f.y, TOP, H - 80); return { x, y, w: num(f.w, 80, Math.min(900, W - x)), h: num(f.h, 80, Math.min(700, H - y)), dir: DIRS.includes(f.dir) ? f.dir : 'su' }; }),
    wiper: d.wiper && typeof d.wiper === 'object' ? { y: num(d.wiper.y, 300, H) } : null,
    desk: d.desk && typeof d.desk === 'object' ? (({ x, y, w, h }) => { const X = num(x, 0, W - 160), Y = num(y, TOP + 80, BOTTOM - 20); return { x: X, y: Y, w: num(w, 160, Math.min(600, W - X)), h: num(h, 60, H - Y) }; })(d.desk) : null,
    ripari: list(d.ripari, LIMITS.ripari).map((r) => ({ x: num(r.x, 40, W - 140), y: num(r.y, TOP + 80, H), k: r.k === 'banco' ? 'banco' : 'libri' })),
    porte: (Array.isArray(d.porte) ? d.porte : []).filter(Array.isArray).slice(0, 2).map((p) => [num(p[0], 40, W - 40), num(p[1], TOP + 40, H)]),
    spikes: list(d.spikes, LIMITS.spikes).map((s) => { const x = num(s.x, 0, W - 40); return { x, y: num(s.y, TOP + 40, H), w: num(s.w, 40, Math.min(700, W - x)) }; }),
    spinners: list(d.spinners, LIMITS.spinners).map((s) => ({ x: num(s.x, 60, W - 60), y: num(s.y, 240, BOTTOM - 60) })),
    spawns: [0, 1, 2, 3].map((i) => { const s = Array.isArray(d.spawns?.[i]) ? d.spawns[i] : [300 + i * 300, 700]; return [num(s[0], 40, W - 40), num(s[1], TOP, H)]; }),
  };
}

const INK_Y = 850;
const inSolid = (d, x, y) => [...d.solids, ...(d.desk ? [d.desk] : [])].some((s) => x + 17 > s.x && x - 17 < s.x + s.w && y > s.y + 1 && y - 88 < s.y + s.h);
const onSpikes = (d, x, y) => d.spikes.some((s) => x > s.x - 20 && x < s.x + s.w + 20 && Math.abs(y - s.y) < 60);
/** Appoggi su cui si può nascere, dal più alto al più basso sotto al punto dato. */
function tops(d) {
  const t = [...d.solids, ...(d.desk ? [d.desk] : []), ...d.plats.filter((p) => p.kind === 'fisso')].filter((s) => !d.ink || s.y < INK_Y - 20);
  if (d.closed) t.push({ x: 40, y: 880, w: W - 80 });
  return t;
}
export function support(d, x, y) {
  const s = tops(d).filter((q) => x > q.x + 5 && x < q.x + q.w - 5 && q.y >= y - GRID && !inSolid(d, x, q.y) && !onSpikes(d, x, q.y)).sort((a, b) => a.y - b.y)[0];
  return s ? s.y : null;
}
/** Partenze valide: quelle scelte, appoggiate per terra; se una è nel vuoto ne cerca un'altra. */
export function fixSpawns(d) {
  const spots = [];
  for (const s of tops(d)) for (let x = s.x + 30; x <= s.x + s.w - 30; x += 40) if (!inSolid(d, x, s.y) && !onSpikes(d, x, s.y)) spots.push([x, s.y]);
  if (!spots.length) return null;
  const out = [];
  for (const [x, y] of d.spawns) {
    const g = support(d, x, y); let at = g === null ? null : [x, g];
    if (!at) at = spots.map((p) => [p, Math.min(1e9, ...out.map((o) => Math.hypot(o[0] - p[0], o[1] - p[1])), 2000 - Math.hypot(p[0] - x, p[1] - y))]).sort((a, b) => b[1] - a[1])[0][0];
    out.push(at);
  }
  return out;
}

/** Da disegno ad arena per la simulazione; null se non c'è nemmeno un appoggio sicuro. */
export function buildArena(draft) {
  const d = cleanDraft(draft), spawns = fixSpawns(d);
  if (!spawns) return null;
  const solids = d.solids.map((s) => ({ ...s, h: s.y + s.h >= H ? s.h + 200 : s.h }));
  if (d.desk) solids.push({ ...d.desk, desk: true });
  if (d.closed) solids.push({ x: -200, y: 880, w: 2000, h: 400 }, { x: -200, y: -6000, w: 236, h: 7000 }, { x: 1564, y: -6000, w: 236, h: 7000 });
  return {
    name: d.name, theme: d.theme, solids, spawns: spawns.map(([x, y]) => [x, y - 6]),
    plats: d.plats.map((p) => ({ x: p.x, y: p.y, w: p.w, ...(p.kind === 'crepato' && { crumble: true }), ...(p.kind === 'mobile' && { move: { dx: 120, dy: 0, period: 5 } }), ...(p.kind === 'banco' && { flip: { every: 7, at: 3 + ((p.x / GRID) % 5) } }) })),
    ...(d.fans.length && { fans: d.fans.map((f) => ({ x: f.x, y: f.y, w: f.w, h: f.h, up: f.dir === 'su' ? 1 : 0, dir: f.dir === 'sx' ? -1 : 1, on: 4, off: 2.5 })) }),
    ...(d.wiper && { wiper: { y: d.wiper.y, h: 120, w: 90, every: 10, speed: 640 } }),
    ...(d.ripari.length && { ripari: d.ripari.map((r) => ({ ...r, y: support(d, r.x + 30, r.y) ?? r.y })) }),
    ...(d.porte.length === 2 && { porte: d.porte.map(([x, y]) => [x, support(d, x, y) ?? y]) }),
    spikes: d.spikes, spinners: d.spinners.map((s, i) => ({ ...s, len: 130, speed: i % 2 ? -1.8 : 1.8 })),
    inkY: d.ink ? INK_Y : null, ...(d.closed && { closed: CLOSED }),
  };
}

export const PUBLIC_URL = 'https://matteo-canna.github.io/stecchiti/'; // dove si aprono i link condivisi da un server di casa

// --- arene in un codice: tutto il disegno sta nel testo, non serve un server.
const TH = Object.keys(THEME_NAMES), KINDS = PLATS;
export const toCode = (b) => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
export const fromCode = (t) => { try { return [...atob(t.replaceAll('-', '+').replaceAll('_', '/'))].map((c) => c.charCodeAt(0)); } catch { return null; } };
export const sum = (b) => b.reduce((a, v) => (a * 31 + v) % 65521, 7) & 0xffff;
export function encodeArena(draft) {
  const d = cleanDraft(draft), g = (v) => v / GRID, name = new TextEncoder().encode(d.name), v2 = d.fans.length || d.wiper || d.desk || d.plats.some((p) => p.kind === 'banco');
  const v3 = d.ripari.length || d.porte.length === 2, b = [v3 ? 3 : v2 ? 2 : 1, TH.indexOf(d.theme) | (d.closed ? 8 : 0) | (d.ink ? 16 : 0), name.length, ...name, d.solids.length, d.plats.length, d.spikes.length, d.spinners.length];
  for (const s of d.solids) b.push(g(s.x), g(s.y), g(s.w), g(s.h));
  for (const p of d.plats) b.push(g(p.x), g(p.y), g(p.w) | (KINDS.indexOf(p.kind) << 6));
  for (const s of d.spikes) b.push(g(s.x), g(s.y), g(s.w));
  for (const s of d.spinners) b.push(g(s.x), g(s.y));
  for (const [x, y] of d.spawns) b.push(g(x), g(y));
  if (v2 || v3) { // pezzi che si muovono: aggiunti in coda, così i vecchi codici valgono ancora
    b.push(d.fans.length); for (const f of d.fans) b.push(g(f.x), g(f.y), g(f.w), g(f.h) | (DIRS.indexOf(f.dir) << 6));
    b.push(d.wiper ? g(d.wiper.y) : 0, ...(v3 ? [d.desk ? 1 : 0] : []), ...(d.desk ? [g(d.desk.x), g(d.desk.y), g(d.desk.w), g(d.desk.h)] : v3 ? [] : [0]));
  }
  if (v3) { b.push(d.ripari.length); for (const r of d.ripari) b.push(g(r.x), g(r.y), r.k === 'banco' ? 1 : 0); b.push(d.porte.length === 2 ? 2 : 0); if (d.porte.length === 2) for (const [x, y] of d.porte) b.push(g(x), g(y)); }
  const c = sum(b); b.push(c >> 8, c & 255);
  return toCode(b);
}
/** Accetta il codice o un link che lo contiene; null se è rovinato o incompleto. */
export function decodeArena(text) {
  const t = String(text ?? '').replace(/\s+/g, ''), code = /arena=([\w-]+)/.exec(t)?.[1] ?? t;
  if (!/^[\w-]{20,700}$/.test(code)) return null;
  let b = fromCode(code); if (!b) return null;
  const c = (b[b.length - 2] << 8) | b[b.length - 1]; b = b.slice(0, -2);
  if (![1, 2, 3].includes(b[0]) || sum(b) !== c) return null;
  let i = 3; const n = () => b[i++] * GRID, some = (k, f) => Array.from({ length: k }, f);
  const name = new TextDecoder().decode(new Uint8Array(b.slice(i, (i += b[2])))), [so, pl, sk, sp] = [b[i++], b[i++], b[i++], b[i++]];
  const d = {
    name, theme: TH[b[1] & 7], closed: !!(b[1] & 8), ink: !!(b[1] & 16),
    solids: some(so, () => ({ x: n(), y: n(), w: n(), h: n() })),
    plats: some(pl, () => { const x = n(), y = n(), w = b[i++]; return { x, y, w: (w & 63) * GRID, kind: KINDS[w >> 6] }; }),
    spikes: some(sk, () => ({ x: n(), y: n(), w: n() })), spinners: some(sp, () => ({ x: n(), y: n() })), spawns: some(4, () => [n(), n()]),
  };
  if (b[0] >= 2) {
    d.fans = some(b[i++], () => { const x = n(), y = n(), w = n(), h = b[i++]; return { x, y, w, h: (h & 63) * GRID, dir: DIRS[h >> 6] }; });
    const wy = n(); d.wiper = wy ? { y: wy } : null; if (b[0] === 3) { if (b[i++]) d.desk = { x: n(), y: n(), w: n(), h: n() }; } else { const dx = n(); if (i < b.length) d.desk = { x: dx, y: n(), w: n(), h: n() }; }
  }
  if (b[0] === 3) { d.ripari = some(b[i++], () => ({ x: n(), y: n(), k: b[i++] ? 'banco' : 'libri' })); d.porte = some(b[i++], () => [n(), n()]); }
  return i === b.length ? cleanDraft(d) : null;
}
