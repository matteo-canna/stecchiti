// I professori: omini giganti guidati dal computer. Ogni attacco si annuncia prima di partire.
import { BTN } from './sim.js';
import { potere } from './poteri.js';

export const BOSS_SLOT = 99, BOSS_SLOT2 = 98, EXTRA = 90; // da 90 in su non sono posti dei giocatori
/** Difficoltà: vita, danno, fretta e vite della classe (oltre a una a testa). */
export const PROF = {
  facile: { hp: 0.75, dmg: 0.85, speed: 0.9, lives: 2 },
  normale: { hp: 1, dmg: 1.2, speed: 1.15, lives: 1 },
  difficile: { hp: 1.2, dmg: 1.4, speed: 1.3, lives: 0 },
};
/** Pesi delle mosse: [da vicino, da lontano, solo da arrabbiato]. `run` è il passo quando si avvicina. */
export const PROFS = {
  mate: { name: 'Il Professore', materia: 'Matematica', hat: 99, K: 2.1, hp: 1, run: 0.42, weapon: 'righello', color: { ink: '#3a3f52', chalk: '#ffe6a8' }, moves: { righello: [5, 0], salto: [2, 3], gessi: [1, 4], nota: [2.5, 2.5], verifica: [2, 2, true] } },
  ginna: { name: 'Il Prof di ginnastica', materia: 'Ginnastica', hat: 98, K: 2.1, hp: 0.9, run: 0.62, weapon: null, color: { ink: '#b8470f', chalk: '#ffb98a' }, moves: { corsa: [3, 5], palloni: [2, 4], palleggi: [4, 2], pioggia: [2, 2, true] } },
  scienze: { name: 'La Prof di scienze', materia: 'Scienze', hat: 97, K: 2, hp: 0.8, dmg: 0.72, run: 0.36, weapon: null, color: { ink: '#2c7a4b', chalk: '#a6f0c2' }, moves: { provette: [3, 5], fulmini: [2.5, 3], salto: [4, 1], nube: [2, 2, true] } },
  preside: { name: 'La Preside', materia: 'Esami', hat: 96, K: 2.35, hp: 1, dmg: 0.78, run: 0.45, weapon: 'righello', color: { ink: '#6a1f5c', chalk: '#ffb3ec' }, moves: { righello: [5, 0], timbro: [2, 3], salto: [2, 2], gessi: [1, 3], convoca: [1.6, 1.6], fulmini: [2, 2, true], corsa: [2, 3, true] } },
  supplente: { name: 'Il Supplente', materia: 'Supplenza', hat: 95, K: 2.05, hp: 0.95, dmg: 0.85, run: 0.5, weapon: null, color: { ink: '#8a5a12', chalk: '#ffdf9a' }, moves: { salto: [3, 2], nota: [2.5, 2.5], palloni: [2, 3], corsa: [2, 3], potereM: [4, 5, true], potereL: [4, 3, true] } }, // a metà vita rompe una gemma e diventa un supereroe
};
const GEMME_PROF = ['cosmo', 'temporale', 'drago'];
export const bossHp = (n, d, k = 'mate') => Math.round((360 + 380 * n) * d.hp * PROFS[k].hp);
const WAIT = { righello: 0, salto: 0.5, palleggi: 0.45, gessi: 0.55, nota: 0.5, verifica: 0.6, corsa: 0.75, palloni: 0.55, pioggia: 0.6, provette: 0.55, fulmini: 0.5, nube: 0.6, timbro: 0.5, convoca: 0.7, potereM: 0.75, potereL: 0.7 };
// Quando il professore lo guida un giocatore: quattro mosse sui quattro pulsanti (Colpisci, Salta, Para, Lancia).
export const MOSSE = { mate: ['righello', 'salto', 'gessi', 'nota'], ginna: ['corsa', 'palleggi', 'palloni', 'pioggia'], scienze: ['provette', 'salto', 'fulmini', 'nube'], preside: ['righello', 'salto', 'timbro', 'convoca'], supplente: ['corsa', 'salto', 'palloni', 'nota'] };
export const MOSSE_NOMI = { righello: 'Righello', salto: 'Salto', gessi: 'Gessetti', nota: 'Nota', corsa: 'Carica', palleggi: 'Salti', palloni: 'Palloni', pioggia: 'Pioggia', provette: 'Provette', fulmini: 'Fulmini', nube: 'Acido', timbro: 'Timbro', convoca: 'Bidelli', potereM: 'Superpotere', potereL: 'Superpotere' };
export const TASTI = [BTN.ATK, BTN.JUMP, BTN.BLOCK, BTN.THROW], RICARICA = [1.2, 3, 3.4, 7];
const JUMPS = ['salto', 'palleggi'];

export class Boss {
  constructor(rng, diff = PROF.normale, kind = 'mate', slot = BOSS_SLOT) { this.slot = slot; this.human = null; this.cd = [0, 0, 0, 0]; this.rng = rng; this.d = diff; this.kind = kind; this.P = PROFS[kind]; this.wait = 2; this.last = ''; this.act = null; this.target = null; }

  /** Comandi di chi lo guida: { x, held, pressed } */
  take(x, held) { const h = this.human; if (!h) return; h.pressed |= held & ~h.held; h.held = held; h.x = x; }
  ready() { return this.cd.reduce((b, t, i) => (t <= 0 ? b | (1 << i) : b), 0); }

  pick(sim, f) {
    const a = sim.fighters.filter((o) => o.alive && sim.foes(f, o));
    if (!a.length) return null;
    if (this.human) { const s = Math.sign(this.human.x) || f.facing, cost = (o) => Math.abs(o.x - f.x) + (Math.sign(o.x - f.x) === s ? 0 : 700); return a.reduce((p, q) => (cost(q) < cost(p) ? q : p)); }
    return this.rng() < 0.65 ? a.reduce((p, q) => (Math.abs(q.x - f.x) < Math.abs(p.x - f.x) ? q : p)) : a[Math.floor(this.rng() * a.length)];
  }

  think(sim, dt) {
    const f = sim.fighters.find((g) => g.slot === this.slot); if (!f || !f.alive) return;
    const angry = f.hp < f.hpMax * 0.5, hurry = this.d.speed * (angry ? 1.35 : 1) * (sim.time > 120 ? 1.3 : 1) * (1 + 0.06 * sim.fighters.length);
    if (angry && !f.angry) { f.angry = true; this.wait = 1.1; this.act = null; f.tele = null; sim.emit('prof', { k: 'rabbia', slot: f.slot, x: f.x, y: f.y - f.BH }); }
    if (angry && this.kind === 'supplente' && !f.eroe) this.gemma(sim, f);
    f.dropT = 1; // resta sul pavimento: i righelli non lo reggono
    let x = 0;
    if (this.human) this.cd = this.cd.map((t) => Math.max(0, t - dt * (angry ? 1.3 : 1)));
    if (f.broken > 0) { if (this.human) this.human.pressed = 0; this.act = null; f.tele = null; sim.setInput(f.slot, 0, 0, 0, true); return; }
    if (this.human && !this.act) {
      const h = this.human, i = TASTI.findIndex((b, j) => h.pressed & b && this.cd[j] <= 0); h.pressed = 0;
      if (i >= 0 && f.onGround && !f.atk) { this.target = this.pick(sim, f); this.cd[i] = RICARICA[i]; this.begin(sim, f, (f.eroe && { 2: 'potereM', 3: 'potereL' }[i]) || MOSSE[this.kind][i]); }
      sim.setInput(f.slot, f.atk || this.act ? 0 : Math.max(-1, Math.min(1, h.x)) * Math.min(1, this.P.run * 1.5 * this.d.speed), 0, 0, true); return;
    }
    if (this.human) this.human.pressed = 0;
    if (!this.target?.alive) this.target = this.pick(sim, f);
    const t = this.target, dx = t ? t.x - f.x : 0;
    if (this.act) this.run(sim, f, dt, hurry);
    else if (t) {
      x = Math.sign(dx) * (Math.abs(dx) > 120 ? this.P.run * hurry : 0.2);
      if ((this.wait -= dt * hurry) <= 0 && f.onGround && !f.atk) { this.target = this.pick(sim, f); if (this.target) this.choose(sim, f, Math.abs(this.target.x - f.x), angry || !!f.eroe); }
    }
    sim.setInput(f.slot, Math.max(-1, Math.min(1, x)), 0, 0, true);
  }

  /** Il Supplente rompe la gemma che teneva in tasca e diventa un supereroe. */
  gemma(sim, f) {
    const id = GEMME_PROF[Math.floor(this.rng() * GEMME_PROF.length)]; Object.assign(f, { eroe: id, eroeT: 1e9, eroeMax: 1e9, mcd: 0, lcd: 0, weapon: null, base: {}, hp: Math.min(f.hpMax, f.hp + f.hpMax * 0.12), invuln: 1 });
    sim.emit('gemmarotta', { slot: f.slot, x: f.x, y: f.y - f.BH * 0.6, k: 1, eroe: id }); sim.emit('eroe', { slot: f.slot, id, x: f.x, y: f.y - f.BH, secs: 1e9, nuovo: true });
  }

  choose(sim, f, d, angry) {
    const near = d < 230, w = {}; for (const [k, [a, b, late]] of Object.entries(this.P.moves)) w[k] = (late && !angry ? 0 : near ? a : b) * (k === this.last ? 0.25 : 1);
    if (w.convoca && sim.fighters.filter((o) => o.foe && o.alive).length >= 2) w.convoca = 0;
    let r = this.rng() * Object.values(w).reduce((a, b) => a + b, 0), k = Object.keys(w)[0];
    for (const [n, v] of Object.entries(w)) if ((r -= v) < 0) { k = n; break; }
    this.begin(sim, f, k);
  }

  begin(sim, f, k) {
    this.last = k; this.act = { k, t: WAIT[k], n: k === 'palleggi' ? 3 : 1, fired: false, hit: new Set() };
    f.tele = k; if (this.human) f.facing = Math.sign(this.human.x) || f.facing; else if (this.target) f.facing = this.target.x < f.x ? -1 : 1;
    sim.emit('prof', { k, slot: f.slot, x: f.x, y: f.y - f.BH });
    if (k === 'righello') { f.aimX = f.facing; f.aimY = 0.25; f.atk = { m: { dmg: Math.round(26 * this.d.dmg * (this.P.dmg || 1)), reach: 62, r: 38, kb: 980, start: 0.62 / this.d.speed, active: 0.14, rec: 0.5, pose: 'fendente' }, t: 0, hit: new Set(), weapon: 'righello' }; }
  }

  run(sim, f, dt, hurry) {
    const a = this.act, t = this.target, D = this.d.dmg * (this.P.dmg || 1); a.t -= dt * hurry;
    const done = (w) => { this.act = null; f.tele = null; this.wait = w; this.target = null; };
    if (a.k === 'righello') { if (!f.atk) done(0.9); return; }
    if (a.t > 0) return;
    if (JUMPS.includes(a.k)) {
      const small = a.k === 'palleggi';
      if (!a.fired) { a.fired = true; f.vy = small ? -820 : -1150; f.onGround = false; f.plat = null; f.leap = t ? Math.max(-620, Math.min(620, (t.x - f.x) / (small ? 0.7 : 0.95))) : 0; return; }
      if (!f.onGround) { f.vx = f.leap; return; }
      f.vx = 0; sim.slam(f, small ? 230 : 330, Math.round((small ? 13 : 20) * D)); if (--a.n > 0) { a.fired = false; a.t = 0.12; } else done(1.1); return;
    }
    if (a.k === 'corsa') { // parte di corsa: chi para bene lo ferma, altrimenti si schianta sul muro
      if (!a.fired) { a.fired = true; a.left = 1.7; }
      a.left -= dt; const C = sim.arena.closed, v = 840 * this.d.speed; f.vx = f.facing * v;
      for (const o of sim.fighters) if (o.alive && sim.foes(f, o) && !a.hit.has(o.slot) && Math.abs(o.x - f.x) < f.HW + o.HW + 10 && o.y > f.y - f.BH * 0.8 && o.y - o.BH < f.y) { const r = sim.hurt(o, f.slot, Math.round(20 * D), f.facing * 900, -420, { from: f.x, x: o.x, y: o.y - 50, melee: true }); if (r) a.hit.add(o.slot); if (r === 'parata') { f.broken = 1.4; f.vx = 0; return done(0.6); } }
      const wall = (C && (f.x < C.x0 + f.HW + 14 || f.x > C.x1 - f.HW - 14)) || sim.bodyHits(f, f.x + f.facing * 14, f.y);
      if (wall) { f.vx = 0; f.broken = 1.1; sim.emit('slam', { x: f.x + f.facing * f.HW, y: f.y, r: 120 }); return done(0.8); }
      if (a.left <= 0) { f.vx = 0; done(0.9); }
      return;
    }
    if (a.k === 'potereM' || a.k === 'potereL') { // le abilità del supereroe in cui si è trasformato
      if (!f.eroe) this.gemma(sim, f); if (!a.fired) { a.fired = true; f.mcd = f.lcd = 0; f.sp = null; sim.aim(f, 0); potere(sim, f, a.k === 'potereM' ? 'm' : 'l'); return; } if (!f.sp) done(1.3); return;
    }
    if (a.k === 'convoca') { sim.emit('convoca', {}); return done(1.6); }
    if (!t) return done(0.5);
    const x = f.x + f.facing * 40, y = f.y - f.BH * 0.72, shot = (o) => sim.shots.push({ id: sim.uid++, x, y, owner: f.slot, ...o }), foes = sim.fighters.filter((o) => o.alive && sim.foes(f, o));
    if (a.k === 'gessi') {
      const base = Math.atan2(t.y - 50 - y, t.x - x), n = f.angry ? 7 : 5;
      for (let i = 0; i < n; i++) { const g = base + (i - (n - 1) / 2) * 0.13; shot({ kind: 'gesso', vx: Math.cos(g) * 760, vy: Math.sin(g) * 760 - 60, dmg: Math.round(10 * D), kb: 300, r: 7, life: 2.4, grav: 260 }); }
      sim.emit('throw', { slot: f.slot, x, y }); return done(1);
    }
    if (a.k === 'palloni') { for (let i = 0; i < (f.angry ? 4 : 3); i++) shot({ kind: 'pallone', vx: f.facing * (330 + i * 190), vy: -260 - i * 150, dmg: Math.round(13 * D), kb: 620, r: 22, life: 5.5, grav: 1100, hit: [] }); sim.emit('throw', { slot: f.slot, x, y }); return done(1.2); }
    if (a.k === 'pioggia') { for (let i = 0; i < 6; i++) sim.shots.push({ id: sim.uid++, kind: 'pallone', x: sim.W * (0.1 + 0.8 * ((i + this.rng()) / 6)), y: 90 + 60 * (i % 3), vx: (this.rng() - 0.5) * 300, vy: 0, owner: f.slot, dmg: Math.round(13 * D), kb: 620, r: 22, life: 5, grav: 900, hit: [] }); return done(1.6); }
    if (a.k === 'provette') { for (let i = 0; i < (f.angry ? 4 : 3); i++) { const o = i ? foes[Math.floor(this.rng() * foes.length)] : t, T = 0.85 + i * 0.12, g = 1300; shot({ kind: 'provetta', vx: Math.max(-1100, Math.min(1100, (o.x - x) / T)), vy: (o.y - 20 - y) / T - (g * T) / 2, dmg: Math.round(14 * D), kb: 380, r: 12, life: 3, grav: g }); } sim.emit('throw', { slot: f.slot, x, y }); return done(1.2); }
    if (a.k === 'nube') { for (let i = 0; i < 3; i++) { const o = foes[i % foes.length]; sim.splash(Math.max(80, Math.min(sim.W - 80, o.x + (i - 1) * 150)), o.y - 10, f.slot, Math.round(10 * D), 240); } return done(1.5); }
    if (a.k === 'fulmini') { for (let i = 0; i < (f.angry ? 5 : 3); i++) { const o = i < foes.length ? foes[i] : null; sim.rain.push({ id: sim.uid++, kind: 'fulmine', w: 40, dmg: Math.round(20 * D), ...(o && { follow: o.slot }), x: o ? o.x : 80 + this.rng() * (sim.W - 160), y: 0, warn: 1.05 + i * 0.16, stuck: 0 }); } return done(1.3); }
    if (a.k === 'nota' || a.k === 'timbro') { const big = a.k === 'timbro'; for (const o of f.angry && foes.length > 1 ? [t, foes.find((q) => q !== t)] : [t]) sim.rain.push({ id: sim.uid++, kind: big ? 'timbro' : 'registro', w: big ? 100 : 62, dmg: Math.round((big ? 32 : 28) * D), follow: o.slot, x: o.x, y: -60, warn: big ? 1.7 : 1.5, stuck: 0 }); return done(1.3); }
    for (let i = 0; i < 6; i++) sim.rain.push({ id: sim.uid++, x: sim.W * (0.08 + 0.84 * ((i + this.rng()) / 6)), y: -60, warn: 0.9 + i * 0.16, stuck: 0 });
    done(1.4);
  }
}
