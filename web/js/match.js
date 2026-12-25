// Regia della partita: posti, fasi (lobby, conto alla rovescia, lotta, fine round, finale), punteggio.
import { MODES, LOBBY, KING, AULA, enlarge } from './arenas.js';
import { Boss, PROF, BOSS_SLOT, BOSS_K, bossHp } from './boss.js';
import { Sim, DT, WEAPON_KINDS, MUTATORS } from './sim.js';
import { Bot } from './bot.js';
import { INKS, HATS, BOTS, LESSONS } from './looks.js';
import { Recorder, Replay } from './replay.js';
import { newStats, record, pagella } from './pagella.js';

export const MAX_PLAYERS = 8;
// Che cosa si gioca.
export const GIOCHI = {
  botte: { name: 'Botte', note: 'Vince il round chi resta in piedi' },
  cattedra: { name: 'Re della cattedra', note: 'Conta il tempo passato da soli sopra la cattedra' },
  prof: { name: 'Il Professore', note: 'Tutti insieme contro un omino gigante' },
};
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
    this.gioco = 'botte'; this.max = MAX_PLAYERS; this.prof = null; this.bossWon = null;
    this.tour = 0; // partite del torneo (0: nessun torneo)
    this.mut = 0; this.picked = []; this.mutBag = []; // mutatori: 0 no, 1 a sorpresa, 2 scelti
    this.crowd = new Set(); this.ballot = null; this.ballotT = 0; this.ballotN = 0; // pubblico e votazioni
    this.paused = null; this.wait = 0; this.view = null; this.replay = null; this.grades = null;
    this.round = 0;
    this.bag = [];
    this.toLobby();
  }

  get coop() { return this.gioco === 'prof'; }
  get goal() { return this.gioco === 'cattedra' ? KING_GOAL[this.target] : this.target; }
  get rules() {
    const M = MODES[this.mode] || MODES.normale, k = MODES[this.mode] ? this.mode : 'normale';
    if (this.gioco === 'cattedra') return { ...M, arenas: KING[k], suddenAt: 1e9 };
    if (this.gioco === 'prof') return { ...M, arenas: [AULA], suddenAt: 1e9 };
    return this.arenaRules;
  }
  get arenaRules() { return this.mode === 'mie' && this.custom.length ? { ...MODES.normale, arenas: this.custom } : MODES[this.mode] || MODES.normale; }

  // --- squadre
  setTeams(on) {
    if (this.phase !== 'lobby') return;
    this.teams = !!on;
    this.players.forEach((p, i) => { p.team = on ? i % 2 : null; });
    this.syncTeams();
  }
  swapTeam(slot) { const p = this.get(slot); if (p && this.teams && this.phase === 'lobby') { p.team = 1 - p.team; this.syncTeams(); } }
  syncTeams() { for (const p of this.players) { const f = this.sim.fighters.find((g) => g.slot === p.slot); if (f) f.team = p.team; } this.onPlayers(); }
  smallTeam() { const n = [0, 1].map((t) => this.players.filter((p) => p.team === t).length); return n[1] < n[0] ? 1 : 0; }
  canStart() { const on = this.active(); if (this.coop) return on.length >= 1; return on.length >= 2 && (!this.teams || (on.some((p) => p.team === 0) && on.some((p) => p.team === 1))); }
  isWinner(slot) { if (this.coop) return slot === BOSS_SLOT ? this.bossWon === false : this.bossWon === true; const p = this.get(slot); return this.winner !== null && this.winner !== undefined && !!p && (p.slot === this.winner || (this.teams && p.team === this.winTeam)); }
  isChamp(p) { if (this.coop) return this.bossWon === true; return this.champion !== null && this.champion !== undefined && (p.slot === this.champion || (this.teams && p.team === this.winTeam)); }

  // --- pausa
  pause(name) { if (this.paused || !['count', 'fight', 'end', 'replay'].includes(this.phase)) return; this.paused = { name }; this.onPlayers(); }
  resume() { if (!this.paused) return; this.paused = null; this.wait = 1; this.applyInputs(); this.onPlayers(); }

  get(slot) { return slot === BOSS_SLOT ? this.prof : this.players.find((p) => p.slot === slot); }
  freeSlot() { for (let i = 0; i < this.max; i++) if (!this.get(i)) return i; return -1; }

  freeInk(want, exceptSlot = -1) {
    const used = new Set(this.players.filter((p) => p.slot !== exceptSlot).map((p) => p.ink));
    if (Number.isInteger(want) && want >= 0 && want < INKS.length && !used.has(want)) return want;
    return INKS.findIndex((_, i) => !used.has(i));
  }

  // Un telefono ha sempre la precedenza su un bot.
  add({ type, name, ink, hat, art = null, pid = null, char }) {
    let slot = this.freeSlot();
    if (slot < 0 && type !== 'bot') {
      const bot = this.players.find((p) => p.type === 'bot');
      if (bot) { this.remove(bot.slot); slot = this.freeSlot(); }
    }
    if (slot < 0) return null;
    const p = {
      slot, type, pid, name, ink: this.freeInk(ink), hat: hat || 0, art, wins: 0, kos: 0, fury: 0, st: newStats(), learned: new Set(),
      team: this.teams ? this.smallTeam() : null,
      ready: type !== 'phone', connected: true, bot: type === 'bot' ? new Bot(slot, this.rng, char) : null,
    };
    if (this.teams) p.wins = this.players.find((q) => q.team === p.team)?.wins ?? 0;
    this.players.push(p);
    this.players.sort((a, b) => a.slot - b.slot);
    if (this.phase === 'lobby') { this.sim.addFighter(slot).team = p.team; this.onEvent({ type: 'spawn', slot, x: LOBBY.spawns[slot][0], y: LOBBY.spawns[slot][1] }); }
    this.onPlayers();
    return p;
  }

  addBot() {
    const used = new Set(this.players.map((p) => p.name));
    const b = BOTS.find((q) => !used.has(q.name)) || { name: 'Bot', char: 'para' };
    return this.add({ type: 'bot', name: b.name, char: b.char, ink: Math.floor(this.rng() * INKS.length), hat: 1 + Math.floor(this.rng() * (HATS.length - 1)) });
  }

  remove(slot) {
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

  start() {
    if (!this.canStart()) return false;
    for (const p of this.players) { p.wins = 0; p.kos = 0; p.fury = 0; p.st = newStats(); }
    this.grades = null; this.mutBag = []; this.bossWon = null; this.prof = null;
    this.id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    this.round = 0; this.bag = []; this.last = null; this.champion = null;
    if (this.first !== undefined && this.rules.arenas[this.first]) { this.bag = [this.first]; } // arena appena disegnata
    this.first = undefined;
    this.nextRound();
    return true;
  }

  nextRound() {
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
    this.winTeam = null; this.view = this.replay = null;
    const n = this.players.length, A = R.arenas[this.last] || R.arenas[0], king = this.gioco === 'cattedra', D = PROF[this.mode] || PROF.normale;
    this.sim = new Sim(n > 4 ? enlarge(A, n > 6 ? 1.35 : 1.22) : A, {
      ...(king && { king, respawn: 2.2 }), ...(this.coop && { respawn: 3, lives: n + D.lives }), rng: this.rng, suddenAt: R.suddenAt, crazy: this.crazy, mut: this.roundMuts() });
    this.ballot = null; this.ballotT = BALLOT.first;
    this.rec = new Recorder(this.sim);
    for (const p of this.players) { const f = this.sim.addFighter(p.slot); f.team = this.coop ? 0 : p.team; f.fury = p.fury; }
    if (this.coop) {
      this.prof = { slot: BOSS_SLOT, name: 'Il Professore', type: 'boss', color: { ink: '#3a3f52', chalk: '#ffe6a8' }, hat: 99, art: null, team: null, connected: true, wins: 0, kos: 0, fury: 0, st: newStats() };
      const b = this.sim.addFighter(BOSS_SLOT, { K: BOSS_K, hp: bossHp(n, D), boss: true }); b.team = 1; b.weapon = { kind: 'righello', ammo: 1e9 };
      this.boss = new Boss(this.rng, D);
    }
    for (let i = 0; i < 12; i++) this.sim.step(); // appoggia tutti a terra
    this.sim.drain();
    this.setPhase('count', 2.6);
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
    const any = (a) => a[Math.floor(this.rng() * a.length)], bare = this.sim.mut.has('pugni');
    const o = bare ? ['caffe', 'merenda', 'matite'] : [any(WEAPON_KINDS), any(this.crazy ? ['gomma', 'colla', 'caffe', 'calamita'] : ['caffe']), any(['merenda', 'matite'])];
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
    const b = this.ballot;
    if (!b) { if ((this.ballotT -= DT) <= 0 && this.voters() > 0) this.openBallot(); return; }
    b.t -= DT;
    if (b.t > 0 && !(b.votes.size >= this.voters() && b.t < BALLOT.open - 1)) return;
    const n = this.tally(), top = Math.max(...n), win = n.flatMap((v, i) => (v === top ? [i] : []));
    this.ballot = null; this.ballotT = BALLOT.gap;
    if (top > 0) this.sim.gift(b.o[win[Math.floor(this.rng() * win.length)]]);
  }

  /** Finito? null se si continua, altrimenti { slot, team } di chi ha vinto (slot null: nessuno). */
  over() {
    const F = this.sim.fighters, a = this.sim.alive();
    if (this.coop) {
      if (!F.some((f) => f.boss && f.alive)) return { slot: this.players[0]?.slot ?? null, team: 0, boss: true };
      return F.some((f) => !f.boss && (f.alive || f.back)) ? null : { slot: BOSS_SLOT, team: 1, boss: false };
    }
    if (this.gioco === 'cattedra') {
      if (new Set(F.map((f) => f.team ?? 's' + f.slot)).size <= 1) return { slot: F[0]?.slot ?? null, team: F[0]?.team ?? null };
      const w = this.players.filter((p) => p.wins >= this.goal).sort((x, y) => this.kingTime(y) - this.kingTime(x))[0];
      return w ? { slot: w.slot, team: w.team } : null;
    }
    return new Set(a.map((f) => f.team ?? 's' + f.slot)).size <= 1 ? { slot: a[0]?.slot ?? null, team: a[0]?.team ?? null } : null;
  }
  /** Secondi sulla cattedra: in squadra si sommano. */
  kingTime(p) { return this.sim.fighters.filter((f) => f.slot === p.slot || (p.team !== null && f.team === p.team)).reduce((n, f) => n + f.king, 0); }

  toLobby() {
    this.ballot = null; this.prof = null; this.bossWon = null;
    this.view = this.replay = null; this.rec = null;
    this.sim = new Sim(LOBBY, { rng: this.rng, lobby: true, crazy: this.crazy });
    for (const p of [...this.players]) if (!p.connected) this.players = this.players.filter((q) => q !== p);
    for (const p of this.players) { this.sim.addFighter(p.slot).team = p.team; p.ready = p.type !== 'phone'; p.wins = 0; p.kos = 0; }
    this.setPhase('lobby', 0);
    this.applyInputs();
    this.onPlayers();
  }

  setPhase(phase, t) { this.phase = phase; this.t = t; this.el = 0; this.slow = 1; if (phase === 'lobby' || phase === 'final') { this.paused = null; this.wait = 0; } this.onPhase(phase); }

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
      if (this.gioco === 'cattedra') for (const p of this.players) p.wins = Math.floor(this.kingTime(p));
      const o = this.over();
      if (o) {
        this.winner = o.slot; this.winTeam = o.team;
        if (this.coop) { this.bossWon = o.boss; this.champion = o.slot; }
        else if (this.gioco === 'cattedra') { this.champion = o.slot; for (const p of this.players) if (p.team === null || p.team !== o.team) p.wins = Math.min(p.wins, this.goal - (p.slot === o.slot ? 0 : 1)); }
        else for (const p of this.players) if (this.isWinner(p.slot)) { p.wins++; if (p.wins >= this.target) this.champion ??= p.slot; }
        this.ballot = null;
        this.setPhase('end', this.replays && this.rec.ko ? 2.5 : 3.4);
        this.slow = 0.28;
        this.onPlayers();
      }
    } else if (this.phase === 'end') {
      this.t -= DT;
      if (this.el > 0.9) this.slow = 1;
      if (this.t <= 0) {
        if (this.replays && this.rec.ko && this.rec.frames.length > 20) {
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

  skipReplay() { if (this.phase === 'replay' && !this.paused) this.closeRound(); }

  closeRound() {
    this.view = this.replay = null;
    for (const f of this.sim.fighters) { const p = this.get(f.slot); if (p) p.fury = f.fury; } // la Furia passa al round dopo
    if (!this.players.length) return this.toLobby();
    if (this.champion !== null && this.get(this.champion)) {
      this.grades = pagella(this.players.map((p) => ({ slot: p.slot, wins: this.coop ? +!!this.bossWon : p.wins, kos: p.kos, st: p.st, champ: this.isChamp(p) })), this.coop ? 1 : this.goal);
      this.setPhase('final', 0);
    } else this.nextRound();
  }

  simStep() {
    for (const p of this.players) {
      if (p.bot && this.phase === 'fight') { const i = p.bot.think(this.sim, DT, this.rules.skill); this.sim.setInput(p.slot, i.x, i.y, i.held, true); if (i.dash) this.sim.fighters.find((f) => f.slot === p.slot).wantDash = i.dash; }
      if (!p.connected || (p.bot && this.phase !== 'fight')) this.sim.setInput(p.slot, 0, 0, 0);
    }
    if (this.coop && this.boss && this.phase === 'fight') this.boss.think(this.sim, DT);
    this.sim.step();
    const events = this.sim.drain();
    if (this.phase === 'fight' || this.phase === 'end') {
      const over = this.phase === 'fight' && !!this.over();
      this.rec.push(events, over ? [...events].reverse().find((e) => e.type === 'ko') : null);
    }
    for (const e of events) {
      if (this.phase === 'fight') {
        if (e.type === 'ko' && e.by !== null) { const k = this.get(e.by); if (k) k.kos++; if (k?.bot && this.rng() < 0.4) this.sim.emote(k.slot, ['balla', 'ridi', 'saluta', 'dormi'][Math.floor(this.rng() * 4)]); }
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
  }
  learnt(slot, id) { this.get(slot)?.learned.add(id); }
  lesson(p) { const i = LESSONS.findIndex((l) => !p.learned.has(l.id)); return i < 0 ? LESSONS.length : i; }
}
