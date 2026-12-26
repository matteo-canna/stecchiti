// Musica sintetizzata: una marcetta da ricreazione in levare. Accelera quando sale l'inchiostro.
const N = (m) => 440 * 2 ** ((m - 69) / 12);
// Accordi (nota di basso, terza minore o maggiore) per battuta; la melodia è in sedicesimi.
const SONG = [
  { root: 45, min: 1 }, { root: 41 }, { root: 48 }, { root: 43 },
  { root: 45, min: 1 }, { root: 38, min: 1 }, { root: 40 }, { root: 40 },
];
// Altri giri per i giochi speciali: stessa orchestra, accordi, tempo e colpi diversi.
const LOOPS = {
  mate: { roots: [[40, 1], [40, 1], [41], [40, 1], [40, 1], [43], [41], [39]], lead: [[0, 64], [4, 65], [8, 64], [12, 62]], bass: [0, 4, 8, 12], up: 0 },
  ginna: { roots: [[43], [43], [48], [50], [43], [43], [48], [50]], lead: [[0, 67], [2, 67], [4, 71], [6, 74], [8, 79], [12, 74]], bass: [0, 2, 4, 6, 8, 10, 12, 14], up: 1 },
  scienze: { roots: [[42, 1], [46], [42, 1], [47, 1], [42, 1], [46], [49, 1], [41]], lead: [[0, 78], [3, 81], [6, 85], [9, 81], [12, 77]], bass: [0, 7, 10], up: 0 },
  preside: { roots: [[38, 1], [38, 1], [46], [45], [38, 1], [36], [46], [45]], lead: [[0, 74], [3, 74], [4, 74], [8, 77], [11, 76], [12, 73]], bass: [0, 3, 4, 8, 11, 12], up: 0 },
  zaino: { roots: [[45, 1], [45, 1], [43], [43], [41], [41], [40], [40]], lead: [[0, 69], [2, 71], [4, 72], [6, 71], [8, 69], [10, 67], [12, 69]], bass: [0, 4, 6, 8, 12, 14], up: 1 },
  duello: { roots: [[40, 1], [40, 1], [48], [47], [40, 1], [40, 1], [45, 1], [47]], lead: [[0, 76], [2, 76], [5, 79], [8, 83], [11, 81], [14, 78]], bass: [0, 2, 4, 6, 8, 10, 12, 14], up: 1 },
  supplente: { roots: [[41, 1], [44], [41, 1], [39], [41, 1], [44], [46, 1], [40]], lead: [[0, 65], [6, 68], [8, 72], [10, 71], [14, 68]], bass: [0, 6, 8, 14], up: 0 },
  cattedra: { roots: [[48], [43], [45, 1], [41], [48], [43], [41], [43]], lead: [[0, 72], [3, 72], [4, 76], [8, 79], [12, 84]], bass: [0, 8, 10], up: 1 },
};
export const TEMI = Object.keys(LOOPS);
const LEAD = [
  [0, 69], [3, 72], [6, 76], [10, 74], [12, 72], null, [0, 69], [3, 72], [6, 77], [10, 76], [12, 72], null,
  [0, 67], [3, 72], [6, 79], [10, 76], [12, 74], null, [0, 71], [4, 74], [6, 79], [8, 77], [10, 76], [12, 74], null,
  [0, 72], [2, 72], [4, 76], [8, 81], [12, 79], null, [0, 77], [3, 76], [6, 74], [10, 69], [12, 74], null,
  [0, 76], [3, 74], [6, 71], [10, 68], [12, 71], null, [0, 76], [4, 80], [8, 83], [12, 80], null,
];
const BARS = []; { let b = []; for (const n of LEAD) { if (n) b.push(n); else { BARS.push(new Map(b)); b = []; } } }
export const MOODS = {
  classe: { bpm: 104, drums: 1, lead: 0, vol: 0.55 }, lotta: { bpm: 138, drums: 2, lead: 1, vol: 0.7 },
  allarme: { bpm: 176, drums: 3, lead: 1, vol: 0.8 }, finale: { bpm: 122, drums: 2, lead: 1, vol: 0.7 },
  mate: { bpm: 118, drums: 2, lead: 1, vol: 0.75, loop: 'mate' }, ginna: { bpm: 152, drums: 3, lead: 1, vol: 0.72, loop: 'ginna' }, scienze: { bpm: 126, drums: 2, lead: 1, vol: 0.7, loop: 'scienze' },
  duello: { bpm: 172, drums: 3, lead: 1, vol: 0.8, loop: 'duello' }, supplente: { bpm: 124, drums: 2, lead: 1, vol: 0.75, loop: 'supplente' },
  preside: { bpm: 132, drums: 3, lead: 1, vol: 0.8, loop: 'preside' }, zaino: { bpm: 148, drums: 2, lead: 1, vol: 0.7, loop: 'zaino' }, cattedra: { bpm: 128, drums: 2, lead: 1, vol: 0.7, loop: 'cattedra' },
};

export class Music {
  constructor(sfx) { this.sfx = sfx; this.on = true; this.mood = 'classe'; this.step = 0; this.next = 0; this.soft = false; this.level = 1; }
  /** Volume della musica, da 0 a 1 (0,7 è quello di partenza). */
  setLevel(v) { this.level = (v / 0.7) ** 1.6; }
  wire() { const c = this.sfx.ctx; this.out = c.createGain(); this.out.gain.value = 0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000; this.out.connect(this.lp).connect(this.sfx.vol); }
  start() {
    const c = this.sfx.ctx; if (!c || this.out) return;
    this.wire();
    this.next = c.currentTime + 0.1; this.timer = setInterval(() => this.run(), 60);
  }
  /** soft: pausa o replay, la musica si ovatta. */
  set(mood, soft = false) { if (mood !== this.mood && MOODS[mood]) { this.mood = mood; if (mood !== 'allarme') this.step = 0; } this.soft = soft; }
  run() {
    const c = this.sfx.ctx, M = MOODS[this.mood], t = c.currentTime;
    this.out.gain.setTargetAtTime(this.on ? M.vol * (this.soft ? 0.5 : 1) * 0.42 * this.level : 0, t, 0.12);
    this.lp.frequency.setTargetAtTime(this.soft ? 480 : 9000, t, 0.1);
    if (this.next < t - 0.2) this.next = t + 0.05; // scheda rimasta in secondo piano
    if (!this.on || c.state !== 'running') { this.next = t + 0.05; return; }
    while (this.next < t + 0.18) { this.tick(this.next, M); this.next += 15 / M.bpm + (this.step % 2 ? -0.1 : 0.1) * (15 / M.bpm); this.step = (this.step + 1) % (SONG.length * 16); }
  }
  tick(t, M) {
    if (M.loop) return this.loop(t, M, LOOPS[M.loop]);
    const bar = Math.floor(this.step / 16), s = this.step % 16, ch = SONG[bar], third = ch.min ? 3 : 4;
    if (s === 0 || s === 6 || s === 8) this.note('triangle', N(ch.root + (s === 8 ? 7 : 0)), t, 0.2, 0.5);
    if (s === 14) this.note('triangle', N(ch.root + 12), t, 0.1, 0.35);
    if (s % 4 === 2) for (const i of [12, 12 + third, 19]) this.note('square', N(ch.root + i + 12), t, 0.06, 0.055);
    if (M.lead) { const n = BARS[bar].get(s); if (n) { this.note('square', N(n), t, 0.16, 0.12); this.note('triangle', N(n + 12), t, 0.1, 0.08); } }
    if (s % 8 === 0 || (M.drums > 2 && s % 4 === 0)) this.kick(t);
    if (M.drums > 1 && s % 8 === 4) this.hit(t, 0.12, 1800, 0.28);
    if (s % (M.drums > 1 ? 2 : 4) === 0) this.hit(t, 0.03, 7000, s % 4 ? 0.07 : 0.11);
  }
  loop(t, M, L) {
    const bar = Math.floor(this.step / 16), s = this.step % 16, [root, min] = L.roots[bar], third = min ? 3 : 4;
    if (L.bass.includes(s)) this.note('sawtooth', N(root - 12 + (s === L.bass[L.bass.length - 1] ? 7 : 0)), t, 0.16, 0.2);
    if (s % 4 === 2 || (L.up && s % 8 === 7)) for (const i of [12, 12 + third, 19]) this.note('square', N(root + i + 12), t, 0.06, 0.05);
    const n = L.lead.find(([q]) => q === s); if (n) { const m = n[1] + (bar % 4 === 2 ? 3 : bar % 4 === 3 ? -2 : 0); this.note('square', N(m), t, 0.17, 0.11); if (bar > 3) this.note('triangle', N(m + 12), t, 0.12, 0.09); }
    if (s % 8 === 0 || (M.drums > 2 && s % 4 === 0)) this.kick(t);
    if (s % 8 === 4) this.hit(t, 0.12, 1800, 0.28);
    if (s % 2 === 0) this.hit(t, 0.03, 7000, s % 4 ? 0.07 : 0.11);
  }
  note(type, f, t, d, g) {
    const c = this.sfx.ctx, o = c.createOscillator(), a = c.createGain();
    o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(a).connect(this.out); o.start(t); o.stop(t + d + 0.02);
  }
  kick(t) {
    const c = this.sfx.ctx, o = c.createOscillator(), a = c.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); a.gain.setValueAtTime(0.7, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(a).connect(this.out); o.start(t); o.stop(t + 0.18);
  }
  hit(t, d, f, g) {
    const c = this.sfx.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain();
    s.buffer = this.sfx.noiseBuf; b.type = 'highpass'; b.frequency.value = f; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(b).connect(a).connect(this.out); s.start(t, Math.random() * 0.5, d + 0.02);
  }
}
