// Bot semplice: cerca armi, insegue, salta i vuoti, spara se in linea, ogni tanto para.
import { BTN, WEAPONS, ITEMS } from './sim.js';
import { EROI } from './eroi.js';

// Caratteri: quanto attacca, quanto cerca armi, quanto para, quanto scappa.
export const CHARS = {
  attacca: { note: 'attacca sempre', aggr: 1.35, loot: 0.55, guard: 0.3, flee: 0 },
  scappa: { note: 'se la dà a gambe', aggr: 0.9, loot: 1.3, guard: 1, flee: 1 },
  ruba: { note: 'arraffa le armi', aggr: 1.1, loot: 1.7, guard: 0.7, flee: 0.15 },
  para: { note: 'para e risponde', aggr: 1, loot: 1, guard: 2.4, flee: 0 },
};
// Da che distanza conviene usare le armi che non arrivano lontano.
const RANGE = { gelo: 480, sedia: 430, cestino: 460, basket: 520, stelle: 560, granate: 620, motosega: 85, lanciafiamme: 185, mine: 210, boomerang: 420 };

export class Bot {
  constructor(slot, rng = Math.random, char = 'para') {
    this.c = CHARS[char] || CHARS.para; this.char = char; this.brave = 0;
    this.slot = slot; this.rng = rng;
    this.t = 0; this.hold = 0; this.jumpT = 0; this.strafe = 1; this.block = 0; this.lastJump = 0; this.ch = 0;
  }

  think(sim, dt, skill = 0.6) {
    const f = sim.fighters.find((g) => g.slot === this.slot);
    if (f?.ghost) { // fantasma: ronza attorno a qualcuno e ogni tanto fa BUU
      const o = sim.fighters.filter((q) => q.alive && sim.foes(f, q)).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (!o) return { x: 0, y: 0, held: 0 };
      const dx = o.x - f.x, dy = o.y - 40 - f.y, d = Math.hypot(dx, dy) || 1; return { x: (dx / d) * 0.6, y: (dy / d) * 0.6, held: d < 110 && f.boo <= 0 && this.rng() < 0.03 ? BTN.ATK : 0 };
    }
    if (!f || !f.alive) return { x: 0, y: 0, held: 0 };
    this.t -= dt; this.jumpT -= dt; this.block -= dt; this.lastJump -= dt; this.ch -= dt; this.brave -= dt;
    if (sim.palla?.on) return this.palla(sim, f, dt, skill);
    if (sim.meta) return this.corsa(sim, f, dt, skill);
    const C = this.c;
    const foes = sim.fighters.filter((o) => o.alive && sim.foes(f, o));
    const furious = f.fury >= 100; let dash = 0;
    let foe = null, fd = 1e9, fw = 1e9;
    for (const o of foes) { const d = Math.max(0, Math.hypot(o.x - f.x, (o.y - f.y) * 1.3) - (o.HW - 17)), w = o.eroe && !f.eroe && !furious && !o.capo ? d * 1.9 + 120 : d; if (w < fw) { fw = w; fd = d; foe = o; } } // i supereroi si lasciano per ultimi
    // Gemma: vale quanto un avversario, e di più se nessuno è addosso.
    const G = sim.gemma; if (G && !f.eroe) { const d = Math.max(0, Math.hypot(G.x - f.x, (G.y - f.y + 50) * 1.3) - 17); if (sim.desk ? d < 320 && d < fd : d < fd * 1.6 || fd > 260) { fd = d; foe = { x: G.x, y: G.y + 50, HW: G.r, BH: 88, K: 1, alive: true, atk: null, charge: 0, fury: 0, vy: 0, onGround: true, gemma: true }; } }
    // Un riparo davanti: prima o poi ci si salta sopra.
    const R = sim.ripari.find((r) => f.y > r.y + 4 && f.y < r.y + r.h + 20 && foe && Math.sign(r.x + r.w / 2 - f.x) === Math.sign(foe.x - f.x) && Math.abs(r.x + r.w / 2 - f.x) < r.w / 2 + 34); if (R && f.onGround && this.jumpT <= 0 && this.rng() < 0.06) this.wantJump(0.5);
    if (f.emo && fd > 240) return { x: 0, y: 0, held: 0 }; // si gode il momento
    let goal = foe, gd = fd, forWeapon = false;
    for (const p of sim.pickups) {
      if (((f.weapon || furious || f.eroe || WEAPONS[p.kind]?.oggetto) && !ITEMS[p.kind]) || f.malato || (sim.tesoro && sim.tesoro.by === f.slot)) continue;
      const d = Math.hypot(p.x - f.x, (p.y - f.y) * 1.3);
      if (d < gd * 0.9 * C.loot && p.y > 0) { gd = d; goal = p; forWeapon = true; }
    }
    // Re della cattedra: si va lassù, e ci si resta finché non arriva qualcuno.
    const K = sim.desk, onDesk = K && f.x > K.x + 10 && f.x < K.x + K.w - 10 && f.y <= K.y + 6;
    if (K && !forWeapon && !(onDesk && fd < 240)) { goal = { x: K.x + K.w / 2 + this.strafe * 40, y: K.y }; gd = 1e4; }
    // Zaino: chi ce l'ha corre a casa; gli altri vanno a prenderlo, o riprendono il proprio.
    let quick = false;
    if (sim.bags && f.team !== null) {
      const mine = sim.bags[f.team], theirs = sim.bags[1 - f.team], thief = mine.by !== null ? sim.fighters.find((o) => o.slot === mine.by) : null;
      if (theirs.by === f.slot) { goal = { x: mine.hx, y: mine.hy }; quick = true; }
      else if (thief && (this.slot >> 1) % 2 === 0) goal = foe = thief;
      else if (mine.t > 0) { goal = mine; quick = fd > 120; }
      else if (theirs.by === null && !(fd < 110 && this.slot % 3 === 0)) { goal = theirs; quick = fd > 90; }
      if (goal !== foe) forWeapon = false;
    }
    // Scorta la gemma: chi ce l'ha corre alla base, gli altri la vanno a prendere o inseguono chi la porta.
    const T = sim.tesoro; if (T && f.team !== null) {
      const c = T.by !== null ? sim.fighters.find((o) => o.slot === T.by) : null; if (c === f) { const [x, y] = T.basi[f.team]; goal = { x, y }; quick = true; } else if (c && c.team !== f.team) { goal = foe = c; fd = Math.hypot(c.x - f.x, c.y - f.y); } else if (!c && !(fd < 100 && this.slot % 3 === 0)) { goal = { x: T.x, y: T.y }; quick = fd > 90; } if (goal !== foe) forWeapon = false;
    }
    // Lontano dal bersaglio, con le porte si fa prima.
    if (sim.porte && goal && !f.inPorta) for (const [a, b] of [sim.porte, [...sim.porte].reverse()]) { const giro = Math.hypot(a[0] - f.x, a[1] - f.y) + Math.hypot(b[0] - goal.x, b[1] - goal.y); if (giro < Math.hypot(goal.x - f.x, goal.y - f.y) * 0.6) { goal = { x: a[0], y: a[1] }; forWeapon = false; break; } }
    // Una sedia a portata di mano: la prende (con Lancia) e la tira.
    const missione=sim.obiettivo;
    if(missione?.id==='proteggi'||missione?.id==='traditore'&&f.slot===missione.ruolo){
      const capo=sim.fighters.find(x=>x.slot===missione.bersaglio&&x.alive);
      if(capo&&f.slot===missione.ruolo){goal=foe=capo;fd=Math.hypot(f.x-capo.x,f.y-capo.y);forWeapon=false;}
      else if(capo&&capo!==f&&foe&&fd>170){
        goal={x:capo.x+Math.sign(foe.x-capo.x)*95,y:capo.y};forWeapon=false;
      }
    }
    if (!f.weapon && !f.eroe && !f.malato && !furious && !(T && T.by === f.slot) && fd > 130 && fd < 520 && this.rng() < skill * 0.2 && sim.pickups.some((p) => WEAPONS[p.kind]?.oggetto && Math.abs(p.x - f.x) < 44 && Math.abs(p.y - f.y) < 40)) return { x: 0, y: 0, held: BTN.THROW, dash };
    const range = f.weapon && RANGE[f.weapon.kind];
    if (this.t <= 0) { this.t = 0.25 + this.rng() * 0.4; this.strafe = this.rng() < 0.5 ? -1 : 1; this.fire = this.rng() < skill * C.aggr; }

    let x = 0, y = 0, held = 0;
    // Mine: ne lascia una sulla strada di chi arriva, poi si allontana e lo aspetta dall'altra parte.
    if (f.weapon?.kind === 'mine' && foe && !K && !quick && fd < 520) {
      const free = !sim.mines.some((m) => Math.abs(m.x - f.x) < 130 && Math.abs(m.y - f.y) < 40), away = f.x < foe.x ? -1 : 1; if (free && f.onGround && fd > 60) return { x: 0, y: 0, held: Math.floor(sim.time * 8) % 2 ? BTN.ATK : 0, dash };
      if (fd < 330 && this.ground(sim, f.x + away * 80, f.y) && !sim.bodyHits(f, f.x + away * 40, f.y)) return { x: away, y: 0, held: 0, dash };
    }
    const gun = f.weapon && WEAPONS[f.weapon.kind].gun;
    if (goal) {
      const dx = goal.x - f.x, dy = goal.y - f.y;
      const near = goal !== foe ? 6 : gun ? (range ? range * 0.75 : 330) : 34 * f.K + goal.HW;
      if (Math.abs(dx) > near) x = Math.sign(dx);
      else if (gun && !range && Math.abs(dx) < 170 && goal === foe) x = -Math.sign(dx || 1) * 0.6;
      if (dy < -70 && Math.abs(dx) < 330 && this.jumpT <= 0) this.wantJump(0.4);
      if (dy > 80 && f.plat && Math.abs(dx) < 160) { y = 1; x = 0; }
    }

    // Con un'arma da lontano e un riparo vicino, ci si mette dietro e si spara da lì.
    if (gun && !range && foe && !quick && goal === foe && fd > 260 && fd < 900 && sim.ripari.length && f.onGround) {
      this.dietro = (this.dietro ?? 0) - dt; if (this.dietro < -4) this.dietro = 1.5 + this.rng() * 2 * C.guard;
      const lato = Math.sign(foe.x - f.x), r = this.dietro > 0 && sim.ripari.find((q) => Math.abs(q.y + q.h - f.y) < 12 && Math.abs(q.x + q.w / 2 - f.x) < 240 && (foe.x - q.x) * lato > 0); if (r) { const dx = (lato > 0 ? r.x - 30 : r.x + r.w + 30) - f.x; x = Math.abs(dx) > 14 ? Math.sign(dx) : 0; }
    }
    // Da un supereroe ci si tiene alla larga, finché passa.
    if (foe?.eroe && !foe.capo && !f.eroe && !furious && !quick && !K && fd < 280 && this.slot % 4 && this.rng() < 0.5 + skill * 0.5) { const away = f.x < foe.x ? -1 : 1; if (this.ground(sim, f.x + away * 90, f.y) && !sim.bodyHits(f, f.x + away * 40, f.y)) x = away; }

    // Chi è pauroso, o messo male, gira al largo: poi prende coraggio per un attimo.
    if (foe && !K && !quick && !gun && !furious && C.flee && fd < 300 && this.brave < 0 && (C.flee >= 1 || f.hp < 35)) {
      if (this.brave < -2.2) this.brave = 1.6;
      const away = f.x < foe.x ? -1 : 1; if (!forWeapon && this.ground(sim, f.x + away * 90, f.y) && !sim.bodyHits(f, f.x + away * 40, f.y)) x = away;
      else this.brave = Math.max(this.brave, 0.8);
    }
    // Il Professore annuncia i colpi: chi è sveglio si leva o salta l'onda.
    const prof = foe?.boss ? foe : sim.fighters.find((o) => o.boss && o.alive);
    if (prof && prof !== f) {
      const pd = Math.abs(prof.x - f.x), aw = f.x < prof.x ? -1 : 1;
      if (prof.tele === 'righello' && pd < 240 && this.rng() < skill * 0.2) { if (f.dashCd <= 0) dash = aw; x = aw; }
      if (prof.tele === 'salto' && !prof.onGround && prof.vy > 500 && pd < 380 && this.rng() < skill * 0.5) this.wantJump(0.2);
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

    // Una mina altrui davanti ai piedi: chi è sveglio la salta.
    if (f.onGround && x && sim.mines.some((m) => m.arm <= 0 && m.owner !== f.slot && (m.team === null || m.team !== f.team) && Math.abs(m.y - f.y) < 20 && (m.x - f.x) * Math.sign(x) > 20 && (m.x - f.x) * Math.sign(x) < 105) && this.rng() < skill * 0.16) { this.jumpT = 0; this.wantJump(0.3); }

    // Scansati se sta per cadere una matita.
    const drop = sim.rain.find((q) => !q.stuck && q.warn < 0.55 && Math.abs(q.x - f.x) < (q.w || 9) + 25);
    if (drop && f.onGround && this.rng() < skill) { const d = f.x < drop.x ? -1 : 1; x = this.ground(sim, f.x + d * 60, f.y) ? d : -d; }

    // Schivata: via da un attacco o per arrivare addosso.
    if (foe && f.dashCd <= 0 && f.onGround && Math.abs(foe.y - f.y) < 60) {
      const away = f.x < foe.x ? -1 : 1, danger = (foe.charge > 0.3 || foe.fury >= 100) && fd < 130;
      if (danger && this.rng() < skill * 0.12 && this.ground(sim, f.x + away * 200, f.y)) dash = away;
      else if (fd > 260 && fd < 420 && this.rng() < skill * 0.012 && this.ground(sim, f.x - away * 200, f.y)) dash = -away;
    }

    // Attacco e parata.
    if (foe && !quick) {
      const dx = foe.x - f.x, dy = foe.y - f.y, d = Math.hypot(dx, dy);
      if (gun) {
        const ok = d - foe.HW < (range || 850) && (Math.abs(dy) < 70 || d < 400);
        if (ok && this.fire) {
          if (Math.abs(dx) < 330 || Math.abs(dy) > 50) { x = dx / d; y = dy / d; } else if (!x) x = Math.sign(dx);
          if (Math.sign(x) === Math.sign(dx) && (gun.auto || Math.floor(sim.time * 5 + this.slot) % 2)) held |= BTN.ATK;
          if (['razzo', 'bomba', 'granata'].includes(gun.kind) && d < 190) held &= ~BTN.ATK;
        }
      } else if (this.ch > 0) held |= BTN.ATK;
      else if (d - foe.HW > 70 && d - foe.HW < 240 && f.charge === 0 && this.fire && this.rng() < skill * 0.02) this.ch = 0.75;
      else if (d - foe.HW < (f.weapon ? (f.weapon.kind === 'tridente' ? 130 : 101) : 67) * f.K) {
        x = Math.sign(dx) * 0.4;
        if (foe.atk && this.block <= -0.6 && this.rng() < skill * 0.085 * C.guard) this.block = 0.25 + this.rng() * 0.25;
        if (this.block <= 0 && Math.floor(sim.time * 6 + this.slot * 0.37) % 2 && this.fire) held |= BTN.ATK;
      } else if (f.weapon && !f.eroe && this.rng() < 0.002 && Math.abs(dy) < 60) held |= BTN.THROW;
      if (furious && f.weapon && !f.eroe) held = Math.floor(sim.time * 5) % 2 ? BTN.THROW : 0; // libera le mani: la Furia è pronta
    }
    if (this.block > 0) held = (held & BTN.JUMP) | BTN.BLOCK;
    if (f.eroe && foe && !quick && !f.sp && !f.blocking && this.rng() < skill * 0.14) { // abilità da supereroe
      const E = EROI[f.eroe], d = Math.hypot(foe.x - f.x, foe.y - f.y), face = Math.sign(foe.x - f.x) === f.facing; if (f.mcd <= 0 && d >= E.bm[0] && d <= E.bm[1] && (face || E.bm[0] === 0)) held = BTN.MOVE; else if (f.lcd <= 0 && d >= E.bl[0] && d <= E.bl[1] && (face || E.bl[0] === 0)) held = BTN.THROW;
    }
    if (f.mossa && !f.eroe && f.mcd <= 0 && !f.sp && foe && !quick && this.rng() < skill * 0.09) { // mossa speciale quando conviene
      const dx = Math.abs(foe.x - f.x), dy = foe.y - f.y, flat = Math.abs(dy) < 40, face = Math.sign(foe.x - f.x) === f.facing;
      const ok = { gancio: dx < 60 && dy < 40 && dy > -130 && face, scivolata: flat && dx < 230 && f.onGround && face, piroetta: dx < 95 && Math.abs(dy) < 70, schianto: flat && dx < 170 && foe.onGround && f.onGround, capriola: flat && dx < 200 && face && ((foe.weapon && !f.weapon) || foe.atk || foe.charge > 0.2) }[f.mossa];
      const land = f.mossa === 'scivolata' || f.mossa === 'capriola' ? this.ground(sim, f.x + f.facing * 280, f.y) : true;
      if (ok && land) held = BTN.MOVE;
    }
    return { x, y, held, dash };
  }

  // Palla avvelenata: prende la palla, si avvicina alla linea, tira; se ne arriva una salta, si scansa o prova a prenderla.
  palla(sim, f, dt, skill) {
    const P = sim.palla, side = f.team ? 1 : -1, foes = sim.fighters.filter((o) => o.alive && sim.foes(f, o)); let x = 0, held = 0, dash = 0;
    const s = sim.shots.find((q) => q.kind === 'palla' && Math.sign(f.x - q.x) === Math.sign(q.vx) && sim.fighters.find((o) => o.slot === q.owner)?.team !== f.team && Math.abs(f.x - q.x) / Math.abs(q.vx || 1) < 0.42);
    if (s && s.id !== this.seen) { this.seen = s.id; const r = this.rng(); this.react = r < skill * 0.34 * (this.c.guard + 0.4) ? 'presa' : r < 0.6 + skill * 0.38 ? 'salto' : ''; }
    if (s && this.react === 'presa') { const t = Math.abs(f.x - s.x) / Math.abs(s.vx || 1); f.facing = Math.sign(s.x - f.x) || f.facing; return { x: 0, y: 0, held: t < 0.2 ? BTN.BLOCK : 0 }; }
    if (s && this.react === 'salto') { const t = Math.abs(f.x - s.x) / Math.abs(s.vx || 1); if (t < 0.3) { if (s.y > f.y - 110) { if (f.dashCd <= 0 && this.rng() < 0.45) dash = -Math.sign(s.vx); else { this.jumpT = 0; this.wantJump(0.3); } } this.react = 'fatto'; } }
    if (this.hold > 0) { held |= BTN.JUMP; this.hold -= dt; }
    if (f.weapon) {
      const o = foes.sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0]; if (!o) return { x: 0, y: 0, held };
      const d = Math.hypot(o.x - f.x, o.y - f.y); if (d > 620 + this.slot * 30) { if (f.onGround && Math.abs(f.vx) < 5) this.wantJump(0.3); return { x: -side, y: 0, held, dash }; }
      const wall = f.x * side > (P.x + side * 620) * side; if (!this.presa1) { this.presa1 = true; this.indietro = 0.9; } if (d < 380 && !wall && !(s && this.react) && (this.indietro -= dt) > 0) return { x: side, y: 0, held, dash }; // da vicino si è troppo esposti: un passo indietro, poi si tira
      this.wait = (this.wait ?? 0.4) - dt; const fire = this.wait <= 0; if (fire) this.wait = 0.8 + this.rng() * 1.4; const k = fire && this.rng() > skill ? (this.rng() - 0.5) * 0.8 : 0;
      return { x: (o.x - f.x) / d, y: (o.y - f.y) / d + k, held: held | (fire ? BTN.ATK : 0), dash };
    }
    this.presa1 = false;
    const b = sim.pickups.filter((q) => q.kind === 'palla' && (q.x - P.x) * side > -30).sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x))[this.slot % 3 === 2 && sim.pickups.length > 2 ? 1 : 0];
    if (b) { const dx = b.x - f.x; if (Math.abs(dx) > 8) x = Math.sign(dx); if (b.y < f.y - 70 && Math.abs(dx) < 250) this.wantJump(0.4); if (b.y > f.y + 60 && f.plat && Math.abs(dx) < 120) return { x: 0, y: 1, held, dash }; }
    else { const home = P.x + side * 420, dx = home - f.x + Math.sin(sim.time * 2 + this.slot) * 120; x = Math.abs(dx) > 30 ? Math.sign(dx) * 0.8 : 0; }
    if (f.onGround && Math.abs(f.vx) < 5 && Math.abs(x) > 0.5) this.wantJump(0.3); if (f.wall && !f.onGround) this.wantJump(0.25);
    return { x, y: 0, held, dash };
  }

  // Corsa: va verso il varco del suo piano, salta le matite e aspetta che il compasso sia girato.
  corsa(sim, f, dt, skill) {
    const P = sim.piani; let k = 0; while (k < 3 && f.y <= P[k + 1].y + 4) k++;
    const up = k < 3 && f.y < P[k].y - 60 && Math.abs(f.x - P[k].varco) < 170, to = up ? P[k + 1].da : P[k].varco, dx = to - f.x, dir = Math.sign(dx) || 1; let x = Math.abs(dx) > 14 ? dir : 0, held = 0;
    this.pigro = (this.pigro ?? 0) - dt; if (this.pigro < -1.5 - skill * 3) this.pigro = this.rng() * (0.75 - skill * 0.6); // ogni tanto si distrae
    if (up || (k < 3 && Math.abs(dx) < 70)) { this.wantJump(0.28); if (up && f.onGround) x = 0; else if (up && f.y > P[k + 1].y + 60) x *= 0.35; } // sul righello prima salta, poi si sposta
    else {
      const edge = (s) => (dir > 0 ? s.x - f.x : f.x - s.x - s.w), over = sim.arena.spikes.find((s) => Math.abs(s.y - P[k].y) < 5 && f.x > s.x - 24 && f.x < s.x + s.w + 24);
      if (sim.arena.spikes.some((s) => Math.abs(s.y - P[k].y) < 5 && edge(s) > 0 && edge(s) < 40 + this.rng() * 26) && f.onGround) { this.jumpT = 0; this.wantJump(0.2); }
      if (over && !f.onGround && f.vy > 60 && f.jumps > 0) { this.hold = 0; if (this.up) { this.jumpT = 0; this.wantJump(0.2); this.up = false; } else this.up = true; }
      const c = sim.spinners.find((s) => Math.abs(s.y - P[k].y + 96) < 5 && (s.x - f.x) * dir > -20 && (s.x - f.x) * dir < 135);
      if (c && f.onGround) { const d = (c.x - f.x) * dir, a = c.a + c.speed * Math.max(0.1, d / 430), low = Math.sin(a) > -0.55 || Math.sin(a + c.speed * 0.16) > -0.55; if (d > 78 && low && this.rng() < 0.4 + skill * 0.6) x = d < 100 ? -dir * 0.5 : 0; }
      const h = sim.allPlats.find((p) => (p.flip || p.crumble) && Math.abs(p.y - P[k].y) < 5 && edge(p) > -10 && edge(p) < 60); if (h && (h.gone > 0 || (h.flip && h.wear > 0)) && f.onGround) x = 0;
      if (f.onGround && x && (Math.abs(f.vx) < 12 || sim.bodyHits(f, f.x + dir * 34, f.y))) { this.jumpT = 0; this.wantJump(0.2); }
    }
    if (this.pigro > 0 && f.onGround) x = 0;
    const o = sim.fighters.find((q) => q.alive && sim.foes(f, q) && (q.x - f.x) * dir > 0 && (q.x - f.x) * dir < 60 && Math.abs(q.y - f.y) < 40); if (o && this.rng() < 0.12 * this.c.aggr) held |= BTN.ATK;
    if (f.mossa && f.mcd <= 0 && x && f.onGround && ['capriola', 'scivolata'].includes(f.mossa) && Math.abs(dx) > 500 && this.rng() < 0.02) held |= BTN.MOVE;
    if (this.hold > 0) { held |= BTN.JUMP; this.hold -= dt; }
    return { x, y: 0, held, dash: 0 };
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
