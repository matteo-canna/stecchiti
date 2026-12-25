// Il Professore: omino gigante guidato dal computer. Ogni attacco si annuncia prima di partire.
export const BOSS_SLOT = 99;
export const BOSS_K = 2.1;
/** Difficoltà del Professore: vita, danno, fretta e vite della classe (oltre a una a testa). */
export const PROF = {
  facile: { hp: 0.75, dmg: 0.85, speed: 0.9, lives: 2 },
  normale: { hp: 1, dmg: 1.2, speed: 1.15, lives: 1 },
  difficile: { hp: 1.2, dmg: 1.4, speed: 1.3, lives: 0 },
};
export const bossHp = (n, d) => Math.round((360 + 380 * n) * d.hp);

export class Boss {
  constructor(rng, diff = PROF.normale) { this.rng = rng; this.d = diff; this.wait = 2; this.last = ''; this.act = null; this.target = null; }

  pick(sim, f) {
    const a = sim.fighters.filter((o) => o.alive && sim.foes(f, o));
    if (!a.length) return null;
    return this.rng() < 0.65 ? a.reduce((p, q) => (Math.abs(q.x - f.x) < Math.abs(p.x - f.x) ? q : p)) : a[Math.floor(this.rng() * a.length)];
  }

  think(sim, dt) {
    const f = sim.fighters.find((g) => g.boss); if (!f || !f.alive) return;
    const angry = f.hp < f.hpMax * 0.5, hurry = this.d.speed * (angry ? 1.35 : 1) * (sim.time > 120 ? 1.3 : 1) * (1 + 0.06 * sim.fighters.length);
    if (angry && !f.angry) { f.angry = true; this.wait = 1.1; this.act = null; f.tele = null; sim.emit('prof', { k: 'rabbia', slot: f.slot, x: f.x, y: f.y - f.BH }); }
    f.dropT = 1; // resta sul pavimento: i righelli non lo reggono
    let x = 0;
    if (f.broken > 0) { this.act = null; f.tele = null; sim.setInput(f.slot, 0, 0, 0, true); return; }
    if (!this.target?.alive) this.target = this.pick(sim, f);
    const t = this.target, dx = t ? t.x - f.x : 0;
    if (this.act) this.run(sim, f, dt, hurry);
    else if (t) {
      if (Math.abs(dx) > 120) x = Math.sign(dx) * 0.42 * hurry; else x = Math.sign(dx) * 0.2;
      if ((this.wait -= dt * hurry) <= 0 && f.onGround && !f.atk) { this.target = this.pick(sim, f); this.choose(sim, f, Math.abs(this.target.x - f.x), angry); }
    }
    sim.setInput(f.slot, Math.max(-1, Math.min(1, x)), 0, 0, true);
  }

  choose(sim, f, d, angry) {
    const near = d < 230, w = { righello: near ? 5 : 0, salto: near ? 2 : 3, gessi: near ? 1 : 4, nota: 2.5, verifica: angry ? 2 : 0 };
    w[this.last] = (w[this.last] || 0) * 0.25;
    let r = this.rng() * Object.values(w).reduce((a, b) => a + b, 0), k = 'gessi';
    for (const [n, v] of Object.entries(w)) if ((r -= v) < 0) { k = n; break; }
    this.last = k; this.act = { k, t: { righello: 0, salto: 0.5, gessi: 0.55, nota: 0.5, verifica: 0.6 }[k], fired: false };
    f.tele = k; f.facing = this.target.x < f.x ? -1 : 1;
    sim.emit('prof', { k, slot: f.slot, x: f.x, y: f.y - f.BH });
    if (k === 'righello') { f.aimX = f.facing; f.aimY = 0.25; f.atk = { m: { dmg: Math.round(26 * this.d.dmg), reach: 62, r: 38, kb: 980, start: 0.62 / this.d.speed, active: 0.14, rec: 0.5, pose: 'fendente' }, t: 0, hit: new Set(), weapon: 'righello' }; }
  }

  run(sim, f, dt, hurry) {
    const a = this.act, t = this.target; a.t -= dt * hurry;
    const done = (w) => { this.act = null; f.tele = null; this.wait = w; this.target = null; };
    if (a.k === 'righello') { if (!f.atk) done(0.9); return; }
    if (a.t > 0) return;
    if (a.k === 'salto') {
      if (!a.fired) { a.fired = true; f.vy = -1150; f.onGround = false; f.plat = null; f.leap = t ? Math.max(-620, Math.min(620, (t.x - f.x) / 0.95)) : 0; return; }
      if (!f.onGround) { f.vx = f.leap; return; }
      f.vx = 0; sim.slam(f, 330, Math.round(20 * this.d.dmg)); done(1.1); return;
    }
    if (!t) return done(0.5);
    if (a.k === 'gessi') {
      const x = f.x + f.facing * 40, y = f.y - f.BH * 0.72, base = Math.atan2(t.y - 50 - y, t.x - x), n = f.angry ? 7 : 5;
      for (let i = 0; i < n; i++) { const g = base + (i - (n - 1) / 2) * 0.13; sim.shots.push({ id: sim.uid++, kind: 'gesso', x, y, vx: Math.cos(g) * 760, vy: Math.sin(g) * 760 - 60, owner: f.slot, dmg: Math.round(10 * this.d.dmg), kb: 300, r: 7, life: 2.4, grav: 260 }); }
      sim.emit('throw', { slot: f.slot, x, y }); return done(1);
    }
    if (a.k === 'nota') { const all = sim.fighters.filter((o) => o.alive && o !== f); for (const o of f.angry && all.length > 1 ? [t, all.find((q) => q !== t)] : [t]) sim.rain.push({ id: sim.uid++, kind: 'registro', w: 62, dmg: Math.round(28 * this.d.dmg), follow: o.slot, x: o.x, y: -60, warn: 1.5, stuck: 0 }); return done(1.3); }
    for (let i = 0; i < 6; i++) sim.rain.push({ id: sim.uid++, x: sim.W * (0.08 + 0.84 * ((i + this.rng()) / 6)), y: -60, warn: 0.9 + i * 0.16, stuck: 0 });
    done(1.4);
  }
}
