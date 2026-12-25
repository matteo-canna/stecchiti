// Bot semplice: cerca armi, insegue, salta i vuoti, spara se in linea, ogni tanto para.
import { BTN, WEAPONS, ITEMS } from './sim.js';

export class Bot {
  constructor(slot, rng = Math.random) {
    this.slot = slot; this.rng = rng;
    this.t = 0; this.hold = 0; this.jumpT = 0; this.strafe = 1; this.block = 0; this.lastJump = 0; this.ch = 0;
  }

  think(sim, dt, skill = 0.6) {
    const f = sim.fighters.find((g) => g.slot === this.slot);
    if (!f || !f.alive) return { x: 0, y: 0, held: 0 };
    this.t -= dt; this.jumpT -= dt; this.block -= dt; this.lastJump -= dt; this.ch -= dt;
    const foes = sim.fighters.filter((o) => o.alive && sim.foes(f, o));
    const furious = f.fury >= 100; let dash = 0;
    let foe = null, fd = 1e9;
    for (const o of foes) { const d = Math.hypot(o.x - f.x, (o.y - f.y) * 1.3); if (d < fd) { fd = d; foe = o; } }
    if (f.emo && fd > 240) return { x: 0, y: 0, held: 0 }; // si gode il momento
    let goal = foe, gd = fd, forWeapon = false;
    for (const p of sim.pickups) {
      if ((f.weapon || furious) && !ITEMS[p.kind]) continue;
      const d = Math.hypot(p.x - f.x, (p.y - f.y) * 1.3);
      if (d < gd * 0.9 && p.y > 0) { gd = d; goal = p; forWeapon = true; }
    }
    if (this.t <= 0) { this.t = 0.25 + this.rng() * 0.4; this.strafe = this.rng() < 0.5 ? -1 : 1; this.fire = this.rng() < skill; }

    let x = 0, y = 0, held = 0;
    const gun = f.weapon && WEAPONS[f.weapon.kind].gun;
    if (goal) {
      const dx = goal.x - f.x, dy = goal.y - f.y;
      const near = forWeapon ? 6 : gun ? 330 : 52 * sim.K;
      if (Math.abs(dx) > near) x = Math.sign(dx);
      else if (gun && Math.abs(dx) < 170 && !forWeapon) x = -Math.sign(dx || 1) * 0.6;
      if (dy < -70 && Math.abs(dx) < 330 && this.jumpT <= 0) this.wantJump(0.4);
      if (dy > 80 && f.plat && Math.abs(dx) < 160) { y = 1; x = 0; }
    }

    // Non cadere: guarda se davanti c'è un appiglio.
    const dir = x || Math.sign(f.vx);
    const inkRise = sim.inkY !== null && f.y > sim.inkY - 130;
    if (f.onGround && dir && !this.ground(sim, f.x + dir * 55, f.y)) {
      if (this.ground(sim, f.x + dir * 260, f.y - 150) || this.ground(sim, f.x + dir * 180, f.y - 150)) this.wantJump(0.1);
      else { x = -dir * 0.5; }
    } else if (!f.onGround && !this.ground(sim, f.x, f.y)) {
      const s = this.nearest(sim, f);
      if (s) { x = Math.sign(s.x + s.w / 2 - f.x); if (f.vy > 60 && this.lastJump <= 0) this.wantJump(0.25); }
    }
    if (f.wall && !f.onGround) this.wantJump(0.3);
    if (inkRise) {
      const up = this.higher(sim, f);
      if (up) { x = Math.sign(up.x + up.w / 2 - f.x); if (Math.abs(up.x + up.w / 2 - f.x) < up.w * 0.8 + 120) this.wantJump(0.3); }
      y = Math.min(y, 0);
    }
    if (f.onGround && f.vx === 0 && Math.abs(x) > 0.5 && this.jumpT <= 0) this.wantJump(0.5);
    if (this.hold > 0) { held |= BTN.JUMP; this.hold -= dt; }

    // Scansati se sta per cadere una matita.
    const drop = sim.rain.find((q) => !q.stuck && q.warn < 0.55 && Math.abs(q.x - f.x) < 34);
    if (drop && f.onGround && this.rng() < skill) { const d = f.x < drop.x ? -1 : 1; x = this.ground(sim, f.x + d * 60, f.y) ? d : -d; }

    // Schivata: via da un attacco o per arrivare addosso.
    if (foe && f.dashCd <= 0 && f.onGround && Math.abs(foe.y - f.y) < 60) {
      const away = f.x < foe.x ? -1 : 1, danger = (foe.charge > 0.3 || foe.fury >= 100) && fd < 130;
      if (danger && this.rng() < skill * 0.12 && this.ground(sim, f.x + away * 200, f.y)) dash = away;
      else if (fd > 260 && fd < 420 && this.rng() < skill * 0.012 && this.ground(sim, f.x - away * 200, f.y)) dash = -away;
    }

    // Attacco e parata.
    if (foe) {
      const dx = foe.x - f.x, dy = foe.y - f.y, d = Math.hypot(dx, dy);
      if (gun) {
        const ok = d < 850 && (Math.abs(dy) < 70 || d < 400);
        if (ok && this.fire) {
          if (Math.abs(dx) < 330 || Math.abs(dy) > 50) { x = dx / d; y = dy / d; } else if (!x) x = Math.sign(dx);
          if (Math.sign(x) === Math.sign(dx) && (gun.auto || Math.floor(sim.time * 5 + this.slot) % 2)) held |= BTN.ATK;
          if (gun.kind && d < 190) held &= ~BTN.ATK;
        }
      } else if (this.ch > 0) held |= BTN.ATK;
      else if (d > 90 && d < 260 && f.charge === 0 && this.fire && this.rng() < skill * 0.02) this.ch = 0.75;
      else if (d < (f.weapon ? 118 : 84) * sim.K) {
        x = Math.sign(dx) * 0.4;
        if (foe.atk && this.block <= -0.6 && this.rng() < skill * 0.085) this.block = 0.25 + this.rng() * 0.25;
        if (this.block <= 0 && Math.floor(sim.time * 6 + this.slot * 0.37) % 2 && this.fire) held |= BTN.ATK;
      } else if (f.weapon && this.rng() < 0.002 && Math.abs(dy) < 60) held |= BTN.THROW;
      if (furious && f.weapon) held = Math.floor(sim.time * 5) % 2 ? BTN.THROW : 0; // libera le mani: la Furia è pronta
    }
    if (this.block > 0) held = (held & BTN.JUMP) | BTN.BLOCK;
    return { x, y, held, dash };
  }

  wantJump(again) { if (this.jumpT > 0) return; this.jumpT = again + this.rng() * 0.25; this.hold = 0.2; this.lastJump = 0.3; }

  surfaces(sim) { return [...sim.arena.solids, ...sim.plats].filter((s) => (sim.inkY === null || s.y < sim.inkY) && s.y > 60); }
  ground(sim, x, y) {
    if (sim.arena.spikes.some((s) => x > s.x && x < s.x + s.w && y > s.y - 160)) return false;
    return this.surfaces(sim).some((s) => x > s.x && x < s.x + s.w && s.y >= y - 10);
  }
  nearest(sim, f) {
    let b = null, bd = 1e9;
    for (const s of this.surfaces(sim)) { const d = Math.abs(s.x + s.w / 2 - f.x) - s.w / 2 + Math.max(0, f.y - s.y) * 1.5; if (d < bd) { bd = d; b = s; } }
    return b;
  }
  higher(sim, f) {
    let b = null, bd = 1e9;
    for (const s of this.surfaces(sim)) {
      const up = f.y - s.y;
      if (up < 40 || up > 270) continue;
      const d = Math.max(0, Math.abs(s.x + s.w / 2 - f.x) - s.w / 2) + up * 0.3;
      if (d < bd) { bd = d; b = s; }
    }
    return b;
  }
}
