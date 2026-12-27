// Italiano e inglese. I testi nascono in italiano; in inglese passano da qui un attimo prima di essere mostrati.
import { EN, FORME } from './inglese.js';

const nav = typeof navigator === 'undefined' ? 'it' : navigator.language || 'it';
let L = (() => { try { const s = localStorage.getItem('stecchiti.lingua'); if (s === 'it' || s === 'en') return s; } catch { /* niente memoria */ } return /^it/i.test(nav) ? 'it' : 'en'; })();
export const lang = () => L;
export function setLang(v, keep = true) { L = v === 'en' ? 'en' : 'it'; memo.clear(); if (keep) try { localStorage.setItem('stecchiti.lingua', L); } catch { /* fa niente */ } }

const memo = new Map();
const usciti = new Set(); // già tradotti: quando la pagina li ripassa non vanno cercati
export const mancano = new Set(); // testi senza traduzione, per i controlli

/** Traduzione di un testo italiano; null se non si conosce. */
export function cerca(s) {
  if (Object.hasOwn(EN, s)) return EN[s];
  for (const [re, f] of FORME) { const m = re.exec(s); if (m) return typeof f === 'string' ? f.replace(/\$(\d)/g, (_, i) => m[i] ?? '') : f(m, (x) => (x ? cerca(x) ?? x : '')); }
  const dot = s.indexOf('. '); if (dot > 0) { const a = cerca(s.slice(0, dot)) ?? cerca(s.slice(0, dot + 1)), b = cerca(s.slice(dot + 2)) ?? cerca(s.slice(dot + 2).replace(/\.$/, '')); if (a !== null && b !== null) return `${a.replace(/\.$/, '')}. ${b}${s.endsWith('.') && !/[.!?]$/.test(b) ? '.' : ''}`; }
  for (const sep of [' + ', '. ', ', ']) if (s.includes(sep)) { // elenchi e frasi composte: solo se si conosce ogni pezzo
    const end = sep === '. ' && s.endsWith('.'), parts = (end ? s.slice(0, -1) : s).split(sep), t = parts.map((p) => cerca(p) ?? cerca(p + '.')?.replace(/\.$/, '') ?? null);
    if (t.every((x) => x !== null)) return t.join(sep) + (end ? '.' : '');
  }
  const c = s.indexOf(': '); if (c > 0) { const a = cerca(s.slice(0, c)), b = cerca(s.slice(c + 2)); if (a !== null && b !== null) return `${a}: ${b}`; }
  return null;
}
export function tr(s) {
  if (L !== 'en' || typeof s !== 'string') return s;
  const key = s.trim(); if (!/[a-zàèéìòù]{2}/i.test(key)) return s;
  let t = memo.get(key); if (t === undefined) { t = cerca(key); if (t === null) { if (!usciti.has(key)) mancano.add(key); } else if (usciti.size < 5000) usciti.add(t); if (memo.size > 3000) memo.clear(); memo.set(key, t); }
  return t === null ? s : s.replace(key, () => t);
}

const ATTR = ['aria-label', 'placeholder', 'title', 'alt'];
const SKIP = '[data-nt], .nome, .arena-nome, script, style, #codice, #indirizzo, #detto';
// Conserva l'originale solo finché il gioco non riscrive il testo. I nodi rimossi sono liberabili.
const originali = new WeakMap();
function traduci(n, a) {
  const v = a ? n.getAttribute(a) : n.nodeValue;
  if (v === null) return;
  const dict = originali.get(n) || {}, old = dict[a];
  const base = old?.testo === v ? old.base : v, testo = tr(base);
  if (v === testo) return;
  dict[a] = { base, testo }; originali.set(n, dict);
  if (a) n.setAttribute(a, testo); else n.nodeValue = testo;
}
function node(n) { if (!n.parentElement?.closest(SKIP)) traduci(n, ''); }
function tree(el) {
  if (el.nodeType === 3) return node(el);
  if (el.nodeType !== 1) return;
  for (const e of [el, ...el.querySelectorAll('*')]) for (const a of ATTR) if (e.hasAttribute(a)) traduci(e, a);
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) node(w.currentNode);
}
let observer;
export function watchPage() {
  observer?.disconnect();
  document.documentElement.lang = L;
  tree(document.body);
  if (L !== 'en') return;
  observer = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'childList') for (const n of m.addedNodes) tree(n);
      else if (m.type === 'characterData') node(m.target);
      else traduci(m.target, m.attributeName);
    }
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
}
export function cambioLingua(button, aggiorna) {
  const label = () => { button.textContent = lang() === 'en' ? 'Italiano' : 'English'; };
  label();
  button.onclick = () => { setLang(lang() === 'en' ? 'it' : 'en'); watchPage(); label(); aggiorna(); };
}
/** Fa passare dalla traduzione anche quello che si scrive sui canvas; `ctx.nomi = true` lascia stare i nomi delle persone. */
export function trCanvas(ctx) { for (const k of ['fillText', 'strokeText', 'measureText']) { const f = ctx[k].bind(ctx); ctx[k] = (s, ...a) => f(ctx.nomi ? s : tr(s), ...a); } return ctx; }
