// Effetti sonori sintetizzati: nessun file audio da caricare.
import { suona } from './voce.js';

// Correzione in decibel, perché ogni suono si senta quanto serve (misurati con test/suoni.cjs).
const DB = { 'fury colpito': -2, explode: -3, slam: -2, 'prof rabbia': -2, buu: -9, zap: -3, 'evento luce': -1, 'hit 40': 4, 'hit 7': 4, ko: 8, contagio: 2, scippo: 2, guardbreak: 5, 'emote dormi': 1, 'emote ridi': 5, king: 4, 'shoot pompa': 6, 'shoot pistola': 7, 'shoot palla': 7, 'shoot mitra': 4, 'shoot balestra': 8, 'shoot laser': 8, 'shoot bazooka': 13, 'shoot bombe': 7, 'shoot mine': 1, 'shoot motosega': 12, 'shoot lanciafiamme': 22, 'shoot boomerang': 21, 'tifo 0': 4, 'tifo 1': 6, blob: 4, pickup: 4, acido: 6, crumble: 8, warn: 5, splash: 10, flip: 8, trasloco: 12, spawn: 6, tornato: 9, preso: 12, empty: 9, mossa: 11, tick: 12, go: 4, jump: 4, 'jump true': 5, piano: 12, charged: 10, block: 16, dash: 15, throw: 19, 'swing spada': 19, swing: 19, crack: 22, thud: 20, spark: 20, land: 22 };
export class Sfx {
  constructor() { this.ctx = null; this.on = true; this.last = {}; this.level = 1; this.k = 1; }
  unlock() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      const c = new C(); this.wire(c, c.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  /** Collega tutto: gli effetti passano da `fx` (il loro volume), la musica entra direttamente in `vol`. */
  wire(c, dest) {
    this.ctx = c; this.out = c.createDynamicsCompressor(); this.fx = c.createGain(); this.fx.gain.value = this.level; this.vol = c.createGain(); this.vol.gain.value = 0.5; this.out.connect(this.fx).connect(this.vol).connect(dest);
    const n = c.sampleRate, b = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = b;
  }
  /** Volume degli effetti, da 0 a 1 (0,7 è quello di partenza). */
  setLevel(v) { this.level = (v / 0.7) ** 1.6; if (this.fx) this.fx.gain.value = this.level; }
  noise(dur, freq, q, gain, type = 'bandpass', to = freq) {
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
    g.gain.setValueAtTime(gain * this.k, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 0.5, dur + 0.02);
  }
  tone(type, a, b, dur, gain, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain * this.k, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.02);
  }
  /** Una copia che suona solo dentro a un file (il video del KO), senza farsi sentire. */
  clip(dest) { const s = Object.create(Object.getPrototypeOf(this)); Object.assign(s, { ctx: this.ctx, noiseBuf: this.noiseBuf, on: true, last: {}, out: this.ctx.createDynamicsCompressor(), vol: this.ctx.createGain() }); s.vol.gain.value = 0.6; s.out.connect(s.vol).connect(dest); return s; }
  /** Tutto quello che si sente, musica compresa, come traccia da mandare lontano. */
  stream() { this.unlock(); if (!this.ctx) return null; if (!this.far) { this.far = this.ctx.createMediaStreamDestination(); this.vol.connect(this.far); } return this.far.stream; }
  /** Urlo registrato da un giocatore. */
  voce(f32) { if (this.ctx?.state === 'running' && this.on) suona(this.ctx, this.out, f32); }
  play(e) {
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return;
    const now = performance.now();
    if (now - (this.last[e.type] || 0) < 28) return;
    this.last[e.type] = now;
    const sub = e.type === 'jump' ? e.dbl || '' : e.type === 'hit' ? (e.dmg >= 20 ? 40 : 7) : e.type === 'tifo' ? +!!e.v : e.weapon ? (e.type === 'swing' ? 'spada' : e.weapon) : e.res || e.id || e.k || ''; this.k = 10 ** ((DB[`${e.type} ${sub}`] ?? DB[e.type] ?? 0) / 20);
    switch (e.type) {
      case 'jump': this.tone('triangle', e.dbl ? 330 : 240, e.dbl ? 620 : 470, 0.12, 0.16); break;
      case 'land': this.noise(0.07, 240, 0.8, 0.25, 'lowpass', 90); break;
      case 'swing': this.noise(0.11, e.weapon ? 1400 : 900, 1.2, 0.16, 'bandpass', 2600); break;
      case 'hit': this.noise(0.1, 900 + e.dmg * 20, 0.7, 0.5, 'lowpass', 200); this.tone('sine', 170, 55, 0.14, 0.2 + Math.min(0.5, e.dmg / 50)); break;
      case 'block': this.tone('square', 420, 300, 0.06, 0.12); this.noise(0.05, 2500, 2, 0.2); break;
      case 'parry': this.tone('triangle', 1250, 1900, 0.22, 0.3); this.tone('sine', 1900, 2500, 0.3, 0.15, 0.03); break;
      case 'guardbreak': this.tone('sawtooth', 500, 90, 0.4, 0.2); break;
      case 'shoot':
        if (e.weapon === 'motosega') { this.tone('sawtooth', 95 + Math.random() * 40, 80, 0.1, 0.14); break; }
        if (e.weapon === 'lanciafiamme') { this.noise(0.12, 700, 0.6, 0.22, 'lowpass', 300); break; }
        if (e.weapon === 'laser') { this.tone('sawtooth', 1900, 260, 0.2, 0.16); break; }
        if (['sedia', 'cestino', 'basket'].includes(e.weapon)) { this.noise(0.18, 700, 0.9, 0.4, 'bandpass', 1600); break; }
        if (e.weapon === 'cecchino') { this.noise(0.5, 4200, 0.4, 0.8, 'lowpass', 160); this.tone('sawtooth', 420, 50, 0.3, 0.3); break; }
        if (e.weapon === 'elettro') { this.noise(0.2, 5200, 0.9, 0.5, 'highpass', 1400); this.tone('sawtooth', 1200, 180, 0.16, 0.16); break; }
        if (['stelle', 'carte'].includes(e.weapon)) { for (let i = 0; i < 3; i++) this.noise(0.06, 3000 + i * 500, 3, 0.25, 'bandpass', 5000); break; }
        if (e.weapon === 'gelo') { this.noise(0.1, 6000, 1, 0.16, 'highpass', 3000); break; }
        if (['ricerca', 'granate'].includes(e.weapon)) { this.noise(0.28, 600, 0.6, 0.5, 'lowpass', 1300); this.tone('sine', 180, 320, 0.2, 0.2); break; }
        if (e.weapon === 'solare') { this.tone('sine', 900, 1500, 0.12, 0.2); this.noise(0.08, 3000, 1, 0.2); break; }
        if (e.weapon === 'neropolpo') { this.noise(0.12, 2600, 1.8, 0.35, 'bandpass', 900); break; }
        if (e.weapon === 'balestra') { this.tone('triangle', 420, 110, 0.12, 0.3); this.noise(0.08, 2400, 1.5, 0.25); break; }
        if (e.weapon === 'boomerang') { for (let i = 0; i < 4; i++) this.noise(0.08, 900 + i * 200, 2, 0.2, 'bandpass', 1500); break; }
        if (e.weapon === 'mine') { this.tone('square', 700, 700, 0.05, 0.12); this.tone('square', 1000, 1000, 0.05, 0.12, 0.1); break; }
        if (e.weapon === 'bazooka') { this.noise(0.4, 500, 0.6, 0.5, 'lowpass', 1500); break; }
        if (e.weapon === 'bombe') { this.tone('sine', 300, 520, 0.12, 0.2); break; }
        this.noise(e.weapon === 'pompa' ? 0.24 : 0.1, 3200, 0.5, e.weapon === 'mitra' ? 0.32 : 0.55, 'lowpass', 300);
        this.tone('square', e.weapon === 'pompa' ? 150 : 230, 50, 0.09, 0.22); break;
      case 'explode': this.noise(0.7, 1400, 0.4, 1.1, 'lowpass', 60); this.tone('sine', 110, 28, 0.6, 0.9); break;
      case 'ko': this.tone('sawtooth', 620, 70, 0.5, 0.22); this.noise(0.3, 700, 0.6, 0.5, 'lowpass', 80); break;
      case 'pickup': this.tone('square', 520, 780, 0.07, 0.1); this.tone('square', 780, 1040, 0.08, 0.1, 0.07); break;
      case 'throw': this.noise(0.16, 700, 1.4, 0.25, 'bandpass', 2000); break;
      case 'empty': case 'break': this.tone('square', 210, 120, 0.12, 0.12); break;
      case 'splash': this.noise(0.35, 500, 0.8, 0.5, 'bandpass', 1500); break;
      case 'dash': this.noise(0.16, 900, 1.2, 0.3, 'bandpass', 3400); break;
      case 'charged': this.tone('square', 600, 1200, 0.1, 0.1); break;
      case 'furyfull': [330, 415, 494, 660].forEach((n, i) => this.tone('sawtooth', n, n * 1.02, 0.14, 0.13, i * 0.06)); break;
      case 'fury': if (e.res !== 'colpito') break; this.noise(0.9, 1800, 0.4, 1.1, 'lowpass', 50); this.tone('sine', 150, 24, 0.8, 1); this.tone('sawtooth', 880, 60, 0.5, 0.25); break;
      case 'item': this.tone('triangle', 660, 1320, 0.14, 0.2); this.tone('triangle', 990, 1980, 0.16, 0.16, 0.1); break;
      case 'emote':
        if (e.id === 'ridi') for (let i = 0; i < 6; i++) this.tone('sawtooth', 520 - i * 28, 380 - i * 24, 0.09, 0.1, i * 0.12);
        if (e.id === 'balla') [523, 659, 587, 784, 659, 880].forEach((n, i) => this.tone('square', n, n, 0.09, 0.09, i * 0.13));
        if (e.id === 'saluta') { this.tone('triangle', 880, 880, 0.14, 0.2); this.tone('triangle', 660, 660, 0.22, 0.2, 0.17); }
        if (e.id === 'dormi') { this.noise(0.7, 180, 3, 0.7, 'bandpass', 420); this.tone('sine', 700, 1500, 0.35, 0.07, 0.75); }
        break;
      case 'contagio': this.tone('sawtooth', 180, 90, 0.25, 0.2); this.noise(0.22, 1500, 0.8, 0.4, 'bandpass', 500); this.tone('sawtooth', 240, 70, 0.3, 0.16, 0.2); break;
      case 'piano': this.tone('triangle', 520 + (e.k || 1) * 110, 700 + (e.k || 1) * 130, 0.12, 0.16); break;
      case 'arrivo': for (let i = 0; i < (e.pos === 1 ? 7 : 2); i++) this.tone('square', i % 2 ? 1500 : 1750, i % 2 ? 1500 : 1750, 0.07, 0.12, i * 0.08); break;
      case 'male': this.tone('sawtooth', 90, 45, 0.9, 0.35); this.tone('square', 311, 155, 0.7, 0.12, 0.05); this.noise(0.7, 500, 0.8, 0.5, 'lowpass', 90); break;
      case 'malefine': [220, 294, 370].forEach((n, i) => this.tone('sine', n, n, 0.2, 0.12, i * 0.08)); break;
      case 'riparocolpo': this.noise(0.08, 900, 1.2, 0.35, 'bandpass', 350); break;
      case 'riparorotto': this.noise(0.4, 1500, 0.5, 0.8, 'lowpass', 140); for (let i = 0; i < 4; i++) this.tone('triangle', 260 - i * 40, 120, 0.09, 0.2, i * 0.05); break;
      case 'porta': this.tone('sine', 300, 1300, 0.22, 0.2); this.tone('sine', 1300, 500, 0.2, 0.14, 0.12); break;
      case 'oggettorotto': this.noise(0.25, e.k === 'cestino' ? 3600 : 1300, 0.7, 0.7, e.k === 'cestino' ? 'bandpass' : 'lowpass', 200); if (e.k === 'cestino') this.tone('square', 900, 500, 0.12, 0.14); else this.tone('triangle', 200, 90, 0.12, 0.3); break;
      case 'gemmapresa': [784, 988].forEach((n, i) => this.tone('sine', n, n, 0.14, 0.16, i * 0.07)); break;
      case 'gemmaterra': this.tone('sine', 900, 500, 0.2, 0.14); break;
      case 'gemmacentro': this.tone('triangle', 660, 990, 0.18, 0.12); break;
      case 'furyout': this.tone('sawtooth', 500, 90, 0.35, 0.16); break;
      case 'gemma': [880, 1175, 1480, 1760].forEach((n, i) => this.tone('sine', n, n * 1.01, 0.4, 0.14, i * 0.09)); break;
      case 'gemmacolpo': this.tone('triangle', 1500 + Math.random() * 500, 900, 0.12, 0.16); break;
      case 'gemmavia': [1480, 1175, 880].forEach((n, i) => this.tone('sine', n, n * 0.98, 0.25, 0.1, i * 0.1)); break;
      case 'gemmarotta': this.noise(0.5, 5200, 0.8, 0.8, 'highpass', 1500); [2093, 1760, 2637].forEach((n, i) => this.tone('triangle', n, n * 0.5, 0.3, 0.18, i * 0.05)); break;
      case 'eroe': if (!e.nuovo) break; [262, 330, 392, 523, 659, 784].forEach((n, i) => { this.tone('sawtooth', n, n, 0.2, 0.12, i * 0.08); this.tone('square', n * 1.5, n * 1.5, 0.16, 0.06, i * 0.08); }); break;
      case 'eroefine': [523, 392, 262].forEach((n, i) => this.tone('sawtooth', n, n * 0.96, 0.18, 0.11, i * 0.12)); break;
      case 'potere': this.tone('sawtooth', 220, 660, 0.2, 0.16); this.noise(0.18, 900, 1, 0.25, 'bandpass', 2600); break;
      case 'raggio': if (e.k === 'cometa') { this.noise(0.5, 1800, 0.6, 0.8, 'bandpass', 500); this.tone('sawtooth', 700, 120, 0.45, 0.3); } else this.tone('sawtooth', 1900, 1300, 0.12, 0.14); break;
      case 'fulminello': this.noise(0.12, 5000, 0.8, 0.4, 'highpass', 1500); break;
      case 'fune': this.noise(0.16, 2200, 1.6, 0.3, 'bandpass', 700); break;
      case 'onda': this.noise(0.4, e.paura ? 260 : 420, 0.7, 0.8, 'bandpass', e.paura ? 120 : 90); this.tone('sine', 150, 40, 0.3, 0.5); break;
      case 'fumo': this.noise(0.6, 700, 0.5, 0.6, 'lowpass', 120); break;
      case 'vortice': this.noise(0.5, 400, 1.4, 0.7, 'bandpass', 2400); break;
      case 'ghiaccio': [2637, 2093, 1568].forEach((n, i) => this.tone('sine', n, n, 0.16, 0.14, i * 0.05)); break;
      case 'scoppietto': this.noise(0.22, 1400, 0.5, 0.6, 'lowpass', 120); break;
      case 'mossa': this.noise(0.2, 700, 1.4, 0.3, 'bandpass', 3000); this.tone('square', 330, 880, 0.12, 0.1); break;
      case 'scippo': this.tone('square', 880, 440, 0.12, 0.14); this.tone('square', 660, 1320, 0.1, 0.12, 0.1); break;
      case 'presa': [523, 784, 1047].forEach((n, i) => this.tone('triangle', n, n, 0.12, 0.26, i * 0.06)); break;
      case 'linea': for (let i = 0; i < 3; i++) this.tone('square', 1900, 1850, 0.2, 0.13, i * 0.24); break;
      case 'evento': if (e.k === 'luce') this.tone('sawtooth', 300, 40, 0.7, 0.3); else if (e.k === 'incendio') for (let i = 0; i < 6; i++) this.tone('square', i % 2 ? 880 : 1180, i % 2 ? 880 : 1180, 0.16, 0.12, i * 0.17); else [660, 880, 990].forEach((n, i) => this.tone('triangle', n, n, 0.12, 0.2, i * 0.1)); break;
      case 'trasloco': this.noise(0.8, 140, 0.8, 0.6, 'lowpass', 90); break;
      case 'buu': this.tone('sine', 320, 120, 0.7, 0.3); this.tone('sine', 326, 124, 0.7, 0.3); break;
      case 'preso': this.tone('square', 440, 660, 0.12, 0.12); break;
      case 'segna': [523, 659, 784, 1047].forEach((n, i) => this.tone('square', n, n, 0.12, 0.13, i * 0.08)); break;
      case 'tornato': this.tone('triangle', 660, 440, 0.16, 0.18); break;
      case 'acido': this.noise(0.3, 2600, 1.2, 0.4, 'bandpass', 900); break;
      case 'zap': this.noise(0.28, 4200, 0.6, 0.9, 'highpass', 900); this.tone('sawtooth', 1600, 70, 0.22, 0.25); break;
      case 'ondata': [392, 392, 523].forEach((n, i) => this.tone('sawtooth', n, n, 0.13, 0.12, i * 0.13)); break;
      case 'slam': this.noise(0.45, 260, 0.6, 1, 'lowpass', 40); this.tone('sine', 90, 30, 0.4, 0.8); break;
      case 'flip': this.tone('square', 260, 110, 0.14, 0.14); this.noise(0.12, 700, 1, 0.3); break;
      case 'king': [523, 784].forEach((n, i) => this.tone('square', n, n, 0.1, 0.1, i * 0.09)); break;
      case 'prof': if (e.k === 'rabbia') { this.tone('sawtooth', 140, 60, 0.9, 0.4); this.tone('sawtooth', 146, 64, 0.9, 0.4); } else { this.tone('sawtooth', 190, 130, 0.22, 0.2); this.tone('sawtooth', 160, 110, 0.25, 0.2, 0.2); } break;
      case 'gift': [784, 988, 1175].forEach((n, i) => this.tone('triangle', n, n, 0.12, 0.18, i * 0.07)); break;
      case 'tifo': if (e.v) for (let i = 0; i < 7; i++) this.tone('square', 1500 + Math.random() * 1400, 700, 0.02, 0.05, i * 0.05 + Math.random() * 0.03); else this.tone('sawtooth', 170, 120, 0.6, 0.1); break;
      case 'erase': for (let i = 0; i < 4; i++) this.tone('sine', 700 + i * 120, 500, 0.05, 0.14, i * 0.05); break;
      case 'blob': case 'glued': this.tone('sine', 260, 90, 0.16, 0.25); break;
      case 'crack': this.noise(0.08, 1800, 3, 0.3); break;
      case 'crumble': this.noise(0.25, 900, 0.8, 0.5, 'lowpass', 150); this.tone('square', 200, 70, 0.15, 0.15); break;
      case 'warn': this.tone('square', 1300, 1300, 0.05, 0.07); this.tone('square', 1300, 1300, 0.05, 0.07, 0.12); break;
      case 'spark': this.noise(0.04, 3800, 2, 0.14); break;
      case 'thud': this.noise(0.12, 300, 0.7, 0.5, 'lowpass', 70); break;
      case 'tick': this.tone('square', 520, 510, 0.09, 0.14); break;
      case 'go': this.tone('square', 1040, 1040, 0.28, 0.16); break;
      case 'sudden': for (let i = 0; i < 9; i++) this.tone('square', i % 2 ? 1500 : 1750, i % 2 ? 1500 : 1750, 0.07, 0.12, i * 0.08); break;
      case 'win': [523, 659, 784, 1047].forEach((n, i) => this.tone('square', n, n, 0.16, 0.13, i * 0.12)); break;
      case 'spawn': case 'join': this.tone('triangle', 440, 880, 0.16, 0.2); break;
    }
  }
}
