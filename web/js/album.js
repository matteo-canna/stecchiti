// Album di figurine: imprese strane riconosciute dallo schermo grande e tenute sul telefono di chi le fa.
// `ic`: disegno (arma o oggetto), oppure `om`: [posa, cappello, vestito] dell'omino.
export const FIGURINE = [
  { id: 'pelo', name: 'Per un pelo', how: 'vinci un round con meno di 5 di vita', om: ['stanco', 3, 0], bg: '#ffd9d6' },
  { id: 'doppietta', name: 'Due in un colpo', how: 'stendi due avversari in mezzo secondo', ic: 'bombe', bg: '#ffe6bf' },
  { id: 'mani', name: 'Mani pulite', how: 'vinci una partita senza usare armi', om: ['pugno', 0, 4], bg: '#dff5c8' },
  { id: 'prese', name: 'Portiere', how: 'fai 3 prese al volo in una partita', ic: 'palla', bg: '#cfe8ff' },
  { id: 'ladro', name: 'Ladro gentiluomo', how: 'ruba un’arma con la capriola', om: ['capriola', 9, 0], bg: '#e6ddff' },
  { id: 'mina', name: 'Guarda dove metti i piedi', how: 'stendi qualcuno con una mina', ic: 'mine', bg: '#e4e8f0' },
  { id: 'mia', name: 'Fatta in casa', how: 'stendi qualcuno con un’arma disegnata', ic: 'matite', bg: '#fff3a8' },
  { id: 'furiaprof', name: 'Risposta sbagliata', how: 'metti a segno la Furia contro un professore', om: ['furia', 13, 0], bg: '#ffd9d6' },
  { id: 'sano', name: 'Mai avuto la febbre', how: 'resta sano fino alla fine del contagio', om: ['festa', 0, 7], bg: '#dff5c8' },
  { id: 'untore', name: 'Raffreddore', how: 'contagia 3 persone in un round', om: ['malato', 0, 1], bg: '#cdeeb0' },
  { id: 'campanella', name: 'Primo a uscire', how: 'arriva primo alla campanella', om: ['corsa', 0, 5], bg: '#ffe6bf' },
  { id: 'intatto', name: 'Neanche un graffio', how: 'vinci un round senza farti colpire', om: ['festa', 2, 0], bg: '#cfe8ff' },
  { id: 'sonno', name: 'Sogni d’oro', how: 'fatti stendere mentre dormi', om: ['dormi', 0, 0], bg: '#e6ddff' },
  { id: 'ballo', name: 'Balletto della vittoria', how: 'vinci un round e balla prima che finisca', om: ['balla', 12, 0], bg: '#ffd0ea' },
  { id: 'solo', name: 'Da solo contro il prof', how: 'batti un professore senza compagni', om: ['festa', 15, 6], bg: '#fff3a8' },
  { id: 'volo', name: 'Biglietto di sola andata', how: 'butta 3 avversari nel vuoto in una partita', om: ['volo', 0, 8], bg: '#cfe8ff' },
  { id: 'rimonta', name: 'Rimonta', how: 'vinci dopo essere stato sotto di 2 punti', om: ['festa', 14, 0], bg: '#ffe6bf' },
  { id: 'gemma', name: 'Cacciatore di gemme', how: 'rompi una gemma e diventa un supereroe', gem: 3, bg: '#e6ddff' },
  { id: 'eroe', name: 'Promosso supereroe', how: 'vinci un round da supereroe', om: ['festa', 0, 6], bg: '#cfe8ff' },
  { id: 'dieci', name: 'Secchione', how: 'prendi 10 in pagella', om: ['festa', 17, 2], bg: '#dff5c8' },
];
const IDS = new Set(FIGURINE.map((f) => f.id));
export const cleanAlbum = (v) => [...new Set(Array.isArray(v) ? v.filter((k) => IDS.has(k)) : [])];

/** Guarda la partita e segna chi ha fatto cosa. */
export class Imprese {
  constructor() { this.start(); }
  start() { this.of = new Map(); this.ko = new Map(); this.vuoto = new Map(); this.prese = new Map(); this.arma = new Set(); this.sotto = new Set(); this.tenuta = new Map(); this.sonno = new Map(); this.round(); }
  round() { this.unt = new Map(); this.colpiti = new Set(); this.boom = new Map(); }
  give(slot, id) { if (slot === null || slot === undefined || slot >= 90) return; if (!this.of.has(slot)) this.of.set(slot, new Set()); this.of.get(slot).add(id); }
  list(slot) { return [...(this.of.get(slot) || [])]; }
  up(map, k) { const n = (map.get(k) || 0) + 1; map.set(k, n); return n; }

  on(e, match) {
    if (match.phase === 'end' && e.type === 'emote' && e.id === 'balla' && match.isWinner(e.slot) && !match.coop) this.give(e.slot, 'ballo');
    if (match.phase !== 'fight') return; const t = match.sim.time;
    if ((e.type === 'shoot' || e.type === 'swing') && e.weapon) { this.arma.add(e.slot); this.tenuta.set(e.slot, e.weapon); } if (e.type === 'swing' && !e.weapon) this.tenuta.set(e.slot, null);
    if (e.type === 'hit') this.colpiti.add(e.slot);
    if (e.type === 'emote' && e.id === 'dormi') this.sonno.set(e.slot, t);
    if (e.type === 'scippo') this.give(e.slot, 'ladro');
    if (e.type === 'presa' && this.up(this.prese, e.slot) >= 3) this.give(e.slot, 'prese');
    if (e.type === 'fury' && e.res === 'colpito' && e.on >= 90 && e.on < 100) this.give(e.slot, 'furiaprof');
    if (e.type === 'contagio' && e.by !== null && this.up(this.unt, e.by) >= 3) this.give(e.by, 'untore');
    if (e.type === 'gemmarotta') this.give(e.slot, 'gemma');
    if (e.type === 'arrivo' && e.pos === 1) this.give(e.slot, 'campanella');
    if (e.type === 'mina') this.boom.set(e.owner, t);
    if (e.type === 'ko') {
      const s = this.sonno.get(e.slot); if (s !== undefined && t - s < 2.2) this.give(e.slot, 'sonno'); if (e.by === null || e.by === e.slot) return;
      const last = this.ko.get(e.by); if (last && last.r === match.round && t - last.t <= 0.5) this.give(e.by, 'doppietta'); this.ko.set(e.by, { t, r: match.round });
      if (e.cause === 'vuoto' && this.up(this.vuoto, e.by) >= 3) this.give(e.by, 'volo');
      if (e.cause === 'colpo' && t - (this.boom.get(e.by) ?? -9) < 0.05) this.give(e.by, 'mina'); else if (e.cause === 'colpo' && /^mia\d/.test(this.tenuta.get(e.by) || '')) this.give(e.by, 'mia');
    }
  }
  endRound(match) {
    for (const p of match.players) {
      const f = match.sim.fighters.find((g) => g.slot === p.slot); if (match.coop) continue; const best = Math.max(0, ...match.players.filter((q) => q !== p && (p.team === null || q.team !== p.team)).map((q) => q.wins)); if (best - p.wins >= 2 && !match.kingGame) this.sotto.add(p.slot);
      if (!f || !match.isWinner(p.slot) || !f.alive) continue; if (f.eroe) this.give(p.slot, 'eroe'); const lotta = ['botte', 'contagio'].includes(match.gioco);
      if (lotta && f.hp > 0 && f.hp < 5) this.give(p.slot, 'pelo'); if (match.gioco === 'botte' && !this.colpiti.has(p.slot)) this.give(p.slot, 'intatto'); if (match.gioco === 'contagio') this.give(p.slot, 'sano');
    }
    this.round();
  }
  endMatch(match) {
    for (const p of match.players) {
      if ((match.grades?.get(p.slot)?.voto ?? 0) >= 10) this.give(p.slot, 'dieci'); if (!match.isChamp(p)) continue;
      if (!match.coop && this.sotto.has(p.slot)) this.give(p.slot, 'rimonta'); if (match.gioco === 'botte' && !this.arma.has(p.slot)) this.give(p.slot, 'mani'); if (match.sfida?.tipo === 'boss' && match.players.length === 1) this.give(p.slot, 'solo');
    }
  }
}
