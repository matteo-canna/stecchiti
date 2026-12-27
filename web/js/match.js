// Regia della partita: posti, fasi (lobby, conto alla rovescia, lotta, fine round, finale), punteggio.
import { DUELLO, DUELLO_CHIUSO, MODES, LOBBY, KING, ZAINO, PALLA, CORSA, AULA, EASY, enlarge } from './arenas.js';
import { Boss, PROF, PROFS, BOSS_SLOT, BOSS_SLOT2, EXTRA, bossHp } from './boss.js';
import { ANNO, arenaOf, waveSize, votoAnno, viteAiuto, AIUTO_VOTO } from './anno.js';
import { sfidaDelGiorno, seeded, punteggio } from './giorno.js';
import { Ambiente } from './ambiente.js';
import { SCUOLA } from './scuola.js';
import { Sim, WEAPONS, DT, WEAPON_KINDS, MUTATORS, setMia } from './sim.js';
import { Bot } from './bot.js';
import { ARMI_BOT } from './armi.js';
import { INKS, HATS, VESTI, BOTS, LESSONS, SPECIALI, cleanTal, cleanMossa } from './looks.js';
import { Recorder, Replay } from './replay.js';
import { newStats, record, pagella, premi } from './pagella.js';
import { EROI, EROI_IDS, EROE_T, GEMMA_T } from './eroi.js';
import { setEroe } from './tuoi.js';

export const MAX_PLAYERS = 8;
// Che cosa si gioca.
export const GIOCHI = {
  botte: { name: 'Botte', note: 'Vince il round chi resta in piedi' },
  cattedra: { name: 'Re della cattedra', note: 'Conta il tempo passato da soli sopra la cattedra' },
  contagio: { name: 'Contagio', note: 'Chi viene steso si ammala e cambia parte: vince l’ultimo sano' },
  corsa: { name: 'Corsa a ostacoli', note: 'Quattro piani di trappole: vince chi arriva primo alla campanella' },
  caccia: { name: 'Caccia all’eroe', note: 'A turno uno è un supereroe per tutto il round: gli altri devono stenderlo insieme' },
  zaino: { name: 'Ruba lo zaino', note: 'A squadre: portate lo zaino degli altri dalla vostra parte' },
  scorta: { name: 'Scorta la gemma', note: 'A squadre: portate la gemma alla vostra base. Chi la tiene va piano e non può sparare' },
  palla: { name: 'Palla avvelenata', note: 'A squadre: chi viene colpito esce, una presa al volo fa rientrare un compagno' },
  anno: { name: 'L’anno scolastico', note: 'Due anni di sfide, tutti insieme' },
  prof: { name: 'I professori', note: 'Tutti insieme contro un omino gigante' },
  giorno: { name: 'Sfida del giorno', note: 'Oggi è uguale per tutti: fate più punti dei vostri amici' },
};
// Tre modi di stare insieme: prima si sceglie questo, poi il gioco.
export const GRUPPI = [
  { id: 'soli', name: 'Tutti contro tutti', note: 'Ognuno per sé', giochi: ['botte', 'cattedra', 'contagio', 'corsa', 'caccia'] },
  { id: 'squadre', name: 'A squadre', note: 'Penne contro Matite', giochi: ['palla', 'zaino', 'scorta'] },
  { id: 'insieme', name: 'Tutti insieme', note: 'La classe contro la scuola', giochi: ['anno', 'prof', 'giorno'] },
];
export const gruppoDi = (g) => GRUPPI.find((q) => q.giochi.includes(g));
export const ZAINO_GOAL = { 3: 3, 5: 5, 10: 8 };
// Prima partita: una cosa nuova a ogni round.
export const GUIDA = [
  { note: 'Solo pugni e calci: Colpisci, Salta e tieni premuto Para', mut: ['pugni'], crazy: false },
  { note: 'Arrivano le armi: passaci sopra per prenderle, Lancia per tirarle', kinds: ['spada', 'mazza', 'pistola'], crazy: false },
  { note: 'Premi Mossa: è il tuo colpo speciale. Poi si ricarica', kinds: ['spada', 'mazza', 'pistola'], crazy: false, speciali: true },
  { note: 'Cadono armi disegnate: la tua la fai dal telefono, con «Cambia omino»', crazy: false, speciali: true, mie: true },
  { note: 'Due colpetti di levetta per schivare, tieni Colpisci per caricare', kinds: ['spada', 'mazza', 'pistola', 'pompa', 'bombe'], crazy: false, speciali: true },
  { note: 'Barra gialla piena? Il prossimo pugno toglie il 90%', crazy: false, speciali: true, mie: true },
  { note: 'Rompi la gemma che appare: diventi un supereroe per 10 secondi', crazy: false, speciali: true, mie: true, gemme: true },
  { note: 'Macchia rosa: oggetti pazzi. Adesso sai tutto!', crazy: true, speciali: true, mie: true },
];
const FOE = 100; // i nemici guidati dal computer hanno posti da 100 in su
export const BELLO = 62; // da quanti punti un KO merita il replay (vedi keepBest)
export const CONTAGIO_T = 60, CORSA_T = 100, CACCIA_T = 60; // secondi: poi il round finisce comunque
export const KING_GOAL = { 3: 15, 5: 25, 10: 45 }; // secondi sulla cattedra
export const BALLOT = { first: 3, open: 6, gap: 5 }; // secondi: primo voto, durata, attesa tra un voto e l'altro

export class Match {
  constructor({ rng = Math.random, onEvent = () => {}, onPhase = () => {}, onPlayers = () => {} } = {}) {
    this.rng = rng;
    this.onEvent = onEvent; this.onPhase = onPhase; this.onPlayers = onPlayers;
    this.players = [];
    this.target = 5;
    this.mode = 'normale';
    this.custom = []; // arene disegnate da chi gioca
    this.teams = false; this.crazy = true; this.replays = true;
    this.gioco = 'botte'; this.max = MAX_PLAYERS; this.extra = new Map(); this.bossWon = null;
    // vietate: armi che non cadono; ritmo: quante ne cadono; cacce: chi ha già fatto l'eroe
    this.profKind = 'mate'; this.mese = 0; this.wave = 0; this.talenti = true; this.speciali = true; this.disegnate = true; this.gemme = true; this.scorta = null; this.ripari = true; this.oggetti = true; this.duello = false; this.premi = []; this.mira = true; this.vietate = []; this.ritmo = 1; this.eroeT = EROE_T; this.gemmaT = GEMMA_T; this.cacce = new Map(); this.preda = null; this.prede = []; this.best = null; this.untori = new Map(); this.vincitori = null; this.ghosts = true; this.eventi = true; this.guida = false; this.wantTeams = false;
    this.boss = null; this.boss2 = null; this.profUmano = false; this.umano = null; this.turni = new Set(); // chi ha già fatto il professore
    this.aiuto = false; this.giorno = null; this.punti = 0;
    this.tour = 0; // partite del torneo (0: nessun torneo)
    this.mut = 0; this.picked = []; this.mutBag = []; // mutatori: 0 no, 1 a sorpresa, 2 scelti
    this.crowd = new Set(); this.ballot = null; this.ballotT = 0; this.ballotN = 0; // pubblico e votazioni
    this.paused = null; this.wait = 0; this.view = null; this.replay = null; this.grades = null;
    this.round = 0;
    this.bag = [];
    this.toLobby();
  }

  get teamGame() { return ['zaino', 'palla', 'scorta'].includes(this.gioco); }
  /** Giochi in cui si portano a casa degli oggetti: il punteggio è di squadra. */
  get aCasa() { return this.gioco === 'zaino' || this.gioco === 'scorta'; }
  get coop() { return ['prof', 'anno', 'giorno'].includes(this.gioco); }
  /** La sfida da affrontare tutti insieme, se ce n'è una. */
  get sfida() { if(this.festa?.id==='ondate')return {...ANNO[0],ondate:[[2,40],[3,55],[4,70]]}; return this.gioco === 'anno' ? ANNO[this.mese] : this.gioco === 'prof' ? { tipo: 'boss', prof: this.profKind } : this.gioco === 'giorno' ? (this.giorno ||= sfidaDelGiorno()) : null; }
  get bagGame() { return this.gioco === 'zaino' || this.sfida?.tipo === 'zaino'; }
  get kingGame() { return this.gioco === 'cattedra' || this.sfida?.tipo === 'cattedra'; }
  get prof() { return this.extra.get(BOSS_SLOT) ?? null; }
  get goal() { if(this.festa) return 1; return this.sfida?.goal ?? (this.gioco === 'cattedra' ? KING_GOAL[this.target] : this.aCasa ? ZAINO_GOAL[this.target] : this.guida ? 3 : this.target); }
  get rules() {
    const M = MODES[this.mode] || MODES.normale, k = MODES[this.mode] ? this.mode : 'normale';
    if (this.guida) return { ...MODES.facile, arenas: EASY.slice(0, 6) };
    if (this.gioco === 'cattedra') { const own = this.custom.filter((a) => a.solids.some((s) => s.desk)); return { ...M, arenas: this.mode === 'mie' && own.length ? own : KING[k], suddenAt: 1e9 }; }
    if (this.aCasa) return { ...M, arenas: ZAINO[k], suddenAt: 1e9 };
    if (this.gioco === 'corsa') return { ...M, arenas: CORSA[k], suddenAt: 1e9 };
    if (this.gioco === 'contagio') return { ...M, arenas: (k === 'facile' ? MODES.facile : MODES.normale).arenas, suddenAt: 1e9 };
    if (this.gioco === 'caccia') return { ...this.arenaRules, suddenAt: 1e9 };
    if (this.gioco === 'palla') return { ...M, arenas: PALLA[k], suddenAt: 1e9 };
    if (this.gioco === 'giorno') return { ...MODES.normale, arenas: [arenaOf(this.sfida)], suddenAt: 1e9 };
    if (this.gioco === 'anno') return { ...M, arenas: [arenaOf(this.sfida)], suddenAt: 1e9 };
    if (this.gioco === 'prof') return { ...M, arenas: [AULA], suddenAt: 1e9 };
    return this.arenaRules;
  }
  get arenaRules() { return this.mode === 'mie' && this.custom.length ? { ...MODES.normale, arenas: this.custom } : MODES[this.mode] || MODES.normale; }

  // --- squadre
  setTeams(on, remember = true) {
    if (remember && !this.teamGame && !['contagio', 'caccia'].includes(this.gioco)) this.wantTeams = !!on;
    if (this.phase !== 'lobby') return;
    if (this.teamGame) on = true; if (this.gioco === 'contagio' || this.gioco === 'caccia') on = false;
    if (this.teams === !!on && this.players.every((p) => (p.team !== null) === !!on)) return;
    this.teams = !!on;
    this.players.forEach((p, i) => { p.team = on ? i % 2 : null; });
    this.syncTeams();
  }
  swapTeam(slot) { const p = this.get(slot); if (p && this.teams && this.phase === 'lobby') { p.team = 1 - p.team; this.syncTeams(); } }
  syncTeams() { for (const p of this.players) { const f = this.sim.fighters.find((g) => g.slot === p.slot); if (f) f.team = p.team; } this.onPlayers(); }
  smallTeam() { const n = [0, 1].map((t) => this.players.filter((p) => p.team === t).length); return n[1] < n[0] ? 1 : 0; }
  get minimo() { return this.gioco === 'contagio' || this.gioco === 'caccia' ? 3 : 2; }
  canStart() { const on = this.active(); if (on.length > this.max) return false; if (on.length < this.minimo && !this.coop) return false; if (this.gioco === 'prof' && this.profUmano) return on.length >= 2 && on.some((p) => p.type !== 'bot'); if (this.coop) return on.length >= 1; return on.length >= 2 && (!this.teams || (on.some((p) => p.team === 0) && on.some((p) => p.team === 1))); }
  isWinner(slot) { if (this.coop) return slot >= EXTRA || slot === this.umano ? this.bossWon === false : this.bossWon === true; const p = this.get(slot); if (this.vincitori?.has(slot)) return true; return this.winner !== null && this.winner !== undefined && !!p && (p.slot === this.winner || (this.teams && p.team === this.winTeam)); }
  isChamp(p) { if(this.festa && this.vincitori?.has(p.slot))return true; if (this.coop) return this.bossWon === (p.slot !== this.umano); return this.champion !== null && this.champion !== undefined && (p.slot === this.champion || (this.teams && p.team === this.winTeam)); }

  // --- pausa
  pause(name) { if (this.paused || !['count', 'fight', 'end', 'replay'].includes(this.phase)) return; this.paused = { name }; this.onPlayers(); }
  resume() { if (!this.paused) return; this.paused = null; this.wait = 1; this.applyInputs(); this.onPlayers(); }

  /** Cambia gioco: zaino e palla avvelenata vogliono sempre due squadre. */
  setGioco(g) { if (this.phase !== 'lobby' || !GIOCHI[g]) return; this.gioco = g; this.setTeams(this.teamGame || this.wantTeams, false); }

  get(slot) { return slot >= EXTRA ? this.extra.get(slot) ?? null : this.players.find((p) => p.slot === slot); }
  get open() { return this.phase === 'lobby' && (this.freeSlot() >= 0 || this.players.some((p) => p.type === 'bot')); }
  freeSlot() { if (this.players.length >= this.max) return -1; for (let i = 0; i < MAX_PLAYERS; i++) if (!this.get(i)) return i; return -1; }

  freeInk(want, exceptSlot = -1) {
    const used = new Set(this.players.filter((p) => p.slot !== exceptSlot).map((p) => p.ink));
    if (Number.isInteger(want) && want >= 0 && want < INKS.length && !used.has(want)) return want;
    return INKS.findIndex((_, i) => !used.has(i));
  }

  // Un telefono ha sempre la precedenza su un bot.
  add({ type, name, ink, hat, art = null, pid = null, char, tal, veste, mossa, arma = null, eroeMio = null }) {
    // I posti identificano anche combattenti, voti e replay fino al ritorno in classe.
    if (this.phase !== 'lobby') return null;
    let slot = this.freeSlot();
    if (slot < 0 && type !== 'bot') {
      const bot = this.players.find((p) => p.type === 'bot');
      if (bot) { this.remove(bot.slot); slot = this.freeSlot(); }
    }
    if (slot < 0) return null;
    const p = {
      slot, type, pid, name, ink: this.freeInk(ink), hat: hat || 0, art, tal: cleanTal(tal), veste: VESTI[veste] ? veste : 0, mossa: cleanMossa(mossa), arma, eroeMio, wins: 0, kos: 0, fury: 0, st: newStats(), learned: new Set(),
      team: this.teams ? this.smallTeam() : null,
      ready: type !== 'phone', connected: true, bot: type === 'bot' ? new Bot(slot, this.rng, char) : null,
    };
    if (this.teams) p.wins = this.players.find((q) => q.team === p.team)?.wins ?? 0;
    this.players.push(p);
    this.players.sort((a, b) => a.slot - b.slot);
    if (this.phase === 'lobby') { this.sim.addFighter(slot, { mossa: p.mossa }).team = p.team; this.onEvent({ type: 'spawn', slot, x: LOBBY.spawns[slot][0], y: LOBBY.spawns[slot][1] }); }
    this.onPlayers();
    return p;
  }

  addBot() {
    const used = new Set(this.players.map((p) => p.name));
    const N = (q) => this.nomeBot?.(q.name) ?? q.name, b = BOTS.find((q) => !used.has(N(q))) || { name: 'Bot', char: 'para' };
    return this.add({ type: 'bot', name: Array.from(N(b)).slice(0, 12).join(''), char: b.char, tal: b.tal, ink: Math.floor(this.rng() * INKS.length), hat: 1 + Math.floor(this.rng() * (HATS.length - 1)), veste: Math.floor(this.rng() * VESTI.length), arma: ARMI_BOT[Math.floor(this.rng() * ARMI_BOT.length)], mossa: SPECIALI[Math.floor(this.rng() * SPECIALI.length)].id });
  }

  remove(slot) {
    if (this.phase === 'final') return;
    if (slot === this.umano && this.boss) { this.boss.human = null; this.umano = null; } // il professore torna al computer
    this.players = this.players.filter((p) => p.slot !== slot);
    this.sim.removeFighter(slot);
    this.onPlayers();
  }

  active() { return this.players.filter((p) => p.connected); }

  // L'ultimo comando resta memorizzato: chi tiene già premuto all'inizio del round parte subito.
  input(slot, x, y, held) {
    const p = this.get(slot);
    if (!p) return;
    p.inp = [x, y, held];
    if (slot === this.umano) { if (this.phase === 'fight') this.boss?.take(Number.isFinite(x) ? x : 0, (held | 0) & 15); return; }
    if (this.phase !== 'count') this.sim.setInput(slot, x, y, held);
  }
  applyInputs() {
    for (const p of this.players) if (p.inp && p.connected) this.sim.setInput(p.slot, ...p.inp);
    for (const f of this.sim.fighters) f.input.pressed = 0;
  }

  // In lobby si parte quando tutti sono pronti.
  checkReady() {
    if (this.phase !== 'lobby') return;
    const on = this.active();
    if (this.canStart() && on.every((p) => p.ready) && on.some((p) => p.type === 'phone')) this.start();
  }

  start(salvataggio = null) {
    if (!this.canStart()) return false;
    if (this.phase === 'final') this.players = this.active();
    if (this.gioco !== 'botte') this.guida = false;
    for (const p of this.players) { p.wins = 0; p.kos = 0; p.fury = 0; p.furyT = 0; p.eroe = null; p.st = newStats(); }
    this.scorta = { t: 6, bag: [], male: 0.25, eroeT: this.eroeT, gemmaT: this.gemmaT }; // gemme: quando arriva la prossima e quali eroi restano, da un round all'altro
    this.highlights=[]; this.best = null; this.grades = null; this.mutBag = []; this.bossWon = null; this.extra.clear();
    this.id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    this.round = 0; this.bag = []; this.last = null; this.champion = null; this.umano = null; if (this.gioco === 'giorno') this.giorno = sfidaDelGiorno();
    if (this.gioco === 'prof' && this.profUmano) this.pickProf();
    if (this.first !== undefined && this.rules.arenas[this.first]) { this.bag = [this.first]; } // arena appena disegnata
    this.first = undefined;
    // I punti determinano l'arena del duello, quindi vanno ripristinati prima del round.
    if (salvataggio?.punti) {
      this.round = Math.max(0, (salvataggio.round | 0) - 1);
      for (const p of this.players) {
        const w = salvataggio.punti[p.pid ?? p.type + p.name];
        if (Number.isInteger(w)) p.wins = Math.max(0, Math.min(w, this.goal - 1));
      }
    }
    this.nextRound(salvataggio?.caccia);
    return true;
  }

  nextRound(cacciaSalvata = null) {
    // Chi si è scollegato e non è tornato lascia il posto.
    for (const p of [...this.players]) if (!p.connected) this.remove(p.slot);
    if (!this.canStart()) return this.toLobby();
    const R = this.rules;
    if (!this.bag.length) {
      this.bag = R.arenas.map((_, i) => i);
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
      if (this.bag[this.bag.length - 1] === this.last && this.bag.length > 1) this.bag.reverse();
    }
    this.last = this.bag.pop();
    this.round++;
    this.winner = null;
    this.winTeam = null; this.vincitori = null; this.view = this.replay = null;
    const n = this.players.length - (this.umano !== null ? 1 : 0), king = this.kingGame, D = PROF[this.gioco === 'giorno' ? 'normale' : this.mode] || PROF.normale, M = this.sfida, G = this.guida ? GUIDA[Math.min(this.round - 1, GUIDA.length - 1)] : null, bags = this.bagGame, rng = this.gioco === 'giorno' ? seeded(M.seed) : this.rng, help = this.gioco === 'anno' && this.aiuto;
    this.D = D; this.rngNow = rng;
    const vicini = this.players.filter((p) => p.wins >= this.goal - 1); this.duello = this.gioco === 'botte' && !this.guida && this.round > 1 && (this.teams ? new Set(vicini.map((p) => p.team)).size > 1 : vicini.length > 1); // l'ultimo round si gioca in un'arena speciale
    let A = this.duello ? { ...(this.mode === 'facile' ? DUELLO_CHIUSO : DUELLO), nomi: true, hint: this.teams ? 'Le due squadre sono a un punto dalla vittoria' : vicini.length > 2 ? `In ${vicini.length} sono a un punto dalla vittoria` : `${vicini[0].name} e ${vicini[1].name} sono a un punto dalla vittoria` } : R.arenas[this.last] || R.arenas[0]; if (G) A = { ...A, hint: G.note }; if (M?.titolo) A = { ...A, name: M.titolo, hint: M.nota };
    if(this.festa){
      const luogo=this.festa.id==='botte'?'aula':this.festa.id;
      if(Object.hasOwn(SCUOLA,luogo)) A=SCUOLA[luogo];
    }else if(!G&&!this.duello&&this.gioco==='botte'&&Object.hasOwn(SCUOLA,this.scuola)) A=SCUOLA[this.scuola];
    const palla = this.gioco === 'palla', contagio = this.gioco === 'contagio', corsa = this.gioco === 'corsa', caccia = this.gioco === 'caccia', scorta = this.gioco === 'scorta', plain = !this.coop && !scorta && !king && !bags && !palla && !contagio && !corsa && !caccia; if (corsa) { const k = this.round % 8; A = { ...A, spawns: [...A.spawns.slice(k), ...A.spawns.slice(0, k)] }; } // a turno davanti e dietro this.extra.clear();
    const gemme = this.gemme && this.gioco === 'botte' && !this.duello && (!G || G.gemme) ? this.scorta : null; if (G?.gemme) this.scorta.t = Math.min(this.scorta.t, 3);
    this.scorta.tuoi = this.players.map((p) => setEroe(p.slot, p.eroeMio)).filter(Boolean); this.prede = caccia ? this.turnoEroe(n > 6 ? 2 : 1, cacciaSalvata) : []; this.preda = this.prede[0] || null; const preda = (s) => this.prede.find((q) => q.slot === s);
    if (caccia) { const [q, w] = this.prede.map((z) => this.get(z.slot)); A = { ...A, hint: w ? `${q.name} e ${w.name} sono supereroi: stendeteli insieme!` : `${q.name} è ${EROI[this.preda.id].name}: stendetelo insieme!`, nomi: true }; }
    const mie = this.players.map((p) => setMia(p.slot, p.arma, p.name)).filter((k) => k && this.disegnate && (!G || G.mie) && !palla && !corsa && this.gioco !== 'giorno');
    this.sim = new Sim(n > 4 && !corsa ? enlarge(A, A.size ? (n > 6 ? 1.12 : 1.05) : n > 6 ? 1.35 : 1.22) : A, {
      ...(king && { king }), ...((king || bags || contagio || scorta) && { respawn: 2.2 }), ...(corsa && { respawn: 1.1 }), contagio, ...(G?.mie && { mieK: 0.6 }), ...(this.coop && { respawn: 3, lives: n + D.lives + (help ? viteAiuto(n) : 0) }), bags, tesoro: scorta, oggetti: this.oggetti && !G && (plain || contagio || caccia || scorta) ? (n > 4 ? 4 : 3) : 0, mie, gemme, ripari: this.ripari && !G && (plain || contagio || caccia) ? (n > 4 ? 4 : 3) : 0, vietate: G ? [] : this.vietate, ritmo: G ? 1 : this.ritmo, palla: palla ? Math.min(7, Math.max(3, Math.ceil(n * 0.8) + 1)) : 0, ghosts: this.ghosts && plain, eventi: this.eventi && !this.duello && !this.coop && !palla && !corsa && !(G && this.round < 4), kinds: G?.kinds, rng, suddenAt: R.suddenAt, crazy: G ? G.crazy : this.crazy, mut: this.duello ? [] : G ? G.mut || [] : M ? M.mut || [] : this.roundMuts().filter((k) => !(corsa && k === 'giganti') && !(caccia && k === 'colposolo')) }); // da giganti nei corridoi non si salta
    this.ambiente=A.idScuola?new Ambiente(A.idScuola,rng):null;
    this.lives0 = this.sim.lives; this.ballot = null; this.ballotT = BALLOT.first;
    this.rec = new Recorder(this.sim);
    for (const p of this.players) if (p.slot !== this.umano) { const f = this.sim.addFighter(p.slot, { team: this.coop || contagio || caccia ? +(caccia && !!preda(p.slot)) : p.team, tal: this.talenti && !G ? p.tal : null, mossa: this.speciali && (!G || G.speciali) ? p.mossa : null }); f.fury = p.fury; f.furyT = p.furyT || 0; if (gemme && p.eroe) this.sim.trasforma(f, p.eroe.id, p.eroe.t, false); if (caccia && f.team) this.sim.capo(f, preda(p.slot).id, (n - this.prede.length) / this.prede.length); }
    if(this.festa?.id==='disegno')for(const f of this.sim.fighters){
      const kind='mia'+f.slot;
      if(WEAPONS[kind])f.weapon={kind,ammo:WEAPONS[kind].ammo};
    }
    if (contagio) this.primiMalati(n);
    this.boss = this.boss2 = null; this.wave = 0; this.waveT = 0; this.mopT = 2;
    if (M?.tipo === 'boss') {
      this.boss = this.addBoss(M.prof, BOSS_SLOT, n, M.hpK); if (M.prof2) this.boss2 = this.addBoss(M.prof2, BOSS_SLOT2, n, M.hpK);
      const who = this.umano !== null ? this.get(this.umano) : null; if (who) { this.boss.human = { x: 0, held: 0, pressed: 0 }; Object.assign(this.prof, { chi: who.name, color: INKS[who.ink] }); }
    }
    if (M?.nemici) { this.sim.foeBack = true; for (let i = 0; i < waveSize(M.nemici, n); i++) this.spawnFoe(M.hp); }
    if (M?.tipo === 'ondate') this.nextWave();
    for (let i = 0; i < 12; i++) this.sim.step(); // appoggia tutti a terra
    this.sim.drain();
    this.setPhase('count', this.round === 1 || G ? 2.6 : 2);
  }

  /** Chi comincia malato: a turno, prima chi l'ha fatto meno volte. In tanti sono due. */
  primiMalati(n) {
    const key = (p) => p.pid || p.type + p.name, times = (p) => this.untori.get(key(p)) || 0, list = [...this.players].map((p) => [p, times(p) + this.rng() * 0.5]).sort((a, b) => a[1] - b[1]).slice(0, n > 6 ? 2 : 1);
    for (const [p] of list) { this.untori.set(key(p), times(p) + 1); const f = this.sim.fighters.find((g) => g.slot === p.slot); this.sim.ammala(f); f.hp = f.hpMax; f.invuln = 0; }
  }
  /** Caccia: a turno, prima chi ha fatto l'eroe meno volte. Chi ne ha disegnato uno diventa quello. */
  turnoEroe(quanti = 1, salvata = null) {
    const key = (p) => p.pid || p.type + p.name, times = (p) => this.cacce.get(key(p)) || 0;
    if (Array.isArray(salvata) && salvata.length === quanti) {
      const eletti = salvata.map((q) => this.players.find((p) => key(p) === q?.idGiocatore));
      if (eletti.every(Boolean) && new Set(eletti).size === quanti) {
        return eletti.map((p, i) => {
          const { idEroe } = salvata[i];
          return { slot: p.slot, id: EROI_IDS.includes(idEroe) ? idEroe : setEroe(p.slot, p.eroeMio) || EROI_IDS[0] };
        });
      }
    }
    const chi = this.players.map((q) => [q, times(q) + this.rng() * 0.5]).sort((a, b) => a[1] - b[1]).slice(0, quanti).map((q) => q[0]);
    return chi.map((p) => { this.cacce.set(key(p), times(p) + 1); if (!this.scorta.cacce?.length) this.scorta.cacce = [...EROI_IDS]; const l = this.scorta.cacce; return { slot: p.slot, id: setEroe(p.slot, p.eroeMio) || l.splice(Math.floor(this.rng() * l.length), 1)[0] }; });
  }
  addBoss(kind, slot, n, k = 1) {
    const P = PROFS[kind]; this.extra.set(slot, { ...this.pseudo(slot, P.name, P.hat, P.color, 'boss'), art: P.art || null });
    const b = this.sim.addFighter(slot, { K: P.K, hp: Math.round(bossHp(n, this.D, kind) * k), boss: true, team: 1 }); if (P.weapon) b.weapon = { kind: P.weapon, ammo: 1e9 };
    if (slot === BOSS_SLOT2) { b.x = b.px = this.sim.W * 0.62; b.invuln = 1; }
    const two = this.sfida.prof2 ? { ...this.D, dmg: this.D.dmg * 0.7, speed: this.D.speed * 0.85 } : this.D; // in due picchiano meno, altrimenti non si respira
    return new Boss(this.rngNow, two, kind, slot);
  }
  /** A turno: fa il professore chi non l'ha ancora fatto. */
  pickProf() {
    const who = this.active().filter((p) => p.type !== 'bot'), key = (p) => p.pid || p.type; if (!who.length) return;
    let next = who.find((p) => !this.turni.has(key(p))); if (!next) { const last = [...this.turni].pop(); this.turni.clear(); next = who.find((p) => key(p) !== last) || who[0]; }
    this.turni.add(key(next)); this.umano = next.slot;
  }

  // Un mutatore diverso a ogni round, oppure sempre quelli scelti.
  roundMuts() {
    if (this.mut === 2) return this.picked.filter((k) => MUTATORS[k]);
    if (this.mut !== 1) return [];
    if (!this.mutBag.length) { const k = Object.keys(MUTATORS); while (k.length) this.mutBag.push(...k.splice(Math.floor(this.rng() * k.length), 1)); }
    return [this.mutBag.pop()];
  }

  // --- provocazioni
  emote(slot, id) { return !this.paused && ['lobby', 'fight', 'end', 'final'].includes(this.phase) && this.sim.emote(slot, id); }

  // --- pubblico: vota chi guarda e chi è già stato steso
  canVote(p) { return this.phase === 'fight' && p.type === 'phone' && p.connected && this.sim.fighters.some((f) => f.slot === p.slot && !f.alive); }
  voters() { return this.crowd.size + this.players.filter((p) => this.canVote(p)).length; }
  openBallot() {
    const any = (a) => a[Math.floor(this.rng() * a.length)], bare = this.sim.mut.has('pugni') || (!this.sim.solo && WEAPON_KINDS.every((k) => this.sim.vietate.has(k)));
    const o = bare ? ['caffe', 'merenda', 'matite'] : [any((this.sim.solo || WEAPON_KINDS).filter((k) => !this.sim.vietate.has(k) || this.sim.solo)) || 'merenda', any(this.crazy ? ['gomma', 'colla', 'caffe', 'calamita'] : ['caffe']), any(['merenda', 'matite'])];
    this.ballot = { id: ++this.ballotN, o, votes: new Map(), t: BALLOT.open };
  }
  /** `who`: 'p' + posto per i giocatori stesi, altrimenti l'identificativo di chi è nel pubblico. */
  vote(who, id, i) {
    const b = this.ballot;
    if (!b || this.paused || b.id !== id || !Number.isInteger(i) || !b.o[i]) return false;
    const p = typeof who === 'string' && who[0] === 'p' ? this.get(Number(who.slice(1))) : null;
    if (p ? !this.canVote(p) : !this.crowd.has(who)) return false;
    b.votes.set(who, i); return true;
  }
  tally() { const n = [0, 0, 0]; for (const i of this.ballot.votes.values()) n[i]++; return n; }
  stepBallot() {
    if (this.gioco === 'palla' || this.gioco === 'corsa') return;
    const b = this.ballot;
    if (!b) { if ((this.ballotT -= DT) <= 0 && this.voters() > 0) this.openBallot(); return; }
    b.t -= DT;
    if (b.t > 0 && !(b.votes.size >= this.voters() && b.t < BALLOT.open - 1)) return;
    const n = this.tally(), top = Math.max(...n), win = n.flatMap((v, i) => (v === top ? [i] : []));
    this.ballot = null; this.ballotT = BALLOT.gap;
    if (top > 0) this.sim.gift(b.o[win[Math.floor(this.rng() * win.length)]]);
  }

  pseudo(slot, name, hat, color, type) { return { slot, name, type, color, hat, art: null, tal: null, team: null, connected: true, wins: 0, kos: 0, fury: 0, st: newStats() }; }

  /** Un bullo guidato dal computer, contro la classe. */
  spawnFoe(hp, K = 1) {
    const slot = Math.max(FOE - 1, ...this.extra.keys()) + 1, i = slot - FOE, D = this.D, chars = ['attacca', 'ruba', 'para'];
    const p = this.pseudo(slot, K > 1.2 ? 'Bullo grosso' : 'Bullo', this.sfida.mese === 'Febbraio' ? [12, 9, 13, 4][i % 4] : [5, 6, 3, 4][i % 4], { ink: '#5a6475', chalk: '#c3ccda' }, 'nemico');
    p.bot = new Bot(slot, this.rngNow, chars[i % chars.length]); this.extra.set(slot, p);
    const f = this.sim.addFighter(slot, { hp: Math.round(hp * D.hp), K: K * this.sim.K, foe: true, team: 1 }); f.invuln = 1; this.sim.emit('spawn', { slot, x: f.x, y: f.y });
    return f;
  }
  foes() { return this.sim.fighters.filter((f) => f.foe && f.alive); }
  nextWave() { const [n, hp, K] = this.sfida.ondate[this.wave++], many = K ? Math.max(1, Math.round(n * (0.7 + 0.15 * this.players.length))) : waveSize(n, this.players.length); for (let i = 0; i < many; i++) this.spawnFoe(hp, K); this.onEvent({ type: 'ondata', n: this.wave, of: this.sfida.ondate.length }); }
  stepSfida() {
    const M = this.sfida;
    if (M?.tipo === 'ondate' && !this.foes().length && this.wave < M.ondate.length) { if ((this.waveT += DT) > 1.6) { this.waveT = 0; this.nextWave(); } }
    if (M?.bidello && !this.sim.mop && (this.mopT -= DT) <= 0) { this.mopT = Math.max(0.6, M.bidello - this.sim.time * 0.05); this.sim.callMop(); }
  }

  /** Finito? null se si continua, altrimenti { slot, team } di chi ha vinto (slot null: nessuno). */
  over() {
    const speciale=this.festa?.esito(this);
    if(speciale)return speciale;
    const F = this.sim.fighters, a = this.sim.alive();
    if (this.coop) {
      const M = this.sfida, win = { slot: this.players[0]?.slot ?? null, team: 0, boss: true }, lose = { slot: BOSS_SLOT, team: 1, boss: false };
      win.slot = this.players.find((p) => p.slot !== this.umano)?.slot ?? null;
      if (!F.some((f) => !f.boss && !f.foe && (f.alive || f.back))) return lose;
      if (M.tipo === 'boss') return F.some((f) => f.boss && f.alive) ? null : win;
      if (M.tipo === 'resisti') return this.sim.time >= M.secs ? win : null;
      if (M.tipo === 'ondate') return this.wave >= M.ondate.length && !this.foes().length ? win : null;
      if (M.tipo === 'zaino') return this.sim.score[0] >= M.goal ? win : this.sim.score[1] >= M.goal ? lose : null;
      const sum = (t) => F.filter((f) => f.team === t).reduce((q, f) => q + f.king, 0); return sum(0) >= M.goal ? win : sum(1) >= M.goal ? lose : null;
    }
    if(this.aCasa && this.sim.time >= 120 && this.sim.score[0]===this.sim.score[1]){
      const somma=t=>this.players.filter(p=>p.team===t).reduce((a,p)=>a+p.st.dmg,0);
      if(somma(0)!==somma(1)){
        const team=+(somma(1)>somma(0));return {slot:this.players.find(p=>p.team===team)?.slot,team};
      }
    }
    if (this.aCasa && this.sim.time >= 90) {
      const t = this.sim.score[0] === this.sim.score[1] ? null : +(this.sim.score[1] > this.sim.score[0]);
      if(t !== null) return {slot:this.players.find(p=>p.team===t)?.slot, team:t};
    }
    if (this.aCasa) { const s = this.sim.score, t = s[0] >= this.goal ? 0 : s[1] >= this.goal ? 1 : [0, 1].find((q) => !F.some((f) => f.team === 1 - q)); return t === undefined ? null : { slot: this.players.find((p) => p.team === t)?.slot ?? null, team: t }; }
    if (this.gioco === 'contagio') {
      const sani = F.filter((f) => f.team === 0); if (sani.length > 1 && this.sim.time < CONTAGIO_T) return null;
      this.vincitori = new Set(sani.map((f) => f.slot)); return { slot: sani.sort((a, b) => b.hp - a.hp)[0]?.slot ?? null, team: null };
    }
    if (this.gioco === 'caccia') { // l'eroe vince se li stende tutti o se resiste fino in fondo
      const E = F.filter((f) => f.team === 1), e = E.find((f) => f.alive) || E[0], altri = F.filter((f) => f.team === 0), vivi = altri.filter((f) => f.alive), cade = !e?.alive; if (!cade && vivi.length && this.sim.time < CACCIA_T) return null;
      this.vincitori = new Set((cade ? altri : E).map((f) => f.slot)); return { slot: cade ? (vivi.find((f) => f.slot === e?.lastHit) || vivi[0] || altri[0])?.slot ?? null : e.slot, team: null };
    }
    if (this.gioco === 'corsa') {
      if (F.length < 2) return { slot: F[0]?.slot ?? null, team: F[0]?.team ?? null };
      const first = this.sim.arrivi.length ? F.find((f) => f.slot === this.sim.arrivi[0]) : this.sim.time > CORSA_T ? F.reduce((a, b) => (this.sim.strada(b) > this.sim.strada(a) ? b : a)) : null; return first ? { slot: first.slot, team: first.team } : null;
    }
    if (this.gioco === 'cattedra') {
      if (new Set(F.map((f) => f.team ?? 's' + f.slot)).size <= 1) return { slot: F[0]?.slot ?? null, team: F[0]?.team ?? null };
      const w = this.players.filter((p) => p.wins >= this.goal).sort((x, y) => this.kingTime(y) - this.kingTime(x))[0];
      return w ? { slot: w.slot, team: w.team } : null;
    }
    return new Set(a.map((f) => f.team ?? 's' + f.slot)).size <= 1 ? { slot: a[0]?.slot ?? null, team: a[0]?.team ?? null } : null;
  }
  /** Secondi sulla cattedra: in squadra si sommano. */
  kingTime(p) { return this.sim.fighters.filter((f) => f.slot === p.slot || (this.coop ? f.team === 0 : p.team !== null && f.team === p.team)).reduce((n, f) => n + f.king, 0); }

  toLobby() {
    this.ballot = null; this.extra.clear(); this.boss = this.boss2 = null; this.umano = null; this.bossWon = null; this.guida = false;
    this.view = this.replay = null; this.rec = null;
    this.sim = new Sim(LOBBY, { rng: this.rng, lobby: true, crazy: this.crazy });
    for (const p of [...this.players]) if (!p.connected) this.players = this.players.filter((q) => q !== p);
    for (const p of this.players) { this.sim.addFighter(p.slot, { mossa: p.mossa }).team = p.team; p.ready = p.type !== 'phone'; p.wins = 0; p.kos = 0; }
    this.setPhase('lobby', 0);
    if (!this.teamGame) this.setTeams(this.wantTeams, false);
    this.applyInputs();
    this.onPlayers();
  }

  setPhase(phase, t) { this.phase = phase; this.t = t; this.el = 0; this.slow = 1; if (phase === 'lobby' || phase === 'final') { this.paused = null; this.wait = 0; for (const p of this.players) p.urlo = null; } this.onPhase(phase); }

  // Avanza di un passo fisso di tempo reale.
  tick() {
    if (this.paused) return;
    if (this.wait > 0) { this.wait -= DT; return; }
    this.el += DT;
    if (this.phase === 'lobby' || this.phase === 'fight' || this.phase === 'end') {
      this.acc = (this.acc || 0) + this.slow;
      if (this.acc >= 1) { this.acc -= 1; this.simStep(); }
    } else if (this.phase === 'final') this.simStep();
    if (this.phase === 'count') {
      const before = Math.ceil(this.t / 0.8);
      this.t -= DT;
      const now = Math.ceil(this.t / 0.8);
      if (now !== before && now > 0) this.onEvent({ type: 'tick', n: now });
      if (this.t <= 0) { this.setPhase('fight', 0); this.applyInputs(); this.onEvent({ type: 'go' }); }
    } else if (this.phase === 'fight') {
      this.stepBallot();
      this.stepSfida();
      if (this.kingGame) for (const p of this.players) p.wins = Math.floor(this.kingTime(p));
      if (this.bagGame || this.aCasa) for (const p of this.players) p.wins = this.sim.score[this.coop ? 0 : p.team];
      const o = this.over();
      if (o) {
        this.winner = o.slot; this.winTeam = o.team;
        if (this.coop) { this.bossWon = o.boss; this.champion = o.slot; this.votoMese = o.boss ? Math.min(this.aiuto ? AIUTO_VOTO : 10, votoAnno(this.sim.lives, this.lives0)) : 0; if (this.gioco === 'giorno') this.punti = punteggio(this.sfida, o.boss, this.sim.time, this.sim.lives); }
        else if (this.aCasa) this.champion = o.slot;
        else if (this.gioco === 'cattedra') { this.champion = o.slot; for (const p of this.players) if (p.team === null || p.team !== o.team) p.wins = Math.min(p.wins, this.goal - (p.slot === o.slot ? 0 : 1)); }
        else for (const p of this.players) if (this.isWinner(p.slot)) { p.wins = Math.min(this.goal, p.wins + (this.prede.some((q) => q.slot === p.slot) ? 2 : 1)); // da solo contro tutti vale doppio
          if (p.wins >= this.goal) this.champion ??= p.slot; }
        this.ballot = null;
        this.setPhase('end', this.replays && this.rec.ko ? 2 : 2.5);
        this.slow = 0.28;
        this.onPlayers();
      }
    } else if (this.phase === 'end') {
      this.t -= DT;
      if (this.el > 0.9) this.slow = 1;
      if (this.t <= 0) {
        const bello = this.keepBest(); // tra un round e l'altro si rivedono solo i colpi che meritano
        if (this.replays && this.rec.ko && this.rec.frames.length > 20 && (bello >= BELLO || this.coop || this.champion !== null)) {
          this.replay = new Replay(this.rec); this.view = this.replay.view;
          this.setPhase('replay', 0);
        } else this.closeRound();
      }
    } else if (this.phase === 'replay') {
      const more = this.replay.step((e) => { this.view = this.replay.view; this.onEvent({ ...e, replay: true }); });
      this.view = this.replay.view;
      if (!more) this.closeRound();
    }
  }

  /** Tiene da parte il KO più bello della partita, per il video. */
  keepBest() {
    const k = this.rec?.ko; if (!k || this.rec.frames.length < 30) return 0; const by = k.by !== null ? this.get(k.by) : null, v = this.get(k.slot), human = (p) => p && p.type !== 'bot' && p.type !== 'nemico';
    const ev = this.rec.frames.flatMap((f) => f.events), has = (t) => ev.some((e) => e.type === t && e.slot === k.by);
    const score = 10 + (has('fury') ? 60 : 0) + (k.cause === 'vuoto' && by ? 25 : 0) + (k.cause === 'presa' ? 40 : 0) + (ev.some((e) => e.type === 'explode') ? 20 : 0) + (has('mossa') ? 20 : 0) + Math.min(30, ev.filter((e) => e.type === 'hit' && e.by === k.by).length * 6) + (human(by) ? 25 : 0) + (human(v) ? 8 : 0) + (by ? 0 : -15) + (this.coop || this.champion !== null ? 12 : 0);
    const clip = { score, rec: this.rec, a: by?.chi || by?.name || '', b: v?.chi || v?.name || '', by, coop: this.coop, people: new Map([...this.players, ...this.extra.values()].map((p) => [p.slot, { ...p }])) };
    this.highlights=[clip,...this.highlights].sort((a,b)=>b.score-a.score).slice(0,3);
    this.best=this.highlights[0]; return score;
  }

  /** Riprende una partita interrotta: rimette i punti a chi c'era. */
  riprendi(s) { return this.start(s); }

  skipReplay() { if (this.phase === 'replay' && !this.paused) this.closeRound(); }

  closeRound() {
    this.view = this.replay = null;
    for (const f of this.sim.fighters) { const p = this.get(f.slot); if (p) { p.fury = f.fury; p.furyT = f.furyT; p.eroe = f.eroe && f.alive && !f.capo ? { id: f.eroe, t: f.eroeT } : null; } } // Furia e supereroi passano al round dopo
    if (this.sim.gemma && this.scorta) this.scorta.t = 3;
    if (!this.players.length) return this.toLobby();
    if (this.umano !== null && this.prof) { const p = this.get(this.umano); if (p) { p.st = this.prof.st; p.kos = this.prof.kos; } }
    if (this.coop || (this.champion !== null && this.get(this.champion))) {
      this.grades = pagella(this.players.map((p) => ({ slot: p.slot, wins: this.coop ? +!!this.bossWon : p.wins, kos: p.kos, st: p.st, champ: this.isChamp(p) })), this.coop ? 1 : this.goal); this.premi = premi(this.players);
      this.setPhase('final', 0);
    } else this.nextRound();
  }

  simStep() {
    for (const p of this.players) {
      if (p.bot && this.phase === 'fight') { const i = p.bot.think(this.sim, DT, Math.max(.1,Math.min(1,this.rules.skill+(this.festa?.delta||0)))); this.sim.setInput(p.slot, i.x, i.y, i.held, true); if (i.dash) this.sim.fighters.find((f) => f.slot === p.slot).wantDash = i.dash; }
      if (!p.connected || (p.bot && this.phase !== 'fight')) this.sim.setInput(p.slot, 0, 0, 0);
    }
    if (this.phase === 'fight') for (const b of [this.boss, this.boss2]) { if (b?.human && !this.get(this.umano)?.connected) b.human.x = 0; b?.think(this.sim, DT); }
    for (const q of this.extra.values()) if (q.bot) { const i = this.phase === 'fight' ? q.bot.think(this.sim, DT, this.rules.skill * 0.8) : { x: 0, y: 0, held: 0 }; this.sim.setInput(q.slot, i.x, i.y, i.held, true); if (i.dash) this.sim.fighters.find((f) => f.slot === q.slot).wantDash = i.dash; }
    this.sim.step();
    if(this.phase==='fight')this.ambiente?.step(this.sim,DT);
    const events = this.sim.drain();
    if (this.festa && this.phase === 'fight') {
      this.festa.step(this.sim,events,DT);
      events.push(...this.sim.drain());
    }
    if (this.phase === 'fight' && events.some((e) => e.type === 'convoca')) for (let i = 0; i < 1 + Math.floor(this.players.length / 3); i++) this.spawnFoe(35);
    if (this.phase === 'fight' || this.phase === 'end') {
      const over = this.phase === 'fight' && !!this.over();
      this.rec.push(events, over ? [...events].reverse().find((e) => e.type === 'ko') : null);
    }
    for (const e of events) {
      if (this.phase === 'fight') {
        if (e.type === 'ko' && e.by !== null) { const k = this.get(e.by); if (k) { k.kos++; const v = this.get(e.slot)?.name; if (v) k.st.v[v] = (k.st.v[v] || 0) + 1; } if (k?.bot && this.rng() < 0.4) this.sim.emote(k.slot, ['balla', 'ridi', 'saluta', 'dormi'][Math.floor(this.rng() * 4)]); }
        record(e, (s) => this.get(s)?.st ?? null);
      }
      if (this.phase === 'lobby') this.learn(e);
      this.onEvent(e);
    }
    if (this.phase === 'lobby') for (const f of this.sim.fighters) { if (Math.abs(f.vx) > 300 && f.stun <= 0) this.learnt(f.slot, 'muovi'); if (f.blocking && f.blockT > 0.2) this.learnt(f.slot, 'para'); }
  }

  // Le mosse provate in classe: il telefono suggerisce la prossima.
  learn(e) {
    if (e.type === 'jump' && e.dbl) this.learnt(e.slot, 'salto');
    if (e.type === 'swing') this.learnt(e.slot, e.heavy ? 'carica' : 'colpo');
    if (e.type === 'dash') this.learnt(e.slot, 'schivata');
    if (e.type === 'throw') this.learnt(e.slot, 'lancio');
    if (e.type === 'mossa') this.learnt(e.slot, 'mossa');
  }
  learnt(slot, id) { this.get(slot)?.learned.add(id); }
  lesson(p) { const i = LESSONS.findIndex((l) => !p.learned.has(l.id)); return i < 0 ? LESSONS.length : i; }
}
