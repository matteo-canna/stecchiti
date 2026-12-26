// Registra gli ultimi istanti del round e li fa rivedere al rallentatore.
const BEFORE = 54, AFTER = 28;
export const REPLAY_SPEED = 0.38;

function snap(sim, events) {
  return {
    time: sim.time, mut: sim.mut, king: sim.king, lives: sim.lives, inkY: sim.inkY, events,
    fighters: sim.fighters.map((f) => ({ ...f, input: null, plat: null, ride: null, sp: f.sp && { ...f.sp }, weapon: f.weapon && { ...f.weapon }, atk: f.atk && { ...f.atk } })),
    allPlats: sim.allPlats.map((p) => ({ ...p })),
    shots: sim.shots.map((s) => ({ ...s })), pickups: sim.pickups.map((p) => ({ ...p })),
    spinners: sim.spinners.map((s) => ({ ...s })), rain: sim.rain.map((r) => ({ ...r })), glue: sim.glue.map((g) => ({ ...g })), mines: sim.mines.map((g) => ({ ...g })), wiper: sim.wiper && { ...sim.wiper }, mop: sim.mop && { ...sim.mop }, darkT: sim.darkT, wetT: sim.wetT, bags: sim.bags && sim.bags.map((b) => ({ ...b })), score: [...sim.score], palla: sim.palla && { ...sim.palla }, gemma: sim.gemma && { ...sim.gemma }, ripari: sim.ripari.map((r) => ({ ...r })), tesoro: sim.tesoro && { ...sim.tesoro },
  };
}

export class Recorder {
  constructor(sim) { this.sim = sim; this.frames = []; this.ko = null; this.left = 0; }
  // `last`: il KO che ha chiuso il round. Da lì registra ancora un attimo, poi si ferma.
  push(events, last) {
    if (this.ko && this.left-- <= 0) return;
    this.frames.push(snap(this.sim, events));
    if (!this.ko && this.frames.length > BEFORE) this.frames.shift();
    if (last && !this.ko) { this.ko = last; this.left = AFTER; }
  }
}

export class Replay {
  constructor(rec) {
    this.frames = rec.frames; this.sim = rec.sim; this.t = 0; this.i = -1; this.frac = 0;
    this.focus = { x: Math.max(0, Math.min(rec.sim.W, rec.ko.x)), y: Math.max(150, Math.min(rec.sim.H - 80, rec.ko.y - 40)) };
    this.view = this.at(0);
  }
  at(i) { const f = this.frames[i], s = this.sim; return { ...f, arena: s.arena, meta: s.meta, W: s.W, H: s.H, desk: s.desk, porte: s.porte, lobby: false, suddenAt: s.suddenAt, plats: f.allPlats.filter((p) => !p.gone), solidAt: (x, y) => s.solidAt(x, y) }; }
  // Avanza; `emit` riceve gli eventi dei fotogrammi appena passati. Ritorna false alla fine.
  step(emit) {
    const n = Math.floor(this.t);
    while (this.i < n && this.i < this.frames.length - 1) { this.view = this.at(++this.i); for (const e of this.frames[this.i].events) emit(e); }
    this.frac = this.t - n;
    this.t += REPLAY_SPEED;
    return this.t < this.frames.length;
  }
}
