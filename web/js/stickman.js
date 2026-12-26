// Disegno dell'omino: posa procedurale, cappelli, armi. Usato sia dall'arena sia dal telefono.
import { ART, SEGNI } from './looks.js';
import { MIE, isMia, drawMia } from './armi.js';
import { eroeDi } from './eroi.js';
import { maschera, dietro, davanti, stella, drawPadella, drawCarta } from './eroidraw.js';

const TAU = Math.PI * 2;
const MELEE = ['spada', 'mazza', 'tridente', 'martello', 'righello', 'ombrello', 'padella', 'pungiglioni', 'sciabola'];
const isMelee = (w) => MELEE.includes(w) || isMia(w);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

// Tremolio "a penna": cambia pochi fotogrammi al secondo.
export function jitter(seed, amp = 0.9) {
  const s = Math.sin(seed * 127.1) * 43758.5453;
  return (s - Math.floor(s) - 0.5) * 2 * amp;
}

function ik(ax, ay, tx, ty, l, bend) {
  let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || 0.01;
  const max = l * 2;
  if (d >= max) return [ax + dx / 2, ay + dy / 2, tx, ty]; // si allunga un filo: è un cartone animato
  const h = Math.sqrt(l * l - (d / 2) * (d / 2));
  return [ax + dx / 2 + (-dy / d) * h * bend, ay + dy / 2 + (dx / d) * h * bend, tx, ty];
}

/** f: {x,y,vx,vy,facing,onGround,runPhase,aimX,aimY,atk,blocking,stun,broken,weapon,wall,cheer} */
export function pose(f, time) {
  const F = f.facing, speed = clamp(Math.abs(f.vx) / 430, 0, 1.2), run = f.onGround && speed > 0.08;
  const p = f.runPhase, breathe = Math.sin(time * 3.2 + f.slot) * 1.1;
  let lean = run ? speed * 7 * Math.sign(f.vx) : 0;
  let hx = f.x, hy = f.y - 35 + (run ? -Math.abs(Math.sin(p)) * 3 : breathe * 0.4);
  let f1, f2;
  if (run) {
    const dir = Math.sign(f.vx) || F, a = 22 * Math.min(1, speed + 0.25);
    f1 = [hx + dir * Math.cos(p) * a, f.y - Math.max(0, Math.sin(p)) * 15];
    f2 = [hx - dir * Math.cos(p) * a, f.y - Math.max(0, -Math.sin(p)) * 15];
  } else if (f.onGround) { f1 = [hx + F * 10, f.y]; f2 = [hx - F * 9, f.y]; }
  else if (f.vy < 0) { f1 = [hx + F * 13, f.y - 17]; f2 = [hx - F * 11, f.y - 3]; lean = F * 3; }
  else { f1 = [hx + F * 15, f.y - 8]; f2 = [hx - F * 14, f.y - 5]; }
  if (f.wall) { f1 = [hx + f.wall * 15, f.y - 14]; f2 = [hx + f.wall * 13, f.y + 1]; }

  let e = 0, a = f.atk;
  if (a) {
    const m = a.m;
    if (a.t < m.start) e = -0.45 * (a.t / m.start);
    else if (a.t < m.start + m.active) e = 1;
    else e = 1 - (a.t - m.start - m.active) / m.rec;
  }
  if (a && a.m.pose !== 'calcio' && a.m.pose !== 'volante') lean += F * 7 * e;
  if (a?.m.pose === 'calcio') lean -= F * 9 * Math.max(0, e);
  if (f.stun > 0) lean -= F * 8;
  if (f.broken > 0) lean = Math.sin(time * 9) * 7;
  const emo = f.emo, et = f.emoT || 0;
  if (emo === 'balla') { lean = Math.sin(et * 11) * 8; hy -= Math.abs(Math.sin(et * 11)) * 5; if (f.onGround) (Math.sin(et * 5.5) > 0 ? f1 : f2)[1] -= Math.abs(Math.sin(et * 11)) * 13; }
  if (emo === 'ridi') { lean = -F * 6; hy += Math.abs(Math.sin(et * 16)) * 3; }
  if (emo === 'dormi') lean = F * 5;

  const nx = hx + lean, ny = hy - 25 + (f.onGround && !run ? breathe : 0);
  const head = [nx + lean * 0.35, ny - 14];
  const sx = nx, sy = ny + 4;
  let h1, h2, wAng = null;
  if (run) { h1 = [sx - F * Math.cos(p) * 17 + F * 5, sy + 17]; h2 = [sx + F * Math.cos(p) * 17 + F * 5, sy + 17]; }
  else if (!f.onGround) { h1 = [sx + F * 24, sy + (f.vy > 0 ? -14 : 8)]; h2 = [sx - F * 22, sy + (f.vy > 0 ? -12 : 10)]; }
  else { h1 = [sx + F * 15, sy + 18 + breathe]; h2 = [sx - F * 4, sy + 24 + breathe]; }

  const w = f.weapon, gun = w && !isMelee(w);
  const ax = f.aimX, ay = f.aimY, ang = Math.atan2(ay, ax);
  if (gun) {
    h1 = [sx + ax * 23, sy + ay * 23 + 1]; wAng = ang;
    if (w === 'palla') { h1 = [sx + F * 13, sy - 12]; h2 = [sx + F * 9, sy - 8]; } else if (!['pistola', 'bombe', 'boomerang', 'mine', 'revolver', 'stelle', 'solare', 'neropolpo', 'carte'].includes(w)) h2 = [sx + ax * 10, sy + ay * 10 + 6];
  } else if (w) { h1 = [sx + F * 19, sy + 12]; wAng = F > 0 ? -1.0 : Math.PI + 1.0; }

  if (a) {
    if (a.m.pose === 'pugno1') h1 = [sx + ax * 34 * e, sy + ay * 34 * e + (e < 0 ? 6 : 0)];
    if (a.m.pose === 'pugno2') h2 = [sx + ax * 35 * e, sy + ay * 35 * e + (e < 0 ? 6 : 0)];
    if (a.m.pose === 'gancio') { const k = Math.max(0.2, e); h1 = [sx + F * 13 * k, sy - 36 * k]; h2 = [sx - F * 12, sy + 16]; f1 = [hx + F * 12, hy + 20]; f2 = [hx - F * 6, hy + 33]; }
    if (a.m.pose === 'calcio') f1 = [hx + ax * 40 * Math.max(0.1, e), hy + ay * 38 * e - 6 * e + (1 - Math.max(0, e)) * 26];
    if (a.m.pose === 'volante') { f1 = [hx + ax * 38 * Math.max(0.2, e), hy + ay * 34 * e + 8]; f2 = [hx + ax * 24, hy + ay * 24 + 16]; }
    if (a.m.pose === 'affondo') { wAng = ang; const k = Math.max(-0.4, e); h1 = [sx + ax * (16 + 20 * k), sy + ay * (16 + 20 * k)]; h2 = [sx + ax * (4 + 20 * k), sy + ay * (4 + 20 * k) + 3]; }
    if (a.m.pose === 'fendente') {
      const m = a.m, k = a.t < m.start ? -0.25 * (a.t / m.start) : a.t < m.start + m.active ? (a.t - m.start) / m.active : 1;
      wAng = ang + F * lerp(-2.0, 0.9, k);
      h1 = [sx + Math.cos(wAng) * 27, sy + Math.sin(wAng) * 27];
      h2 = [sx + Math.cos(wAng) * 17, sy + Math.sin(wAng) * 17 + 3];
    }
  }
  if (f.malato && !a && !f.sp) { h1 = [sx + F * 27, sy - 2 + Math.sin(time * 6) * 3]; h2 = [sx + F * 24, sy + 5 + Math.cos(time * 5) * 3]; } // i contagiati camminano a braccia tese
  if (f.sp?.id === 'scivolata') { f1 = [hx + F * 6, hy + 36]; f2 = [hx - F * 5, hy + 33]; h1 = [sx - F * 16, sy + 18]; h2 = [sx - F * 22, sy + 8]; }
  if (f.sp?.id === 'capriola') { f1 = [hx + F * 17, hy + 8]; f2 = [hx + F * 13, hy + 13]; h1 = [hx + F * 14, hy + 4]; h2 = [hx + F * 10, hy + 9]; }
  if (f.sp?.id === 'piroetta') { h1 = [sx + 31, sy - 3]; h2 = [sx - 31, sy - 3]; f1 = [hx + 5, f.y - 2]; f2 = [hx - 3, f.y]; }
  if (f.sp?.id === 'schianto') { h1 = [sx + 13, sy - 30]; h2 = [sx - 13, sy - 30]; f1 = [hx + 12, hy + 14]; f2 = [hx - 12, hy + 14]; }
  if (f.tele && f.tele !== 'righello') { h2 = [sx - F * 6, sy - 30 + Math.sin(time * 30) * 2]; if (f.tele === 'salto') { h1 = [sx + F * 20, sy - 20]; hy += f.onGround ? 8 : 0; } }
  if (f.blocking) { h1 = [sx + F * 19, sy - 9]; h2 = [sx + F * 15, sy + 5]; if (w) wAng = F > 0 ? -1.45 : Math.PI + 1.45; }
  if (emo === 'balla') { const b = Math.sin(et * 11); h1 = [sx + F * 22, sy - 4 - b * 22]; h2 = [sx - F * 22, sy - 4 + b * 22]; }
  else if (emo === 'ridi') { h1 = [sx + F * 9, sy + 19]; h2 = [sx + F * 3, sy + 22]; }
  else if (emo === 'saluta') { h1 = [sx + F * (25 + Math.sin(et * 15) * 7), sy - 22]; }
  else if (emo === 'dormi') { h1 = [sx + F * 6, sy + 29]; h2 = [sx - F * 2, sy + 29]; head[1] += 4; }
  else if (f.cheer) { const b = Math.sin(time * 9) * 6; h1 = [sx + 17, sy - 29 + b]; h2 = [sx - 17, sy - 29 - b]; if (w) wAng = -Math.PI / 2; }

  const L1 = ik(hx, hy, f1[0], f1[1], 18.5, -F), L2 = ik(hx, hy, f2[0], f2[1], 18.5, -F);
  const A1 = ik(sx, sy, h1[0], h1[1], 16, F), A2 = ik(sx, sy, h2[0], h2[1], 16, F);
  return { head, neck: [nx, ny], sh: [sx, sy], hip: [hx, hy], foot: [f.x, f.y], sp: f.vx || 0, k1: L1, k2: L2, e1: A1, e2: A2, hand: h1, wAng, tilt: emo === 'dormi' ? F * 0.45 : lean * 0.025, emo };
}

/** Fantasma: lenzuolo che ondeggia, con il cappello di chi era. */
export function drawGhost(ctx, x, y, { color, paper, hat, art = null, facing = 1, time = 0, boo = false }) {
  ctx.save(); ctx.translate(x, y - 40 + Math.sin(time * 3) * 5); ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.lineWidth = 4.4; ctx.fillStyle = paper;
  ctx.beginPath(); ctx.moveTo(-19, 34); ctx.lineTo(-17, -8); ctx.quadraticCurveTo(-16, -30, 0, -30); ctx.quadraticCurveTo(16, -30, 17, -8); ctx.lineTo(19, 34);
  for (let i = 0; i < 4; i++) { const q = 19 - (i + 1) * 9.5; ctx.quadraticCurveTo(q + 4.75, 24 + Math.sin(time * 7 + i) * 4, q, 34); }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = color; ctx.save(); ctx.translate(0, -14); if (!art || art.eyes) { const e = facing * 4; for (const q of [-4, 5]) { ctx.beginPath(); ctx.ellipse(e + q, -1, 2.4, boo ? 4 : 3, 0, 0, TAU); ctx.fill(); } }
  if (boo) { ctx.beginPath(); ctx.ellipse(facing * 4, 9, 5, 7, 0, 0, TAU); ctx.fill(); } drawHat(ctx, hat, color, paper, facing); if (art) drawArt(ctx, art, color, facing); ctx.restore(); ctx.restore();
}

export function drawBag(ctx, x, y, color, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.strokeStyle = '#222736'; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(0, -34, 7, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.roundRect(-16, -35, 32, 35, 9); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.roundRect(-11, -16, 22, 12, 3); ctx.fill(); ctx.globalAlpha = 1; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-15, -23); ctx.lineTo(15, -23); ctx.stroke(); ctx.restore();
}

export function drawPose(ctx, P, { color, paper, hat, art = null, veste = 0, facing, seed = 0, weapon = null, line = 6.2, ko = false, hurt = false, fury = 0, eroe = null }) {
  const tuo = eroe && eroe.startsWith('tuo'); if (tuo) { hat = 0; art = eroeDi(eroe).art || null; }
  if (eroe) { veste = 0; if (eroe === 'montagna') line = 9.5; dietro(ctx, P, eroe, facing, seed); }
  if ([5, 6, 8, 10].includes(veste)) dressBack(ctx, P, veste, color, facing, seed);
  const j = (i) => jitter(seed + i * 3.7, 0.8);
  const seg = (ax, ay, bx, by, cx, cy, i) => { ctx.moveTo(ax, ay); ctx.lineTo(bx + j(i), by + j(i + 1)); ctx.lineTo(cx + j(i + 2), cy); };
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = color; ctx.lineWidth = line;
  ctx.beginPath();
  seg(P.sh[0], P.sh[1], ...P.e2, 1);
  seg(P.hip[0], P.hip[1], ...P.k2, 5);
  seg(P.neck[0], P.neck[1], (P.neck[0] + P.hip[0]) / 2, (P.neck[1] + P.hip[1]) / 2, P.hip[0], P.hip[1], 9);
  seg(P.hip[0], P.hip[1], ...P.k1, 13);
  ctx.stroke();
  // testa
  const [x, y] = P.head;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(P.tilt || 0);
  ctx.beginPath();
  const at = (i) => { const a = (i / 9) * TAU, r = 14.2 + jitter(seed + (i % 9) * 1.3, 0.7); return [Math.cos(a) * r, Math.sin(a) * r]; };
  for (let i = 0; i <= 9; i++) { const [ax, ay] = at(i), [bx, by] = at(i + 1); if (!i) ctx.moveTo((ax + bx) / 2, (ay + by) / 2); else ctx.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); }
  ctx.closePath(); ctx.fillStyle = paper; ctx.fill(); ctx.lineWidth = line * 0.85; ctx.stroke();
  ctx.lineWidth = 2.6; ctx.fillStyle = color;
  if (ko) {
    ctx.beginPath();
    for (const ex of [-5, 5]) { ctx.moveTo(ex - 3, -4); ctx.lineTo(ex + 3, 2); ctx.moveTo(ex + 3, -4); ctx.lineTo(ex - 3, 2); }
    ctx.stroke();
  } else if (!art || art.eyes) {
    const ex = facing * 4;
    ctx.beginPath();
    if (P.emo === 'ridi') { for (const q of [ex - 4, ex + 4]) { ctx.moveTo(q - 3, 0); ctx.lineTo(q, -4); ctx.lineTo(q + 3, 0); } ctx.stroke(); ctx.beginPath(); ctx.arc(ex, 3, 5, 0, Math.PI); ctx.closePath(); ctx.fill(); }
    else if (P.emo === 'dormi') { for (const q of [ex - 4, ex + 4]) { ctx.moveTo(q - 3, -1); ctx.lineTo(q + 3, -1); } ctx.stroke(); }
    else
    if (hurt) { ctx.moveTo(ex - 6, -3); ctx.lineTo(ex - 1, -1); ctx.moveTo(ex + 6, -3); ctx.lineTo(ex + 1, -1); ctx.stroke(); }
    else { ctx.arc(ex - 3.6, -1.5, 2.1, 0, TAU); ctx.arc(ex + 4, -1.5, 2.1, 0, TAU); ctx.fill(); }
  }
  if (eroe && !tuo) { if (!ko) maschera(ctx, eroe, facing); } else { drawHat(ctx, hat, color, paper, facing, seed); if (art) drawArt(ctx, art, color, facing); }
  ctx.restore();
  if (veste) dressFront(ctx, P, veste, color, facing, seed);
  if (eroe) davanti(ctx, P, eroe, color);
  // braccio davanti e arma
  if (weapon && P.wAng !== null && P.hand) drawWeapon(ctx, weapon, P.hand[0], P.hand[1], P.wAng, color, paper);
  ctx.strokeStyle = color; ctx.lineWidth = line;
  ctx.beginPath(); seg(P.sh[0], P.sh[1], ...P.e1, 17); ctx.stroke();
  if (veste === 4 || veste === 9) for (const e of [P.e2, P.e1]) { ctx.beginPath(); ctx.arc(e[2], e[3], veste === 9 ? 7.6 : 6.8, 0, TAU); ctx.fillStyle = veste === 9 ? '#ffffff' : '#e0263a'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
  if (fury) for (const e of [P.e2, P.e1]) { // pugni infuocati
    const r = 9 + Math.sin(fury * 17) * 2; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 + fury * 3, q = i % 2 ? r : r * 1.75; ctx[i ? 'lineTo' : 'moveTo'](e[2] + Math.cos(a) * q, e[3] + Math.sin(a) * q); }
    ctx.closePath(); ctx.fillStyle = '#ffd42e'; ctx.strokeStyle = '#e0263a'; ctx.lineWidth = 3; ctx.fill(); ctx.stroke();
  }
}

// Vestiti: mantello, cartella e ali stanno dietro al corpo; il resto davanti.
function dressBack(ctx, P, v, color, F, seed) {
  const [nx, ny] = P.neck, [hx, hy] = P.hip, wav = Math.sin(seed * 2.1) * 4, drag = clamp(-(P.sp || 0) * 0.055, -26, 26);
  ctx.save(); ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.lineWidth = 2.4;
  if (v === 6) { const tx = hx - F * 11 + drag, ty = hy + 20; ctx.fillStyle = '#d3202f'; ctx.beginPath(); ctx.moveTo(nx + F * 5, ny + 1); ctx.lineTo(nx - F * 7, ny + 1); ctx.quadraticCurveTo(nx - F * 15 + drag * 0.4, (ny + ty) / 2, tx - F * 9 + wav, ty); ctx.lineTo(tx + wav * 0.4, ty - 4); ctx.lineTo(tx + F * 10, ty + 1); ctx.quadraticCurveTo(hx, (ny + ty) / 2, nx + F * 5, ny + 1); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (v === 10) { const x = (nx + hx) / 2 - F * 11, y = (ny + hy) / 2 + 1; for (const q of [-5, 5]) { ctx.fillStyle = '#c3ccda'; ctx.beginPath(); ctx.roundRect(x + q - 4.5, y - 13, 9, 23, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.moveTo(x + q - 3.5, y + 11); ctx.lineTo(x + q + 3.5, y + 11); ctx.lineTo(x + q, y + 18 + Math.abs(wav) * 1.6); ctx.closePath(); ctx.fill(); } }
  if (v === 5) { const x = (nx + hx) / 2 - F * 10, y = (ny + hy) / 2 + 3; ctx.fillStyle = '#c98a4b'; ctx.beginPath(); ctx.roundRect(x - 9, y - 12, 18, 23, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd42e'; ctx.fillRect(x - 3, y - 2, 6, 4); ctx.beginPath(); ctx.moveTo(x - 9, y - 1); ctx.lineTo(x + 9, y - 1); ctx.stroke(); }
  if (v === 8) for (const q of [-1, 1]) { const x = nx - F * 3, y = ny + 7, w = 30 + wav; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + q * w * 0.6, y - 26, x + q * w, y - 15 + wav); ctx.lineTo(x + q * w * 0.86, y - 4); ctx.lineTo(x + q * w * 0.7, y - 3); ctx.lineTo(x + q * w * 0.55, y + 7); ctx.lineTo(x + q * w * 0.36, y + 5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function dressFront(ctx, P, v, color, F, seed) {
  const [nx, ny] = P.neck, [hx, hy] = P.hip, wav = Math.sin(seed * 2.1) * 3, drag = clamp(-(P.sp || 0) * 0.05, -22, 22);
  ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
  if (v === 1) { ctx.strokeStyle = '#ff8a1f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(nx - 6, ny + 3); ctx.lineTo(nx + 6, ny + 2); ctx.stroke(); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(nx - F * 5, ny + 4); ctx.lineTo(nx - F * 12 + drag * 0.6, ny + 12 + wav); ctx.lineTo(nx - F * 15 + drag, ny + 22 - wav); ctx.stroke(); }
  if (v === 2) { ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.fillStyle = '#e0263a'; const k = 0.8, mx = nx + (hx - nx) * k, my = ny + (hy - ny) * k; ctx.beginPath(); ctx.moveTo(nx - 3.5, ny + 2); ctx.lineTo(nx + 3.5, ny + 2); ctx.lineTo(mx + 4.5, my - 3); ctx.lineTo(mx, my + 3); ctx.lineTo(mx - 4.5, my - 3); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (v === 3) for (const k of [P.k2, P.k1]) { ctx.fillStyle = '#e0263a'; ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(k[2] + F * 4, k[3] - 2, 8.5, 4.6, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(k[2] - 1, k[3] + 0.6); ctx.lineTo(k[2] + F * 10, k[3] + 0.6); ctx.stroke(); }
  if (v === 7) { const x = nx + F * 2, y = ny + 19; ctx.strokeStyle = '#0a93d6'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.moveTo(nx - 6, ny + 1); ctx.lineTo(x, y - 5); ctx.lineTo(nx + 7, ny + 1); ctx.stroke(); ctx.fillStyle = '#ffd42e'; ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

// Il disegno fatto a mano dal giocatore, nello spazio della testa.
export function drawArt(ctx, art, color, facing = 1) {
  const k = 14.2 / ART.r;
  ctx.save(); ctx.scale(facing * k, k); ctx.translate(-ART.cx, -ART.cy); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = 6;
  for (const t of art.s) {
    ctx.strokeStyle = ART.colors[t[0]] || color; ctx.beginPath(); ctx.moveTo(t[1], t[2]);
    if (t.length < 5) ctx.lineTo(t[1] + 0.1, t[2]);
    for (let i = 3; i < t.length; i += 2) ctx.lineTo(t[i], t[i + 1]);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHat(ctx, hat, color, paper, facing, seed = 0) {
  if (!hat) return;
  ctx.save();
  ctx.scale(facing, 1);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3; ctx.lineJoin = ctx.lineCap = 'round';
  const poly = (pts, fill, close = true) => { ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); if (close) ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.stroke(); };
  const wav = Math.sin(seed * 2.1) * 3;
  if (hat === 1) { poly([[-9, -11], [-10, -33], [10, -33], [9, -11]], color); poly([[-17, -10], [17, -11]], null, false); ctx.strokeStyle = paper; poly([[-8, -16], [8, -16]], null, false); }
  if (hat === 2) poly([[-12, -9], [-14, -27], [-6, -18], [0, -30], [6, -18], [14, -27], [12, -9]], '#ffd42e');
  if (hat === 3) { ctx.lineWidth = 6; poly([[-13, -5], [13, -7]], null, false); ctx.lineWidth = 3.5; poly([[-13, -5], [-23, -8 + wav], [-32, -3 - wav]], null, false); poly([[-13, -4], [-21, 1 - wav], [-29, 6 + wav]], null, false); }
  if (hat === 4) { poly([[-12, -7], [-19, -16], [-15, -27], [-10, -17], [-5, -13]], paper); poly([[12, -7], [19, -16], [15, -27], [10, -17], [5, -13]], paper); }
  if (hat === 5) { ctx.beginPath(); ctx.arc(0, -5, 14, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.lineWidth = 4.5; poly([[8, -5], [25, -3]], null, false); }
  if (hat === 6) poly([[-13, -6], [-19, -17], [-11, -15], [-11, -28], [-3, -18], [2, -32], [6, -18], [14, -24], [12, -9]], color);
  if (hat === 7) { poly([[0, -14], [-13, -23], [-12, -8]], '#ff7bb0'); poly([[0, -14], [13, -23], [12, -8]], '#ff7bb0'); ctx.beginPath(); ctx.arc(0, -14.5, 3.4, 0, TAU); ctx.fillStyle = color; ctx.fill(); }
  const disc = (x, y, r, fill) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill(); };
  if (hat === 8) for (const q of [-1, 1]) { poly([[q * 3, -13], [q * 6, -37], [q * 13, -36], [q * 11, -10]], paper); ctx.save(); ctx.lineWidth = 3.4; ctx.strokeStyle = '#ff9db4'; poly([[q * 7.5, -16], [q * 9, -30]], null, false); ctx.restore(); }
  if (hat === 9) { poly([[-21, -8], [-16, -22], [0, -31], [16, -22], [21, -8], [0, -14]], '#2b2b36'); disc(0, -21, 4.2, '#ffffff'); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; poly([[-5, -15], [5, -17]], null, false); }
  if (hat === 10) { ctx.beginPath(); ctx.arc(0, -5, 14, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#ffd42e'; ctx.fill(); ctx.stroke(); poly([[0, -19], [0, -28]], null, false); const w = 5 + 13 * Math.abs(Math.cos(seed * 1.7)); ctx.beginPath(); ctx.ellipse(-w / 2, -29, w / 2, 3, 0, 0, TAU); ctx.ellipse(w / 2, -29, w / 2, 3, 0, 0, TAU); ctx.fillStyle = '#e0263a'; ctx.fill(); ctx.lineWidth = 1.6; ctx.stroke(); }
  if (hat === 11) { ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -3, 17.5, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); for (const q of [-1, 1]) { ctx.beginPath(); ctx.roundRect(q * 15 - 4, -8, 8, 14, 3); ctx.fillStyle = '#35b0a2'; ctx.fill(); ctx.stroke(); } }
  if (hat === 12) { ctx.lineWidth = 2; for (const [x, y, r] of [[-15, -2, 7], [-15, -11, 7.5], [-8, -18, 7], [0, -20, 6.5], [8, -18, 7], [15, -11, 7.5], [15, -2, 7]]) { disc(x, y, r, '#ff8a1f'); ctx.stroke(); } disc(6, 3, 4.2, '#e0263a'); }
  if (hat === 13) { poly([[-13, -9], [-3, -31], [-9, -42], [6, -34], [13, -9]], '#5b3fd6'); poly([[-19, -8], [19, -8]], null, false); disc(1, -18, 2.6, '#ffd42e'); disc(-4, -26, 1.8, '#ffd42e'); }
  if (hat === 14) { for (const q of [-1, 1]) poly([[q * 11, -11], [q * 21, -14], [q * 24, -28], [q * 15, -20], [q * 9, -17]], '#fff3d6'); ctx.beginPath(); ctx.arc(0, -5, 14, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#c3ccda'; ctx.fill(); ctx.stroke(); poly([[0, -19], [0, -5]], null, false); }
  if (hat === 15) { poly([[-10, -9], [-10, -17], [10, -17], [10, -9]], '#2b2b36'); poly([[-21, -19], [0, -27], [21, -19], [0, -12]], '#2b2b36'); ctx.strokeStyle = '#ffd42e'; ctx.lineWidth = 2.6; poly([[0, -20], [16, -17], [17, -5 + wav * 0.5]], null, false); }
  if (hat === 16) { ctx.lineWidth = 1.6; ctx.strokeStyle = '#0c5c33'; for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + q * (0.3 + i * 0.34); ctx.save(); ctx.translate(Math.cos(a) * 16, Math.sin(a) * 16); ctx.rotate(a + q * 0.6 + Math.PI / 2); ctx.beginPath(); ctx.ellipse(0, 0, 6.2, 3.2, 0, 0, TAU); ctx.fillStyle = '#2fa35e'; ctx.fill(); ctx.stroke(); ctx.restore(); } }
  if (hat === 17 || hat === 99) { ctx.lineWidth = 2.6; ctx.fillStyle = hat === 99 ? '#ffffff' : 'rgba(120,200,255,.45)'; for (const q of [-2.5, 8.5]) { ctx.beginPath(); ctx.arc(q, -1.5, 5, 0, TAU); ctx.fill(); ctx.stroke(); } poly([[-7.5, -2], [-14, -4]], null, false); }
  if (hat === 18) { ctx.beginPath(); ctx.arc(0, -4, 16, Math.PI * 0.98, Math.PI * 2.02); ctx.closePath(); ctx.fillStyle = '#e0263a'; ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; poly([[-6, -19], [-5, -6]], null, false); poly([[5, -19], [6, -6]], null, false); }
  if (hat === 19) { ctx.lineWidth = 2.4; for (let i = 0; i < 7; i++) { const a = Math.PI + (i * Math.PI) / 6; poly([[Math.cos(a) * 13, -5 + Math.sin(a) * 13], [Math.cos(a) * 24, -5 + Math.sin(a) * 24]], null, false); disc(Math.cos(a) * 25, -5 + Math.sin(a) * 25, 3.6, '#7ddc3f'); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, -5, 14, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#7ddc3f'; ctx.fill(); ctx.stroke(); }
  if (hat === 20) { ctx.beginPath(); ctx.ellipse(-3, -14, 19, 8, -0.16, 0, TAU); ctx.fillStyle = '#2b2b36'; ctx.fill(); ctx.stroke(); poly([[-4, -21], [-2, -27]], null, false); }
  if (hat === 99) { // il Professore: pelato, capelli ai lati, baffi e cravatta
    disc(-1.5, -1.5, 1.7, color); disc(9.5, -1.5, 1.7, color);
    ctx.lineWidth = 1.6; for (const [x, y, r] of [[-14, -3, 5], [-15, 4, 4.5], [14, -5, 3.5]]) { disc(x, y, r, '#d9dde6'); ctx.stroke(); }
    ctx.lineWidth = 3.4; ctx.strokeStyle = '#d9dde6'; poly([[-2, 7], [3, 5], [8, 7]], null, false);
    ctx.strokeStyle = color; ctx.lineWidth = 2; poly([[-4, -9], [1, -7]], null, false); poly([[6, -7], [11, -9]], null, false);
    ctx.lineWidth = 1.6; poly([[-2, 15], [2, 15], [4, 30], [0, 35], [-4, 30]], '#e0263a');
  }
  if (hat === 95) { // il Supplente: capelli spettinati, occhiali di traverso e cartellino
    ctx.lineWidth = 2; ctx.strokeStyle = color; poly([[-14, 2], [-20, -6], [-14, -9], [-19, -18], [-9, -15], [-7, -25], [1, -17], [9, -25], [10, -15], [17, -14], [13, -6], [4, -10], [-6, -8]], '#c98a4b');
    ctx.lineWidth = 2.4; ctx.strokeStyle = '#222736'; ctx.save(); ctx.rotate(0.14); for (const q of [-3.5, 7.5]) { disc(q, -2, 5, '#ffffff'); ctx.stroke(); disc(q + 1, -2, 1.7, color); } ctx.restore(); ctx.lineWidth = 2; poly([[-1, 8], [3, 6.5], [8, 8]], null, false);
    poly([[-7, 24], [6, 24], [6, 33], [-7, 33]], '#ffffff'); poly([[-4, 27], [3, 27]], null, false);
  }
  if (hat === 98) { // ginnastica: fascia, fischietto e basette
    disc(-2, -1.5, 1.9, color); disc(6.5, -1.5, 1.9, color); ctx.strokeStyle = '#e0263a'; ctx.lineWidth = 5.5; poly([[-13, -7], [13, -9]], null, false); ctx.strokeStyle = color; ctx.lineWidth = 3; poly([[-2, 7], [8, 6]], null, false);
    ctx.lineWidth = 1.8; ctx.strokeStyle = '#222736'; poly([[-6, 14], [2, 26], [8, 14]], null, false); disc(2, 28, 4, '#ffd42e'); ctx.stroke();
  }
  if (hat === 97) { // scienze: capelli elettrici e occhialoni
    ctx.lineWidth = 2; ctx.strokeStyle = color; poly([[-13, 4], [-27, 2], [-19, -5], [-30, -14], [-18, -15], [-20, -30], [-8, -22], [0, -36], [6, -22], [19, -31], [17, -16], [28, -13], [16, -6], [13, -9], [0, -14], [-11, -9]], '#ff9ad1');
    ctx.lineWidth = 2.6; ctx.strokeStyle = '#222736'; poly([[-14, -3], [14, -3]], null, false); for (const q of [-3.5, 7.5]) { disc(q, -2, 5.6, '#bff3ff'); ctx.stroke(); disc(q + 1, -2, 1.9, color); } ctx.strokeStyle = color; ctx.lineWidth = 2; poly([[-1, 8], [3, 9.5], [8, 7]], null, false);
  }
  if (hat === 96) { // la Preside: chignon, occhiali a gatto e perle
    ctx.lineWidth = 2; ctx.strokeStyle = color; disc(-4, -25, 9, '#c9cfdb'); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -3, 15, Math.PI * 0.96, Math.PI * 1.96); ctx.quadraticCurveTo(2, -12, -14, 0); ctx.closePath(); ctx.fillStyle = '#c9cfdb'; ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2.6; ctx.strokeStyle = '#d3202f'; poly([[-8, -7], [2, -3], [1, 2], [-5, 2]], '#ffffff'); poly([[4, -3], [14, -7], [11, 2], [5, 2]], '#ffffff'); disc(-1.5, -0.6, 1.8, color); disc(8, -0.6, 1.8, color); ctx.strokeStyle = '#d3202f'; ctx.lineWidth = 2.6; poly([[0, 8], [7, 7.5]], null, false);
    ctx.strokeStyle = color; ctx.lineWidth = 1; for (let i = 0; i < 5; i++) { disc(-7 + i * 3.6, 16 + Math.sin((i / 4) * Math.PI) * 5, 2.2, '#ffffff'); ctx.stroke(); }
  }
  ctx.restore();
}

const segni = SEGNI.map((d) => (typeof Path2D === 'undefined' ? null : new Path2D(d)));
/** Il segno del giocatore, uguale per tutti quelli con lo stesso inchiostro. */
export function drawSegno(ctx, i, x, y, size, color, paper = null) {
  if (!segni[i]) return; ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 24, size / 24); ctx.lineJoin = 'round';
  if (paper) { ctx.strokeStyle = paper; ctx.lineWidth = 7; ctx.stroke(segni[i]); } ctx.fillStyle = color; ctx.fill(segni[i]); ctx.restore();
}
export function segnoSVG(i, size = '1em') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'segno'); s.setAttribute('aria-hidden', 'true'); s.style.width = s.style.height = size; p.setAttribute('d', SEGNI[i] || SEGNI[0]); p.setAttribute('fill', 'currentColor'); s.append(p); return s;
}

// Icona centrata, per regali, voti e oggetti che cadono.
const OFF = { spada: -30, mazza: -26, tridente: -34, martello: -30, pistola: -10, pompa: -12, mitra: -10, bazooka: -8, bombe: -8, gomma: -13, colla: -12, motosega: -20, balestra: -12, laser: -12, lanciafiamme: -14, boomerang: -8, revolver: -12, cecchino: -16, granate: -12, elettro: -12, stelle: -6, gelo: -12, ricerca: -10 };
export function drawIcon(ctx, kind, x, y, color, paper, k = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); drawWeapon(ctx, kind, OFF[kind] ?? (isMia(kind) ? -46 : 0), 0, 0, color, paper); ctx.restore(); }

// Lucchetto sui cappelli ancora da sbloccare.
export function drawLock(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#222736'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, -3, 5, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#ffd42e'; ctx.beginPath(); ctx.roundRect(-7.5, -3, 15, 11, 2); ctx.fill(); ctx.stroke(); ctx.restore();
}

const ORO2 = '#ffd42e';
export function drawPalla(c, x, y, a, line = '#222736', r = 20) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(r / 22, r / 22); c.fillStyle = '#ff8a1f'; c.strokeStyle = line; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill(); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.moveTo(-22, 0); c.lineTo(22, 0); c.moveTo(0, -22); c.lineTo(0, 22); c.moveTo(-15, -16); c.quadraticCurveTo(-4, 0, -15, 16); c.moveTo(15, -16); c.quadraticCurveTo(4, 0, 15, 16); c.stroke(); c.restore();
}

export function drawWeapon(ctx, kind, x, y, ang, color, paper) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  if (Math.cos(ang) < 0) ctx.scale(1, -1);
  if (isMia(kind)) { const a = MIE.get(kind); if (a) drawMia(ctx, a, color); ctx.restore(); return; }
  if (kind === 'palla') { drawPalla(ctx, 0, 0, 0); ctx.restore(); return; }
  ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.lineWidth = 3;
  const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](a, b)); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
  if (kind === 'spada') { poly([[8, -4], [58, -4], [69, 0], [58, 4], [8, 4]], paper); poly([[5, -11], [9, -11], [9, 11], [5, 11]], color); poly([[-8, -2.5], [5, -2.5], [5, 2.5], [-8, 2.5]], color); }
  if (kind === 'mazza') { poly([[-9, -3], [18, -3.5], [52, -9], [60, -5], [60, 5], [52, 9], [18, 3.5], [-9, 3]], '#ffcf87'); ctx.beginPath(); ctx.moveTo(34, -1); ctx.lineTo(50, -2); ctx.stroke(); }
  if (kind === 'righello') { poly([[-10, -6], [70, -6], [70, 6], [-10, 6]], '#ffdf4f'); ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = 0; i < 12; i++) { ctx.moveTo(i * 5.6, -5); ctx.lineTo(i * 5.6, i % 3 ? -1 : 2); } ctx.stroke(); }
  if (kind === 'tridente') { poly([[-22, -2.4], [62, -2.4], [62, 2.4], [-22, 2.4]], '#c98a4b'); ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(62, -12); ctx.lineTo(62, 12); for (const q of [-12, 0, 12]) { ctx.moveTo(62, q); ctx.lineTo(q ? 82 : 90, q); } ctx.stroke(); }
  if (kind === 'martello') { poly([[-12, -3], [44, -3], [44, 3], [-12, 3]], '#c98a4b'); poly([[40, -20], [66, -20], [66, 20], [40, 20]], '#9aa6b8'); poly([[40, -20], [66, -20], [66, -13], [40, -13]], '#d3202f'); }
  if (kind === 'motosega') { poly([[14, -7], [58, -7], [64, 0], [58, 7], [14, 7]], '#d5dbe5'); ctx.lineWidth = 2; ctx.beginPath(); const t = (performance.now() / 40) % 6; for (let i = 0; i < 7; i++) { const q = 18 + i * 6 + t * 0.9; if (q > 57) continue; ctx.moveTo(q, -7); ctx.lineTo(q + 3, -11); ctx.moveTo(q, 7); ctx.lineTo(q - 3, 11); } ctx.stroke(); ctx.lineWidth = 3; poly([[-14, -11], [16, -11], [16, 10], [-14, 10]], '#ff8a1f'); }
  if (kind === 'balestra') { poly([[-20, -4], [34, -4], [34, 4], [-4, 4], [-18, 11]], '#c98a4b'); ctx.beginPath(); ctx.moveTo(24, -22); ctx.quadraticCurveTo(42, 0, 24, 22); ctx.stroke(); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(24, -22); ctx.lineTo(6, 0); ctx.lineTo(24, 22); ctx.stroke(); }
  if (kind === 'laser') { poly([[-20, -8], [24, -8], [24, 3], [2, 3], [-1, 12], [-9, 12], [-8, 3], [-20, 6]], '#8fd8ff'); poly([[24, -6], [44, -4], [44, 0], [24, 2]], '#e0263a'); ctx.beginPath(); ctx.moveTo(-10, -13); ctx.lineTo(12, -13); ctx.stroke(); }
  if (kind === 'lanciafiamme') { poly([[-20, -7], [30, -7], [30, 1], [4, 1], [2, 11], [-6, 11], [-6, 1], [-20, 1]], '#9aa6b8'); poly([[-12, 1], [-26, 1], [-26, 16], [-12, 16]], '#e0263a'); poly([[30, -9], [42, -6], [42, 0], [30, 3]], color); ctx.beginPath(); ctx.arc(47, -4, 4, 0, TAU); ctx.fillStyle = '#ffb400'; ctx.fill(); }
  if (kind === 'boomerang') poly([[-14, 10], [6, -14], [14, -13], [16, -6], [34, 12], [27, 16], [8, 0], [-7, 15]], '#ffb347');
  if (kind === 'mine') { poly([[-15, 5], [15, 5], [11, -5], [-11, -5]], '#8a93a6'); ctx.beginPath(); ctx.arc(0, -7, 4.5, 0, TAU); ctx.fillStyle = '#e0263a'; ctx.fill(); ctx.stroke(); }
  if (kind === 'sedia') { ctx.lineWidth = 5; ctx.strokeStyle = '#8a93a6'; ctx.beginPath(); for (const q of [-8, 16]) { ctx.moveTo(q, 2); ctx.lineTo(q - 3, 22); } ctx.moveTo(-10, 2); ctx.lineTo(-14, -26); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = color; poly([[-13, -2], [20, -2], [20, 4], [-13, 4]], '#ff9340'); poly([[-19, -30], [-11, -30], [-8, -12], [-16, -12]], '#ff9340'); }
  if (kind === 'cestino') { poly([[-13, -20], [13, -20], [9, 20], [-9, 20]], '#8fd8ff'); ctx.lineWidth = 1.8; ctx.beginPath(); for (const q of [-6, 0, 6]) { ctx.moveTo(q * 1.4, -18); ctx.lineTo(q, 18); } ctx.moveTo(-11, -4); ctx.lineTo(11, -4); ctx.stroke(); ctx.lineWidth = 3; poly([[-15, -23], [15, -23], [15, -18], [-15, -18]], '#ffffff'); }
  if (kind === 'basket') { ctx.beginPath(); ctx.arc(0, 0, 19, 0, TAU); ctx.fillStyle = '#ff8a1f'; ctx.fill(); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-19, 0); ctx.lineTo(19, 0); ctx.moveTo(0, -19); ctx.lineTo(0, 19); ctx.arc(-24, 0, 17, -0.8, 0.8); ctx.stroke(); }
  if (kind === 'revolver') { poly([[-4, -9], [34, -9], [34, -3], [12, -2], [3, 0], [-1, 11], [-9, 9]], '#c3ccda'); ctx.beginPath(); ctx.arc(8, -4, 6, 0, TAU); ctx.fillStyle = '#8a93a6'; ctx.fill(); ctx.stroke(); poly([[-9, 9], [-1, 11], [2, 1], [-5, -2]], '#c98a4b'); }
  if (kind === 'cecchino') { poly([[-26, -3], [-8, -7], [62, -6], [62, -2], [4, -1], [-24, 7]], '#5a6475'); poly([[-2, -17], [22, -17], [22, -10], [-2, -10]], '#8fd8ff'); poly([[62, -8], [70, -8], [70, 0], [62, 0]], color); ctx.beginPath(); ctx.moveTo(40, -2); ctx.lineTo(36, 10); ctx.moveTo(40, -2); ctx.lineTo(46, 10); ctx.stroke(); }
  if (kind === 'granate') { poly([[-20, -6], [34, -10], [34, 3], [2, 3], [-1, 12], [-9, 11], [-8, 3], [-20, 6]], '#4bb865'); ctx.beginPath(); ctx.arc(10, 5, 9, 0, TAU); ctx.fillStyle = '#2f7a3f'; ctx.fill(); ctx.stroke(); }
  if (kind === 'elettro') { poly([[-20, -7], [20, -7], [20, 3], [2, 3], [-1, 12], [-9, 12], [-8, 3], [-20, 5]], ORO2); for (const q of [-7, 1]) poly([[20, q], [40, q], [40, q + 3], [20, q + 3]], '#c3ccda'); ctx.lineWidth = 2; ctx.strokeStyle = '#2f7bff'; ctx.beginPath(); ctx.moveTo(40, -6); ctx.lineTo(45, -2); ctx.lineTo(40, 0); ctx.lineTo(46, 3); ctx.stroke(); }
  if (kind === 'stelle') { ctx.lineWidth = 2.2; for (const [a, b] of [[-3, 5], [6, -5], [15, 4]]) stella(ctx, a, b, 9, '#c3ccda', 4, 0.36, a); }
  if (kind === 'gelo') { poly([[-18, -8], [22, -8], [22, 3], [2, 3], [-1, 12], [-9, 12], [-8, 3], [-18, 5]], '#8fd8ff'); poly([[22, -11], [38, -6], [38, 1], [22, 6]], '#ffffff'); ctx.beginPath(); ctx.arc(-2, -13, 6, 0, TAU); ctx.fillStyle = '#2f7bff'; ctx.fill(); ctx.stroke(); }
  if (kind === 'ricerca') { poly([[-26, -15], [34, -15], [34, 1], [-26, 1]], '#9aa6b8'); for (const q of [-11, -4]) poly([[34, q - 3], [42, q], [34, q + 3]], '#e0263a'); poly([[2, 1], [9, 1], [6, 11], [-1, 11]], color); }
  if (kind === 'ombrello') { poly([[-10, -2], [58, -2], [58, 2], [-10, 2]], '#8a4a22'); ctx.beginPath(); ctx.arc(-10, 6, 6, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke(); poly([[24, -2], [30, -22], [44, -13], [66, 0], [44, 13], [30, 22], [24, 2]], '#ff4f8b'); poly([[30, -22], [36, -8], [66, 0], [36, 8], [30, 22]], '#ffc1d8'); }
  if (kind === 'padella') drawPadella(ctx, 34, 0, 18);
  if (kind === 'pungiglioni') for (const [q, l] of [[-9, 26], [-3, 36], [3, 36], [9, 26]]) poly([[2, q - 2.6], [l, q * 1.3], [2, q + 2.6]], '#eaf6d2');
  if (kind === 'sciabola') { ctx.beginPath(); ctx.moveTo(8, -4); ctx.quadraticCurveTo(44, 2, 74, -15); ctx.quadraticCurveTo(52, 13, 8, 5); ctx.closePath(); ctx.fillStyle = '#eaf1fb'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(1, 2, 11, -0.6, 2.2); ctx.stroke(); poly([[-9, -3], [8, -3], [8, 3], [-9, 3]], '#ff9340'); }
  if (kind === 'carte') for (const q of [-0.4, 0, 0.4]) { ctx.save(); ctx.translate(2, 2); ctx.rotate(q + 1.2); drawCarta(ctx, 0, -11, 0.85); ctx.restore(); }
  if (kind === 'solare') { ctx.strokeStyle = '#ff9340'; stella(ctx, 8, 0, 11, '#ffe58a', 8, 0.6); }
  if (kind === 'neropolpo') { ctx.beginPath(); ctx.arc(6, 0, 6, 0, TAU); ctx.fillStyle = '#3a1f4d'; ctx.fill(); ctx.stroke(); }
  if (kind === 'pistola') { poly([[-4, -10], [26, -10], [26, -2], [6, -2], [3, 9], [-6, 8]], paper); }
  if (kind === 'pompa') { poly([[-20, -3], [-4, -8], [44, -8], [44, -2], [0, -1], [-19, 8]], paper); poly([[16, -2], [32, -2], [32, 4], [16, 4]], color); }
  if (kind === 'mitra') { poly([[-20, -8], [30, -8], [30, -1], [14, -1], [17, 13], [9, 13], [6, -1], [0, 8], [-6, 7], [-4, -1], [-20, 2]], paper); ctx.beginPath(); ctx.moveTo(30, -5); ctx.lineTo(42, -5); ctx.stroke(); }
  if (kind === 'bazooka') { poly([[-26, -13], [40, -13], [48, -18], [48, 4], [40, -1], [-26, -1], [-32, 3], [-32, -17]], paper); poly([[2, -1], [8, -1], [6, 9], [0, 9]], color); }
  if (kind === 'gomma') { poly([[-4, -10], [14, -10], [14, 8], [-4, 8]], '#ff9db4'); poly([[14, -10], [30, -10], [30, 8], [14, 8]], '#5b8def'); }
  if (kind === 'colla') { poly([[-6, -9], [22, -9], [22, 9], [-6, 9]], '#ffffff'); poly([[22, -6], [32, -2], [32, 2], [22, 6]], '#ff8a1f'); ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(14, 0); ctx.stroke(); }
  if (kind === 'caffe') { poly([[-10, -10], [10, -10], [8, 10], [-8, 10]], '#ffffff'); ctx.beginPath(); ctx.arc(11, -1, 6, -1.4, 1.4); ctx.stroke(); ctx.fillStyle = '#7a4a21'; ctx.fillRect(-8, -8, 16, 5); ctx.beginPath(); for (const q of [-4, 4]) { ctx.moveTo(q, -15); ctx.quadraticCurveTo(q + 5, -20, q, -25); } ctx.stroke(); }
  if (kind === 'calamita') { ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(-10, 10); ctx.lineTo(-10, 0); ctx.arc(0, 0, 10, Math.PI, 0); ctx.lineTo(10, 10); ctx.lineCap = 'butt'; ctx.stroke(); ctx.lineWidth = 7.5; ctx.strokeStyle = '#e0263a'; ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.strokeStyle = color; ctx.lineWidth = 2.4; for (const q of [-16, 4]) { ctx.fillRect(q, 7, 12, 8); ctx.strokeRect(q, 7, 12, 8); } }
  if (kind === 'merenda') { poly([[-15, 8], [15, 8], [15, 2], [-15, 2]], '#ffcf87'); ctx.fillStyle = '#e0263a'; ctx.fillRect(-14, -2, 28, 4); poly([[-17, -2], [-11, -5], [-4, -1], [3, -5], [10, -1], [17, -4], [15, -7], [-15, -7]], '#4bb865'); ctx.beginPath(); ctx.moveTo(-15, -7); ctx.quadraticCurveTo(-13, -18, 0, -18); ctx.quadraticCurveTo(13, -18, 15, -7); ctx.closePath(); ctx.fillStyle = '#ffcf87'; ctx.fill(); ctx.stroke(); }
  if (kind === 'matite') for (const [x, y, k] of [[-14, -4, '#e0263a'], [0, 4, '#ffbf2e'], [14, -2, '#35b0a2']]) { poly([[x - 5, y - 18], [x + 5, y - 18], [x + 5, y + 4], [x - 5, y + 4]], k); poly([[x - 5, y + 4], [x + 5, y + 4], [x, y + 14]], '#ffe3b8'); }
  if (kind === 'bombe') { ctx.beginPath(); ctx.arc(8, -3, 10, 0, TAU); ctx.fillStyle = color; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(14, -11); ctx.quadraticCurveTo(18, -19, 24, -16); ctx.stroke(); }
  ctx.restore();
}
