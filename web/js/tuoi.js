// I supereroi inventati da chi gioca: testa disegnata, nome, inchiostro, arma e due abilità prese da quelle che ci sono già.
import { EROI, EROI_IDS, ARMI_EROI } from './eroi.js';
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
