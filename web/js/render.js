// Tutto ciò che si vede nell'arena: carta, piattaforme, omini, inchiostro, punteggi.
import {fondale} from './scuola.js';
import { W, H, fanOn } from './arenas.js';

import { WEAPONS, ITEMS, CHARGE, MUTATORS } from './sim.js';
import { tr, trCanvas } from './lingua.js';
import { INKS, TEAMS } from './looks.js';
import { eroeDi, EROE_T, GEMME } from './eroi.js';
import { drawGemma, drawPadella, drawCarta, coloreEroe, stella, drawTesoro } from './eroidraw.js';
import { pose, drawPose, drawWeapon, drawHat, drawArt, drawIcon, drawGhost, drawBag, drawPalla, drawSegno, jitter } from './stickman.js';

const TAU = Math.PI * 2;
export const THEMES = {
  quadretti: { paper: '#fbfdff', line: '#39404f', fill: '#e6edf8', hatch: '#9fb0cc', red: '#e0263a', text: '#222736' },
  righe: { paper: '#ffffff', line: '#39404f', fill: '#ebeef4', hatch: '#a7b0c2', red: '#e0263a', text: '#222736' },
  millimetrata: { paper: '#fffaf7', line: '#4a3b38', fill: '#fbe3d6', hatch: '#dba488', red: '#e0263a', text: '#33231f' },
  protocollo: { paper: '#f7fbf4', line: '#3a463c', fill: '#dfeadb', hatch: '#9fb79b', red: '#e0263a', text: '#24301f' },
  lavagna: { paper: '#234a3d', line: '#eef4ec', fill: '#1b3a30', hatch: '#6f9385', red: '#ff7d76', text: '#f4f8f2', chalk: true },
};
const DISPLAY = '"Londrina Solid", Impact, sans-serif';
const HAND = '"Patrick Hand", "Comic Sans MS", cursive';

const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function rough(ctx, x1, y1, x2, y2, rnd, amp = 1.6) {
  const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 70));
  ctx.moveTo(x1 + (rnd() - 0.5) * amp * 2, y1 + (rnd() - 0.5) * amp * 2);
  for (let i = 1; i <= n; i++) ctx.lineTo(x1 + ((x2 - x1) * i) / n + (rnd() - 0.5) * amp * 2, y1 + ((y2 - y1) * i) / n + (rnd() - 0.5) * amp * 2);
}
function roughRect(ctx, x, y, w, h, rnd) {
  ctx.beginPath();
  for (let k = 0; k < 2; k++) { rough(ctx, x - 3, y, x + w + 3, y, rnd); rough(ctx, x + w, y - 3, x + w, y + h + 3, rnd); rough(ctx, x + w + 3, y + h, x - 3, y + h, rnd); rough(ctx, x, y + h + 3, x, y - 3, rnd); }
  ctx.stroke();
}

export class Renderer {
  constructor(canvas) {
    this.cv = canvas; this.ctx = trCanvas(canvas.getContext('2d', { alpha: false }));
    this.base = document.createElement('canvas'); this.pulito = document.createElement('canvas'); this.dark = document.createElement('canvas'); this.flat = document.createElement('canvas'); this.lite = false; this.qual = 1; this.big = false; // qual: risoluzione, si abbassa sui computer lenti;  big: scritte più grandi, per la TV lontana
    this.parts = []; this.dolls = []; this.words = []; this.rings = []; this.raggi = []; this.vite = new Map(); this.note = []; this.shake = 0;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.cam = { on: true, z: 1, x: W / 2, y: H / 2 }; this.spots = new Map();
    this.qr = null; this.sim = null; this.time = 0; this.hpShown = {};
  }

  resize(w, h, dpr) {
    const cw = Math.max(320, Math.min(2560, Math.round(w * dpr * this.qual))), ch = Math.round((cw * H) / W);
    if (this.cv.width === cw && this.cv.height === ch) return;
    this.cv.width = cw; this.cv.height = ch; this.sizeBase();
    this.u = cw / W; this.s = cw / (this.sim?.W || W);
    if (this.sim) this.paintBase();
  }

  // Lo sfondo è più fitto dello schermo, così resta nitido quando l'inquadratura si stringe. Le macchie ci finiscono sopra; `pulito` serve al cancellino.
  sizeBase() { this.bk = !this.sim || this.sim.lobby || this.lite ? 1 : 1.35; for (const [c, k] of [[this.base, this.bk], [this.flat, 1], [this.pulito, 1]]) { const w = Math.round(this.cv.width * k), h = Math.round(this.cv.height * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } } }

  setQR(matrix) { this.qr = matrix; if (this.sim) this.paintBase(); }

  setSim(sim) {
    this.sim = sim; this.W = sim.W; this.H = sim.H; if (this.cv.width) { this.u = this.cv.width / W; this.s = this.cv.width / sim.W; this.sizeBase(); }
    Object.assign(this.cam, { z: 1, x: sim.W / 2, y: sim.H / 2 }); this.driin = 0; this.th = THEMES[sim.arena.theme];
    this.parts = []; this.dolls = []; this.words = []; this.rings = []; this.note = [];
    this.paintBase();
  }

  /** Una spiegazione breve, vicino alla cosa di cui parla. */
  spiega(txt, x, y, secs = 5) { this.note.push({ txt, x, y, t: secs }); }

  clearFx() { this.raggi = []; this.note = []; this.parts = []; this.dolls = []; this.words = []; this.rings = []; this.shake = 0; }

  ink(player) { const i = player.color || INKS[player.ink]; return this.th.chalk ? i.chalk : i.ink; }

  // --- strato fisso: carta e blocchi
  paintBase() {
    const c = this.base.getContext('2d', { alpha: false }), th = this.th, rnd = mulberry(7), A = this.sim.arena;
    const bs = this.s * this.bk; c.setTransform(bs, 0, 0, bs, 0, 0);
    c.fillStyle = th.paper; c.fillRect(0, 0, this.W, this.H);
    this.paintPaper(c, A.theme, rnd);
    fondale(c,A);
    c.lineCap = c.lineJoin = 'round';
    for (const s of A.solids) this.paintSolid(c, s, rnd);
    for (const s of A.spikes) this.paintPencils(c, s);
    for (const v of this.bk > 1 ? [this.pulito, this.flat] : [this.pulito]) { const f = v.getContext('2d', { alpha: false }); f.setTransform(1, 0, 0, 1, 0, 0); f.imageSmoothingQuality = 'high'; f.drawImage(this.base, 0, 0, v.width, v.height); f.setTransform(this.s, 0, 0, this.s, 0, 0); }
    this.coda = []; this.strati = [this.base, ...(this.bk > 1 ? [this.flat] : [])].map((v) => v.getContext('2d', { alpha: false }));
  }

  /** Toglie le macchie da un rettangolo. */
  pulisci(x, y, w, h) { if (this.coda.length) this.macchie(); const X = Math.max(0, x), Y = Math.max(0, y), R = Math.min(this.W, x + w), B = Math.min(this.H, y + h), s = this.s; if (R - X < 1 || B - Y < 1) return; for (const d of this.strati) d.drawImage(this.pulito, X * s, Y * s, (R - X) * s, (B - Y) * s, X, Y, R - X, B - Y); }

  paintPaper(c, theme, rnd) {
    const lines = (step, color, w, v = true, h = true, off = 0) => {
      c.strokeStyle = color; c.lineWidth = w; c.beginPath();
      if (v) for (let x = off; x <= this.W; x += step) { c.moveTo(x, 0); c.lineTo(x, this.H); }
      if (h) for (let y = off; y <= this.H; y += step) { c.moveTo(0, y); c.lineTo(this.W, y); }
      c.stroke();
    };
    const vline = (x, color, w) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, this.H); c.stroke(); };
    if (theme === 'quadretti') { lines(32, '#cfe0f5', 1.4); vline(96, '#f3a3ac', 2.4); }
    if (theme === 'righe') { lines(48, '#bcd2ee', 1.6, false, true, 24); vline(112, '#f3a3ac', 2.4); vline(this.W - 112, '#f3a3ac', 2.4); }
    if (theme === 'millimetrata') { lines(10, '#fbdccb', 0.8); lines(50, '#f6c1a4', 1.2); lines(100, '#ee9f77', 1.6); }
    if (theme === 'protocollo') { lines(44, '#c4d6c4', 1.5, false, true, 18); for (const x of [230, 238, this.W / 2, this.W - 238, this.W - 230]) vline(x, x === this.W / 2 ? '#d5e2d2' : '#e9a9a4', x === this.W / 2 ? 5 : 1.8); }
    if (theme === 'lavagna') {
      for (let i = 0; i < 16; i++) { // cancellature di gesso
        c.save(); c.translate(rnd() * this.W, rnd() * this.H); c.rotate((rnd() - 0.5) * 0.7);
        const g = c.createLinearGradient(0, -50, 0, 50); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(-260, -50, 520, 100); c.restore();
      }
      c.globalAlpha = 0.17; c.fillStyle = '#fff'; c.font = `46px ${HAND}`;
      c.fillText('a² + b² = c²', 120, 250); c.fillText(tr('io picchio, tu picchi, egli picchia'), 560, 210); c.fillText('7 × 8 = 54 ?', 1240, 330); c.globalAlpha = 1;
      c.strokeStyle = '#a8713c'; c.lineWidth = 26; c.strokeRect(0, 0, this.W, this.H);
    }
  }

  paintSolid(c, s, rnd) {
    const th = this.th;
    if (s.riparo) return; // i ripari si rompono: sono disegnati a parte
    if (s.qr) return this.paintQR(c, s, rnd);
    if (s.desk) { if (this.sim.desk === s) return; return this.paintDesk(c, s, rnd); } // se si gioca per la cattedra si muove: è disegnata a parte
    c.save();
    c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
    c.fillStyle = th.fill; c.fillRect(s.x, s.y, s.w, s.h);
    c.strokeStyle = th.hatch; c.lineWidth = 2; c.beginPath();
    for (let k = -s.h; k < s.w; k += 17) { const j = (rnd() - 0.5) * 6; c.moveTo(s.x + k + j, s.y + s.h); c.lineTo(s.x + k + s.h - j, s.y); }
    c.stroke(); c.restore();
    c.strokeStyle = th.line; c.lineWidth = 3.4; roughRect(c, s.x, s.y, s.w, s.h, rnd);
  }

  // Riparo: banco rovesciato o pila di libri; più prende colpi, più si crepa.
  paintRiparo(c, r, sim) {
    const th = this.th, k = r.hp / r.hpMax, j = r.flash > sim.time && !this.calm ? (Math.random() - 0.5) * 6 : 0; c.save(); c.translate(r.x + j, r.y); c.strokeStyle = th.line; c.lineWidth = 3; c.lineJoin = 'round';
    if (r.riparo === 'banco') { c.beginPath(); for (const q of [0.24, 0.76]) { c.moveTo(r.w * 0.42, r.h * q); c.lineTo(r.w - 3, r.h * q); } c.lineWidth = 6; c.stroke(); c.lineWidth = 3; c.fillStyle = th.chalk ? '#b98552' : '#f0c489'; c.beginPath(); c.roundRect(0, 0, r.w * 0.46, r.h, 5); c.fill(); c.stroke(); c.fillStyle = th.chalk ? '#8a5a33' : '#d39a5c'; c.beginPath(); c.roundRect(r.w * 0.46, r.h * 0.34, r.w * 0.24, r.h * 0.32, 3); c.fill(); c.stroke(); }
    else ['#e0263a', '#12b5a0', '#ffd42e', '#5a55e0', '#ff9340'].forEach((col, i, l) => { const h = r.h / l.length, o = [0, 5, -2, 4, 1][i], y = r.h - (i + 1) * h; c.fillStyle = col; c.beginPath(); c.roundRect(Math.max(0, o), y, r.w - Math.abs(o), h, 3); c.fill(); c.stroke(); c.fillStyle = '#ffffff'; c.fillRect(r.w - 12 - Math.abs(o), y + 3, 9, h - 6); });
    c.lineWidth = 2.2; const crepe = [[[0.2, 0], [0.34, 0.22], [0.16, 0.42]], [[0.9, 0.3], [0.62, 0.42], [0.7, 0.62]], [[0.1, 0.72], [0.4, 0.66], [0.5, 1]]]; crepe.forEach((l, i) => { if (k > 0.8 - i * 0.25) return; c.beginPath(); l.forEach(([x, y], n) => c[n ? 'lineTo' : 'moveTo'](x * r.w, y * r.h)); c.stroke(); }); c.restore();
  }
  // Porta: un cerchio storto tracciato a pennarello, dello stesso colore da tutte e due le parti.
  paintPorta(c, [x, y], i) {
    const th = this.th, t = this.calm ? 0 : this.time; c.save(); c.translate(x, y - 56); c.fillStyle = th.chalk ? '#7a4fb5' : '#d9c2ff'; c.globalAlpha = 0.75; c.beginPath(); c.ellipse(0, 0, 30, 56, 0, 0, TAU); c.fill(); c.globalAlpha = 1; c.strokeStyle = '#7d2bb5'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, 30, 56, Math.sin(t * 2 + i) * 0.03, 0, TAU); c.stroke();
    c.lineWidth = 3; c.beginPath(); for (let q = 0; q < 34; q++) { const a = q * 0.42 + t * 3 * (i ? -1 : 1), r = q / 34; c[q ? 'lineTo' : 'moveTo'](Math.cos(a) * 24 * r, Math.sin(a) * 46 * r); } c.stroke(); c.restore();
  }
  // Linea di mira: tratteggio leggero fino a dove arriverà il colpo.
  lineaMira(c, sim, f, col) {
    const p = sim.traiettoria?.(f); if (!p || p.length < 3) return; c.save(); c.strokeStyle = c.fillStyle = col; c.lineWidth = 3; c.setLineDash([3, 15]); c.lineDashOffset = this.calm ? 0 : -this.time * 40; c.globalAlpha = 0.5; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); c.setLineDash([]); const [x, y] = p[p.length - 1]; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.stroke(); c.restore();
  }

  // La cattedra: legno, cassetti e una corona disegnata davanti.
  paintDesk(c, s, rnd) {
    const th = this.th, wood = th.chalk ? '#8a5a33' : '#e9b57c', dark = th.chalk ? '#6d4526' : '#d39a5c';
    c.fillStyle = wood; c.fillRect(s.x, s.y, s.w, s.h); c.fillStyle = dark; c.fillRect(s.x, s.y, s.w, 22);
    c.strokeStyle = th.line; c.lineWidth = 3.4; roughRect(c, s.x, s.y, s.w, s.h, rnd); roughRect(c, s.x, s.y, s.w, 22, rnd);
    const y = s.y + 22 + Math.min(70, (s.h - 22) / 2), k = Math.min(1.5, (s.h - 22) / 62), x = s.x + s.w / 2;
    c.fillStyle = '#ffd42e'; c.beginPath(); for (const [i, [a, b]] of [[-34, 16], [-40, -16], [-17, 2], [0, -24], [17, 2], [40, -16], [34, 16]].entries()) c[i ? 'lineTo' : 'moveTo'](x + a * k, y + b * k); c.closePath(); c.fill(); c.stroke();
  }

  // La campanella d'arrivo, appesa a un nastro rosso; quando qualcuno la tocca suona.
  paintBell(c, m, dt) {
    this.driin = Math.max(0, (this.driin || 0) - dt); const th = this.th, a = this.driin ? Math.sin(this.time * 46) * 0.35 : Math.sin(this.time * 2) * 0.05, y = m.y - 148;
    c.fillStyle = th.red; c.globalAlpha = 0.16; c.fillRect(m.x - 46, y, 92, 148); c.globalAlpha = 1; c.strokeStyle = th.red; c.lineWidth = 5; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(m.x + 46, y); c.lineTo(m.x + 46, m.y); c.stroke(); c.setLineDash([]);
    c.save(); c.translate(m.x, y + 4); c.rotate(a); c.strokeStyle = th.line; c.lineWidth = 3; c.fillStyle = '#ffd42e'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 12); c.stroke(); c.beginPath(); c.moveTo(-30, 58); c.quadraticCurveTo(-22, 50, -20, 34); c.quadraticCurveTo(-18, 12, 0, 12); c.quadraticCurveTo(18, 12, 20, 34); c.quadraticCurveTo(22, 50, 30, 58); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(-a * 30, 64, 7, 0, TAU); c.fillStyle = th.line; c.fill(); c.restore();
  }

  // Le piattaforme sottili sono righelli.
  paintRuler(c, p) {
    const th = this.th, h = 20;
    c.fillStyle = th.chalk ? '#2f5c4d' : '#ffdf4f'; c.strokeStyle = th.line; c.lineWidth = 2.8;
    c.beginPath(); c.roundRect(p.x, p.y, p.w, h, 3); c.fill(); c.stroke();
    c.lineWidth = 1.7; c.beginPath();
    for (let i = 1; i * 9 < p.w - 4; i++) { c.moveTo(p.x + i * 9, p.y + 1); c.lineTo(p.x + i * 9, p.y + (i % 5 ? 6 : 11)); }
    c.stroke();
  }

  // Righello crepato: trema quando ci sali, poi si spezza; dove tornerà resta un tratteggio.
  paintCracked(c, p) {
    const th = this.th, h = 20;
    if (p.gone) return this.paintGone(c, p);
    const k = p.wear > 0 ? 1 + p.wear * 4 : 0, x = p.x + (this.calm ? 0 : (Math.random() - 0.5) * k), y = p.y + (this.calm ? 0 : (Math.random() - 0.5) * k);
    c.fillStyle = p.wear > 0 ? '#ff7a5c' : th.chalk ? '#8d4a43' : '#ffb59e'; c.strokeStyle = th.line; c.lineWidth = 2.8;
    c.beginPath(); c.roundRect(x, y, p.w, h, 3); c.fill(); c.stroke();
    c.lineWidth = 2; c.beginPath();
    for (const q of [0.24, 0.52, 0.78]) { const a = x + p.w * q; c.moveTo(a, y); c.lineTo(a + 6, y + 7); c.lineTo(a - 3, y + 12); c.lineTo(a + 4, y + h); }
    c.stroke();
  }

  // Banco che trema e poi si ribalta.
  paintFlip(c, p) {
    const th = this.th, sh = p.wear > 0 && !p.gone && !this.calm ? (Math.random() - 0.5) * 9 * p.wear : 0, a = p.gone ? Math.PI * Math.min(1, (1.5 - p.gone) * 3.2, p.gone * 3.2) * 0.5 : 0;
    c.save(); c.translate(p.x + p.w / 2 + sh, p.y + 10); c.rotate(a + sh * 0.006); c.globalAlpha = p.gone ? 0.55 : 1;
    c.strokeStyle = th.line; c.lineWidth = 2.8; c.beginPath(); for (const q of [-1, 1]) { c.moveTo(q * (p.w / 2 - 22), 10); c.lineTo(q * (p.w / 2 - 14), 46); } c.stroke();
    c.fillStyle = p.wear > 0 ? '#ff9a6b' : th.chalk ? '#b98552' : '#f0c489'; c.beginPath(); c.roundRect(-p.w / 2, -10, p.w, 20, 4); c.fill(); c.stroke();
    c.lineWidth = 1.6; c.beginPath(); c.moveTo(-p.w / 2 + 10, -2); c.lineTo(p.w / 2 - 24, -3); c.moveTo(-p.w / 2 + 26, 4); c.lineTo(p.w / 2 - 10, 3); c.stroke(); c.restore();
  }

  // Ventilatore: la corrente si vede dalle righe d'aria; a terra resta la ventola.
  paintFan(c, f, time) {
    const th = this.th, on = fanOn(f, time), t = this.calm ? 0 : this.time, up = f.up;
    if (on) {
      c.strokeStyle = th.chalk ? '#bfe6ff' : '#5aa9e6'; c.lineWidth = 3; c.globalAlpha = 0.55; c.beginPath();
      const n = Math.round((up ? f.w : f.h) / 42), L = up ? f.h : f.w;
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
        const q = ((t * 0.9 + i * 0.37 + j * 0.5) % 1) * L, o = 16 + (i * ((up ? f.w : f.h) - 32)) / Math.max(1, n - 1), w = Math.sin(q * 0.05 + i) * 5, len = Math.min(46, L - q);
        if (up) { c.moveTo(f.x + o + w, f.y + f.h - q); c.lineTo(f.x + o - w, f.y + f.h - q - len); } else { const x = f.dir > 0 ? f.x + q : f.x + f.w - q; c.moveTo(x, f.y + o + w); c.lineTo(x + f.dir * len, f.y + o - w); }
      }
      c.stroke(); c.globalAlpha = 1;
    }
    const x = up ? f.x + f.w / 2 : f.dir > 0 ? f.x : f.x + f.w, y = up ? f.y + f.h - 6 : f.y + f.h / 2;
    c.save(); c.translate(x, y); if (!up) c.rotate(Math.PI / 2); c.strokeStyle = th.line; c.lineWidth = 2.8; c.fillStyle = th.fill;
    const R = Math.min(60, (up ? f.w : f.h) * 0.32); c.beginPath(); c.ellipse(0, 0, R + 8, 12, 0, 0, TAU); c.fill(); c.stroke();
    const k = on ? Math.cos(t * 34) : 0.7; c.fillStyle = '#5aa9e6'; for (const q of [-1, 1]) { c.beginPath(); c.ellipse((q * R * k) / 2, -3, Math.abs((R * k) / 2) + 2, 5, 0, 0, TAU); c.fill(); c.stroke(); } c.restore();
  }

  paintWiper(c, sim) { if (sim.wiper) this.paintSweep(c, sim.wiper, sim.arena.wiper); if (sim.mop) this.paintSweep(c, sim.mop, sim.mop.A); }
  paintSweep(c, w, A) {
    const th = this.th;
    if (!w.on) {
      if (w.t < 1.4 && (this.calm || Math.floor(w.t * 8) % 2)) { const x = w.dir > 0 ? 54 : this.W - 54, y = A.y - A.h / 2; c.fillStyle = th.red; c.beginPath(); c.moveTo(x - w.dir * 26, y - 34); c.lineTo(x + w.dir * 30, y); c.lineTo(x - w.dir * 26, y + 34); c.closePath(); c.fill(); }
      return;
    }
    const x = w.x - A.w / 2, y = A.y - A.h; c.strokeStyle = th.line; c.lineWidth = 3.4;
    if (w.bidello) { // il bidello di corsa col mocio
      const f = { x: w.x - w.dir * 34, y: A.y, vx: w.dir * 430, vy: 0, facing: w.dir, onGround: true, runPhase: this.time * 17, aimX: 1, aimY: 0, atk: null, stun: 0, broken: 0, slot: 0 }, P = pose(f, this.time), mx = w.x + w.dir * 46;
      P.e1[2] = w.x - w.dir * 4; P.e1[3] = A.y - 58; drawPose(c, P, { color: th.chalk ? '#ffe6a8' : '#3a3f52', paper: th.paper, hat: 5, facing: w.dir, seed: Math.floor(this.time * 8), line: 7 });
      c.strokeStyle = '#c98a4b'; c.lineWidth = 6; c.beginPath(); c.moveTo(w.x - w.dir * 16, A.y - 96); c.lineTo(mx, A.y - 12); c.stroke();
      c.strokeStyle = th.line; c.lineWidth = 2.6; c.fillStyle = '#dfe9f5'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = Math.PI + (i * Math.PI) / 8, r = 26 + (i % 2) * 7; c[i ? 'lineTo' : 'moveTo'](mx + Math.cos(a) * r, A.y + 2 + Math.sin(a) * 22); } c.closePath(); c.fill(); c.stroke();
      if (!this.calm) this.parts.push({ x: mx, y: A.y - 6, vx: w.dir * 220 * Math.random(), vy: -120 - Math.random() * 160, r: 4 + Math.random() * 4, color: '#7cc7ff', life: 0.5, g: 900 });
      this.pulisci(x, A.y - 40, A.w, 60); return;
    }
    c.fillStyle = '#c98a4b'; c.beginPath(); c.roundRect(x, y, A.w, A.h * 0.55, 8); c.fill(); c.stroke();
    c.fillStyle = '#5a6475'; c.beginPath(); c.roundRect(x - 5, y + A.h * 0.5, A.w + 10, A.h * 0.5, 5); c.fill(); c.stroke();
    if (!this.calm) for (let i = 0; i < 2; i++) this.parts.push({ x: w.x - w.dir * A.w * 0.6, y: A.y - Math.random() * A.h, vx: -w.dir * 60, vy: -40 * Math.random(), r: 5 + Math.random() * 6, color: th.chalk ? '#dfe9e2' : '#c9d3e2', life: 0.5, g: -30 });
    this.pulisci(x, y, A.w, A.h + 16); // pulisce anche le macchie
  }

  // Dove c'era un appoggio, e dove tornerà.
  paintGone(c, p) { c.strokeStyle = this.th.hatch; c.lineWidth = 2.4; c.setLineDash([9, 9]); c.globalAlpha = p.gone < 0.8 ? 1 : 0.5; c.strokeRect(p.x, p.y, p.w, 20); c.setLineDash([]); c.globalAlpha = 1; }

  paintGlue(c, g) {
    const w = g.w * Math.min(1, g.life), n = 9;
    c.fillStyle = g.acid ? '#9be84f' : '#ffffff'; c.strokeStyle = g.acid ? '#3f8f1d' : this.th.chalk ? '#9fb7ad' : '#8b95ab'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(g.x - w / 2, g.y + 1);
    for (let i = 0; i <= n; i++) { const x = g.x - w / 2 + (i * w) / n; c.quadraticCurveTo(x - w / n / 2, g.y - 9 - (i % 3) * 3, x, g.y - 5); }
    c.lineTo(g.x + w / 2, g.y + 1);
    for (let i = n; i >= 0; i--) { const x = g.x - w / 2 + (i * w) / n; c.lineTo(x, g.y + (i % 2 ? 12 : 3)); }
    c.closePath(); c.fill(); c.stroke();
  }

  // Compasso che gira: la punta e il braccio pungono.
  paintSpinner(c, s) {
    const th = this.th;
    c.strokeStyle = th.red; c.globalAlpha = 0.4; c.lineWidth = 2; c.setLineDash([6, 12]); c.beginPath(); c.arc(s.x, s.y, s.len, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    c.save(); c.translate(s.x, s.y); c.rotate(s.a); c.strokeStyle = th.line; c.lineWidth = 2.8; c.lineJoin = 'round';
    c.fillStyle = '#c3ccda'; c.beginPath(); c.moveTo(0, -8); c.lineTo(s.len - 28, -5); c.lineTo(s.len - 28, 5); c.lineTo(0, 8); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = th.red; c.beginPath(); c.moveTo(s.len - 28, -6); c.lineTo(s.len, 0); c.lineTo(s.len - 28, 6); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffdf4f'; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill(); c.stroke(); c.fillStyle = th.line; c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill();
    c.restore();
  }

  paintRain(c, q) {
    const th = this.th;
    if (q.warn > 0) {
      const on = this.calm || Math.floor(q.warn * 9) % 2 === 0;
      c.strokeStyle = th.red; c.globalAlpha = 0.45; c.lineWidth = 2; c.setLineDash([8, 14]); c.beginPath(); c.moveTo(q.x, 170); c.lineTo(q.x, this.H); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      c.fillStyle = on ? th.red : th.paper; c.strokeStyle = th.red; c.lineWidth = 4; c.lineJoin = 'round';
      const m = this.markY || 112; c.translate(0, m - 112);
      if (q.w) { c.globalAlpha = 0.32; c.fillRect(q.x - q.w, 170, q.w * 2, this.H); c.globalAlpha = 1; }
      c.beginPath(); c.moveTo(q.x - 24, 112); c.lineTo(q.x + 24, 112); c.lineTo(q.x, 156); c.closePath(); c.fill(); c.stroke(); c.translate(0, 112 - m);
      return;
    }
    c.save(); c.translate(q.x, q.y); c.strokeStyle = th.line; c.lineWidth = 2.6; c.lineJoin = 'round';
    if (q.kind === 'timbro') { c.fillStyle = '#c98a4b'; c.beginPath(); c.roundRect(-20, -150, 40, 90, 14); c.fill(); c.stroke(); c.fillStyle = '#8a5a33'; c.beginPath(); c.roundRect(-q.w, -62, q.w * 2, 46, 8); c.fill(); c.stroke(); c.fillStyle = '#d3202f'; c.fillRect(-q.w + 6, -16, q.w * 2 - 12, 16); c.strokeRect(-q.w + 6, -16, q.w * 2 - 12, 16); c.fillStyle = '#fff'; c.font = `400 34px ${DISPLAY}`; c.textAlign = 'center'; c.fillText('BOCCIATO', 0, -28); c.restore(); return; }
    if (q.kind === 'registro') { c.fillStyle = '#d3202f'; c.beginPath(); c.roundRect(-q.w, -92, q.w * 2, 92, 5); c.fill(); c.stroke(); c.fillStyle = '#fffdf2'; c.fillRect(-q.w + 6, -14, q.w * 2 - 12, 9); c.strokeRect(-q.w + 6, -14, q.w * 2 - 12, 9); c.fillRect(-34, -74, 68, 34); c.strokeRect(-34, -74, 68, 34); c.fillStyle = '#222736'; c.font = `22px ${HAND}`; c.textAlign = 'center'; c.fillText('NOTA', 0, -49); c.restore(); return; }
    c.fillStyle = '#ffbf2e'; c.fillRect(-9, -92, 18, 68); c.strokeRect(-9, -92, 18, 68); c.fillStyle = '#ff9db4'; c.fillRect(-9, -104, 18, 13); c.strokeRect(-9, -104, 18, 13);
    c.fillStyle = '#ffe3b8'; c.beginPath(); c.moveTo(-9, -24); c.lineTo(0, 0); c.lineTo(9, -24); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = th.red; c.beginPath(); c.moveTo(-3.5, -9); c.lineTo(0, 0); c.lineTo(3.5, -9); c.fill(); c.restore();
  }

  // Quelle che si muovono sono matite.
  paintPencil(c, p) {
    const th = this.th, h = 20, tip = 30, y = p.y;
    c.strokeStyle = th.line; c.lineWidth = 2.8; c.lineJoin = 'round';
    c.fillStyle = '#ff9db4'; c.beginPath(); c.roundRect(p.x, y, 20, h, 5); c.fill(); c.stroke();
    c.fillStyle = '#35b0a2'; c.beginPath(); c.rect(p.x + 18, y, p.w - tip - 18, h); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(p.x + 18, y + 7); c.lineTo(p.x + p.w - tip, y + 7); c.lineWidth = 1.5; c.stroke(); c.lineWidth = 2.8;
    c.fillStyle = '#ffe3b8'; c.beginPath(); c.moveTo(p.x + p.w - tip, y); c.lineTo(p.x + p.w, y + h / 2); c.lineTo(p.x + p.w - tip, y + h); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = th.line; c.beginPath(); c.moveTo(p.x + p.w - 10, y + 6.5); c.lineTo(p.x + p.w, y + 10); c.lineTo(p.x + p.w - 10, y + 13.5); c.fill();
  }

  paintPencils(c, s) {
    const cols = ['#e0263a', '#35b0a2', '#ffbf2e', '#5b7de8'], n = Math.floor(s.w / 24), w = s.w / n;
    c.lineWidth = 2.4; c.strokeStyle = this.th.line; c.lineJoin = 'round';
    for (let i = 0; i < n; i++) {
      const x = s.x + i * w, top = s.y - 40 - (i % 3) * 7;
      c.fillStyle = cols[i % 4]; c.fillRect(x + 2, top + 24, w - 4, s.y - top - 24); c.strokeRect(x + 2, top + 24, w - 4, s.y - top - 24);
      c.fillStyle = '#ffe3b8'; c.beginPath(); c.moveTo(x + 2, top + 24); c.lineTo(x + w / 2, top); c.lineTo(x + w - 2, top + 24); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = cols[i % 4]; c.beginPath(); c.moveTo(x + w / 2 - 4, top + 9); c.lineTo(x + w / 2, top); c.lineTo(x + w / 2 + 4, top + 9); c.fill();
    }
  }

  paintQR(c, s, rnd) {
    c.fillStyle = '#ffffff'; c.fillRect(s.x, s.y, s.w, s.h);
    c.strokeStyle = this.th.line; c.lineWidth = 4; roughRect(c, s.x, s.y, s.w, s.h, rnd);
    if (!this.qr) return;
    const n = this.qr.length, px = Math.floor((s.w * this.s) / (n + 7)), size = px * n;
    const ox = Math.round((s.x + s.w / 2) * this.s - size / 2), oy = Math.round((s.y + s.h / 2) * this.s - size / 2);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#10131c';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (this.qr[y][x]) c.fillRect(ox + x * px, oy + y * px, px, px);
    c.restore();
  }

  // --- reazione agli eventi della simulazione
  onEvent(e, match) {
    const th = this.th, pl = e.slot !== undefined ? match.get(e.slot) : null, col = pl ? this.ink(pl) : this.th.line;
    const burst = (n, x, y, color, sp, up = 0, size = 5, stain = 0) => {
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.3 + Math.random()); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, r: size * (0.4 + Math.random()), color, life: 0.35 + Math.random() * 0.5, g: 1300, stain: Math.random() < stain }); }
    };
    if (e.type === 'shoot' && e.weapon === 'gelo') return;
    if (e.type === 'shoot' && ['lanciafiamme', 'motosega'].includes(e.weapon)) { if (e.weapon === 'motosega') burst(2, e.x + e.ax * 20, e.y + e.ay * 20, '#ffd42e', 260, 40, 3); return; }
    const word = (txt, x, y, color, size = 46) => this.words.push({ txt, x, y: Math.max(130, y), color, size, t: 0, rot: (Math.random() - 0.5) * 0.35 });
    switch (e.type) {
      case 'hit': {
        burst(4 + e.dmg * 0.5, e.x, e.y, col, 260 + e.dmg * 8, 120, 5, 0.6);
        this.rings.push({ x: e.x, y: e.y, r: 12 + e.dmg, t: 0, life: 0.16, star: true });
        this.bump(e.dmg * 0.35);
        if (e.fury) break;
        if (e.dmg >= 14 && !this.sim?.lobby) word(['TUM!', 'SBAM!', 'STOK!', 'PAM!'][Math.floor(Math.random() * 4)], e.x, e.y - 60, col, 34 + e.dmg);
        break;
      }
      case 'ko': {
        const stile=match.get(e.by)?.stile;
        if(stile&&!this.calm)burst(12*stile,e.x,e.y-40,this.ink(match.get(e.by)),620,270,9,1);
        const f = (match.view || this.sim).fighters.find((g) => g.slot === e.slot);
        if (e.cause === 'vuoto') {
          const x = Math.max(40, Math.min(this.W - 40, e.x)), y = Math.min(this.H - 10, e.y);
          for (let i = 0; i < 34; i++) this.parts.push({ x: x + (Math.random() - 0.5) * 50, y, vx: (this.W / 2 - x) * 0.2 * Math.random() + (Math.random() - 0.5) * 340, vy: -300 - Math.random() * 1000, r: 3 + Math.random() * 7, color: col, life: 0.9, g: 1500, stain: Math.random() < 0.5 });
          word('CIAO!', x, y - 120, col, 70);
        } else if (f && pl) {
          this.dolls.push(new Doll(pose({ ...f, atk: null }, this.time), e.vx, e.vy, pl, f.facing, f.K, f.eroe));
          burst(26, e.x, e.y - 45, col, 520, 200, 8, 0.8);
          word('STECCHITO!', e.x, e.y - 120, col, 64);
        }
        this.bump(14); break;
      }
      case 'explode':
        this.rings.push({ x: e.x, y: e.y, r: e.r, t: 0, life: 0.34, boom: true });
        burst(26, e.x, e.y, '#ff8a1f', 620, 200, 9); burst(18, e.x, e.y, this.th.line, 420, 200, 6, 0.7);
        this.splat(e.x, e.y, this.th.chalk ? '#ffffff' : '#2c2f38', 60, 0.16);
        word('BOOM!', e.x, e.y - 70, '#ff6a00', 86); this.bump(20); break;
      case 'furyout': word('SFUMATA…', e.x, e.y - 30, th.text, 44); break;
      case 'male': word('MALEDIZIONE!', e.x, e.y - 60, th.chalk ? '#c58be0' : '#5b2a75', 84); burst(30, e.x, e.y + 45, '#5b2a75', 420, 200, 8); this.bump(12); break;
      case 'malefine': word('LIBERO!', e.x, e.y - 40, th.text, 44); break;
      case 'riparocolpo': burst(3, e.x, e.y, th.hatch, 220, 60, 4); break;
      case 'riparorotto': burst(26, e.x, e.y, e.k === 'banco' ? '#d39a5c' : '#ffffff', 460, 240, 8); word('CRAC!', e.x, e.y - 60, th.text, 46); this.bump(7); break;
      case 'porta': burst(12, e.x, e.y - 50, '#b48aff', 300, 60, 5); burst(16, e.x1, e.y1 - 50, '#b48aff', 380, 90, 6); this.rings.push({ x: e.x1, y: e.y1 - 50, r: 70, t: 0, life: 0.3, star: true }); break;
      case 'cacciatore': word('CACCIA FINITA!', this.sim.fighters.find((q) => q.slot === e.slot)?.x ?? this.W / 2, 330, th.red, 60); break;
      case 'gemma': word(e.male ? 'GEMMA MALEDETTA!' : 'UNA GEMMA!', e.x, e.y - 90, e.male ? (th.chalk ? '#c58be0' : '#5b2a75') : GEMME[e.k].color, 70); this.rings.push({ x: e.x, y: e.y, r: 90, t: 0, life: 0.4, star: true }); break;
      case 'gemmacolpo': burst(5, e.x, e.y, '#ffffff', 280, 60, 4); this.rings.push({ x: e.x, y: e.y, r: 14 + e.dmg * 0.5, t: 0, life: 0.12, star: true }); this.bump(2); break;
      case 'gemmavia': burst(16, e.x, e.y, th.hatch, 260, 60, 5); break;
      case 'gemmarotta': burst(46, e.x, e.y, e.male ? '#5b2a75' : GEMME[e.k].color, 760, 240, 9); burst(16, e.x, e.y, '#ffffff', 520, 200, 6); this.rings.push({ x: e.x, y: e.y, r: 150, t: 0, life: 0.45, boom: true }); this.bump(20); break;
      case 'eroe': if (e.nuovo) { word(eroeDi(e.id).name.toUpperCase() + '!', e.x, e.y - 60, th.chalk ? eroeDi(e.id).chalk : eroeDi(e.id).ink, 100); } for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; this.parts.push({ x: e.x + Math.cos(a) * 60, y: e.y + 45 + Math.sin(a) * 60, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 6, color: '#ffd42e', life: 0.6, g: 0 }); } break;
      case 'eroefine': word('FINITO!', e.x, e.y - 40, th.text, 44); burst(12, e.x, e.y + 45, th.hatch, 240, 60, 6); break;
      case 'potere': word(eroeDi(e.eroe)[e.k][0].toUpperCase() + '!', e.x, e.y - 44, th.chalk ? eroeDi(e.eroe).chalk : eroeDi(e.eroe).ink, 44); break;
      case 'raggio': this.raggi.push({ ...e, t: 0, life: e.k === 'cometa' ? 0.34 : 0.12 }); if (e.k === 'cometa') this.bump(12); burst(7, e.x1, e.y1, e.k === 'cometa' ? '#ffe58a' : '#ff5a3c', 300, 60, 5); break;
      case 'fune': this.raggi.push({ ...e, k: 'fune', t: 0, life: 0.28, col }); break;
      case 'fulminello': this.raggi.push({ ...e, k: 'scossa', t: 0, life: 0.18 }); break;
      case 'onda': for (let i = 0; i < 16; i++) this.parts.push({ x: e.x + e.dir * 30, y: e.y + (Math.random() - 0.5) * 80, vx: e.dir * (400 + Math.random() * 700), vy: (Math.random() - 0.5) * 160, r: 5 + Math.random() * 6, color: e.paura ? '#ffd42e' : th.hatch, life: 0.4, g: 0 }); for (const q of [0.35, 0.65, 1]) this.rings.push({ x: e.x + e.dir * e.r * q * 0.7, y: e.y + 40, r: 40 * q + 20, t: 0, life: 0.3, flat: true }); this.bump(10); break;
      case 'fumo': for (let i = 0; i < 40; i++) this.parts.push({ x: e.x + (Math.random() - 0.5) * e.r * 1.4, y: e.y + (Math.random() - 0.5) * 120, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 60, r: 14 + Math.random() * 18, color: Math.random() < 0.5 ? '#5a6475' : '#8a93a6', life: 0.8 + Math.random() * 0.5, g: -20 }); break;
      case 'vortice': for (let i = 0; i < 34; i++) { const a = Math.random() * TAU, r = e.r * (0.3 + Math.random() * 0.7); this.parts.push({ x: e.x + Math.cos(a) * r, y: e.y - Math.random() * 130, vx: -Math.sin(a) * 520, vy: -140 - Math.random() * 300, r: 4 + Math.random() * 5, color: e.oro ? '#ffd42e' : th.hatch, life: 0.5, g: 0 }); } this.rings.push({ x: e.x, y: e.y - 50, r: e.r * 0.8, t: 0, life: 0.3, star: true }); this.bump(8); break;
      case 'ghiaccio': word('CONGELATO!', e.x, e.y - 30, '#2f7bff', 52); burst(14, e.x, e.y + 45, '#bfeaff', 260, 100, 6); break;
      case 'scoppietto': this.rings.push({ x: e.x, y: e.y, r: 46, t: 0, life: 0.2, boom: true }); this.bump(4); break;
      case 'furyfull': word('FURIA!', e.x, e.y - 70, th.red, 60); this.rings.push({ x: e.x, y: e.y, r: 60, t: 0, life: 0.35, star: true }); break;
      case 'fury':
        if (e.res !== 'colpito') { word('PARATA!', e.x, e.y - 90, '#0aa3d9', 60); break; }
        this.rings.push({ x: e.x, y: e.y, r: 120, t: 0, life: 0.4, boom: true }); burst(34, e.x, e.y, '#ffd42e', 800, 200, 9); burst(20, e.x, e.y, th.red, 600, 200, 7, 0.5);
        word('SBADABUM!', e.x, e.y - 110, th.red, 104); this.bump(24); break;
      case 'contagio': word('CONTAGIATO!', e.x, e.y - 40, '#3f8f1d', 62); burst(22, e.x, e.y + 50, '#7ddc3f', 380, 200, 7); break;
      case 'arrivo': if (e.pos === 1) { word('DRIIIN!', e.x + 60, e.y - 20, th.red, 96); this.driin = 1.6; this.bump(10); } break;
      case 'mossa': word({ gancio: 'GANCIO!', scivolata: 'SCIVOLATA!', capriola: 'CAPRIOLA!', piroetta: 'PIROETTA!', schianto: 'SCHIANTO!' }[e.id], e.x, e.y - 34, col, 38); burst(6, e.x, e.y + 80, th.hatch, 200, 40, 5); break;
      case 'scippo': word('SCIPPO!', e.x, e.y - 60, col, 50); break;
      case 'presa': word('PRESA!', e.x, e.y - 30, col, 84); this.rings.push({ x: e.x, y: e.y + 40, r: 60, t: 0, life: 0.3, star: true }); this.bump(10); break;
      case 'rientro': word('RIENTRA!', e.x, e.y - 40, col, 50); break;
      case 'linea': word('VIA LA LINEA!', e.x, e.y, th.red, 80); break;
      case 'dash': burst(7, e.x - e.dir * 20, e.y - 6, th.hatch, 180, 40, 5); this.rings.push({ x: e.x, y: e.y - 45, r: 24, t: 0, life: 0.18, flat: true }); break;
      case 'charged': this.rings.push({ x: e.x, y: e.y, r: 26, t: 0, life: 0.2, star: true }); break;
      case 'item': word({ caffe: 'CAFFÈ!', calamita: 'CALAMITA!', merenda: 'GNAM! +30' }[e.item], e.x, e.y - 80, th.text, 48); break;
      case 'emote': word({ balla: 'OLÉ!', ridi: 'AH AH AH!', saluta: 'CIAO CIAO!', dormi: 'RONF…' }[e.id], e.x, e.y - 44, col, 44); break;
      case 'slam': this.rings.push({ x: e.x, y: e.y - 4, r: e.r * 0.8, t: 0, life: 0.35, flat: true }); for (let i = 0; i < 18; i++) this.parts.push({ x: e.x + (Math.random() - 0.5) * e.r * 1.6, y: e.y - 4, vx: (Math.random() - 0.5) * 300, vy: -200 - Math.random() * 380, r: 4 + Math.random() * 6, color: th.hatch, life: 0.6, g: 1500 }); this.bump(16); break;
      case 'prof': word({ palloni: 'PALLA AVVELENATA!', corsa: 'DI CORSA!', palleggi: 'SU E GIÙ!', pioggia: 'TUTTI I PALLONI!', provette: 'ATTENTI ALL’ACIDO!', fulmini: 'ESPERIMENTO!', nube: 'OPS…', timbro: 'BOCCIATO!', convoca: 'BIDELLI!', righello: 'RIGHELLATA!', salto: 'HOP!', gessi: 'ATTENTI!', nota: 'NOTA SUL REGISTRO!', verifica: 'VERIFICA!', rabbia: 'ADESSO BASTA!' }[e.k], e.x, e.y - 30, th.red, e.k === 'rabbia' ? 90 : 52); if (e.k === 'rabbia') this.bump(18); break;
      case 'evento': word({ luce: 'SALTA LA LUCE!', incendio: 'ANTINCENDIO!', bidello: 'PASSA IL BIDELLO!', merenda: 'MERENDA!', verifica: 'VERIFICA!' }[e.k], e.x, e.y, th.red, 84); break;
      case 'trasloco': word('LA CATTEDRA SI SPOSTA!', e.x, e.y - 60, th.red, 50); break;
      case 'buu': word('BUUU!', e.x, e.y - 20, col, 58); this.rings.push({ x: e.x, y: e.y + 20, r: 110, t: 0, life: 0.3, flat: true }); break;
      case 'oggettorotto': burst(16, e.x, e.y, e.k === 'cestino' ? '#8fd8ff' : '#ff9340', 420, 220, 7); word(e.k === 'cestino' ? 'STONK!' : 'CRAC!', e.x, e.y - 50, th.text, 44); this.bump(6); break;
      case 'gemmapresa': word('LA GEMMA!', e.x, e.y - 40, col, 50); break;
      case 'gemmacentro': burst(14, e.x, e.y, '#12b5a0', 300, 80, 5); break;
      case 'preso': word('ZAINO!', e.x, e.y - 40, col, 46); break;
      case 'segna': word('PUNTO!', e.x, e.y - 40, TEAMS[e.team].color, 96); burst(30, e.x, e.y + 40, TEAMS[e.team].color, 600, 260, 8); this.bump(12); break;
      case 'tornato': burst(10, e.x, e.y, TEAMS[e.team].color, 260, 80, 5); break;
      case 'acido': burst(16, e.x, e.y, '#7ddc3f', 380, 200, 7); break;
      case 'zap': this.zaps = [...(this.zaps || []), { x: e.x, t: 0.22 }]; this.bump(8); break;
      case 'king': word('CATTEDRA!', e.x, e.y - 50, col, 46); break;
      case 'flip': burst(8, e.x, e.y, th.hatch, 260, 60, 5); break;
      case 'gift': word('DAL PUBBLICO!', e.x, 250, th.red, 54); break;
      case 'tifo': word(e.v ? 'BRAVI!' : 'BUUU!', 120 + Math.random() * (this.W - 240), 850, e.v ? '#0c9f55' : '#8a5a2b', 38); break;
      case 'erase': for (let i = 0; i < 16; i++) this.parts.push({ x: e.x + Math.random() * e.w, y: e.y + 10, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 120, r: 3 + Math.random() * 5, color: '#ff9db4', life: 0.9, g: 900 }); word('CANCELLATO!', e.x + e.w / 2, e.y - 24, '#e0608a', 44); break;
      case 'blob': burst(14, e.x, e.y, '#ffffff', 260, 120, 6); break;
      case 'glued': word('APPICCICATO', e.x, e.y - 120, th.text, 36); break;
      case 'shoot': burst(4, e.x, e.y, '#ffb400', 240, 0, 4); this.rings.push({ x: e.x + e.ax * 8, y: e.y + e.ay * 8, r: 16, t: 0, life: 0.07, star: true }); this.bump(e.weapon === 'pompa' ? 6 : 2); break;
      case 'spark': burst(5, e.x, e.y, this.th.line, 200, 60, 3); break;
      case 'block': burst(6, e.x, e.y, this.th.line, 220, 40, 3); break;
      case 'perfetta': word('OLÉ!', e.x, e.y - 42, '#098258', 54); break;
      case 'parry': word('PARATA!', e.x, e.y - 60, '#0aa3d9', 52); this.rings.push({ x: e.x, y: e.y, r: 44, t: 0, life: 0.25, star: true }); break;
      case 'guardbreak': word('CRAC!', e.x, e.y - 20, col, 54); break;
      case 'land': burst(4, e.x, e.y - 3, this.th.hatch, 130, 60, 4); break;
      case 'jump': if (e.dbl) this.rings.push({ x: e.x, y: e.y, r: 24, t: 0, life: 0.2, flat: true }); break;
      case 'break': case 'empty': burst(8, e.x, e.y, this.th.line, 200, 120, 4); break;
      case 'splash': burst(20, e.x, e.y, this.th.red, 420, 420, 7, 0.4); break;
      case 'spawn': if (pl && pl.type !== 'bot' && !this.sim.lobby && e.slot < 90) this.spots.set(e.slot, 1.1); burst(12, e.x, e.y - 45, col, 260, 0, 5); break;
      case 'crumble': for (let i = 0; i < 12; i++) this.parts.push({ x: e.x + Math.random() * e.w, y: e.y + 8, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 160, r: 4 + Math.random() * 6, color: '#ff7a5c', life: 0.8, g: 1500 }); word('CRAC!', e.x + e.w / 2, e.y - 20, th.red, 40); break;
      case 'thud': this.bump(5); burst(5, e.x, e.y, this.th.hatch, 180, 0, 4); break;
    }
  }
  // Le macchie si stendono a gruppi, dieci volte al secondo: toccare lo sfondo a ogni fotogramma costa molto.
  macchie() { for (const d of this.strati) { for (const [p, color, alpha] of this.coda) { d.globalAlpha = alpha; d.fillStyle = color; d.fill(p); } d.globalAlpha = 1; } this.coda = []; }
  bump(n) { if (!this.calm) this.shake = Math.min(24, this.shake + n); }

  splat(x, y, color, r, alpha = 0.55) {
    const n = 11, seed = Math.random() * 99;
    const at = (i) => { const a = (i / n) * TAU, q = r * (1 + jitter(seed + (i % n), 0.38)); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; };
    const p = new Path2D(); for (let i = 0; i <= n; i++) { const [ax, ay] = at(i), [bx, by] = at(i + 1), mx = (ax + bx) / 2, my = (ay + by) / 2; if (i) p.quadraticCurveTo(ax, ay, mx, my); else p.moveTo(mx, my); }
    this.coda.push([p, color, alpha]); if (this.coda.length > 60) this.macchie();
  }

  // --- fotogramma
  draw(match, dt, alpha, ui) {
    if (this.sim !== match.sim) this.setSim(match.sim);
    const R = match.phase === 'replay' ? match.replay : null;
    if (match.paused) dt = 0; else if (R) dt *= 0.4;
    this.time += dt;
    const c = this.ctx, th = this.th, sim = match.view || this.sim, boil = this.calm ? 0 : Math.floor(this.time * 8);
    c.setTransform(1, 0, 0, 1, 0, 0);
    const plain = this.bk > 1 ? this.flat : this.base; // a inquadratura larga basta la copia a grandezza giusta
    if (this.shake > 0.5) { c.fillStyle = th.paper; c.fillRect(0, 0, this.cv.width, this.cv.height); }
    this.shake = Math.max(0, this.shake - dt * 60);
    this.giro = (this.giro || 0) + 1; if (this.coda.length && this.giro % 6 === 0) this.macchie();
    const sh = this.shake;
    // Nel replay l'inquadratura si stringe sul colpo decisivo.
    const e = R ? Math.min(1, R.t / 30) : 0, W = this.W, H = this.H, C = R ? null : this.follow(match, sim, dt), z = R ? 1 + 0.75 * e * e * (3 - 2 * e) : C.z, s = this.s * z;
    const aim = R ? R.focus : C, fx = Math.max(W / 2 / z, Math.min(W - W / 2 / z, aim.x)), fy = Math.max(H / 2 / z, Math.min(H - H / 2 / z, aim.y));
    c.setTransform(s, 0, 0, s, this.s * (W / 2 - fx * z) + (Math.random() - 0.5) * sh * this.s, this.s * (H / 2 - fy * z) + (Math.random() - 0.5) * sh * this.s);
    c.drawImage(z > 1.01 ? this.base : plain, 0, 0, W, H);
    c.lineCap = c.lineJoin = 'round';
    for (const p of sim.allPlats) if (p.flip) this.paintFlip(c, p); else if (p.gone) this.paintGone(c, p); else if (p.crumble) this.paintCracked(c, p); else if (p.move) this.paintPencil(c, p); else this.paintRuler(c, p);
    for (const f of sim.arena.fans || []) this.paintFan(c, f, sim.time);
    if (sim.porte) sim.porte.forEach((p, i) => this.paintPorta(c, p, i));
    if(match.phase==='fight'){match.ambiente?.disegna(c,sim);match.festa?.disegna(c,sim);}
    for (const r of sim.ripari || []) this.paintRiparo(c, r, sim);
    if (sim.meta) this.paintBell(c, sim.meta, dt);
    if (sim.desk) this.paintDesk(c, sim.desk, mulberry(5));
    for (const g of sim.glue) this.paintGlue(c, g);
    if (sim.bags) for (const b of sim.bags) { c.strokeStyle = TEAMS[b.team].color; c.lineWidth = 4; c.setLineDash([10, 8]); c.beginPath(); c.ellipse(b.hx, b.hy, 52, 11, 0, 0, TAU); c.stroke(); c.setLineDash([]); if (b.by === null) drawBag(c, b.x, b.y - (b.t > 0 ? 0 : Math.abs(Math.sin(this.time * 3)) * 6), TEAMS[b.team].color, 1.25); }
    if (sim.tesoro) { sim.tesoro.basi.forEach(([x, y], t) => { c.fillStyle = c.strokeStyle = TEAMS[t].color; c.globalAlpha = 0.18; c.fillRect(x - 56, y - 120, 112, 120); c.globalAlpha = 1; c.lineWidth = 5; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(x - 56, y); c.lineTo(x - 56, y - 120); c.moveTo(x + 56, y); c.lineTo(x + 56, y - 120); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(x, y - 120); c.lineTo(x, y - 178); c.lineTo(x + 44, y - 160); c.lineTo(x, y - 144); c.fill(); c.stroke(); }); if (sim.tesoro.by === null) drawTesoro(c, sim.tesoro.x, sim.tesoro.y - 40 + Math.sin(this.time * 3) * 5, 24, this.time, th.line); }
    if (sim.palla?.on) { const x = sim.palla.x, y = sim.arena.solids[0].y; c.strokeStyle = th.red; c.lineWidth = 7; c.setLineDash([26, 20]); c.globalAlpha = sim.time > sim.palla.secs - 4 && !this.calm && Math.floor(sim.time * 6) % 2 ? 0.25 : 0.75; c.beginPath(); c.moveTo(x, y); c.lineTo(x, 190); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; for (const t of [0, 1]) { c.fillStyle = TEAMS[t].color; c.globalAlpha = 0.5; c.fillRect(t ? x + 4 : sim.arena.closed?.x0 ?? 0, y - 3, this.W / 2 - 4, 7); c.globalAlpha = 1; } }
    for (const m of sim.mines) { drawIcon(c, 'mine', m.x, m.y - 5, th.line, th.paper); if (m.arm <= 0 && Math.floor(this.time * 5) % 2) { c.fillStyle = '#ff5a3c'; c.beginPath(); c.arc(m.x, m.y - 13, 6, 0, TAU); c.fill(); } }

    for (const p of sim.pickups) {
      if (p.life < 4 && Math.floor(p.life * 6) % 2) continue;
      if (p.kind === 'palla') { drawPalla(c, p.x, p.y - 17, p.x * 0.05, th.chalk ? '#2b2b36' : th.line); continue; }
      const y = p.y - 16 + (p.rest ? Math.sin(this.time * 4 + p.id) * 3 : 0);
      c.fillStyle = WEAPONS[p.kind]?.crazy || ITEMS[p.kind] ? '#ffb3dd' : '#f2ff3d'; c.globalAlpha = th.chalk ? 0.3 : 0.75; c.beginPath(); c.ellipse(p.x + 2, y, 46, 17, -0.08, 0, TAU); c.fill(); c.globalAlpha = 1;
      drawIcon(c, p.kind, p.x, y + 3, th.line, th.paper);
      if (!p.rest) { c.strokeStyle = th.line; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x - 20, y - 14); c.lineTo(p.x, y - 58); c.lineTo(p.x + 20, y - 14); c.stroke(); c.fillStyle = th.red; c.beginPath(); c.arc(p.x, y - 56, 32, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); }
    }

    if (sim.gemma) drawGemma(c, { ...sim.gemma, flash: sim.gemma.flash > sim.time ? this.time + 1 : 0 }, this.time, this.calm, th.line, th.paper, sim.gemma.male ? tr('Maledetta') : eroeDi(sim.gemma.eroe).name);
    for (const d of this.dolls) { d.step(dt, sim); d.draw(c, d.eroe ? coloreEroe(d.eroe, th.chalk) : this.ink(d.pl), th.paper); }
    if (sim.lobby) this.dolls = this.dolls.filter((d) => d.t < 1.4);

    const names = [], crowded = sim.fighters.filter((f) => f.foe && f.alive).length > 3;
    for (const f of sim.fighters) {
      const pl = match.get(f.slot);
      if (f.ghost && pl && pl.type !== 'bot') names.push({ t: pl.name, x: f.x, y: f.y - 92, c: this.ink(pl), a: 0.6, s: pl.ink });
      if (f.ghost && pl) { const x = f.px + (f.x - f.px) * alpha, y = f.py + (f.y - f.py) * alpha; c.globalAlpha = 0.62; drawGhost(c, x, y, { color: this.ink(pl), paper: th.paper, hat: pl.hat, art: pl.art, facing: f.facing, time: this.time + f.slot, boo: f.boo > 3.4 }); c.globalAlpha = 1; continue; }
      if (!f.alive || !pl) continue;
      if(!this.calm && f.dash>0 && pl.stile){
        c.save();c.strokeStyle=this.ink(pl);c.lineWidth=4;c.globalAlpha=.6;
        for(let i=0;i<pl.stile;i++){c.beginPath();c.moveTo(f.x,f.y-25-i*12);c.lineTo(f.x-f.dashDir*(55+15*i),f.y-25-i*12);c.stroke();}
        c.restore();
      }
      if(match.festa?.id==='nascondino'&&match.phase==='fight'&&f.slot!==match.festa.ruolo&&f.onGround&&Math.abs(f.vx)<8&&!f.atk&&!f.stun){
        c.fillStyle='#d5ad76';c.strokeStyle=th.line;c.fillRect(f.x-32,f.y-60,64,60);c.strokeRect(f.x-32,f.y-60,64,60);continue;
      }
      const K = f.K, g = { ...f, weapon: f.weapon?.kind, x: f.px + (f.x - f.px) * alpha, y: f.py + (f.y - f.py) * alpha, cheer: match.phase === 'final' || (match.phase === 'end' && match.isWinner(f.slot) && f.onGround) };
      if(!this.calm&&match.phase==='count'&&match.el<.7){
        const k=Math.max(0,1-match.el/.7);
        g.y-=Math.abs(Math.sin(k*Math.PI))*(24+(pl.ink%4)*8);
      }
      if(g.cheer&&!this.calm&&pl.stile)g.y-=Math.abs(Math.sin(this.time*(3+pl.stile)))*pl.stile*7;
      if (f.malato && dt && !this.calm && Math.random() < 0.12) this.parts.push({ x: g.x + (Math.random() - 0.5) * 30, y: g.y - 60 - Math.random() * 40, vx: 0, vy: -50, r: 4 + Math.random() * 3, color: '#7ddc3f', life: 0.6, g: -60 });
      const col = f.eroe ? coloreEroe(f.eroe, th.chalk) : f.malato ? (th.chalk ? '#a8ea74' : '#4a8f1c') : this.ink(pl), P = pose(g, this.time), rage = f.fury >= 100;
      if (f.charge > 0.12) { const k = Math.min(1, f.charge / CHARGE), j = k >= 1 && !this.calm ? (Math.random() - 0.5) * 4 : 0; for (const q of [P.head, P.neck, P.hip, P.sh]) q[0] += j - f.facing * 5 * k; }
      if (pl.team !== null) { c.fillStyle = TEAMS[pl.team].color; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(g.x, g.y + 3, 32, 7, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
      c.save(); if (K !== 1) { c.translate(g.x, g.y); c.scale(K, K); c.translate(-g.x, -g.y); }
      const sp = f.sp; if (sp) { // le mosse speciali girano tutto il corpo
        if (sp.id === 'capriola') { c.translate(g.x, g.y - 30); c.rotate((sp.dir * sp.t * TAU) / 0.44); c.scale(0.86, 0.86); c.translate(-g.x, -(g.y - 36)); }
        if (sp.id === 'scivolata') { c.translate(g.x + sp.dir * 26, g.y - 8); c.rotate(-sp.dir * 1.12); c.translate(-g.x, -g.y); }
        if (sp.id === 'piroetta') { this.spin(c, g.x, g.y, col); c.translate(g.x, 0); c.scale(Math.cos(sp.t * 38) || 0.1, 1); c.translate(-g.x, 0); }
        if (sp.id === 'schianto' && sp.t > 0.26) { c.strokeStyle = col; c.globalAlpha = 0.4; c.lineWidth = 5; c.beginPath(); for (const q of [-20, 0, 20]) { c.moveTo(g.x + q, g.y - 110); c.lineTo(g.x + q, g.y - 170); } c.stroke(); c.globalAlpha = 1; }
      }
      if (rage) this.aura(c, g.x, g.y);
      if (f.magnet > 0) { c.strokeStyle = th.red; c.lineWidth = 3; for (let i = 0; i < 3; i++) { const k = 1 - ((this.time * 1.4 + i / 3) % 1); c.globalAlpha = (1 - k) * 0.7; c.beginPath(); c.arc(g.x, g.y - 45, 40 + k * 130, 0, TAU); c.stroke(); } c.globalAlpha = 1; }
      if (f.coffee > 0 && Math.random() < 0.3 && dt) this.parts.push({ x: g.x + (Math.random() - 0.5) * 20, y: g.y - 95, vx: 0, vy: -60, r: 4, color: '#a9743f', life: 0.4, g: -100 });
      if (f.male > 0 && dt && !this.calm) for (let i = 0; i < 2; i++) this.parts.push({ x: g.x + (Math.random() - 0.5) * 46 * K, y: g.y - Math.random() * 90 * K, vx: 0, vy: -120, r: 5 + Math.random() * 6, color: Math.random() < 0.5 ? '#5b2a75' : '#b48aff', life: 0.45, g: -160 });
      if (match.mira && !R && pl.type !== 'bot' && !f.boss && !f.foe && f.weapon && !f.blocking && f.stun <= 0 && (match.phase === 'fight' || match.phase === 'lobby')) this.lineaMira(c, sim, f, col);
      if (f.dash > 0) for (let i = 3; i > 0; i--) { c.globalAlpha = 0.14 * (4 - i); drawPose(c, pose({ ...g, x: g.x - f.dashDir * i * 24 }, this.time), { color: col, paper: th.paper, hat: pl.hat, facing: f.facing, seed: i, eroe: f.eroe }); c.globalAlpha = 1; }
      if (f.atk && !f.atk.m.sp && f.atk.t > f.atk.m.start && f.atk.t < f.atk.m.start + f.atk.m.active + 0.05) this.swoosh(c, f, g, col);
      c.globalAlpha = f.invuln > 0 && f.dash <= 0 && Math.floor(this.time * 14) % 2 ? 0.45 : pl.connected ? 1 : 0.35;
      drawPose(c, P, { color: f.flash > 0.05 ? th.red : col, paper: th.paper, hat: pl.hat, art: pl.art, veste: pl.veste, facing: f.facing, seed: boil + f.slot * 31, weapon: g.weapon, eroe: f.eroe, hurt: f.stun > 0 || f.broken > 0, fury: rage && !g.weapon ? this.time + 1 : 0 });
      if (f.charge > 0.12) { const k = Math.min(1, f.charge / CHARGE); c.strokeStyle = k >= 1 ? th.red : col; c.lineWidth = 5; c.beginPath(); c.arc(g.x, g.y - 46, 58, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); }
      c.globalAlpha = 1;
      if (f.blocking) {
        c.strokeStyle = col; c.lineWidth = 2 + (f.guard / 100) * 5; c.beginPath(); c.arc(g.x + f.facing * 4, g.y - 48, 46, f.facing > 0 ? -1 : Math.PI - 1, f.facing > 0 ? 1 : Math.PI + 1); c.stroke();
      }
      if (f.freddo > 0.25 || (f.glued > 0.5 && f.stun > 0.5)) { c.fillStyle = '#8fd8ff'; c.globalAlpha = Math.min(0.55, f.stun > 0.4 ? 0.55 : f.freddo * 0.5); c.beginPath(); c.roundRect(g.x - 27, g.y - 98, 54, 100, 12); c.fill(); c.globalAlpha = 1; }
      if (f.broken > 0) for (let i = 0; i < 3; i++) { const a = this.time * 6 + (i * TAU) / 3; this.star(c, P.head[0] + Math.cos(a) * 24, P.head[1] - 22 + Math.sin(a) * 7, 7, '#ffc400', th.line); }
      if (sim.tesoro?.by === f.slot) drawTesoro(c, g.x, g.y - 166, 19, this.time, th.line);
      const bag = sim.bags?.find((b) => b.by === f.slot); if (bag) drawBag(c, g.x - f.facing * 17, g.y - 34, TEAMS[bag.team].color, 0.95);
      c.restore();
      if (f.foe && f.hp < f.hpMax) { const y = g.y - 128 * K; c.fillStyle = th.paper; c.fillRect(g.x - 27, y - 32, 54, 8); c.fillStyle = th.red; c.fillRect(g.x - 27, y - 32, (54 * f.hp) / f.hpMax, 8); c.strokeStyle = th.line; c.lineWidth = 2; c.strokeRect(g.x - 27, y - 32, 54, 8); }
      const top = g.y - (pl.hat > 7 ? 134 : pl.hat || pl.art ? 126 : 108) * K; if (!(f.foe && crowded)) names.push({ t: pl.chi ? pl.chi : f.boss || f.foe ? tr(pl.name) : pl.name, x: g.x, y: top, c: this.ink(pl), s: pl.ink, vita: sim.lobby && !R ? f : null });
      if (match.phase === 'count' && !f.boss && !f.foe && pl.type !== 'bot') this.spots.set(f.slot, 0.35);
      const seen = this.spots.get(f.slot); if (seen > 0) { this.spots.set(f.slot, seen - dt); this.arrow(c, g.x, g.y, top - 34, col); }
      if (g.y < 8) { c.fillStyle = col; c.beginPath(); c.moveTo(g.x, 118); c.lineTo(g.x - 14, 140); c.lineTo(g.x + 14, 140); c.fill(); }
    }

    this.note = this.note.filter((n, i) => { if (i || R) return true; if ((n.t -= dt) <= 0) return false; // una alla volta
      c.save(); c.globalAlpha = Math.min(1, n.t * 2.5); const px = 26 * Math.min(1.25, this.W / 1600); c.font = `${px}px ${HAND}`; c.textAlign = 'center'; const w = c.measureText(n.txt).width + 34, x = Math.max(w / 2 + 14, Math.min(this.W - w / 2 - 14, n.x)), y = Math.max(230, n.y); c.fillStyle = th.paper; c.strokeStyle = th.red; c.lineWidth = 3.4; c.beginPath(); c.roundRect(x - w / 2, y - px * 1.6, w, px * 1.75, 10); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(n.x, y + px * 0.2); c.lineTo(n.x, y + px * 1.25); c.moveTo(n.x - 8, y + px * 0.85); c.lineTo(n.x, y + px * 1.25); c.lineTo(n.x + 8, y + px * 0.85); c.stroke(); c.fillStyle = th.text; c.fillText(n.txt, x, y - px * 0.4); c.restore(); return true; });
    this.labels(this.strato(sim.lobby && !R) || c, names, z, dt);
    if (sim.wetT > 0 && dt && !this.calm) { for (let i = 0; i < 5; i++) this.parts.push({ x: Math.random() * this.W, y: 0, vx: -40, vy: 900, r: 3, color: '#7cc7ff', life: 1.2, g: 300 }); for (const s of sim.arena.solids) if (s.y > 200) { c.fillStyle = '#7cc7ff'; c.globalAlpha = 0.5; c.fillRect(s.x, s.y - 3, s.w, 6); c.globalAlpha = 1; } }
    if ((sim.mut?.has('buio') || sim.darkT > 0) && match.phase !== 'final') this.night(c, sim, match);
    this.paintWiper(c, sim);
    for (const s of sim.spinners) this.paintSpinner(c, s);
    this.markY = (match.coop ? 186 : 118) * ((sim.W || W) / 1600);
    for (const q of sim.rain) this.paintRain(c, q);
    this.drawShots(c, sim, th, alpha, match);
    this.drawInk(c, sim, th);
    this.raggi = this.raggi.filter((r) => { r.t += dt; const k = 1 - r.t / r.life; if (k <= 0) return false; this.raggio(c, r, k); return true; });
    this.zaps = (this.zaps || []).filter((z) => { // fulmini degli esperimenti
      z.t -= dt; if (z.t <= 0) return false; for (const [w, k] of [[26, '#8fd8ff'], [9, '#ffffff']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(z.x, 0); for (let y = 60; y < this.H; y += 60) c.lineTo(z.x + (Math.random() - 0.5) * 46, y); c.stroke(); } return true;
    });
    if (sim.king !== null && sim.king !== undefined && sim.desk) { const k = sim.fighters.find((f) => f.slot === sim.king); if (k?.alive) { c.fillStyle = '#ffd42e'; c.strokeStyle = th.line; c.lineWidth = 2.6; const x = k.x, y = k.y - 150 * k.K + Math.sin(this.time * 5) * 4; c.beginPath(); for (const [i, [a, b]] of [[-16, 8], [-19, -9], [-8, 0], [0, -14], [8, 0], [19, -9], [16, 8]].entries()) c[i ? 'lineTo' : 'moveTo'](x + a, y + b); c.closePath(); c.fill(); c.stroke(); } }
    this.drawFx(c, dt, sim);
    c.setTransform(this.u, 0, 0, this.u, 0, 0);
    if (match.phase !== 'lobby' && !R) this.hud(c, match, dt);
    if (match.ballot) this.ballot(c, match.ballot, match.tally(), match.coop);
    this.banner(c, match, ui);
  }

  // Al buio: ognuno ha la sua pozza di luce; razzi, bombe ed esplosioni rischiarano.
  night(c, sim, match) {
    const D = this.dark, d = D.getContext('2d'), q = 0.5, T = c.getTransform();
    if (D.width !== Math.ceil(this.cv.width * q)) { D.width = Math.ceil(this.cv.width * q); D.height = Math.ceil(this.cv.height * q); }
    d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, D.width, D.height);
    d.fillStyle = `rgba(9,11,24,${match.phase === 'end' ? 0.6 : 0.955})`; d.fillRect(0, 0, D.width, D.height);
    d.setTransform(T.a * q, 0, 0, T.d * q, T.e * q, T.f * q); d.globalCompositeOperation = 'destination-out';
    const light = (x, y, r, a = 1) => { const g = d.createRadialGradient(x, y, r * 0.35, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const f of sim.fighters) if (f.alive) light(f.x, f.y - 55 * f.K, (f.fury >= 100 ? 270 : 215) * Math.max(0.8, f.K));
    for (const s of sim.shots) light(s.x, s.y, s.kind === 'razzo' ? 170 : s.kind === 'fiamma' ? 130 : 90, s.kind === 'fiamma' ? 0.4 : 0.9);
    for (const p of sim.pickups) light(p.x, p.y - 16, 70, 0.75);
    for (const r of this.rings) if (r.boom) light(r.x, r.y, r.r * 2.6);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(D, 0, 0, this.cv.width, this.cv.height); c.restore();
  }

  // La scheda di voto del pubblico.
  ballot(c, b, n, low) {
    const th = this.th, w = 168, x0 = W / 2 - w * 1.5 - 12, y = low ? 176 : 122;
    c.fillStyle = th.paper; c.strokeStyle = th.line; c.lineWidth = 3; c.beginPath(); c.roundRect(x0 - 16, y, w * 3 + 56, 116, 10); c.fill(); c.stroke();
    c.font = `24px ${HAND}`; c.textAlign = 'center'; c.fillStyle = th.text; c.fillText('Il pubblico vota: cosa cade?', W / 2, y + 26);
    c.fillStyle = th.red; c.fillRect(x0 - 4, y + 104, (w * 3 + 32) * Math.max(0, b.t / 6), 5);
    b.o.forEach((k, i) => {
      const x = x0 + i * (w + 12), best = n[i] > 0 && n[i] === Math.max(...n);
      if (best) { c.fillStyle = '#f2ff3d'; c.globalAlpha = th.chalk ? 0.35 : 1; c.beginPath(); c.roundRect(x, y + 36, w, 62, 8); c.fill(); c.globalAlpha = 1; }
      drawIcon(c, k, x + 40, y + 70, th.line, th.paper, ITEMS[k] || k === 'matite' ? 1 : 0.75);
      c.textAlign = 'left'; c.fillStyle = th.text; c.font = `21px ${HAND}`; c.fillText(giftName(k), x + 78, y + 62, w - 82);
      c.font = `900 30px ${DISPLAY}`; c.fillStyle = th.red; c.fillText(String(n[i]), x + 78, y + 92);
    });
  }

  // Fiammata scarabocchiata dietro a chi ha la Furia pronta.
  aura(c, x, y) {
    const t = this.calm ? 0 : Math.floor(this.time * 12), n = 13;
    for (const [k, col] of [[1, '#ff8a1f'], [0.72, '#ffd42e']]) {
      c.fillStyle = col; c.globalAlpha = 0.75; c.beginPath();
      for (let i = 0; i <= n * 2; i++) { const a = Math.PI + (i * Math.PI) / n, r = (i % 2 ? 40 : 60 + jitter(t + i * 2.3, 12)) * k; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 0.8, y - 46 + Math.sin(a) * r * 1.15); }
      c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  }

  // Inquadratura: abbraccia chi è in gioco, con un po' d'aria; si allarga in fretta e si stringe piano.
  follow(match, sim, dt) {
    const C = this.cam, W = sim.W || this.W, H = sim.H || this.H; let z = 1, x = W / 2, y = H / 2;
    if (C.on && !this.calm && !this.lite && !sim.lobby && !sim.meta && (match.phase === 'fight' || match.phase === 'end')) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const f of sim.fighters) { if (!f.alive && !(f.ghost && match.get(f.slot)?.type !== 'bot')) continue; const h = (f.BH || 88) + 40; x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); y0 = Math.min(y0, f.y - h); y1 = Math.max(y1, f.y); }
      if (x1 >= x0) { const top = match.coop || match.aCasa ? 330 : 230; z = Math.max(1, Math.min(1.5, W / (x1 - x0 + 620), H / (y1 - y0 + top + 170))); x = (x0 + x1) / 2; y = (y0 - top + y1 + 170) / 2; }
    }
    const k = 1 - Math.exp(-dt * (z < C.z ? 5 : 1.3)), m = 1 - Math.exp(-dt * 3.2); C.z += (z - C.z) * k; if (C.z < 1.004) C.z = 1; C.x += (x - C.x) * m; C.y += (y - C.y) * m;
    return C;
  }

  /** Fa vedere dov'è un giocatore: freccia grande sopra la testa e cerchio ai piedi. */
  spot(slot) { this.spots.set(slot, 1.6); }
  arrow(c, x, y, top, col) {
    const b = this.calm ? 0 : Math.abs(Math.sin(this.time * 7)) * 14, k = this.W / 1600; c.save(); c.translate(x, top - b); c.scale(k, k); c.fillStyle = col; c.strokeStyle = this.th.paper; c.lineWidth = 6; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-26, -30); c.lineTo(-11, -30); c.lineTo(-11, -58); c.lineTo(11, -58); c.lineTo(11, -30); c.lineTo(26, -30); c.closePath(); c.stroke(); c.fill(); c.restore();
    c.strokeStyle = col; c.lineWidth = 5; const q = this.calm ? 0.5 : (this.time * 1.6) % 1; c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(x, y, 30 + q * 60, 8 + q * 12, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
  }

  // Nomi: se due si pestano, uno sale e una lineetta dice di chi è.
  /** Prima della partita nomi e barre della vita stanno su un foglio sopra ai pulsanti, così non li copre niente. */
  strato(on) {
    const v = this.sopra; if (!v) return null; if (v.hidden === !!on) v.hidden = !on; if (!on) return null;
    if (v.width !== this.cv.width || v.height !== this.cv.height) { v.width = this.cv.width; v.height = this.cv.height; } const c = v.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, v.width, v.height); c.setTransform(this.s, 0, 0, this.s, 0, 0); c.lineCap = c.lineJoin = 'round'; return c;
  }

  labels(c, list, z = 1, dt = 0) {
    c.nomi = true; const size = ((this.big ? 33 : 25) * Math.min(1.3, this.W / 1600)) / Math.sqrt(z), h = size * 1.02 + (list.some((n) => n.vita) ? 24 : 0), done = []; c.font = `${size}px ${HAND}`; c.textAlign = 'center';
    for (const n of list.sort((a, b) => b.y - a.y)) {
      n.d = n.s === undefined ? 0 : size * 0.8; n.m = (c.measureText(n.t).width + n.d) / 2 + 5; n.w = Math.max(n.vita ? 58 : 0, n.m); n.y0 = n.y;
      for (let i = 0; i < 12; i++) { const hit = done.find((o) => Math.abs(o.x - n.x) < o.w + n.w && Math.abs(o.y - n.y) < h); if (!hit) break; n.y = hit.y - h; }
      done.push(n);
    }
    for (const n of done) if (n.y0 - n.y > h * 1.2) { c.strokeStyle = n.c; c.lineWidth = 2; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(n.x, n.y + 5); c.lineTo(n.x, n.y0 + 6); c.stroke(); c.globalAlpha = 1; }
    for (const n of done) { c.globalAlpha = n.a || 1; c.lineWidth = 6; c.strokeStyle = this.th.paper; const x = n.x + n.d / 2; c.strokeText(n.t, x, n.y); c.fillStyle = n.c; c.fillText(n.t, x, n.y); if (n.d) drawSegno(c, n.s, n.x - n.m + 5 + n.d * 0.36, n.y - size * 0.3, size * 0.66, n.c, this.th.paper); c.globalAlpha = 1; if (n.vita) this.barraVita(c, n.vita, n.x, n.y - size * 0.86, dt); }
    c.nomi = false;
  }

  label(c, txt, x, y, col) {
    c.font = `${24 * Math.min(1.3, this.W / 1600)}px ${HAND}`; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = this.th.paper; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y);
  }

  spin(c, x, y, col) { c.strokeStyle = col; c.lineWidth = 5; for (let i = 0; i < 3; i++) { const a = this.time * 26 + i * 2.1; c.globalAlpha = 0.5; c.beginPath(); c.ellipse(x, y - 30 - i * 17, 62 + i * 8, 13, 0, a, a + 2.2); c.stroke(); } c.globalAlpha = 1; }

  swoosh(c, f, g, col) {
    const sword = f.atk.m.pose === 'fendente', r = sword ? 92 : 48, a = Math.atan2(f.aimY, f.aimX);
    c.strokeStyle = col; c.globalAlpha = 0.5;
    for (let i = 0; i < 3; i++) {
      c.lineWidth = 5 - i * 1.4; c.beginPath();
      if (sword) c.arc(g.x, g.y - 54, r - i * 14, a - (f.facing > 0 ? 1.5 : -0.7), a + (f.facing > 0 ? 0.7 : -1.5) + (f.facing > 0 ? 0 : 2.2), false);
      else { const o = (i - 1) * 11, bx = g.x - Math.sin(a) * o, by = g.y - 52 + Math.cos(a) * o; c.moveTo(bx + Math.cos(a) * 18, by + Math.sin(a) * 18); c.lineTo(bx + Math.cos(a) * (r + 14), by + Math.sin(a) * (r + 14)); }
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  /** Solo prima della partita: la vita sopra la testa. Il pezzo appena perso resta rosso un attimo, con accanto quanto era. */
  barraVita(c, f, x, y, dt) {
    const th = this.th, w = 100, h = 16, l = x - w / 2, t = y - h - 2; let v = this.vite.get(f.slot); if (!v) this.vite.set(f.slot, v = { hp: f.hp, scia: f.hp, perso: 0, t: 0 });
    if (f.hp > v.hp) Object.assign(v, { scia: f.hp, perso: 0, t: 0 }); else if (f.hp < v.hp - 0.01) { v.perso = (v.t > 0 ? v.perso : 0) + v.hp - f.hp; v.t = 1.3; } v.hp = f.hp; v.t = Math.max(0, v.t - dt); if (v.t < 0.8) v.scia += (f.hp - v.scia) * Math.min(1, dt * 7);
    const k = (q) => Math.max(0, Math.min(1, q / f.hpMax)) * w; c.save(); c.fillStyle = th.paper; c.fillRect(l - 5, t - 5, w + 10, h + 9); c.fillStyle = '#d9dfec'; c.fillRect(l, t, w, h); c.fillStyle = th.red; c.fillRect(l, t, k(v.scia), h); c.fillStyle = f.hp > f.hpMax * 0.5 ? '#3fae5a' : f.hp > f.hpMax * 0.25 ? '#ffb01f' : '#ff7a3c'; c.fillRect(l, t, k(f.hp), h);
    c.strokeStyle = th.line; c.lineWidth = 2.4; c.strokeRect(l, t, w, h);
    if (v.t > 0 && v.perso >= 0.5) { c.globalAlpha = Math.min(1, v.t * 3); c.font = `900 27px ${DISPLAY}`; c.textAlign = 'left'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = th.paper; const s = `−${Math.round(v.perso)}`; c.strokeText(s, l + w + 9, t + 17); c.fillStyle = th.red; c.fillText(s, l + w + 9, t + 17); }
    c.restore();
  }

  /** Raggi, scariche e funi: linee che durano un attimo. */
  raggio(c, r, k) {
    c.save(); c.lineCap = 'round'; const riga = (w, col, a = 1) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(r.x, r.y); c.lineTo(r.x1, r.y1); c.stroke(); };
    if (r.k === 'cometa') { riga(r.w * 2.6 * k, '#ffb52e', 0.45); riga(r.w * 1.6 * k, '#ffe58a', 0.9); riga(r.w * 0.8 * k, '#ffffff'); }
    if (r.k === 'fiamme') { for (let i = 1; i < 26; i++) { const q = i / 26, z = 6 + q * 15; c.globalAlpha = 0.75 * k; c.fillStyle = i % 3 ? '#ff8a1f' : '#ffd42e'; c.beginPath(); c.arc(r.x + (r.x1 - r.x) * q + (Math.random() - 0.5) * z, r.y - 16 * (1 - q) + (r.y1 - r.y) * q + (Math.random() - 0.5) * z, z, 0, TAU); c.fill(); } }
    if (r.k === 'fune') { riga(3.6, this.th.chalk ? '#ffffff' : '#8a93a6'); this.star(c, r.x1, r.y1, 11, '#ffffff', this.th.line, 6, 0.5); }
    if (r.k === 'scossa') { c.strokeStyle = '#2f7bff'; for (const [w, col] of [[8, '#8fd8ff'], [3, '#ffffff']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(r.x, r.y); for (let i = 1; i < 6; i++) c.lineTo(r.x + ((r.x1 - r.x) * i) / 6 + (Math.random() - 0.5) * 34, r.y + ((r.y1 - r.y) * i) / 6 + (Math.random() - 0.5) * 34); c.lineTo(r.x1, r.y1); c.stroke(); } }
    c.restore();
  }

  star(c, x, y, r, fill, stroke, n = 5, inner = 0.45, rot = 0) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * inner : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2.4; c.stroke(); }
  }

  drawShots(c, sim, th, alpha, match) {
    for (const s of sim.shots) {
      const a = Math.atan2(s.vy, s.vx), pl = match.get(s.owner), col = pl ? this.ink(pl) : th.line;
      if (s.kind === 'colpo') { c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - Math.cos(a) * 26, s.y - Math.sin(a) * 26); c.stroke(); }
      if (s.kind === 'lancio') drawWeapon(c, s.weapon.kind, s.x, s.y, this.time * 22 * Math.sign(s.vx || 1), col, th.paper);
      if (s.kind === 'palla') { drawPalla(c, s.x, s.y, this.time * 11 * Math.sign(s.vx || 1), th.chalk ? '#2b2b36' : th.line); c.strokeStyle = col; c.globalAlpha = 0.5; c.lineWidth = 5; c.beginPath(); for (const q of [-12, 0, 12]) { c.moveTo(s.x - Math.cos(a) * 28, s.y - Math.sin(a) * 28 + q); c.lineTo(s.x - Math.cos(a) * 66, s.y - Math.sin(a) * 66 + q); } c.stroke(); c.globalAlpha = 1; }
      if (s.kind === 'preciso') { for (const [w, l, k] of [[7, 150, '#ffd42e'], [3, 110, '#ffffff']]) { c.strokeStyle = k; c.lineWidth = w; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - Math.cos(a) * l, s.y - Math.sin(a) * l); c.stroke(); } c.globalAlpha = 1; }
      if (s.kind === 'granata') { c.save(); c.translate(s.x, s.y); c.rotate(this.time * 14); c.fillStyle = '#2f7a3f'; c.strokeStyle = th.line; c.lineWidth = 2.6; c.beginPath(); c.roundRect(-9, -8, 18, 17, 6); c.fill(); c.stroke(); c.fillStyle = '#ffd42e'; c.fillRect(-4, -13, 8, 5); c.strokeRect(-4, -13, 8, 5); c.restore(); }
      if (s.kind === 'scossa') this.raggio(c, { k: 'scossa', x: s.x - Math.cos(a) * 40, y: s.y - Math.sin(a) * 40, x1: s.x, y1: s.y }, 1);
      if (s.kind === 'stella') { c.strokeStyle = th.line; c.lineWidth = 2; stella(c, s.x, s.y, 12, '#c3ccda', 4, 0.36, this.time * 26); }
      if (s.kind === 'gelo') { const k = Math.min(1, s.life / 0.5); c.globalAlpha = 0.35 + 0.4 * k; c.fillStyle = s.id % 3 ? '#bfeaff' : '#ffffff'; c.beginPath(); c.arc(s.x, s.y, 7 + (1 - k) * 15, 0, TAU); c.fill(); c.globalAlpha = 1; }
      if (s.kind === 'nero') { c.fillStyle = '#3a1f4d'; for (const [q, z] of [[0, 11], [16, 7], [28, 4]]) { c.beginPath(); c.arc(s.x - Math.cos(a) * q, s.y - Math.sin(a) * q, z, 0, TAU); c.fill(); } c.strokeStyle = '#d877dd'; c.lineWidth = 2; c.beginPath(); c.arc(s.x, s.y, 11, 0, TAU); c.stroke(); }
      if (s.kind === 'carta') { c.save(); c.translate(s.x, s.y); c.rotate(this.time * 26); drawCarta(c, 0, 0, 1.1); c.restore(); }
      if (s.kind === 'solare') { for (const [w, k] of [[13, '#ffb52e'], [5, '#fff6c9']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - Math.cos(a) * 34, s.y - Math.sin(a) * 34); c.stroke(); } }
      if (s.kind === 'padella') { c.save(); c.translate(s.x, s.y); c.rotate(this.time * 16); drawPadella(c, 0, 0, 18); c.restore(); }
      if (s.kind === 'ombrello') { drawWeapon(c, 'ombrello', s.x, s.y, this.time * 24, th.line, th.paper); this.parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, r: 4, color: '#8fd8ff', life: 0.25, g: 0 }); }
      if (s.kind === 'missile') { c.save(); c.translate(s.x, s.y); c.rotate(a); c.fillStyle = '#ffffff'; c.strokeStyle = th.line; c.lineWidth = 2.2; c.beginPath(); c.moveTo(13, 0); c.lineTo(4, -5); c.lineTo(-10, -5); c.lineTo(-15, -9); c.lineTo(-13, 0); c.lineTo(-15, 9); c.lineTo(-10, 5); c.lineTo(4, 5); c.closePath(); c.fill(); c.stroke(); c.fillStyle = th.red; c.beginPath(); c.moveTo(13, 0); c.lineTo(5, -4.6); c.lineTo(5, 4.6); c.closePath(); c.fill(); c.restore(); this.parts.push({ x: s.x - Math.cos(a) * 16, y: s.y - Math.sin(a) * 16, vx: 0, vy: -20, r: 5, color: th.hatch, life: 0.3, g: -60 }); }
      if (s.kind === 'gesso') { c.save(); c.translate(s.x, s.y); c.rotate(this.time * 16 + s.id); c.fillStyle = '#ffffff'; c.strokeStyle = th.line; c.lineWidth = 2; c.beginPath(); c.roundRect(-13, -5, 26, 10, 4); c.fill(); c.stroke(); c.restore(); }
      if (s.kind === 'oggetto') { c.save(); c.translate(s.x, s.y); c.rotate(this.time * 13 * Math.sign(s.vx || 1)); drawWeapon(c, s.di, 0, 0, 0, th.line, th.paper); c.restore(); }
      if (s.kind === 'pallone') { c.save(); c.translate(s.x, s.y); c.rotate(s.x * 0.03); c.fillStyle = '#ff8a1f'; c.strokeStyle = th.line; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill(); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(-22, 0); c.lineTo(22, 0); c.moveTo(0, -22); c.lineTo(0, 22); c.moveTo(-15, -16); c.quadraticCurveTo(-4, 0, -15, 16); c.moveTo(15, -16); c.quadraticCurveTo(4, 0, 15, 16); c.stroke(); c.restore(); }
      if (s.kind === 'provetta') { c.save(); c.translate(s.x, s.y); c.rotate(this.time * 9); c.strokeStyle = th.line; c.lineWidth = 2.6; c.fillStyle = '#eafcff'; c.beginPath(); c.moveTo(-5, -18); c.lineTo(5, -18); c.lineTo(5, -6); c.lineTo(15, 13); c.lineTo(-15, 13); c.lineTo(-5, -6); c.closePath(); c.fill(); c.fillStyle = '#7ddc3f'; c.beginPath(); c.moveTo(-9, 2); c.lineTo(9, 2); c.lineTo(15, 13); c.lineTo(-15, 13); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-5, -18); c.lineTo(5, -18); c.lineTo(5, -6); c.lineTo(15, 13); c.lineTo(-15, 13); c.lineTo(-5, -6); c.closePath(); c.stroke(); c.restore(); }
      if (s.kind === 'dardo') { c.strokeStyle = th.line; c.lineWidth = 4; const x = s.x - Math.cos(a) * 44, y = s.y - Math.sin(a) * 44; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(x, y); for (const q of [2.6, -2.6]) { c.moveTo(s.x, s.y); c.lineTo(s.x + Math.cos(a + q) * 13, s.y + Math.sin(a + q) * 13); } c.stroke(); c.strokeStyle = col; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); c.lineWidth = 9; c.stroke(); }
      if (s.kind === 'laser') { c.lineCap = 'round'; for (const [w, k] of [[11, '#e0263a'], [4, '#ffffff']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - Math.cos(a) * 58, s.y - Math.sin(a) * 58); c.stroke(); } }
      if (s.kind === 'fiamma') { const k = Math.min(1, s.life / 0.3), r = 7 + (1 - k) * 17; c.globalAlpha = 0.35 + 0.5 * k; c.fillStyle = k > 0.6 ? '#ffd42e' : k > 0.3 ? '#ff8a1f' : '#e0563a'; c.beginPath(); c.arc(s.x + (Math.random() - 0.5) * 5, s.y, r, 0, TAU); c.fill(); c.globalAlpha = 1; }
      if (s.kind === 'boomerang') drawWeapon(c, 'boomerang', s.x, s.y, this.time * 24, th.line, th.paper);
      if (s.kind === 'gomma') drawWeapon(c, 'gomma', s.x, s.y, this.time * 14, th.line, th.paper);
      if (s.kind === 'colla') { c.fillStyle = '#ffffff'; c.strokeStyle = th.line; c.lineWidth = 2.6; c.beginPath(); c.ellipse(s.x, s.y, 14, 10, a, 0, TAU); c.fill(); c.stroke(); }
      if (s.kind === 'bomba') {
        c.save(); c.translate(s.x, s.y); c.rotate(s.x * 0.05);
        c.fillStyle = s.life < 0.6 && Math.floor(s.life * 16) % 2 ? '#ff5a3c' : col; c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.fill();
        c.strokeStyle = th.line; c.lineWidth = 3; c.stroke(); c.beginPath(); c.moveTo(6, -9); c.lineTo(12, -18); c.stroke(); c.restore();
        this.star(c, s.x + 12, s.y - 20, 6 + Math.random() * 4, '#ffb400');
      }
      if (s.kind === 'razzo') {
        c.save(); c.translate(s.x, s.y); c.rotate(a); c.fillStyle = th.red; c.strokeStyle = th.line; c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(18, 0); c.lineTo(6, -8); c.lineTo(-16, -8); c.lineTo(-23, -14); c.lineTo(-20, 0); c.lineTo(-23, 14); c.lineTo(-16, 8); c.lineTo(6, 8); c.closePath(); c.fill(); c.stroke(); c.restore();
        this.parts.push({ x: s.x - Math.cos(a) * 24, y: s.y - Math.sin(a) * 24, vx: -s.vx * 0.1, vy: -20, r: 7, color: th.hatch, life: 0.4, g: -100 });
      }
    }
  }

  drawInk(c, sim, th) {
    if (sim.inkY === null) return;
    const t = this.calm ? 0 : this.time;
    c.fillStyle = th.red; c.globalAlpha = 0.92; c.beginPath(); c.moveTo(-40, this.H + 40);
    for (let x = -40; x <= this.W + 40; x += 20) c.lineTo(x, sim.inkY + Math.sin(x * 0.018 + t * 2) * 7 + Math.sin(x * 0.041 - t * 3) * 4);
    c.lineTo(this.W + 40, this.H + 40); c.closePath(); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = '#ffffff'; c.globalAlpha = 0.35; c.lineWidth = 4; c.beginPath();
    for (let x = -40; x <= this.W + 40; x += 20) c[x < -39 ? 'moveTo' : 'lineTo'](x, sim.inkY + 16 + Math.sin(x * 0.018 + t * 2) * 7);
    c.stroke(); c.globalAlpha = 1;
  }

  drawFx(c, dt, sim) {
    if (this.parts.length > 500) this.parts.splice(0, this.parts.length - 500);
    this.parts = this.parts.filter((p) => {
      p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const wall = p.stain && sim.solidAt(p.x, p.y);
      if (p.life <= 0 || wall) { if (p.stain) this.splat(p.x, p.y, p.color, p.r * 1.5); return false; }
      c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r * Math.min(1, p.life * 4), 0, TAU); c.fill();
      return true;
    });
    this.rings = this.rings.filter((r) => {
      r.t += dt; const k = r.t / r.life; if (k >= 1) return false;
      if (r.boom) { this.star(c, r.x, r.y, r.r * (0.55 + k * 0.5), k < 0.35 ? '#ffffff' : '#ffc21f', '#ff5a1f', 11, 0.68, r.x); this.star(c, r.x, r.y, r.r * 0.5 * (1 - k), '#ff5a1f', null, 9, 0.6, 1); }
      else if (r.star) this.star(c, r.x, r.y, r.r * (0.7 + k * 0.6), '#f2ff3d', this.th.line, 8, 0.45, r.x);
      else { c.strokeStyle = this.th.line; c.globalAlpha = 1 - k; c.lineWidth = 3; c.beginPath(); c.ellipse(r.x, r.y, r.r * (0.5 + k), 6 + k * 4, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
      return true;
    });
    this.words = this.words.filter((w) => {
      w.t += dt; if (w.t > 0.75) return false;
      const k = Math.min(1, w.t / 0.09), s = w.t < 0.09 ? 0.4 + k * 0.8 : 1.2 - Math.min(0.2, (w.t - 0.09) * 2);
      c.save(); c.translate(Math.max(120, Math.min(this.W - 120, w.x)), w.y - w.t * 34); c.rotate(w.rot); c.scale(s, s); c.globalAlpha = Math.min(1, (0.75 - w.t) * 6);
      c.font = `900 ${w.size}px ${DISPLAY}`; c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = this.th.paper; c.strokeText(w.txt, 0, 0); c.fillStyle = w.color; c.fillText(w.txt, 0, 0);
      c.restore(); return true;
    });
  }

  // Intestazione del foglio: nome, vita, vittorie segnate a stanghette. In tanti le schede si stringono.
  hud(c, match, dt) {
    const list = match.players.filter((p) => p.slot !== match.umano), n = Math.max(1, list.length), gap = n > 4 ? 14 : 24, cw = Math.min(350, (W - 36 - (n - 1) * gap) / n - (n > 4 ? 8 : 0)), x0 = W / 2 - (n * cw + (n - 1) * gap) / 2, slim = cw < 300, king = match.gioco === 'cattedra';
    if (match.coop) this.bossBar(c, match, dt);
    if (['contagio', 'caccia'].includes(match.gioco) && match.phase === 'fight' && match.sim.time > 0.8) { const S = this.sim, n = S.fighters.filter((q) => q.team === 0).length, t = match.gioco === 'caccia' ? `Ancora ${Math.max(0, Math.ceil(60 - S.time))} secondi` : `Sani: ${n}, ancora ${Math.max(0, Math.ceil(60 - S.time))} secondi`; c.font = `400 40px ${DISPLAY}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 10; c.strokeStyle = this.th.paper; c.strokeText(t, W / 2, 158); c.fillStyle = this.th.chalk ? '#a8ea74' : '#3f8f1d'; c.fillText(t, W / 2, 158); c.textAlign = 'left'; }
    if (match.aCasa) { const s = match.sim.score; c.textAlign = 'center'; c.lineJoin = 'round'; [0, 1].forEach((t) => { const txt = t ? `${s[1]}  ${TEAMS[1].name}` : `${TEAMS[0].name}  ${s[0]}`; c.textAlign = t ? 'left' : 'right'; c.font = `900 58px ${DISPLAY}`; c.lineWidth = 12; c.strokeStyle = this.th.paper; const x = W / 2 + (t ? 22 : -22); c.strokeText(txt, x, 170); c.fillStyle = TEAMS[t].color; c.fillText(txt, x, 170); }); c.textAlign = 'left'; }
    list.forEach((p, i) => {
      const x = x0 + i * (cw + gap), f = this.sim.fighters.find((g) => g.slot === p.slot), col = this.ink(p), th = this.th;
      const hp = f ? (f.hp * 100) / f.hpMax : 0; let sh = this.hpShown[p.slot] ?? 100; sh = sh < hp ? hp : Math.max(hp, sh - dt * 70); this.hpShown[p.slot] = sh;
      c.globalAlpha = f?.alive ? 1 : 0.42;
      c.fillStyle = th.paper; c.beginPath(); c.roundRect(x - 8, 10, cw + 16, 98, 8); c.fill();
      if (p.team !== null) { c.fillStyle = TEAMS[p.team].color; c.fillRect(x - 8, 10, cw + 16, 7); }
      c.save(); c.translate(x + (slim ? 18 : 26), slim ? 62 : 58); c.scale(slim ? 1 : 1.25, slim ? 1 : 1.25); c.lineWidth = 5; c.strokeStyle = col; c.fillStyle = f?.malato ? '#b7ec8c' : th.paper; c.beginPath(); c.arc(0, 0, 13.5, 0, TAU); c.fill(); c.stroke();
      c.lineWidth = 2.6; c.fillStyle = col; c.beginPath();
      if (f?.alive && p.art && !p.art.eyes) { /* faccia disegnata */ } else if (f?.alive) { c.arc(0.4, -1.5, 2.1, 0, TAU); c.arc(8, -1.5, 2.1, 0, TAU); c.fill(); } else { for (const ex of [-5, 5]) { c.moveTo(ex - 3, -4); c.lineTo(ex + 3, 2); c.moveTo(ex + 3, -4); c.lineTo(ex - 3, 2); } c.stroke(); }
      drawHat(c, p.hat, col, th.paper, 1); if (p.art) drawArt(c, p.art, col, 1); c.restore();
      c.font = `400 31px ${DISPLAY}`; c.textAlign = 'left'; c.fillStyle = col; const nx = x + (slim ? 42 : 58), B = this.big ? 1.2 : 1; if (p.ink !== undefined) drawSegno(c, p.ink, nx + 11, 34, 22, col); c.font = `400 ${31 * B}px ${DISPLAY}`; c.nomi = true; c.fillText(p.name, nx + 27, 45, slim ? cw - 111 : 150); c.nomi = false;
      if (match.aCasa) { /* il punteggio è di squadra, sta sotto */ } else if (king || (slim && !match.coop)) { c.textAlign = 'right'; c.font = `900 30px ${DISPLAY}`; c.fillText(king ? `${p.wins}″` : String(p.wins), x + cw - 2, 45); c.textAlign = 'left'; } else if (!match.coop) this.tally(c, x + cw - 4, 21, p.wins, col);
      // barra vita colorata a pennarello
      const bx = x + (slim ? 42 : 58), by = 54, bw = cw - (slim ? 44 : 62), bh = 19;
      c.fillStyle = th.fill; c.fillRect(bx, by, bw, bh);
      c.fillStyle = th.red; c.fillRect(bx, by, (bw * sh) / 100, bh);
      c.fillStyle = col; c.fillRect(bx, by, (bw * hp) / 100, bh);
      c.strokeStyle = th.paper; c.globalAlpha *= 0.28; c.lineWidth = 2; c.beginPath(); for (let k = 6; k < (bw * hp) / 100; k += 9) { c.moveTo(bx + k, by + bh); c.lineTo(bx + k + 5, by); } c.stroke();
      c.globalAlpha = f?.alive ? 1 : 0.42; c.strokeStyle = th.line; c.lineWidth = 2.6; c.strokeRect(bx, by, bw, bh);
      // barra della Furia
      const fu = f?.fury ?? p.fury, fy = by + bh + 4, full = fu >= 100, resta = full ? Math.max(0, Math.min(1, (f?.furyT ?? 5) / 5)) * 100 : fu, on = full && (this.calm || Math.floor(this.time * 7) % 2);
      c.fillStyle = th.fill; c.fillRect(bx, fy, bw, 10); c.fillStyle = full ? (on ? '#ffd42e' : th.red) : '#ff8a1f'; c.fillRect(bx, fy, (bw * (f?.eroe ? (f.eroeT > 1e6 ? 1 : f.eroeT / (f.eroeMax || EROE_T)) * 100 : resta)) / 100, 10); c.lineWidth = 2; c.strokeRect(bx, fy, bw, 10);
      if (full) { c.font = `900 24px ${DISPLAY}`; c.textAlign = 'right'; c.lineWidth = 6; c.strokeStyle = th.paper; const ft = tr('FURIA!') + ` ${Math.max(1, Math.ceil(f?.furyT ?? 5))}`; c.strokeText(ft, bx + bw, 107); c.fillStyle = th.red; c.fillText(ft, bx + bw, 107); c.textAlign = 'left'; }
      if (f?.male > 0) { c.font = `900 22px ${DISPLAY}`; c.textAlign = 'right'; c.fillStyle = th.chalk ? '#c58be0' : '#5b2a75'; c.fillText(`${tr('Maledetto')} ${Math.ceil(f.male)}″`, bx + bw, 106); c.textAlign = 'left'; }
      if (f?.eroe) { c.font = `400 ${this.big ? 28 : 23}px ${DISPLAY}`; c.fillStyle = coloreEroe(f.eroe, th.chalk); c.nomi = true; c.fillText(`${eroeDi(f.eroe).name}${f.eroeT > 1e6 ? '' : ` ${Math.ceil(f.eroeT)}″`}`, bx, 106, bw); c.nomi = false; } else if (f?.weapon) { c.font = `${this.big ? 25 : 20}px ${HAND}`; c.fillStyle = th.text; c.fillText(`${WEAPONS[f.weapon.kind].name} ×${f.weapon.ammo}`, bx, 105, bw - (full ? 70 : 0)); }
      c.globalAlpha = 1;
    });
  }

  bossBar(c, match, dt) {
    const bosses = this.sim.fighters.filter((g) => g.boss), th = this.th, w = 940, x = W / 2 - w / 2, y = 116, S = match.sim, M = match.sfida, king = (t) => S.fighters.filter((q) => q.team === t).reduce((n, q) => n + q.king, 0);
    let v = bosses.reduce((n, f) => n + Math.max(0, f.hp), 0) / Math.max(1, bosses.reduce((n, f) => n + f.hpMax, 0)), name = match.boss2 ? 'I due professori' : match.prof?.chi ? `${match.prof.chi} fa il prof` : match.prof?.name ?? '';
    if (M?.tipo === 'zaino') { v = S.score[0] / M.goal; name = `Zaini: voi ${S.score[0]}, loro ${S.score[1]} di ${M.goal}`; }
    if (M?.tipo === 'ondate') { const a = S.fighters.filter((q) => q.foe); v = (M.ondate.length - match.wave + a.filter((q) => q.alive).reduce((n, q) => n + q.hp / q.hpMax, 0) / Math.max(1, a.filter((q) => q.alive).length)) / M.ondate.length; name = `Ondata ${match.wave} di ${M.ondate.length}`; }
    if (M?.tipo === 'resisti') { v = Math.max(0, 1 - S.time / M.secs); name = `Resistete: ${Math.max(0, Math.ceil(M.secs - S.time))}`; }
    if (M?.tipo === 'cattedra') { v = Math.min(1, king(0) / M.goal); name = `Voi ${Math.floor(king(0))}, loro ${Math.floor(king(1))} di ${M.goal}`; }
    let sh = this.hpShown.prof ?? 1; sh = sh < v ? v : Math.max(v, sh - dt * 0.25); this.hpShown.prof = sh;
    c.fillStyle = th.paper; c.strokeStyle = th.line; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 14, y, w + 28, 52, 9); c.fill(); c.stroke();
    c.font = `400 30px ${DISPLAY}`; c.fillStyle = th.text; c.textAlign = 'left'; c.fillText(name, x, y + 36, 290);
    const nw = Math.min(290, c.measureText(name).width) + 22, bx = x + nw, bw = w - nw - 130; c.fillStyle = th.fill; c.fillRect(bx, y + 14, bw, 24); c.fillStyle = '#ffd42e'; c.fillRect(bx, y + 14, bw * sh, 24); c.fillStyle = th.red; c.fillRect(bx, y + 14, bw * v, 24); c.lineWidth = 2.6; c.strokeRect(bx, y + 14, bw, 24);
    c.fillStyle = th.text; c.font = `26px ${HAND}`; c.textAlign = 'right'; c.fillText(`Vite: ${match.sim.lives ?? 0}`, x + w, y + 35); c.textAlign = 'left';
  }

  tally(c, right, y, n, col) {
    c.strokeStyle = col; c.lineWidth = 3.4; c.lineCap = 'round';
    const groups = Math.ceil(n / 5); let x = right - groups * 42 + 6;
    for (let g = 0; g < groups; g++, x += 42) {
      const k = Math.min(5, n - g * 5); c.beginPath();
      for (let i = 0; i < Math.min(4, k); i++) { c.moveTo(x + i * 8 + 1, y); c.lineTo(x + i * 8 - 1, y + 24); }
      if (k === 5) { c.moveTo(x - 5, y + 19); c.lineTo(x + 30, y + 5); }
      c.stroke();
    }
  }

  banner(c, match) {
    const th = this.th;

    const big = (txt, y, size, col, rot = 0) => { c.save(); c.translate(W / 2, y); c.rotate(rot); c.font = `900 ${size}px ${DISPLAY}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = size * 0.16; c.strokeStyle = th.paper; c.strokeText(txt, 0, 0); c.fillStyle = col; c.fillText(txt, 0, 0); c.restore(); };
    if (match.phase === 'count') {
      const n = Math.ceil(match.t / 0.8), k = (match.t % 0.8) / 0.8;
      big(match.sim.arena.name, 236, 62, th.text);
      if (match.sim.arena.hint) big(match.sim.arena.hint, 292, Math.min(38, 2600 / match.sim.arena.hint.length), th.red);
      const mu = match.guida ? [] : [...(match.sim.mut || [])].map((k) => MUTATORS[k]);
      if (mu.length) big(mu.map((m) => m.name).join(' + '), match.sim.arena.hint ? 348 : 300, Math.min(56, 2100 / mu.map((m) => m.name).join(' + ').length), '#7d2bb5', -0.015);
      if (mu.length === 1) big(mu[0].note, match.sim.arena.hint ? 392 : 346, 34, th.text);
      if (n >= 1 && n <= 3) big(String(n), mu.length ? 580 : 470, 190 + k * 60, th.red);
    }
    if (match.phase === 'fight' && match.gioco === 'cattedra' && match.sim.contested) big('Contesa: i secondi vanno a metà', 160, 40, th.red);
    if (match.phase === 'fight' && match.sim.time < 0.7) big({ corsa: 'Via!', contagio: 'Scappate!', palla: 'Palla!' }[match.gioco] || 'Botte!', 460, match.gioco === 'corsa' ? 170 : 210, th.red, -0.06);
    if (match.sim.sudden && match.phase === 'fight') {
      const t = match.sim.time - match.sim.suddenAt;
      if (t < 2.2) big('Suona la campanella! L’inchiostro sale', 310, 66, th.red);
    }
    if (match.phase === 'replay') { const t = match.didascalia || 'Rivediamolo!'; c.nomi = !!match.didascalia; big(t, 92, Math.min(74, 2300 / t.length), th.red, -0.02); c.nomi = false; }
    if (match.wait > 0) big('Si riparte!', 460, 150, th.red, -0.04);
    if (match.phase === 'end' && match.el > 0.8) {
      const p = match.winner !== null && match.get(match.winner);
      if (match.coop) big(match.bossWon ? (match.gioco === 'anno' && match.mese % 10 < 9 ? `${match.sfida.mese} superato!` : match.gioco === 'giorno' ? `${match.punti} punti!` : 'Promossi!') : 'Bocciati!', 330, 170, match.bossWon ? '#0c9f55' : th.red, -0.04);
      else if (match.vincitori?.size > 1 && match.champion === null) big(match.gioco === 'caccia' ? 'Eroe steso!' : `Restano sani in ${match.vincitori.size}!`, 300, 110, '#3f8f1d', -0.03);
      else if (p && match.aCasa) big(`Vincono le ${TEAMS[p.team].name}!`, 330, 116, TEAMS[p.team].color, -0.03);
      else if (p && match.gioco === 'cattedra') big(p.team !== null ? `Cattedra alle ${TEAMS[p.team].name}!` : `${p.name} è il re della cattedra!`, 300, 104, p.team !== null ? TEAMS[p.team].color : this.ink(p), -0.03);
      else if (p && p.team !== null) big(match.champion !== null ? `Vincono le ${TEAMS[p.team].name}!` : `Punto alle ${TEAMS[p.team].name}`, 300, 116, TEAMS[p.team].color, -0.03);
      else if (p) { big(match.champion !== null ? `${p.name} vince tutto!` : `Punto a ${p.name}`, 300, 120, this.ink(p), -0.03); }
      else big('Tutti stecchiti: nessun punto', 300, 92, th.text, -0.03);
    }
  }
}

export const giftName = (k) => (k === 'matite' ? 'Matite dal cielo' : (WEAPONS[k] || ITEMS[k]).name);

// Omino di pezza per i KO (integrazione di Verlet). Solo estetica.
class Doll {
  constructor(P, vx, vy, pl, facing, K = 1, eroe = null) {
    this.eroe = eroe; this.K = K; this.pl = pl; this.facing = facing; this.t = 0; this.seed = Math.random() * 50;
    const pts = [P.head, P.neck, P.hip, [P.k1[0], P.k1[1]], [P.k1[2], P.k1[3]], [P.k2[0], P.k2[1]], [P.k2[2], P.k2[3]], [P.e1[0], P.e1[1]], [P.e1[2], P.e1[3]], [P.e2[0], P.e2[1]], [P.e2[2], P.e2[3]]].map(([x, y]) => [P.foot[0] + (x - P.foot[0]) * K, P.foot[1] + (y - P.foot[1]) * K]);
    const lim = (v, m) => Math.max(-m, Math.min(m, v)); vx = lim(vx, 1100); vy = lim(vy, 1000);
    this.p = pts.map(([x, y], i) => ({ x, y, ox: x - (vx * (i < 2 ? 1.25 : 0.85) + (Math.random() - 0.5) * 160) / 60, oy: y - (vy + (Math.random() - 0.5) * 160) / 60 }));
    this.links = [[0, 1, 14], [1, 2, 25], [2, 3, 18], [3, 4, 18], [2, 5, 18], [5, 6, 18], [1, 7, 16], [7, 8, 16], [1, 9, 16], [9, 10, 16], [0, 2, 38]].map(([a, b, l]) => [a, b, l * K]);
    this.acc = 0;
  }
  step(dt, sim) {
    this.t += dt; this.acc = Math.min(this.acc + dt, 0.05);
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60;
      for (const q of this.p) { const vx = (q.x - q.ox) * 0.992, vy = (q.y - q.oy) * 0.992; q.ox = q.x; q.oy = q.y; q.x += vx; q.y += vy + 0.62; }
      for (let k = 0; k < 6; k++) for (const [a, b, l] of this.links) {
        const A = this.p[a], B = this.p[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 0.01, m = ((d - l) / d) * 0.5;
        A.x += dx * m; A.y += dy * m; B.x -= dx * m; B.y -= dy * m;
      }
      this.p.forEach((q, i) => {
        const r = i ? 3 : 14 * this.K;
        for (const s of sim.arena.solids) {
          if (q.x < s.x - r || q.x > s.x + s.w + r || q.y < s.y - r || q.y > s.y + s.h + r) continue;
          const up = q.y - s.y + r, l = q.x - s.x + r, ri = s.x + s.w + r - q.x, dn = s.y + s.h + r - q.y, m = Math.min(up, l, ri, dn);
          if (m === up) { q.y = s.y - r; q.ox = q.x - (q.x - q.ox) * 0.7; } else if (m === l) q.x = s.x - r; else if (m === ri) q.x = s.x + s.w + r; else q.y = s.y + s.h + r;
        }
        for (const s of sim.plats) if (q.x > s.x && q.x < s.x + s.w && q.oy <= s.y - r + 4 && q.y > s.y - r) { q.y = s.y - r; q.ox = q.x - (q.x - q.ox) * 0.7; }
      });
    }
  }
  draw(c, color, paper) {
    const p = this.p.map((q) => [q.x / this.K, q.y / this.K]); c.save(); c.scale(this.K, this.K);
    drawPose(c, { head: p[0], neck: p[1], sh: p[1], hip: p[2], k1: [...p[3], ...p[4]], k2: [...p[5], ...p[6]], e1: [...p[7], ...p[8]], e2: [...p[9], ...p[10]], hand: null, wAng: null, tilt: Math.atan2(p[0][0] - p[1][0], p[1][1] - p[0][1]) }, { color, paper, hat: this.pl.hat, art: this.pl.art, veste: this.pl.veste, facing: this.facing, seed: this.seed, ko: !this.eroe, eroe: this.eroe }); c.restore();
  }
}
