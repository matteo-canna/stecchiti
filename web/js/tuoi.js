// I supereroi inventati da chi gioca: testa disegnata, nome, inchiostro, arma e due abilità prese da quelle che ci sono già.
import { EROI, EROI_IDS, ARMI_EROI } from './eroi.js';
import { sum, toCode, fromCode } from './custom.js';
import { INKS, cleanArt, cleanName, cleanIndex } from './looks.js';

export const ARMI_TUE = ['', ...Object.keys(ARMI_EROI)]; // '' vuol dire pugni forti
/** Tutte le abilità: 'eroe.pulsante' -> [nome, ricarica]. */
export const ABILITA = Object.fromEntries(EROI_IDS.flatMap((id) => ['m', 'l'].map((k) => [`${id}.${k}`, EROI[id][k]])));

export function cleanEroe(d) {
  if (!d || typeof d !== 'object') return null; const n = cleanName(d.n), ok = (k) => typeof k === 'string' && Object.hasOwn(ABILITA, k);
  return n && ok(d.m) && ok(d.l) && d.m !== d.l ? { n, i: cleanIndex(d.i, INKS.length), w: ARMI_TUE.includes(d.w) ? d.w : '', m: d.m, l: d.l, a: cleanArt(d.a) } : null;
}
export const idTuo = (slot) => 'tuo' + slot;
export const isTuo = (id) => typeof id === 'string' && id.startsWith('tuo');
/** Mette l'eroe di un giocatore tra gli EROI, con chiave 'tuo' + posto, che non compare negli elenchi. Senza disegno lo toglie. */
export function setEroe(slot, d) {
  const id = idTuo(slot), e = cleanEroe(d); delete EROI[id]; if (!e) return null; const [ma, mk] = e.m.split('.'), [la, lk] = e.l.split('.'), A = EROI[ma], B = EROI[la];
  const value = { name: e.n, ink: INKS[e.i].ink, chalk: INKS[e.i].chalk, hp: 125, salti: 1, ...(e.w ? { arma: e.w } : { pugni: 1.35 }), m: [...ABILITA[e.m], e.m], l: [...ABILITA[e.l], e.l], bm: A['b' + mk], bl: B['b' + lk], art: e.a, note: 'Inventato da voi' };
  Object.defineProperty(EROI, id, { value, configurable: true, writable: true, enumerable: false }); return id;
}

const CHIAVI = Object.keys(ABILITA);
/** L'eroe in un codice da mettere in un link, come i professori e le arene. */
export function encodeEroe(d) {
  const e = cleanEroe(d); if (!e) return null; const name = new TextEncoder().encode(e.n), b = [1, e.i, name.length, ...name, ARMI_TUE.indexOf(e.w), CHIAVI.indexOf(e.m), CHIAVI.indexOf(e.l), e.a ? 1 + (e.a.eyes ? 1 : 0) : 0];
  if (e.a) { b.push(e.a.s.length); for (const t of e.a.s) { const pts = t.slice(1, 1 + 254 * 2); b.push(t[0], pts.length / 2, ...pts); } } const c = sum(b); return toCode([...b, c >> 8, c & 255]);
}
export function decodeEroe(text) {
  const t = String(text ?? '').replace(/\s+/g, ''), code = /eroe=([\w-]+)/.exec(t)?.[1] ?? t; if (code.length > 1600) return null; let b = fromCode(code); if (!b || b.length < 9) return null;
  const c = (b.at(-2) << 8) | b.at(-1); b = b.slice(0, -2); if (b[0] !== 1 || sum(b) !== c) return null; let i = 3; const n = new TextDecoder().decode(new Uint8Array(b.slice(3, (i += b[2])))), w = ARMI_TUE[b[i++]], m = CHIAVI[b[i++]], l = CHIAVI[b[i++]], f = b[i++]; let a = null;
  if (f) { const s = []; for (let k = b[i++]; k > 0; k--) { const col = b[i++], len = b[i++] * 2; s.push([col, ...b.slice(i, (i += len))]); } a = { eyes: f === 2, s }; } return i === b.length ? cleanEroe({ n, i: b[1], w, m, l, a }) : null;
}
