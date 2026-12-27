// Pagella di fine partita: voti e titoli ricavati da quello che ognuno ha combinato.
import { isMia } from './armi.js';
import { DA_LONTANO, OGGETTI } from './sim.js';
export const newStats = () => ({ perfette:0, muri:0, miracoli:0, dmg: 0, bare: 0, taken: 0, parry: 0, falls: 0, alone: 0, dash: 0, jumps: 0, shots: 0, throws: 0, picks: 0, fury: 0, best: 0, heavy: 0, emo: 0, zaini: 0, prese: 0, mosse: 0, contagi: 0, corse: 0, lontano: 0, eroi: 0, gemme: 0, sedie: 0, porte: 0, w: {}, v: {}, arma: 'mani' });

/** Aggiorna le statistiche con un evento della lotta. `of(slot)` ritorna le statistiche del giocatore. */
export function record(e, of) {
  if (e.type === 'king' || e.type === 'prof') return;
  if (e.type === 'rientro') return;
  const me = e.slot !== undefined ? of(e.slot) : null, by = e.by !== undefined && e.by !== null && e.by !== e.slot ? of(e.by) : null;
  if (e.type === 'hit') { if (me) me.taken += e.dealt; if (by) { const k = e.bare ? 'mani' : by.arma; by.w[k] = (by.w[k] || 0) + e.dealt; by.dmg += e.dealt; by.best = Math.max(by.best, e.dealt); if (e.bare) by.bare += e.dealt; else if (DA_LONTANO.includes(by.arma)) by.lontano += e.dealt; } }
  if (!me) return;
  if(e.type==='perfetta')me.perfette++;
  if(e.type==='thud')me.muri++;
  if(e.type==='hit'&&e.residuo>0&&e.residuo<=1)me.miracoli++;
  if ((e.type === 'shoot' || e.type === 'swing') && e.weapon) me.arma = isMia(e.weapon) ? 'mia' : e.weapon;
  if (e.type === 'parry' || e.type === 'presa') me.parry++;
  if (e.type === 'ko' && e.cause === 'vuoto') { me.falls++; if (e.by === null) me.alone++; }
  if (e.type === 'dash') me.dash++;
  if (e.type === 'jump') me.jumps++;
  if (e.type === 'shoot') me.shots++;
  if (e.type === 'throw') me.throws++;
  if (e.type === 'pickup' || e.type === 'item') me.picks++;
  if (e.type === 'fury' && e.res === 'colpito') me.fury++;
  if (e.type === 'swing' && e.heavy) me.heavy++;
  if (e.type === 'emote') me.emo++;
  if (e.type === 'segna') me.zaini++;
  if (e.type === 'presa') me.prese++;
  if (e.type === 'mossa') me.mosse++;
  if (e.type === 'cacciatore') me.eroi++;
  if (e.type === 'gemmarotta') me.gemme++;
  if (e.type === 'porta') me.porte++;
  if (e.type === 'shoot' && OGGETTI.includes(e.weapon)) me.sedie++;
  if (e.type === 'arrivo' && e.pos === 1) me.corse++;
  if (e.type === 'contagio' && by) by.contagi++;
}

// k: valore, min: soglia per meritarlo, unit: quanto vale "tanto". Vince chi si distingue di più.
const TITLES = [
  { t: 'Vola da solo', k: 'alone', min: 2, unit: 2, n: (v) => `${v} voli nel vuoto senza l’aiuto di nessuno.` },
  { t: 'Furia scatenata', k: 'fury', min: 1, unit: 1.2, n: (v) => (v === 1 ? 'Un colpo della Furia andato a segno.' : `${v} colpi della Furia andati a segno.`) },
  { t: 'Re delle parate', k: 'parry', min: 3, unit: 4, n: (v) => `${v} parate perfette.` },
  { t: 'Mani di pietra', k: 'bare', min: 60, unit: 150, n: (v) => `${v} danni a mani nude.` },
  { t: 'Grilletto facile', k: 'shots', min: 15, unit: 30, n: (v) => `${v} colpi sparati.` },
  { t: 'Martello pneumatico', k: 'heavy', min: 3, unit: 6, n: (v) => `${v} colpi caricati.` },
  { t: 'Lancia tutto', k: 'throws', min: 3, unit: 5, n: (v) => `${v} armi scagliate.` },
  { t: 'Anguilla', k: 'dash', min: 6, unit: 14, n: (v) => `${v} schivate.` },
  { t: 'Buffone di classe', k: 'emo', min: 3, unit: 6, n: (v) => `${v} provocazioni.` },
  { t: 'Sacco da boxe', k: 'taken', min: 150, unit: 380, n: (v) => `${v} danni incassati.` },
  { t: 'Cavalletta', k: 'jumps', min: 25, unit: 80, n: (v) => `${v} salti.` },
  { t: 'Raccoglitutto', k: 'picks', min: 5, unit: 12, n: (v) => `${v} oggetti raccolti.` },
];

// Premi di fine partita: tre titoli scherzosi, di solito a tre persone diverse.
const PREMI = [
  { t:'Intoccabile', k:'perfette', min:2, unit:2, n:()=> 'Schivate perfette' },
  { t:'Il muratore', k:'muri', min:2, unit:2, n:()=> 'Rimbalzato contro le pareti' },
  { t:'Il miracolato', k:'miracoli', min:1, unit:.5, n:()=> 'Sopravvissuto con un punto vita' },
  { t: 'Miglior cecchino', k: 'lontano', min: 60, unit: 220, n: (v) => `${v} danni da lontano` },
  { t: 'Più volte nel vuoto', k: 'falls', min: 1, unit: 2.5, n: (v) => (v === 1 ? 'Una caduta' : `${v} cadute`) },
  { t: 'Cacciatore di eroi', k: 'eroi', min: 1, unit: 1.2, n: (v) => (v === 1 ? 'Un supereroe steso' : `${v} supereroi stesi`) },
  { t: 'Mangiagemme', k: 'gemme', min: 1, unit: 2, n: (v) => (v === 1 ? 'Una gemma rotta' : `${v} gemme rotte`) },
  { t: 'Tira tutto', k: 'sedie', min: 2, unit: 4, n: (v) => `${v} oggetti tirati` },
  { t: 'Pendolare', k: 'porte', min: 4, unit: 9, n: (v) => `${v} viaggi nelle porte` },
  { t: 'Pugno di ferro', k: 'bare', min: 60, unit: 260, n: (v) => `${v} danni a mani nude` },
  { t: 'Cuscino', k: 'taken', min: 100, unit: 520, n: (v) => `${v} danni presi` },
  { t: 'Non sta mai fermo', k: 'dash', min: 5, unit: 24, n: (v) => `${v} schivate` },
];
/** players: [{slot, st}] -> al massimo tre { slot, t, n } */
export function premi(players) {
  const all = PREMI.map((P) => { const p = [...players].sort((a, b) => b.st[P.k] - a.st[P.k])[0], v = p ? Math.round(p.st[P.k]) : 0; return { slot: p?.slot, t: P.t, n: P.n(v), v, s: v >= P.min ? v / P.unit : 0 }; }).filter((q) => q.s > 0).sort((a, b) => b.s - a.s), out = [];
  for (const nuovi of [true, false]) for (const q of all) if (out.length < 3 && !out.includes(q) && !(nuovi && out.some((o) => o.slot === q.slot))) out.push(q); return out.map(({ slot, t, n }) => ({ slot, t, n }));
}

/** players: [{slot, wins, kos, st, champ}] -> Map(slot -> {voto, titolo, nota}) */
export function pagella(players, target) {
  const out = new Map(), maxDmg = Math.max(1, ...players.map((p) => p.st.dmg)), maxKo = Math.max(1, ...players.map((p) => p.kos));
  const all = [];
  for (const p of players) for (const T of TITLES) {
    const v = Math.round(p.st[T.k]); if (v < T.min) continue;
    const others = players.filter((q) => q !== p).map((q) => q.st[T.k]), lead = v / Math.max(1, ...others);
    all.push({ p, T, v, score: (v / T.unit) * Math.min(2, lead) });
  }
  all.sort((a, b) => b.score - a.score);
  const used = new Set();
  for (const { p, T, v } of all) {
    if (out.has(p.slot) || used.has(T.t)) continue;
    used.add(T.t); out.set(p.slot, { titolo: T.t, nota: T.n(v) });
  }
  for (const p of players) {
    const x = 4 + 3 * Math.min(1, p.wins / target) + 1.8 * (p.st.dmg / maxDmg) + (p.kos / maxKo) + Math.min(0.5, p.st.parry * 0.1) - Math.min(1, p.st.alone * 0.25);
    const voto = Math.max(3, Math.min(10, Math.round((p.champ ? Math.max(8, x) : Math.min(9, x)) * 2) / 2));
    out.set(p.slot, { titolo: 'Presente', nota: 'Ha risposto all’appello, ed è già qualcosa.', ...out.get(p.slot), voto });
  }
  return out;
}
export const votoText = (v) => (v % 1 ? `${Math.floor(v)}½` : String(v));
