// Le abilità dei supereroi. Lavorano sulla simulazione (sim.js), senza grafica: `potere` le fa partire, `passo` le porta avanti.
import { EROI } from './eroi.js';

const DT = 1 / 60;
const vivi = (S, f) => S.fighters.filter((o) => o.alive && S.foes(f, o));
const petto = (o) => o.y - 50 * o.K;
const vicini = (S, f, R) => vivi(S, f).map((o) => [o, Math.hypot(o.x - f.x, petto(o) - petto(f))]).filter((q) => q[1] < R).sort((a, b) => a[1] - b[1]).map((q) => q[0]);

/** Raggio dritto: colpisce tutti quelli che incontra, fino al primo muro. */
function raggio(S, f, len, dmg, w, k, kb) {
  const [x0, y0] = S.muzzle(f, 26); let n = 0; while (n < len && !S.solidAt(x0 + f.aimX * n, y0 + f.aimY * n)) n += 12;
  for (const o of vivi(S, f)) { const dx = o.x - x0, dy = petto(o) - y0, t = dx * f.aimX + dy * f.aimY, d = Math.abs(dx * f.aimY - dy * f.aimX); if (t > -20 && t < n + 20 && d < w + o.HW + Math.abs(f.aimX) * 26 * o.K) S.hurt(o, f.slot, dmg, f.aimX * kb, f.aimY * kb - 60, { from: f.x, x: o.x, y: petto(o), unblockable: false }); }
  const G = S.gemma; if (G) { const dx = G.x - x0, dy = G.y - y0, t = dx * f.aimX + dy * f.aimY; if (t > 0 && t < n + 30 && Math.abs(dx * f.aimY - dy * f.aimX) < w + G.r) S.colpisciGemma(dmg, f.slot, G.x, G.y); }
  const muro = S.solidAt(x0 + f.aimX * n, y0 + f.aimY * n); if (muro?.riparo) S.colpisciRiparo(muro, dmg, x0 + f.aimX * n, y0 + f.aimY * n);
  S.emit('raggio', { slot: f.slot, k, w, x: x0, y: y0, x1: x0 + f.aimX * n, y1: y0 + f.aimY * n });
}
/** Spinta davanti a sé. */
function onda(S, f, R, dmg, kb, paura) {
  for (const o of vicini(S, f, R)) if (Math.sign(o.x - f.x) === f.facing || Math.abs(o.x - f.x) < 30) { const k = 1 - (Math.abs(o.x - f.x) / R) * 0.5; if (S.hurt(o, f.slot, dmg, f.facing * kb * k, -260 * k, { from: f.x, x: o.x, y: petto(o) }) === 'colpito' && paura) o.glued = Math.max(o.glued, paura); }
  gemmaIn(S, f, R, dmg); S.emit('onda', { slot: f.slot, x: f.x, y: petto(f), r: R, dir: f.facing, paura: !!paura });
}
/** Colpo tutto intorno. */
function intorno(S, f, R, dmg, kx, ky, o2 = {}) {
  for (const o of vicini(S, f, R)) if (S.hurt(o, f.slot, dmg, Math.sign(o.x - f.x || 1) * kx, ky, { from: f.x, x: o.x, y: petto(o), unblockable: !!o2.sempre }) === 'colpito' && o2.stun && !o.boss) o.stun = Math.max(o.stun, o2.stun);
  gemmaIn(S, f, R, dmg);
}
const gemmaIn = (S, f, R, dmg) => { for (const r of S.ripari) if (Math.hypot(r.x + r.w / 2 - f.x, r.y + r.h / 2 - petto(f)) < R) S.colpisciRiparo(r, dmg, r.x + r.w / 2, r.y + r.h / 2); const G = S.gemma; if (G && Math.hypot(G.x - f.x, G.y - petto(f)) < R + G.r) S.colpisciGemma(dmg, f.slot, G.x, G.y); };
/** Tira a sé il nemico più in linea. */
function strappo(S, f, R, dmg, stun) {
  const o = vicini(S, f, R).filter((q) => !q.boss && Math.sign(q.x - f.x) === f.facing && q.invuln <= 0)[0]; S.emit('fune', { slot: f.slot, x: f.x, y: petto(f), x1: o ? o.x : f.x + f.facing * R * 0.7, y1: o ? petto(o) : petto(f) - 40, preso: !!o }); if (!o) return;
  const d = Math.abs(o.x - f.x); S.hurt(o, f.slot, dmg, 0, 0, { from: f.x, x: o.x, y: petto(o) }); if (!o.alive) return; o.vx = -f.facing * Math.min(1150, d * 2.4); o.vy = Math.min(-260, (f.y - o.y) * 1.6 - 300); o.onGround = false; o.plat = null; o.stun = Math.max(o.stun, stun);
  if (o.weapon && !o.eroe && !o.boss) { S.pickups.push(S.pickup(o.weapon.kind, o.weapon.ammo, o.x, o.y - 60, true)); o.weapon = null; }
}
const spara = (S, f, o) => { const [x, y] = S.muzzle(f, 34); S.shots.push({ id: S.uid++, x, y, owner: f.slot, grav: 0, r: 8, life: 2, kb: 300, ...o }); };
function volata(S, f) { // tentacolo o foulard: ci si tira dove si mira, di solito in alto
  const su = f.aimY < -0.2 ? f.aimY : -0.62, ax = Math.abs(f.input.x) > 0.25 || f.aimY > -0.2 ? f.facing : f.aimX; f.vx = ax * 820; f.vy = su * 1050; f.onGround = false; f.plat = null; f.jumps = f.jmax; S.emit('fune', { slot: f.slot, x: f.x, y: petto(f), x1: f.x + ax * 300, y1: petto(f) + su * 380, preso: true, volo: true });
}

const PRONTE = {
  cosmo: { m(S, f) { f.sp = { id: 'cometa', eroe: true, t: 0 }; }, l(S, f) { for (let i = 0; i < 4; i++) spara(S, f, { kind: 'missile', vx: f.facing * (260 + i * 60), vy: -420 + i * 90, dmg: 9, r: 9, life: 2.6, v: 640 }); } },
  temporale: { m(S, f) { const l = vicini(S, f, 1000).slice(0, 3); for (const [i, o] of l.entries()) S.rain.push({ id: S.uid++, kind: 'fulmine', w: 34, dmg: 15, follow: o.slot, owner: f.slot, x: o.x, y: 0, warn: 0.6 + i * 0.14, stuck: 0 }); if (!l.length || S.gemma) S.colpisciGemma(22, f.slot, S.gemma?.x, S.gemma?.y); }, l(S, f) { spara(S, f, { kind: 'ombrello', vx: f.aimX * 1150, vy: f.aimY * 1150, dmg: 22, kb: 700, r: 16, life: 2.4, age: 0, hit: [] }); } },
  montagna: { m(S, f) { f.sp = { id: 'frana', eroe: true, t: 0 }; if (f.onGround) { f.vy = -760; f.onGround = false; f.plat = null; } }, l(S, f) { onda(S, f, 300, 12, 1450); } },
  chef: { m(S, f) { f.sp = { id: 'carica', eroe: true, t: 0, dir: f.facing, v: 880, d: 0.42, dmg: 17, hit: new Set() }; }, l(S, f) { spara(S, f, { kind: 'padella', vx: f.aimX * 1200, vy: f.aimY * 1200, dmg: 17, kb: 480, r: 17, life: 2.6, age: 0, hit: [], salti: 4 }); } },
  polpo: { m: volata, l(S, f) { strappo(S, f, 650, 9, 0.45); } },
  cactus: { m(S, f) { f.sp = { id: 'affondo', eroe: true, t: 0, dir: f.facing, v: 1200, d: 0.28, dmg: 24, hit: new Set() }; }, l(S, f) { f.coffee = Math.max(f.coffee, 4.5); f.hp = Math.min(f.hpMax, f.hp + 25); } },
  drago: { m(S, f) { f.sp = { id: 'fiamme', eroe: true, t: 0, n: 0 }; }, l(S, f) { onda(S, f, 380, 6, 950, 2); } },
  mago: { m: volata, l(S, f) { intorno(S, f, 200, 8, 160, -160, { stun: 0.85 }); f.invuln = Math.max(f.invuln, 0.7); S.emit('fumo', { slot: f.slot, x: f.x, y: petto(f), r: 200 }); } },
  lepre: { m(S, f) { f.sp = { id: 'scatto', eroe: true, t: 0, dir: f.facing, v: 1900, d: 0.28, dmg: 21, hit: new Set() }; f.invuln = Math.max(f.invuln, 0.3); }, l(S, f) { intorno(S, f, 175, 17, 260, -980); S.emit('vortice', { slot: f.slot, x: f.x, y: f.y, r: 175 }); } },
  corsara: { m(S, f) { f.invuln = Math.max(f.invuln, 0.8); intorno(S, f, 190, 13, 820, -300); for (const q of S.shots) { const o = S.fighters.find((g) => g.slot === q.owner); if (q.owner !== f.slot && (!o || S.foes(f, o)) && Math.hypot(q.x - f.x, q.y - petto(f)) < 280) { q.vx *= -1.2; q.vy *= -1.2; q.owner = f.slot; q.life = Math.max(q.life, 0.7); if (q.hit) q.hit = []; } } S.emit('vortice', { slot: f.slot, x: f.x, y: f.y, r: 190, oro: true }); }, l(S, f) { strappo(S, f, 600, 11, 0.7); } },
};

/** Fa partire l'abilità `k` ('m' o 'l'), se è carica. */
export function potere(S, f, k) {
  const E = EROI[f.eroe], c = k === 'm' ? 'mcd' : 'lcd'; if (!E || f[c] > 0 || f.sp) return false;
  f[c] = E[k][1]; f.charge = 0; f.atkBuf = 0; f.atk = null; S.emit('potere', { slot: f.slot, eroe: f.eroe, k, x: f.x, y: f.y - f.BH }); const [src, q] = E[k][2] ? E[k][2].split('.') : [f.eroe, k]; PRONTE[src][q](S, f); return true; // gli eroi disegnati prendono le abilità dagli altri
}
export function passo(S, f) {
  const s = f.sp; s.t += DT;
  if (s.id === 'cometa') { f.vx *= 0.8; f.vy = Math.min(f.vy, 40); if (s.t > 0.28 && !s.via) { s.via = true; raggio(S, f, 1100, 32, 24, 'cometa', 900); } if (s.t > 0.55) f.sp = null; }
  else if (s.id === 'fiamme') { f.vx *= 0.85; f.vy = Math.min(f.vy, 60); S.aim(f, Math.hypot(f.input.x, f.input.y)); if (s.t > 0.1 + s.n * 0.1 && s.n < 5) { s.n++; raggio(S, f, 1000, 7, 7, 'fiamme', 160); } if (s.t > 0.62) f.sp = null; }
  else if (s.id === 'frana') { if (s.t < 0.24) f.vx *= 0.97; else { f.vy = 1150; f.vx *= 0.92; } if (s.t > 0.24 && f.onGround) { f.sp = null; f.vy = 0; S.slam(f, 330, 28); gemmaIn(S, f, 240, 28); } else if (s.t > 1.8) f.sp = null; }
  else { // cariche: di corsa in avanti, chi si trova in mezzo le prende
    f.vx = s.dir * s.v; if (s.id !== 'carica') f.vy = Math.min(f.vy, 0);
    for (const o of vivi(S, f)) if (!s.hit.has(o.slot) && Math.abs(o.x - f.x) < o.HW + f.HW + 26 && Math.abs(petto(o) - petto(f)) < 70 * f.K) { const r = S.hurt(o, f.slot, s.dmg, s.dir * 620, -340, { from: f.x - s.dir * 40, x: o.x, y: petto(o), melee: true }); if (r) s.hit.add(o.slot); if (r === 'parata') { f.stun = 0.5; f.vx = -s.dir * 300; f.sp = null; return; } }
    const G = S.gemma; if (G && !s.hit.has('gemma') && Math.hypot(G.x - f.x, G.y - petto(f)) < G.r + 60) { s.hit.add('gemma'); S.colpisciGemma(s.dmg, f.slot, G.x, G.y); }
    if (s.t > s.d) { f.sp = null; f.vx = s.dir * 380; }
  }
}
