// I professori inventati da chi gioca: faccia disegnata, nome, inchiostro e quattro mosse. Stanno in un codice, come le arene.
import { PROFS, MOSSE } from './boss.js';
import { INKS, ART, cleanArt, cleanName, cleanIndex } from './looks.js';
import { sum, toCode, fromCode } from './custom.js';

export const MAX_PROF = 8;
// Quanto spesso usa ogni mossa: [da vicino, da lontano].
const PESI = { righello: [5, 0], salto: [3, 2.5], gessi: [1.5, 4], nota: [2.5, 2.5], corsa: [3, 5], palleggi: [4, 2], palloni: [2, 4], pioggia: [2, 2], provette: [3, 5], fulmini: [2.5, 3], nube: [2, 2], timbro: [2, 3], convoca: [1.5, 1.5] };
export const MOSSE_PROF = Object.keys(PESI);

export function cleanProf(d) {
  if (!d || typeof d !== 'object') return null; const n = cleanName(d.n), m = [...new Set(Array.isArray(d.m) ? d.m : [])].filter((k) => Object.hasOwn(PESI, k)).slice(0, 4);
  return n && m.length === 4 ? { n, i: cleanIndex(d.i, INKS.length), m, a: cleanArt(d.a) } : null;
}
export const sameProf = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Il professore scelto diventa uno dei PROFS, con chiave 'mio' (che non compare negli elenchi). */
export function setMio(d) {
  const p = cleanProf(d); delete PROFS.mio; delete MOSSE.mio; if (!p) return null; const put = (o, value) => Object.defineProperty(o, 'mio', { value, configurable: true, writable: true, enumerable: false });
  put(PROFS, { name: p.n, materia: p.n, hat: 0, art: p.a, K: 2.15, hp: 0.9, dmg: 0.85, run: 0.48, weapon: p.m.includes('righello') ? 'righello' : null, color: { ink: INKS[p.i].ink, chalk: INKS[p.i].chalk }, moves: Object.fromEntries(p.m.map((k) => [k, PESI[k]])) }); put(MOSSE, p.m); return p;
}

export function encodeProf(d) {
  const p = cleanProf(d); if (!p) return null; const name = new TextEncoder().encode(p.n), b = [1, p.i, name.length, ...name, ...p.m.map((k) => MOSSE_PROF.indexOf(k)), p.a ? 1 + (p.a.eyes ? 1 : 0) : 0];
  if (p.a) { b.push(p.a.s.length); for (const t of p.a.s) { const pts = t.slice(1, 1 + 254 * 2); b.push(t[0], pts.length / 2, ...pts); } }
  const c = sum(b); return toCode([...b, c >> 8, c & 255]);
}
/** Accetta il codice o un link che lo contiene; null se è rovinato. */
export function decodeProf(text) {
  const t = String(text ?? '').replace(/\s+/g, ''), code = /prof=([\w-]+)/.exec(t)?.[1] ?? t; if (code.length > 1600) return null; let b = fromCode(code); if (!b || b.length < 12) return null;
  const c = (b.at(-2) << 8) | b.at(-1); b = b.slice(0, -2); if (b[0] !== 1 || sum(b) !== c) return null; let i = 3; const n = new TextDecoder().decode(new Uint8Array(b.slice(3, (i += b[2])))), m = [0, 1, 2, 3].map(() => MOSSE_PROF[b[i++]]), f = b[i++]; let a = null;
  if (f) { const s = []; for (let k = b[i++]; k > 0; k--) { const col = b[i++], len = b[i++] * 2; s.push([col, ...b.slice(i, (i += len))]); } a = { eyes: f === 2, s }; } return i === b.length ? cleanProf({ n, i: b[1], m, a }) : null;
}
export const ART_MAX = ART.maxPoints;
