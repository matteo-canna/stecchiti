// Armi disegnate con il dito: la forma decide come colpiscono. Foglio 240x120, si impugna nel cerchietto a sinistra.
import { ART } from './looks.js';

export const FOGLIO = { w: 240, h: 120, x: 26, y: 60, maxStrokes: 30, maxPoints: 220, scala: 0.46 }; // scala: dal foglio al mondo
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function cleanArma(a) {
  if (!a || typeof a !== 'object' || !Array.isArray(a.s)) return null;
  const s = []; let left = FOGLIO.maxPoints;
  for (const t of a.s.slice(0, FOGLIO.maxStrokes)) {
    if (!Array.isArray(t) || t.length < 3 || left <= 0) continue;
    const p = t.slice(1, 1 + left * 2).map((v, i) => (Number.isFinite(v) ? clamp(Math.round(v), 0, i % 2 ? FOGLIO.h : FOGLIO.w) : 0)); if (p.length % 2) p.pop();
    left -= p.length / 2; s.push([Number.isInteger(t[0]) && ART.colors[t[0]] !== undefined ? t[0] : 0, ...p]);
  }
  if (!s.length) return null;
  const { len, far } = misura({ s }); return len < 40 || far < 30 ? null : { s }; // uno scarabocchio minuscolo non è un'arma
}
/** Quanto è lunga (dalla mano alla punta), alta, e quanto inchiostro c'è dentro. */
function misura(a) {
  let len = 0, far = 0, y0 = 1e9, y1 = -1e9;
  for (const t of a.s) for (let i = 1; i < t.length; i += 2) { far = Math.max(far, t[i] - FOGLIO.x); y0 = Math.min(y0, t[i + 1]); y1 = Math.max(y1, t[i + 1]); if (i > 1) len += Math.hypot(t[i] - t[i - 2], t[i + 1] - t[i - 1]); }
  return { len, far, alt: y1 - y0 };
}
/** Le tre doti, da 0 a 1: portata, peso (più inchiostro, più fa male ma è lenta), larghezza. */
export function doti(a) { const m = misura(a); return { lunga: clamp((m.far - 60) / 150, 0, 1), peso: clamp((m.len - 150) / 1100, 0, 1), larga: clamp((m.alt - 10) / 95, 0, 1) }; }
/** Da come è disegnata a come colpisce. I valori stanno tra quelli della spada, del tridente e del martellone. */
export function colpo(a) {
  const { lunga, peso, larga } = doti(a), dmg = (17 + 19 * peso) * (1.12 - 0.24 * lunga) * (1.06 - 0.12 * larga);
  return { ammo: Math.round(10 - 4 * peso), melee: { dmg: Math.round(dmg), reach: Math.round(50 + 52 * lunga), r: Math.round(31 + 13 * larga), kb: Math.round(420 + 700 * peso), start: 0.06 + 0.17 * peso, active: 0.1, rec: 0.17 + 0.13 * peso } };
}

/** Le armi disegnate di questa partita: chiave 'mia' + posto. */
export const MIE = new Map();
export const isMia = (k) => typeof k === 'string' && k.startsWith('mia');

export function drawMia(ctx, a, color) {
  ctx.save(); ctx.scale(FOGLIO.scala, FOGLIO.scala); ctx.translate(-FOGLIO.x, -FOGLIO.y); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = 9;
  for (const t of a.s) { ctx.strokeStyle = ART.colors[t[0]] || color; ctx.beginPath(); ctx.moveTo(t[1], t[2]); if (t.length < 5) ctx.lineTo(t[1] + 0.1, t[2]); for (let i = 3; i < t.length; i += 2) ctx.lineTo(t[i], t[i + 1]); ctx.stroke(); }
  ctx.restore();
}
