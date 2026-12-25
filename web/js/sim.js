// Simulazione pura (niente DOM): passo fisso, input in ingresso, eventi in uscita.
import { W } from './arenas.js';
import { EMOTES } from './looks.js';

export const DT = 1 / 60;
export const BTN = { JUMP: 1, ATK: 2, BLOCK: 4, THROW: 8 };
export const BODY_W = 34;
export const BODY_H = 88;

const RUN = 430, ACC = 4200, AIR_ACC = 2700, GRAV = 2300, JUMP_V = 840, JUMP2_V = 760, FALL_MAX = 1150;

// melee: portata, durata in secondi, danno, spinta. gun: cadenza, velocità, ecc.
export const WEAPONS = {
  spada: { name: 'Spada', ammo: 9, melee: { dmg: 26, reach: 74, r: 34, kb: 520, start: 0.07, active: 0.09, rec: 0.2 } },
  mazza: { name: 'Mazza', ammo: 8, melee: { dmg: 19, reach: 62, r: 36, kb: 1050, start: 0.13, active: 0.09, rec: 0.26 } },
  pistola: { name: 'Pistola', ammo: 10, gun: { rate: 0.26, speed: 1500, dmg: 14, n: 1, spread: 0.02, kb: 220, recoil: 60 } },
  pompa: { name: 'Fucile a pompa', ammo: 4, gun: { rate: 0.75, speed: 1300, dmg: 8, n: 7, spread: 0.2, kb: 190, recoil: 420, life: 0.36 } },
  mitra: { name: 'Mitra', ammo: 28, gun: { rate: 0.085, speed: 1500, dmg: 6, n: 1, spread: 0.07, kb: 110, recoil: 45, auto: true } },
  bazooka: { name: 'Bazooka', ammo: 2, gun: { rate: 0.9, speed: 820, dmg: 0, n: 1, spread: 0, kb: 0, recoil: 480, kind: 'razzo' } },
  bombe: { name: 'Bombe', ammo: 3, gun: { rate: 0.55, speed: 760, dmg: 0, n: 1, spread: 0, kb: 0, recoil: 0, kind: 'bomba' } },
  gomma: { name: 'Gomma', ammo: 3, crazy: true, gun: { rate: 0.45, speed: 950, dmg: 8, n: 1, spread: 0, kb: 260, recoil: 0, kind: 'gomma' } },
  colla: { name: 'Colla', ammo: 3, crazy: true, gun: { rate: 0.5, speed: 800, dmg: 6, n: 1, spread: 0, kb: 60, recoil: 0, kind: 'colla' } },
};
export const WEAPON_KINDS = Object.keys(WEAPONS).filter((k) => !WEAPONS[k].crazy);
// Oggetti che fanno effetto appena li prendi, anche con un'arma in mano.
export const ITEMS = { caffe: { name: 'Caffè', time: 7 }, calamita: { name: 'Calamita', time: 5 }, merenda: { name: 'Merenda', heal: 30 } };
const CRAZY_KINDS = ['gomma', 'colla', 'caffe', 'calamita']; // la merenda arriva solo dal pubblico
// Regole strambe che cambiano il round.
export const MUTATORS = {
  luna: { name: 'Bassa gravità', note: 'Si salta altissimo' },
  giganti: { name: 'Omini giganti', note: 'Grandi, grossi e facili da colpire' },
  minuscoli: { name: 'Omini minuscoli', note: 'Piccoli e difficili da beccare' },
  buio: { name: 'Tutto al buio', note: 'Vedi solo quello che hai vicino' },
  bagnato: { name: 'Pavimento bagnato', note: 'Si scivola' },
  caffe: { name: 'Caffè per tutti', note: 'Tutti corrono e picchiano più in fretta' },
  pugni: { name: 'Solo mani nude', note: 'Niente armi: contano pugni, calci e Furia' },
  molla: { name: 'Pugni a molla', note: 'Ogni colpo fa volare lontano' },
};
export const EMOTE_T = 2.2;

export const FURY_NEED = 140; // danno da infliggere per riempire la barra
export const FURY_DMG = 90;
export const CHARGE = 0.45; // secondi di Colpisci tenuto premuto

const COMBO = [
  { dmg: 7, reach: 40, r: 26, kb: 210, start: 0.05, active: 0.08, rec: 0.1, pose: 'pugno1' },
  { dmg: 7, reach: 42, r: 26, kb: 230, start: 0.05, active: 0.08, rec: 0.1, pose: 'pugno2' },
  { dmg: 14, reach: 50, r: 30, kb: 720, start: 0.08, active: 0.1, rec: 0.2, pose: 'calcio' },
];
const AIR_KICK = { dmg: 12, reach: 42, r: 32, kb: 560, start: 0.05, active: 0.2, rec: 0.12, pose: 'volante' };

const HEAVY = { dmg: 24, reach: 54, r: 34, kb: 1100, start: 0.06, active: 0.12, rec: 0.26, pose: 'pugno1', heavy: true };
const DASH_T = 0.17, DASH_V = 1050;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const num = (v) => (Number.isFinite(v) ? clamp(v, -1, 1) : 0);

export class Sim {
  constructor(arena, { rng = Math.random, lobby = false, suddenAt = 50, crazy = true, mut = [] } = {}) {
    this.mut = new Set(mut);
    this.K = this.mut.has('giganti') ? 1.5 : this.mut.has('minuscoli') ? 0.62 : 1; // grandezza degli omini
    this.HW = (BODY_W / 2) * this.K; this.BH = BODY_H * this.K;
    this.G = this.mut.has('luna') ? 0.45 : 1;
    this.arena = arena;
    this.rng = rng;
    this.lobby = lobby;
    this.suddenAt = suddenAt;
    this.crazy = crazy;
    this.glue = [];
    this.time = 0;
    this.freeze = 0;
    this.sudden = false;
    this.inkY = arena.inkY;
    this.fighters = [];
    this.shots = [];
    this.pickups = [];
    this.events = [];
    this.nextDrop = lobby ? 4 : 1.2;
    this.uid = 1;
    this.allPlats = arena.plats.map((p) => ({ ...p, bx: p.x, by: p.y, dx: 0, dy: 0, wear: 0, gone: 0 }));
    this.plats = this.allPlats; // solo quelle che ora reggono
    this.spinners = (arena.spinners || []).map((s, i) => ({ ...s, a: i * 2 }));
    this.rain = [];
    this.nextRain = 2.5;
  }

  emit(type, data) { this.events.push({ type, ...data }); }
  drain() { const e = this.events; this.events = []; return e; }

  addFighter(slot) {
    const f = {
      slot, team: null, fury: 0, flk: 0, flkDir: 0, flkT: -9, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, facing: slot % 2 ? -1 : 1, aimX: 1, aimY: 0,
      input: { x: 0, y: 0, held: 0, pressed: 0 }, runPhase: 0,
    };
    this.resetFighter(f);
    this.fighters.push(f);
    return f;
  }

  removeFighter(slot) { this.fighters = this.fighters.filter((f) => f.slot !== slot); }

  resetFighter(f) {
    const [x, y] = this.arena.spawns[f.slot % this.arena.spawns.length];
    Object.assign(f, {
      x, y, px: x, py: y, vx: 0, vy: 0, hp: 100, alive: true, facing: x < W / 2 ? 1 : -1,
      onGround: false, plat: null, wall: 0, coyote: 0, jumpBuf: 0, jumps: 1, dropT: 0,
      atk: null, step: 0, comboT: 0, atkBuf: 0, cool: 0,
      blocking: false, blockT: 0, guard: 100, broken: 0, stun: 0, invuln: this.lobby ? 1 : 0.6,
      inkCool: 0, weapon: null, lastHit: null, lastHitT: 0, respawn: 0, flash: 0,
      dash: 0, dashDir: 0, dashCd: 0, wantDash: 0, charge: 0, coffee: 0, magnet: 0, glued: 0, emo: null, emoT: 0, emoNext: 0,
    });
    f.aimX = f.facing; f.aimY = 0;
    f.input.pressed = 0;
  }

  // I tap più brevi di un passo non si perdono: `pressed` resta finché non viene consumato.
  setInput(slot, x, y, held, bot = false) {
    const f = this.fighters.find((g) => g.slot === slot);
    if (!f) return;
    const h = (held | 0) & 15;
    f.input.pressed |= h & ~f.input.held;
    f.input.held = h;
    f.input.x = num(x);
    f.input.y = num(y);
    if (!bot) this.flick(f, f.input.x);
  }

  // Schivata: due colpetti di levetta dalla stessa parte.
  flick(f, x) {
    const s = Math.abs(x) > 0.65 ? Math.sign(x) : Math.abs(x) < 0.3 ? 0 : null;
    if (s === null || s === f.flk) return;
    f.flk = s;
    if (!s) return;
    if (s === f.flkDir && this.time - f.flkT < 0.32) { f.wantDash = s; f.flkT = -9; } else { f.flkDir = s; f.flkT = this.time; }
  }

  // Provocazione: dura un paio di secondi, si interrompe appena fai altro o ti colpiscono.
  emote(slot, id) {
    const f = this.fighters.find((g) => g.slot === slot);
    if (!f || !f.alive || !EMOTES.some((e) => e.id === id) || f.stun > 0 || f.broken > 0 || f.atk || this.time < f.emoNext) return false;
    f.emo = id; f.emoT = 0; f.emoNext = this.time + 1.2;
    this.emit('emote', { slot, id, x: f.x, y: f.y - this.BH });
    return true;
  }

  foes(a, b) { return a !== b && (a.team === null || a.team !== b.team); }

  alive() { return this.fighters.filter((f) => f.alive); }

  step() {
    if (this.freeze > 0) { this.freeze--; for (const f of this.fighters) { f.px = f.x; f.py = f.y; } return; }
    this.time += DT;
    this.movePlats();
    if (!this.lobby && !this.sudden && this.time > this.suddenAt) {
      this.sudden = true;
      this.inkY = Math.min(this.arena.inkY ?? 960, 960);
      this.emit('sudden', {});
    }
    if (this.sudden) this.inkY = Math.max(200, this.inkY - 24 * DT);
    else if (this.arena.tide) this.inkY = this.arena.inkY - this.arena.tide.amp * Math.sin((this.time * Math.PI * 2) / this.arena.tide.period);
    for (const f of this.fighters) this.stepFighter(f);
    this.separate();
    this.crumble();
    this.stepSpinners();
    this.stepRain();
    this.stepShots();
    this.stepGlue();
    this.stepPickups();
  }

  movePlats() {
    for (const p of this.allPlats) {
      if (!p.move) continue;
      const s = Math.sin((this.time * Math.PI * 2) / p.move.period);
      const nx = p.bx + p.move.dx * s, ny = p.by + p.move.dy * s;
      p.dx = nx - p.x; p.dy = ny - p.y; p.x = nx; p.y = ny;
    }
  }

  // Un righello crepato regge poco, poi sparisce e più tardi ritorna.
  crumble() {
    let changed = false;
    for (const p of this.allPlats) {
      if (p.gone > 0) { if ((p.gone -= DT) <= 0) { p.gone = 0; p.wear = 0; changed = true; } continue; }
      if (!p.crumble) continue;
      if (p.wear === 0 && !this.fighters.some((f) => f.alive && f.plat === p)) continue;
      if (p.wear === 0) this.emit('crack', { x: p.x + p.w / 2, y: p.y });
      p.wear += DT;
      if (p.wear > 0.75) {
        this.vanish(p, 3.2);
        this.emit('crumble', { x: p.x, y: p.y, w: p.w });
      }
    }
    if (changed) this.plats = this.allPlats.filter((p) => !p.gone);
  }

  vanish(p, secs) {
    p.gone = secs;
    for (const f of this.fighters) if (f.plat === p) { f.plat = null; f.onGround = false; }
    this.plats = this.allPlats.filter((q) => !q.gone);
    for (const q of this.pickups) if (q.rest === p) q.rest = null;
    this.glue = this.glue.filter((g) => g.rest !== p);
  }

  stepGlue() {
    this.glue = this.glue.filter((g) => {
      g.life -= DT; g.x += g.rest.dx || 0; g.y = g.rest.y;
      for (const f of this.fighters) {
        if (!f.alive || !f.onGround || Math.abs(f.y - g.y) > 4 || Math.abs(f.x - g.x) > g.w / 2 + 6) continue;
        if (f.slot === g.owner || (f.team !== null && f.team === g.team)) continue;
        if (f.glued <= 0) this.emit('glued', { slot: f.slot, x: f.x, y: f.y });
        f.glued = Math.max(f.glued, 0.12);
      }
      return g.life > 0;
    });
  }

  stepSpinners() {
    for (const s of this.spinners) {
      s.a += s.speed * DT;
      const cx = Math.cos(s.a), cy = Math.sin(s.a);
      for (const f of this.fighters) {
        if (!f.alive || f.inkCool > 0 || f.invuln > 0) continue;
        for (let k = 1; k <= 6; k++) {
          const x = s.x + (cx * s.len * k) / 6, y = s.y + (cy * s.len * k) / 6;
          if (x < f.x - this.HW - 5 || x > f.x + this.HW + 5 || y < f.y - this.BH - 5 || y > f.y + 5) continue;
          const d = Math.sign(s.speed);
          f.inkCool = 0.6;
          this.hurt(f, null, 15, -cy * d * 620, cx * d * 380 - 260, { unblockable: true, x, y });
          break;
        }
      }
    }
  }

  stepRain() {
    const R = this.arena.rain;
    if (R && (this.nextRain -= DT) <= 0) {
      this.nextRain = R.every * (0.7 + this.rng() * 0.6);
      const a = this.alive(), t = a[Math.floor(this.rng() * a.length)];
      const x = clamp(t && this.rng() < 0.7 ? t.x + (this.rng() - 0.5) * 160 : 80 + this.rng() * (W - 160), 60, W - 60);
      this.rain.push({ id: this.uid++, x, y: -60, warn: 0.95, stuck: 0 });
      this.emit('warn', { x });
    }
    this.rain = this.rain.filter((q) => {
      if (q.warn > 0) { q.warn -= DT; return true; }
      if (q.stuck > 0) return (q.stuck -= DT) > 0;
      const oy = q.y; q.y += 980 * DT;
      for (const f of this.fighters) {
        if (!f.alive || f.invuln > 0 || Math.abs(f.x - q.x) > this.HW + 9 || q.y < f.y - this.BH || oy - 50 > f.y) continue;
        this.hurt(f, null, 20, (f.x < q.x ? -1 : 1) * 320, -240, { unblockable: true, x: q.x, y: f.y - this.BH + 10 });
        return false;
      }
      const s = [...this.arena.solids, ...this.plats].find((r) => q.x > r.x && q.x < r.x + r.w && oy <= r.y && q.y >= r.y);
      if (s) { q.y = s.y + 6; q.stuck = 0.8; this.emit('spark', { x: q.x, y: s.y }); return true; }
      return q.y < 1050;
    });
  }

  stepFighter(f) {
    f.px = f.x; f.py = f.y;
    if (!f.alive) {
      if (this.lobby && (f.respawn -= DT) <= 0) { this.resetFighter(f); this.emit('spawn', { slot: f.slot, x: f.x, y: f.y }); }
      f.input.pressed = 0;
      return;
    }
    const inp = f.input, pressed = inp.pressed;
    inp.pressed = 0;
    for (const k of ['coyote', 'jumpBuf', 'dropT', 'comboT', 'cool', 'broken', 'stun', 'invuln', 'inkCool', 'atkBuf', 'flash', 'dash', 'dashCd', 'coffee', 'magnet', 'glued']) f[k] = Math.max(0, f[k] - DT);
    f.lastHitT += DT;
    if (this.mut.has('caffe')) f.coffee = Math.max(f.coffee, 0.5);
    if (f.emo && ((f.emoT += DT) > EMOTE_T || Math.abs(inp.x) > 0.3 || pressed || inp.held || f.stun > 0)) f.emo = null;
    const free = f.stun <= 0 && f.broken <= 0;

    // --- mira e direzione
    const mag = Math.hypot(inp.x, inp.y);
    if (free && !f.atk) {
      if (Math.abs(inp.x) > 0.25) f.facing = Math.sign(inp.x);
      this.aim(f, mag);
    }

    // --- parata
    const wantBlock = free && !f.atk && (inp.held & BTN.BLOCK) && f.guard > 0;
    if (wantBlock) {
      f.blockT = f.blocking ? f.blockT + DT : 0;
      f.guard -= 12 * DT;
    } else f.guard = Math.min(100, f.guard + 22 * DT);
    f.blocking = !!wantBlock;

    // --- movimento
    if (f.plat) { f.x += f.plat.dx; f.y += f.plat.dy; }
    const maxRun = RUN * (f.blocking ? 0.32 : 1) * (f.charge > 0.1 ? 0.6 : 1) * (f.coffee > 0 ? 1.4 : 1) * (f.glued > 0 ? 0.25 : 1);
    const want = free ? (Math.abs(inp.x) > 0.18 ? inp.x : 0) * maxRun : 0;
    const acc = (f.onGround ? ACC * (this.mut.has('bagnato') ? 0.13 : 1) : AIR_ACC) * (free ? 1 : f.onGround ? 0.35 : 0.06);
    if (want !== 0 || f.onGround) {
      const over = Math.abs(f.vx) > maxRun && Math.sign(want) === Math.sign(f.vx);
      const a = (over ? acc * 0.3 : acc) * DT;
      f.vx += clamp(want - f.vx, -a, a);
    } else f.vx *= free ? 0.975 : 0.995;
    if (f.onGround && Math.abs(f.vx) > 20) f.runPhase += (Math.abs(f.vx) * DT) / 26;

    // --- schivata: scatto breve in cui non ti colpisce niente
    if (f.wantDash && free && f.dashCd <= 0 && f.glued <= 0) {
      f.dash = DASH_T; f.dashDir = f.wantDash; f.dashCd = f.coffee > 0 ? 0.4 : 0.75; f.invuln = Math.max(f.invuln, DASH_T + 0.03);
      f.atk = null; f.charge = 0; f.blocking = false; f.plat = null;
      this.emit('dash', { slot: f.slot, x: f.x, y: f.y, dir: f.dashDir });
    }
    f.wantDash = 0;
    if (f.dash > 0) f.vx = f.dashDir * DASH_V;
    else if (f.dashDir) { f.vx = f.dashDir * RUN; f.dashDir = 0; }

    // --- salto (normale, doppio, dal muro), con un po' di tolleranza
    if (pressed & BTN.JUMP) f.jumpBuf = 0.12;
    if (free && f.jumpBuf > 0) {
      if (f.onGround || f.coyote > 0) this.jump(f, JUMP_V);
      else if (f.wall) { f.vx = -f.wall * 520; f.facing = -f.wall; this.jump(f, JUMP_V * 0.94); }
      else if (f.jumps > 0) { f.jumps--; this.jump(f, JUMP2_V, true); }
    }
    let g = GRAV * this.G;
    if (f.vy < 0 && !(inp.held & BTN.JUMP) && free) g *= 1.7;
    if (free && inp.y > 0.6 && !f.onGround) g *= 1.35;
    f.vy = Math.min(FALL_MAX, f.vy + g * DT);
    if (f.dash > 0) f.vy = Math.min(f.vy, 0);
    if (f.wall && f.vy > 170 && free) f.vy = 170;
    if (f.onGround && f.plat && inp.y > 0.75 && Math.abs(inp.x) < 0.55 && free) { f.dropT = 0.18; f.onGround = false; f.plat = null; }

    // --- azioni
    if (pressed & BTN.ATK) f.atkBuf = 0.14;
    if (free && !f.blocking) {
      const gun = f.weapon && WEAPONS[f.weapon.kind].gun;
      if ((f.atkBuf > 0 || (gun?.auto && inp.held & BTN.ATK)) && !f.atk && f.cool <= 0 && f.dash <= 0) { f.atkBuf = 0; this.attack(f); }
      if (pressed & BTN.THROW) this.throwOrSwap(f);
    }
    // Colpo caricato: tieni premuto Colpisci, poi lascia. Vale a mani nude, con spada e mazza.
    const canCharge = free && !f.blocking && !f.atk && f.dash <= 0 && (!f.weapon || WEAPONS[f.weapon.kind].melee);
    if (canCharge && inp.held & BTN.ATK) {
      const was = f.charge; f.charge = Math.min(0.8, f.charge + DT * (f.coffee > 0 ? 1.4 : 1));
      if (was < CHARGE && f.charge >= CHARGE) this.emit('charged', { slot: f.slot, x: f.x, y: f.y - 50 });
    } else {
      if (canCharge && f.charge >= CHARGE) this.attack(f, true);
      f.charge = 0;
    }
    if (f.atk) this.stepAttack(f);

    this.collide(f);
    this.hazards(f);
  }

  aim(f, mag) {
    let ax = f.facing, ay = 0;
    if (mag > 0.35) { ax = f.input.x / mag; ay = f.input.y / mag; if (Math.abs(ay) < 0.38) { ay = 0; ax = Math.sign(ax) || f.facing; } }
    // Aiuto alla mira: se un avversario è quasi in linea, punta lui.
    let best = 0.93, bx = ax, by = ay;
    for (const o of this.fighters) {
      if (!this.foes(f, o) || !o.alive) continue;
      const dx = o.x - f.x, dy = (o.y - 50 * this.K) - (f.y - 58 * this.K), d = Math.hypot(dx, dy) || 1;
      if (d > 1100) continue;
      const need = d < 130 ? 0.6 : best, dot = (dx * ax + dy * ay) / d;
      if (dot > need) { best = Math.max(best, dot); bx = dx / d; by = dy / d; }
    }
    const l = Math.hypot(bx, by) || 1;
    f.aimX = bx / l; f.aimY = by / l;
  }

  jump(f, v, dbl = false) {
    f.vy = -v * (f.glued > 0 ? 0.55 : 1); f.onGround = false; f.plat = null; f.coyote = 0; f.jumpBuf = 0;
    this.emit('jump', { slot: f.slot, x: f.x, y: f.y, dbl });
  }

  attack(f, heavy = false) {
    const w = f.weapon && WEAPONS[f.weapon.kind];
    if (w?.gun) return this.shoot(f, w.gun);
    let m;
    if (w) m = { ...w.melee, pose: 'fendente', ...(heavy && { dmg: Math.round(w.melee.dmg * 1.5), kb: w.melee.kb * 1.4, heavy }) };
    else if (heavy) m = HEAVY;
    else if (!f.onGround) m = AIR_KICK;
    else { if (f.comboT <= 0) f.step = 0; m = COMBO[f.step]; f.step = (f.step + 1) % COMBO.length; }
    f.atk = { m, t: 0, hit: new Set(), weapon: f.weapon?.kind || null };
    if (f.onGround && !w) f.vx += f.facing * 160;
    this.emit('swing', { slot: f.slot, x: f.x, y: f.y - 55, weapon: f.weapon?.kind || null, heavy });
  }

  stepAttack(f) {
    const a = f.atk, m = a.m;
    a.t += DT * (f.coffee > 0 ? 1.35 : 1);
    if (a.t >= m.start && a.t < m.start + m.active) {
      const K = this.K, hx = f.x + f.aimX * m.reach * K, hy = f.y - 52 * K + f.aimY * m.reach * K;
      for (const o of this.fighters) {
        if (!this.foes(f, o) || !o.alive || a.hit.has(o.slot)) continue;
        const cx = clamp(hx, o.x - this.HW, o.x + this.HW), cy = clamp(hy, o.y - this.BH, o.y);
        if (Math.hypot(hx - cx, hy - cy) > m.r * K) continue;
        a.hit.add(o.slot);
        // Barra piena e mani nude: colpo della Furia.
        const fury = !a.weapon && f.fury >= 100, dmg = fury ? FURY_DMG : m.dmg, kb = fury ? 1500 : m.kb;
        const res = this.hurt(o, f.slot, dmg, f.aimX * kb, f.aimY * kb * 0.7 - kb * 0.35, { from: f.x, x: cx, y: cy, melee: true, bare: !a.weapon, heavy: m.heavy, fury });
        if (fury && res) { f.fury = 0; this.emit('fury', { slot: f.slot, on: o.slot, res, x: cx, y: cy }); }
        if (res === 'parata') { f.stun = 0.5; f.vx = -f.facing * 380; f.vy = -220; f.atk = null; return; }
        if (f.weapon && a.weapon === f.weapon.kind) f.weapon.ammo--;
      }
    }
    if (a.t >= m.start + m.active + m.rec) {
      f.atk = null; f.comboT = 0.35;
      if (f.weapon && f.weapon.ammo <= 0) { this.emit('break', { slot: f.slot, x: f.x, y: f.y - 50 }); f.weapon = null; }
    }
  }

  muzzle(f, d = 46) { return [f.x + f.aimX * d * this.K, f.y - 56 * this.K + f.aimY * d * this.K]; }

  shoot(f, g) {
    f.cool = g.rate;
    const [mx, my] = this.muzzle(f, ['bomba', 'colla'].includes(g.kind) ? 24 : 46), base = Math.atan2(f.aimY, f.aimX);
    for (let i = 0; i < g.n; i++) {
      const a = base + (this.rng() - 0.5) * 2 * g.spread, sp = g.speed * (g.n > 1 ? 0.85 + this.rng() * 0.3 : 1);
      const s = { id: this.uid++, kind: g.kind || 'colpo', x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, owner: f.slot, dmg: g.dmg, kb: g.kb, r: 4, life: g.life || 1.6, grav: 0 };
      if (g.kind === 'bomba') Object.assign(s, { grav: 1700, vx: s.vx + f.vx * 0.4, vy: s.vy - 330, r: 11, life: 1.5 });
      if (g.kind === 'gomma') Object.assign(s, { grav: 500, r: 13, life: 2.2 });
      if (g.kind === 'colla') Object.assign(s, { grav: 1500, vy: s.vy - 220, r: 12, life: 2.5 });
      if (g.kind === 'razzo') Object.assign(s, { r: 9, life: 2.6 });
      this.shots.push(s);
    }
    f.vx -= f.aimX * g.recoil;
    if (!f.onGround) f.vy -= f.aimY * g.recoil * 0.9;
    this.emit('shoot', { slot: f.slot, x: mx, y: my, ax: f.aimX, ay: f.aimY, weapon: f.weapon.kind });
    if (--f.weapon.ammo <= 0) { this.emit('empty', { slot: f.slot, x: f.x, y: f.y - 60 }); f.weapon = null; }
  }

  throwOrSwap(f) {
    const near = this.pickups.find((p) => !ITEMS[p.kind] && Math.abs(p.x - f.x) < 48 && Math.abs(p.y - f.y + 30) < 70);
    if (!f.weapon) { if (near) this.take(f, near); return; }
    if (near) {
      const old = f.weapon;
      this.take(f, near);
      this.pickups.push(this.pickup(old.kind, old.ammo, f.x, f.y - 20));
      return;
    }
    const [x, y] = this.muzzle(f, 34);
    this.shots.push({ id: this.uid++, kind: 'lancio', weapon: f.weapon, x, y, vx: f.aimX * 1050 + f.vx * 0.3, vy: f.aimY * 1050 - 130, owner: f.slot, dmg: 18, kb: 520, r: 15, life: 3, grav: 1000 });
    f.weapon = null; f.atk = null; f.cool = 0.2;
    this.emit('throw', { slot: f.slot, x, y });
  }

  pickup(kind, ammo, x, y) { return { id: this.uid++, kind, ammo, x, y, vy: 0, rest: null, still: false, life: 22 }; }

  take(f, p) {
    if (ITEMS[p.kind]) {
      if (p.kind === 'merenda') f.hp = Math.min(100, f.hp + ITEMS.merenda.heal);
      if (p.kind === 'caffe') f.coffee = ITEMS.caffe.time;
      if (p.kind === 'calamita') { // strappa le armi di mano agli avversari
        f.magnet = ITEMS.calamita.time;
        for (const o of this.fighters) if (o.alive && o.weapon && this.foes(f, o) && Math.hypot(o.x - f.x, o.y - f.y) < 700) { this.pickups.push(this.pickup(o.weapon.kind, o.weapon.ammo, o.x, o.y - 60)); o.weapon = null; o.atk = null; o.cool = 0.6; }
      }
      this.pickups = this.pickups.filter((q) => q !== p);
      this.emit('item', { slot: f.slot, x: f.x, y: f.y - 50, item: p.kind });
      return;
    }
    f.weapon = { kind: p.kind, ammo: p.ammo };
    f.atk = null; f.cool = 0.15;
    this.pickups = this.pickups.filter((q) => q !== p);
    this.emit('pickup', { slot: f.slot, x: f.x, y: f.y - 50, weapon: p.kind });
  }

  // Ritorna 'parata' | 'bloccato' | 'colpito' | null
  hurt(o, bySlot, dmg, kx, ky, { from = o.x, x = o.x, y = o.y - 50, melee = false, unblockable = false, bare = false, heavy = false, fury = false } = {}) {
    if (!o.alive || o.invuln > 0) return null;
    const by = bySlot !== null && bySlot !== o.slot ? this.fighters.find((f) => f.slot === bySlot) : null;
    if (by && !this.foes(by, o)) return null; // niente fuoco amico
    const front = Math.sign(from - o.x) === o.facing || Math.abs(from - o.x) < 8;
    if (o.blocking && front && !unblockable) {
      if (o.blockT < 0.14) { o.guard = Math.min(100, o.guard + 15); this.freeze = Math.max(this.freeze, 5); this.emit('parry', { slot: o.slot, x, y }); return 'parata'; }
      o.guard -= fury ? 999 : dmg * (heavy ? 3.4 : 1.7);
      o.vx += kx * 0.3;
      if (o.guard <= 0) { o.guard = 40; o.broken = 0.9; o.blocking = false; this.emit('guardbreak', { slot: o.slot, x: o.x, y: o.y - 90 }); }
      else this.emit('block', { slot: o.slot, x, y });
      return 'bloccato';
    }
    const dealt = Math.min(o.hp, dmg);
    o.hp -= dealt;
    if (by && !fury && by.fury < 100) {
      by.fury = Math.min(100, by.fury + (dealt * 100) / FURY_NEED);
      if (by.fury > 99.5) { by.fury = 100; this.emit('furyfull', { slot: by.slot, x: by.x, y: by.y - 60 }); }
    }
    if (melee && this.mut.has('molla')) { kx *= 1.7; ky *= 1.5; }
    const k = 1 + (1 - o.hp / 100) * 0.8;
    o.vx = o.vx * 0.3 + kx * k;
    o.vy = Math.min(o.vy, 0) * 0.3 + ky * k;
    if (ky < -60) { o.onGround = false; o.plat = null; }
    const force = Math.hypot(kx, ky) * k;
    o.stun = Math.max(o.stun, 0.08 + Math.min(0.4, force / 2800));
    if (o.stun > 0.14) o.atk = null;
    o.flash = 0.12; o.charge = 0; o.dash = 0; o.dashDir = 0;
    if (bySlot !== null && bySlot !== o.slot) { o.lastHit = bySlot; o.lastHitT = 0; }
    if (melee || dmg > 15) this.freeze = Math.max(this.freeze, fury ? 15 : dmg >= 18 ? 5 : dmg > 10 ? 3 : 2);
    this.emit('hit', { slot: o.slot, by: bySlot, x, y, dmg, dealt, kx, ky, bare, fury });
    if (o.hp <= 0) this.kill(o, 'colpo');
    return 'colpito';
  }

  kill(o, cause) {
    if (!o.alive) return;
    o.alive = false; o.hp = 0; o.atk = null; o.blocking = false; o.respawn = 1.4; o.charge = 0; o.coffee = o.magnet = 0;
    const by = o.lastHit !== null && o.lastHitT < 4 ? o.lastHit : null;
    if (o.weapon && cause !== 'vuoto') this.pickups.push(this.pickup(o.weapon.kind, o.weapon.ammo, o.x, o.y - 40));
    o.weapon = null;
    this.emit('ko', { slot: o.slot, by, cause, x: o.x, y: o.y, vx: o.vx, vy: o.vy });
  }

  explode(x, y, owner) {
    const R = 150;
    this.emit('explode', { x, y, r: R });
    this.freeze = Math.max(this.freeze, 4);
    for (const o of this.fighters) {
      if (!o.alive) continue;
      const dx = o.x - x, dy = o.y - 45 * this.K - y, d = Math.hypot(dx, dy);
      if (d > R + 20) continue;
      const f = 1 - (d / (R + 20)) * 0.6, own = o.slot === owner ? 0.6 : 1;
      this.hurt(o, owner, Math.round(58 * f * own), (dx / (d || 1)) * 950 * f, (dy / (d || 1)) * 700 * f - 420 * f, { from: x, x: o.x, y: o.y - 45 });
    }
  }

  solidAt(x, y) { return this.arena.solids.find((s) => x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h); }

  stepShots() {
    const keep = [];
    for (const s of this.shots) {
      let dead = false;
      s.life -= DT;
      s.vy += s.grav * this.G * DT;
      const n = Math.max(1, Math.ceil((Math.hypot(s.vx, s.vy) * DT) / 13));
      for (let i = 0; i < n && !dead; i++) {
        const ox = s.x, oy = s.y;
        s.x += (s.vx * DT) / n; s.y += (s.vy * DT) / n;
        const wall = this.solidAt(s.x, s.y);
        if (s.kind === 'gomma') {
          const p = this.plats.find((q) => s.x > q.x - s.r && s.x < q.x + q.w + s.r && s.y > q.y - s.r && s.y < q.y + 20 + s.r);
          if (p) { dead = true; this.vanish(p, 7); this.emit('erase', { x: p.x, y: p.y, w: p.w }); break; }
        }
        const onPlat = s.grav && s.vy > 0 && this.plats.find((p) => s.x > p.x && s.x < p.x + p.w && oy + s.r <= p.y + 4 && s.y + s.r >= p.y);
        if (s.kind === 'bomba' && (wall || onPlat)) {
          if (wall && !this.solidAt(s.x, oy)) { s.y = oy; s.vy *= -0.45; s.vx *= 0.75; }
          else if (wall) { s.x = ox; s.vx *= -0.5; }
          else { s.y = onPlat.y - s.r; s.vy *= -0.45; s.vx *= 0.75; }
        } else if (s.kind === 'colla' && (wall || onPlat)) {
          dead = true;
          const top = onPlat || (!this.solidAt(s.x, oy) ? wall : null);
          if (top) this.glue.push({ id: this.uid++, x: s.x, y: top.y, w: 170, rest: top, life: 8, owner: s.owner, team: this.fighters.find((f) => f.slot === s.owner)?.team ?? null });
          this.emit('blob', { x: s.x, y: oy });
          break;
        } else if (wall || (onPlat && s.kind === 'lancio')) {
          dead = true;
          if (s.kind === 'razzo') this.explode(ox, oy, s.owner);
          else if (s.kind === 'lancio') this.dropThrown(s, ox, onPlat ? onPlat.y - 10 : oy);
          else this.emit('spark', { x: ox, y: oy });
          break;
        }
        for (const o of this.fighters) {
          if (!o.alive || o.invuln > 0 || (o.slot === s.owner && s.kind !== 'bomba')) continue;
          if (s.kind === 'bomba' && o.slot === s.owner) continue;
          if (o.team !== null && o.slot !== s.owner && this.fighters.find((f) => f.slot === s.owner)?.team === o.team) continue;
          if (s.x < o.x - this.HW - s.r || s.x > o.x + this.HW + s.r || s.y < o.y - this.BH - s.r || s.y > o.y + s.r) continue;
          if (s.kind === 'razzo') { dead = true; this.explode(s.x, s.y, s.owner); break; }
          if (s.kind === 'bomba') { if (s.life > 0.05) s.life = 0.05; break; }
          const l = Math.hypot(s.vx, s.vy) || 1;
          const res = this.hurt(o, s.owner, s.dmg, (s.vx / l) * s.kb, (s.vy / l) * s.kb * 0.5 - s.kb * 0.25, { from: s.x - s.vx * 0.05, x: s.x, y: s.y });
          if (res === 'parata') { s.vx *= -1; s.vy *= -1; s.owner = o.slot; s.life = Math.max(s.life, 0.6); break; }
          dead = true;
          if (s.kind === 'colla' && res === 'colpito') { o.glued = Math.max(o.glued, 1.4); this.emit('blob', { x: s.x, y: s.y }); }
          if (s.kind === 'lancio') this.dropThrown(s, s.x, s.y);
          break;
        }
      }
      if (!dead && s.life <= 0) {
        dead = true;
        if (s.kind === 'bomba' || s.kind === 'razzo') this.explode(s.x, s.y, s.owner);
      }
      if (s.x < -300 || s.x > W + 300 || s.y > 1050 || s.y < -700) dead = true;
      if (!dead) keep.push(s);
    }
    this.shots = keep;
  }

  dropThrown(s, x, y) {
    if (s.weapon.ammo > 0) this.pickups.push(this.pickup(s.weapon.kind, s.weapon.ammo, x, y));
    this.emit('spark', { x, y });
  }

  stepPickups() {
    this.nextDrop -= DT;
    if (this.nextDrop <= 0) {
      this.nextDrop = (this.lobby ? 7 : 2.6) + this.rng() * 2;
      if (this.pickups.length < (this.lobby ? 2 : 4)) this.dropWeapon();
    }
    for (const p of this.pickups) {
      p.life -= DT;
      const m = this.fighters.find((f) => f.alive && f.magnet > 0 && (!f.weapon || ITEMS[p.kind]) && Math.hypot(f.x - p.x, f.y - 40 - p.y) < 750);
      if (m) {
        const dx = m.x - p.x, dy = m.y - 30 - p.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 640 * DT);
        p.x += (dx / d) * v; p.y += (dy / d) * v; p.rest = null; p.vy = 0;
        continue;
      }
      if (p.rest) {
        p.y = p.rest.y - 4; p.x += p.rest.dx || 0;
        if (p.x < p.rest.x || p.x > p.rest.x + p.rest.w) p.rest = null;
      } else {
        p.vy = Math.min(p.vy + 900 * DT, 330);
        const oy = p.y;
        p.y += p.vy * DT;
        for (const s of [...this.arena.solids, ...this.plats]) {
          if (p.x > s.x && p.x < s.x + s.w && oy <= s.y + 8 && p.y >= s.y - 4) { p.rest = s; p.y = s.y - 4; p.vy = 0; break; }
        }
      }
      if (p.y > 1000 || (this.inkY !== null && p.y > this.inkY + 10)) p.life = 0;
    }
    this.pickups = this.pickups.filter((p) => p.life > 0);
    for (const f of this.fighters) {
      if (!f.alive || f.stun > 0) continue;
      const p = this.pickups.find((q) => (!f.weapon || ITEMS[q.kind]) && Math.abs(q.x - f.x) < 19 + this.HW && q.y > f.y - this.BH - 10 && q.y < f.y + 14);
      if (p && !(f.cool > 0)) this.take(f, p);
    }
  }

  // Un punto a caso sopra a un appoggio.
  spot() {
    const spots = [...this.arena.solids.filter((s) => s.w > 120 && s.y > 100), ...this.plats].filter((s) => this.inkY === null || s.y < this.inkY - 30);
    if (!spots.length) return null;
    const s = spots[Math.floor(this.rng() * spots.length)];
    return clamp(s.x + 30 + this.rng() * (s.w - 60), 80, W - 80);
  }

  dropWeapon() {
    const x = this.spot(); if (x === null) return;
    const set = this.mut.has('pugni') ? (this.crazy ? ['caffe'] : []) : this.crazy && this.rng() < 0.3 ? CRAZY_KINDS : WEAPON_KINDS;
    if (!set.length) return;
    const kind = set[Math.floor(this.rng() * set.length)];
    this.pickups.push(this.pickup(kind, WEAPONS[kind]?.ammo ?? 1, x, -30));
  }

  // Il regalo votato dal pubblico: un oggetto, o tre matite sulla testa di chi gioca.
  gift(kind) {
    if (kind === 'matite') {
      const a = this.alive(); let x = W / 2;
      for (let i = 0; i < 3 && a.length; i++) { x = clamp(a[i % a.length].x + (i < a.length ? 0 : (this.rng() - 0.5) * 260), 60, W - 60); this.rain.push({ id: this.uid++, x, y: -60, warn: 0.95 + i * 0.25, stuck: 0 }); }
      this.emit('warn', { x }); this.emit('gift', { kind, x: W / 2 });
      return;
    }
    const x = this.spot() ?? W / 2;
    this.pickups.push(this.pickup(kind, WEAPONS[kind]?.ammo ?? 1, x, -30));
    this.emit('gift', { kind, x });
  }

  separate() {
    const a = this.fighters;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const p = a[i], q = a[j];
      if (!p.alive || !q.alive || Math.abs(p.y - q.y) > 60) continue;
      const d = q.x - p.x;
      if (Math.abs(d) >= 30 * this.K) continue;
      const push = (30 * this.K - Math.abs(d)) * 0.12 * (d < 0 ? -1 : d > 0 ? 1 : i % 2 ? 1 : -1);
      if (!this.bodyHits(p.x - push, p.y)) p.x -= push;
      if (!this.bodyHits(q.x + push, q.y)) q.x += push;
    }
  }

  bodyHits(x, y) { return this.arena.solids.some((s) => x + this.HW > s.x && x - this.HW < s.x + s.w && y > s.y + 0.01 && y - this.BH < s.y + s.h); }

  collide(f) {
    const wasGround = f.onGround, vyIn = f.vy;
    f.x += f.vx * DT;
    f.wall = 0;
    for (const s of this.arena.solids) {
      if (f.x + this.HW <= s.x || f.x - this.HW >= s.x + s.w || f.y <= s.y + 0.01 || f.y - this.BH >= s.y + s.h) continue;
      if (f.y - s.y < 14 && f.vy >= 0) { f.y = s.y; continue; } // sale i gradini minimi
      const left = f.x < s.x + s.w / 2;
      f.x = left ? s.x - this.HW : s.x + s.w + this.HW;
      if (Math.abs(f.vx) > 700 && f.stun > 0) { f.vx *= -0.5; this.emit('thud', { x: f.x, y: f.y - 45 }); } else f.vx = 0;
      if (!f.onGround && s.h > 60 && Math.sign(f.input.x) === (left ? 1 : -1) && Math.abs(f.input.x) > 0.3) f.wall = left ? 1 : -1;
    }
    const oy = f.y;
    f.y += f.vy * DT;
    f.onGround = false;
    let ground = null;
    for (const s of this.arena.solids) {
      if (f.x + this.HW <= s.x || f.x - this.HW >= s.x + s.w || f.y <= s.y || f.y - this.BH >= s.y + s.h) continue;
      if (f.vy >= 0 && oy <= s.y + 16) { f.y = s.y; ground = s; }
      else if (f.vy < 0 && oy - this.BH >= s.y + s.h - 16) { f.y = s.y + s.h + this.BH; f.vy = 0; }
    }
    const C = this.arena.closed;
    if (C) {
      if (f.y - this.BH < C.top) { f.y = C.top + this.BH; f.vy = Math.max(0, f.vy); }
      f.x = clamp(f.x, C.x0 + this.HW, C.x1 - this.HW);
    }
    f.plat = null;
    if (!ground && f.vy >= 0 && f.dropT <= 0) {
      for (const p of this.plats) {
        if (f.x + this.HW * 0.6 <= p.x || f.x - this.HW * 0.6 >= p.x + p.w) continue;
        if (oy <= p.y + 5 + Math.abs(p.dy) && f.y >= p.y - (wasGround ? 3 : 0)) { f.y = p.y; ground = p; f.plat = p; break; }
      }
    }
    if (ground) {
      f.onGround = true; f.vy = 0; f.jumps = 1; f.coyote = 0.09;
      if (!wasGround && vyIn > 380) this.emit('land', { slot: f.slot, x: f.x, y: f.y, v: vyIn });
    }
  }

  hazards(f) {
    for (const s of this.arena.spikes) {
      if (f.x > s.x && f.x < s.x + s.w && f.y > s.y - 26 && f.inkCool <= 0) {
        f.inkCool = 0.5; f.invuln = 0;
        this.hurt(f, null, 24, f.x < s.x + s.w / 2 ? -260 : 260, -760, { unblockable: true, x: f.x, y: f.y });
      }
    }
    if (this.inkY !== null && f.alive && f.y > this.inkY + 14 && f.inkCool <= 0) {
      f.inkCool = 0.4; f.invuln = 0; f.jumps = 1;
      this.emit('splash', { x: f.x, y: this.inkY });
      this.hurt(f, null, 34, (this.rng() - 0.5) * 200, -900, { unblockable: true, x: f.x, y: f.y });
      if (f.alive) { f.vy = -980; f.stun = 0.1; }
    }
    if (f.alive && (f.y > 1080 || f.x < -240 || f.x > W + 240)) this.kill(f, 'vuoto');
  }
}
