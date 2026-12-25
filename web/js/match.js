// Regia della partita: posti, fasi (lobby, conto alla rovescia, lotta, fine round, finale), punteggio.
import { MODES, LOBBY } from './arenas.js';
import { Sim, DT } from './sim.js';
import { Bot } from './bot.js';
import { INKS, HATS, BOT_NAMES } from './looks.js';

export const MAX_PLAYERS = 4;

export class Match {
  constructor({ rng = Math.random, onEvent = () => {}, onPhase = () => {}, onPlayers = () => {} } = {}) {
    this.rng = rng;
    this.onEvent = onEvent; this.onPhase = onPhase; this.onPlayers = onPlayers;
    this.players = [];
    this.target = 5;
    this.mode = 'normale';
    this.round = 0;
    this.bag = [];
    this.toLobby();
  }

  get(slot) { return this.players.find((p) => p.slot === slot); }
  freeSlot() { for (let i = 0; i < MAX_PLAYERS; i++) if (!this.get(i)) return i; return -1; }

  freeInk(want, exceptSlot = -1) {
    const used = new Set(this.players.filter((p) => p.slot !== exceptSlot).map((p) => p.ink));
    if (Number.isInteger(want) && want >= 0 && want < INKS.length && !used.has(want)) return want;
    return INKS.findIndex((_, i) => !used.has(i));
  }

  // Un telefono ha sempre la precedenza su un bot.
  add({ type, name, ink, hat, pid = null }) {
    let slot = this.freeSlot();
    if (slot < 0 && type !== 'bot') {
      const bot = this.players.find((p) => p.type === 'bot');
      if (bot) { this.remove(bot.slot); slot = this.freeSlot(); }
    }
    if (slot < 0) return null;
    const p = {
      slot, type, pid, name, ink: this.freeInk(ink), hat: hat || 0, wins: 0, kos: 0,
      ready: type !== 'phone', connected: true, bot: type === 'bot' ? new Bot(slot, this.rng) : null,
    };
    this.players.push(p);
    this.players.sort((a, b) => a.slot - b.slot);
    if (this.phase === 'lobby') { this.sim.addFighter(slot); this.onEvent({ type: 'spawn', slot, x: LOBBY.spawns[slot][0], y: LOBBY.spawns[slot][1] }); }
    this.onPlayers();
    return p;
  }

  addBot() {
    const used = new Set(this.players.map((p) => p.name));
    return this.add({ type: 'bot', name: BOT_NAMES.find((n) => !used.has(n)) || 'Bot', ink: Math.floor(this.rng() * INKS.length), hat: 1 + Math.floor(this.rng() * (HATS.length - 1)) });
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
    if (on.length >= 2 && on.every((p) => p.ready) && on.some((p) => p.type === 'phone')) this.start();
  }

  start() {
    if (this.active().length < 2) return false;
    for (const p of this.players) { p.wins = 0; p.kos = 0; }
    this.round = 0; this.bag = []; this.last = null; this.champion = null;
    this.nextRound();
    return true;
  }

  nextRound() {
    // Chi si è scollegato e non è tornato lascia il posto.
    for (const p of [...this.players]) if (!p.connected) this.remove(p.slot);
    if (this.players.length < 2) return this.toLobby();
    if (!this.bag.length) {
      this.bag = MODES[this.mode].arenas.map((_, i) => i);
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
      if (this.bag[this.bag.length - 1] === this.last && this.bag.length > 1) this.bag.reverse();
    }
    this.last = this.bag.pop();
    this.round++;
    this.winner = null;
    this.sim = new Sim(MODES[this.mode].arenas[this.last], { rng: this.rng, suddenAt: MODES[this.mode].suddenAt });
    for (const p of this.players) this.sim.addFighter(p.slot);
    for (let i = 0; i < 12; i++) this.sim.step(); // appoggia tutti a terra
    this.sim.drain();
    this.setPhase('count', 2.6);
  }

  toLobby() {
    this.sim = new Sim(LOBBY, { rng: this.rng, lobby: true });
    for (const p of [...this.players]) if (!p.connected) this.players = this.players.filter((q) => q !== p);
    for (const p of this.players) { this.sim.addFighter(p.slot); p.ready = p.type !== 'phone'; p.wins = 0; p.kos = 0; }
    this.setPhase('lobby', 0);
    this.applyInputs();
    this.onPlayers();
  }

  setPhase(phase, t) { this.phase = phase; this.t = t; this.slow = 1; this.onPhase(phase); }

  // Avanza di un passo fisso di tempo reale.
  tick() {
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
      const alive = this.sim.alive();
      if (alive.length <= 1) {
        this.winner = alive.length ? alive[0].slot : null;
        const p = this.winner !== null && this.get(this.winner);
        if (p) { p.wins++; if (p.wins >= this.target) this.champion = p.slot; }
        this.setPhase('end', 3.4);
        this.slow = 0.28;
        this.onPlayers();
      }
    } else if (this.phase === 'end') {
      this.t -= DT;
      if (this.t < 2.5) this.slow = 1;
      if (this.t <= 0) {
        if (this.champion !== null && this.get(this.champion)) this.setPhase('final', 0);
        else this.nextRound();
      }
    }
  }

  simStep() {
    for (const p of this.players) {
      if (p.bot && this.phase === 'fight') { const i = p.bot.think(this.sim, DT, MODES[this.mode].skill); this.sim.setInput(p.slot, i.x, i.y, i.held); }
      if (!p.connected || (p.bot && this.phase !== 'fight')) this.sim.setInput(p.slot, 0, 0, 0);
    }
    this.sim.step();
    for (const e of this.sim.drain()) {
      if (e.type === 'ko' && this.phase === 'fight' && e.by !== null) { const k = this.get(e.by); if (k) k.kos++; }
      this.onEvent(e);
    }
  }
}
