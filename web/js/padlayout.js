// Disposizione dei comandi sul telefono: calcolo puro, così si può verificare su tanti schermi.
import { BTN } from './sim.js';

export const DEFAULTS = { sens: 50, size: 50, dist: 50, swap: false, vibe: true, suoni: true };
const pct = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(100, v)) / 100 : 0.5);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const MIN_GAP = 18; // aria minima tra due pulsanti, in pixel

export function cleanCfg(c) {
  const o = { ...DEFAULTS, ...(c && typeof c === 'object' ? c : {}) };
  return { sens: Math.round(pct(o.sens) * 100), size: Math.round(pct(o.size) * 100), dist: Math.round(pct(o.dist) * 100), swap: o.swap === true, vibe: o.vibe !== false, suoni: o.suoni !== false };
}

/** Colpisci e Salta, i più usati, stanno grandi in basso dove riposa il pollice; Para e Lancia sopra. */
export function layout(W, H, ins, cfg) {
  const land = W > H, inR = cfg.swap ? ins.l : ins.r, inL = cfg.swap ? ins.r : ins.l;
  const x0 = land ? W / 2 + Math.min(84, W * 0.1) : W * 0.4, x1 = W - inR - (land ? 16 : 12);
  const y0 = ins.t + 54, y1 = H - ins.b - (land ? 16 : 44);
  const rw = x1 - x0, rh = y1 - y0;
  const big = clamp(Math.min(rw / 290, rh / 270), 1, 1.35); // tablet
  const k = 0.82;
  const R = Math.min(big * 46 * (0.75 + pct(cfg.size) * 0.5), (rw - MIN_GAP) / 4, (rh - MIN_GAP) / (2 + 2 * k)), r = R * k;
  const d = big * (0.8 + pct(cfg.dist) * 0.5);
  const cd = clamp(2 * R + 46 * d * d, 2 * R + MIN_GAP, Math.max(2 * R + MIN_GAP, rw - 2 * R));
  const rd = clamp(R + r + 42 * d * d, R + r + MIN_GAP, Math.max(R + r + MIN_GAP, rh - R - r));
  const sx = x1 - R, sy = y1 - R;
  const m = (x) => (cfg.swap ? W - x : x);
  const throwR = clamp((land ? 62 : 54) * Math.pow(2.2, 1 - 2 * pct(cfg.sens)), 24, Math.min(W * 0.21, (H - y0) * 0.42)); // corsa piena della levetta
  const stick = { x: m(inL + Math.max(throwR + 22, land ? W * 0.13 : W * 0.17)), y: y1 - Math.max(throwR, 70) - 6 };
  // La mossa speciale, più piccola: di fianco se il telefono è in orizzontale, sopra se è in verticale.
  const rs = clamp(R * 0.62, 24, 38), near = R + rs + MIN_GAP, side = Math.sqrt(Math.max(0, near * near - (rd * 0.5) ** 2)), far = Math.sqrt(Math.max(0, (r + rs + MIN_GAP) ** 2 - (rd * 0.5) ** 2));
  const mossa = land ? { x: sx - cd - Math.max(side, far), y: sy - rd * 0.5 } : { x: sx - cd / 2, y: sy - rd - Math.sqrt(Math.max(0, (r + rs + MIN_GAP) ** 2 - (cd / 2) ** 2)) };
  return {
    land, throwR, split: m(land ? W / 2 : W * 0.38), swap: cfg.swap,
    stick,
    emo: land ? { x: W / 2, y: H - ins.b - 42, r: 26 } : { x: m(inL + 46), y: stick.y - throwR - 44, r: 26 }, // provocazioni
    btns: [
      { b: BTN.ATK, name: 'Colpisci', x: m(sx - cd), y: sy, r: R, main: true },
      { b: BTN.JUMP, name: 'Salta', x: m(sx), y: sy, r: R, main: true },
      { b: BTN.BLOCK, name: 'Para', x: m(sx - cd), y: sy - rd, r },
      { b: BTN.THROW, name: 'Lancia', x: m(sx), y: sy - rd, r },
      { b: BTN.MOVE, name: 'Mossa', x: m(mossa.x), y: mossa.y, r: rs, small: true },
    ],
  };
}

export const onStickSide = (g, x) => (g.swap ? x > g.split : x < g.split);

/** Primo tocco: vince il pulsante più vicino, anche mancandolo di poco. */
export function pick(g, x, y) {
  let best = null, bd = 1.9;
  for (const b of g.btns) { const d = Math.hypot(x - b.x, y - b.y) / b.r; if (d < bd) { bd = d; best = b.b; } }
  return best;
}
/** Dito che scivola: il pulsante resta premuto finché non si entra davvero in un altro. */
export function slide(g, x, y, cur) {
  const b = g.btns.find((q) => Math.hypot(x - q.x, y - q.y) < q.r * 0.95);
  return b ? b.b : cur;
}
