// Simulazione pura (niente DOM): passo fisso, input in ingresso, eventi in uscita.
import { W, H, spawnsFor, fanOn } from './arenas.js';
import { EMOTES, SPECIALI } from './looks.js';
import { MIE, colpo } from './armi.js';
import { EROI, EROI_IDS, EROE_T, GEMMA_T, GEMME, ARMI_EROI } from './eroi.js';
import { potere, passo } from './poteri.js';

export const DT = 1 / 60;
export const BTN = { JUMP: 1, ATK: 2, BLOCK: 4, THROW: 8, MOVE: 16 };
export const BODY_W = 34;
export const BODY_H = 88;

const RUN = 430, ACC = 4200, AIR_ACC = 2700, GRAV = 2300, JUMP_V = 840, JUMP2_V = 760, FALL_MAX = 1150;

// melee: portata, durata in secondi, danno, spinta. gun: cadenza, velocità, ecc.
export const WEAPONS = {
  spada: { name: 'Spada', ammo: 9, melee: { dmg: 26, reach: 74, r: 34, kb: 520, start: 0.07, active: 0.09, rec: 0.2 } },
  mazza: { name: 'Mazza', ammo: 8, melee: { dmg: 22, reach: 62, r: 37, kb: 1050, start: 0.13, active: 0.09, rec: 0.26 } },
  pistola: { name: 'Pistola', ammo: 10, gun: { rate: 0.26, speed: 1500, dmg: 14, n: 1, spread: 0.02, kb: 220, recoil: 60 } },
  pompa: { name: 'Fucile a pompa', ammo: 4, gun: { rate: 0.8, speed: 1300, dmg: 5.2, n: 7, spread: 0.2, kb: 190, recoil: 420, life: 0.36 } },
  mitra: { name: 'Mitra', ammo: 26, gun: { rate: 0.09, speed: 1500, dmg: 3.9, n: 1, spread: 0.07, kb: 110, recoil: 45, auto: true } },
  bazooka: { name: 'Bazooka', ammo: 3, gun: { rate: 0.85, speed: 820, dmg: 0, n: 1, spread: 0, kb: 0, recoil: 480, kind: 'razzo' } },
  bombe: { name: 'Bombe', ammo: 4, gun: { rate: 0.55, speed: 760, dmg: 0, n: 1, spread: 0, kb: 0, recoil: 0, kind: 'bomba' } },
  tridente: { name: 'Tridente', ammo: 9, melee: { dmg: 30, reach: 108, r: 38, kb: 330, start: 0.07, active: 0.12, rec: 0.15, lunge: 240, pose: 'affondo' } },
  martello: { name: 'Martellone', ammo: 5, melee: { dmg: 40, reach: 66, r: 44, kb: 1250, start: 0.22, active: 0.11, rec: 0.3, slam: 18 } },
  motosega: { name: 'Motosega', ammo: 34, gun: { rate: 0.1, speed: 0, dmg: 3.1, n: 0, spread: 0, kb: 130, recoil: -30, auto: true, kind: 'sega' } },
  balestra: { name: 'Balestra', ammo: 4, gun: { rate: 0.8, speed: 1900, dmg: 26, n: 1, spread: 0, kb: 420, recoil: 120, kind: 'dardo' } },
  laser: { name: 'Laser', ammo: 7, gun: { rate: 0.42, speed: 2300, dmg: 15, n: 1, spread: 0, kb: 150, recoil: 30, kind: 'laser', life: 1.1 } },
  lanciafiamme: { name: 'Lanciafiamme', ammo: 56, gun: { rate: 0.05, speed: 640, dmg: 1.9, n: 1, spread: 0.2, kb: 60, recoil: 12, auto: true, kind: 'fiamma', life: 0.36 } },
  boomerang: { name: 'Boomerang', ammo: 3, gun: { rate: 0.5, speed: 1050, dmg: 17, n: 1, spread: 0, kb: 420, recoil: 0, kind: 'boomerang' } },
  mine: { name: 'Mine', ammo: 5, gun: { rate: 0.5, speed: 0, dmg: 0, n: 0, spread: 0, kb: 0, recoil: 0, kind: 'mina' } },
  // da lontano
  revolver: { name: 'Revolver', ammo: 6, gun: { rate: 0.42, speed: 1750, dmg: 18, n: 1, spread: 0.01, kb: 320, recoil: 110 } },
  cecchino: { name: 'Fucile di precisione', ammo: 4, gun: { rate: 1.2, speed: 3400, dmg: 30, n: 1, spread: 0, kb: 520, recoil: 260, kind: 'preciso' } },
  granate: { name: 'Lanciagranate', ammo: 5, gun: { rate: 0.65, speed: 980, dmg: 0, n: 1, spread: 0.02, kb: 0, recoil: 160, kind: 'granata' } },
  elettro: { name: 'Fucile elettrico', ammo: 8, gun: { rate: 0.5, speed: 1300, dmg: 11, n: 1, spread: 0.01, kb: 90, recoil: 30, kind: 'scossa' } },
  stelle: { name: 'Stelle ninja', ammo: 8, gun: { rate: 0.42, speed: 1200, dmg: 7, n: 3, spread: 0.13, kb: 140, recoil: 0, kind: 'stella', life: 0.85 } },
  gelo: { name: 'Raggio congelante', ammo: 40, gun: { rate: 0.07, speed: 950, dmg: 1.4, n: 1, spread: 0.06, kb: 20, recoil: 5, auto: true, kind: 'gelo', life: 0.6 } },
  ricerca: { name: 'Missili a ricerca', ammo: 3, gun: { rate: 0.9, speed: 520, dmg: 24, n: 1, spread: 0, kb: 520, recoil: 160, kind: 'missile', life: 2.8 } },
  // oggetti dell'arena: si prendono con Lancia e si tirano
  sedia: { name: 'Sedia', ammo: 1, oggetto: true, gun: { rate: 0.5, speed: 960, dmg: 26, n: 1, spread: 0, kb: 820, recoil: 0, kind: 'oggetto', life: 3 } },
  cestino: { name: 'Cestino', ammo: 1, oggetto: true, gun: { rate: 0.5, speed: 1020, dmg: 13, n: 1, spread: 0, kb: 300, recoil: 0, kind: 'oggetto', life: 3 } },
  basket: { name: 'Palla da basket', ammo: 1, oggetto: true, gun: { rate: 0.5, speed: 1050, dmg: 15, n: 1, spread: 0, kb: 560, recoil: 0, kind: 'pallone', life: 3.5 } },
  righello: { name: 'Righello', ammo: 1e9, boss: true, melee: { dmg: 26, reach: 62, r: 38, kb: 900, start: 0.6, active: 0.14, rec: 0.5 } },
  gomma: { name: 'Gomma', ammo: 3, crazy: true, gun: { rate: 0.45, speed: 950, dmg: 8, n: 1, spread: 0, kb: 260, recoil: 0, kind: 'gomma' } },
  palla: { name: 'Pallone', ammo: 1, crazy: true, gun: { rate: 0.35, speed: 820, dmg: 0, n: 1, spread: 0, kb: 0, recoil: 0, kind: 'palla' } },
  colla: { name: 'Colla', ammo: 3, crazy: true, gun: { rate: 0.5, speed: 800, dmg: 6, n: 1, spread: 0, kb: 60, recoil: 0, kind: 'colla' } },
};
for (const [k, w] of Object.entries(ARMI_EROI)) WEAPONS[k] = { ammo: 1e9, boss: true, eroe: true, ...w };
export const WEAPON_KINDS = Object.keys(WEAPONS).filter((k) => !WEAPONS[k].crazy && !WEAPONS[k].boss && !WEAPONS[k].oggetto);
export const OGGETTI = ['sedia', 'cestino', 'basket'];
/** Quelle che colpiscono da lontano: cadono più spesso delle altre. */
export const DA_LONTANO = ['pistola', 'pompa', 'mitra', 'bazooka', 'balestra', 'laser', 'boomerang', 'revolver', 'cecchino', 'granate', 'elettro', 'stelle', 'gelo', 'ricerca'];
const DA_VICINO = WEAPON_KINDS.filter((k) => !DA_LONTANO.includes(k));
const P_PAZZI = 0.12, P_LONTANO = 0.72; // quanto spesso cade un oggetto pazzo e, tra le armi, una da lontano
/** Aggiunge (o toglie) l'arma disegnata da chi sta in quel posto. */
export function setMia(slot, art, name = '') {
  const k = 'mia' + slot; MIE.delete(k); delete WEAPONS[k]; if (!art) return null;
  MIE.set(k, art); WEAPONS[k] = { name: `L’arma di ${name}`, mia: true, ...colpo(art) }; return k;
}
// Oggetti che fanno effetto appena li prendi, anche con un'arma in mano.
export const ITEMS = { caffe: { name: 'Caffè', time: 7 }, calamita: { name: 'Calamita', time: 5 }, merenda: { name: 'Merenda', heal: 30 } };
const CRAZY_KINDS = ['gomma', 'colla', 'caffe', 'caffe', 'calamita', 'calamita']; // la merenda arriva solo dal pubblico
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
Object.assign(MUTATORS, {
  cecchini: { name: 'Solo cecchini', note: 'Tutti con il fucile di precisione' },
  esplosivi: { name: 'Solo esplosivi', note: 'Granate, bombe, missili e mine' },
  colposolo: { name: 'Un colpo solo', note: 'Chi viene toccato è steso' },
});
/** Mutatori in cui cade un solo tipo di armi, e tutti cominciano già armati. */
const SOLO = { cecchini: ['cecchino'], esplosivi: ['granate', 'bazooka', 'bombe', 'ricerca', 'mine'] };
export const EMOTE_T = 2.2;

export const FURY_NEED = 140; // danno da infliggere per riempire la barra
export const FURY_DMG = 90;
export const FURY_T = 5; // secondi per usarla, poi si ricomincia da capo
export const CHARGE = 0.45; // secondi di Colpisci tenuto premuto

const COMBO = [
  { dmg: 7, reach: 40, r: 26, kb: 210, start: 0.05, active: 0.08, rec: 0.1, pose: 'pugno1' },
  { dmg: 7, reach: 42, r: 26, kb: 230, start: 0.05, active: 0.08, rec: 0.1, pose: 'pugno2' },
  { dmg: 14, reach: 50, r: 30, kb: 720, start: 0.08, active: 0.1, rec: 0.2, pose: 'calcio' },
];
const AIR_KICK = { dmg: 12, reach: 42, r: 32, kb: 560, start: 0.05, active: 0.2, rec: 0.12, pose: 'volante' };

// Mosse speciali che colpiscono. `at`: dove, rispetto ai piedi (x verso dove guardi); `via`: spinta fissa.
const SPECIAL = {
  gancio: { dmg: 18, at: [26, -84], r: 36, via: [190, -980], start: 0.05, active: 0.24, rec: 0.16, pose: 'gancio' },
  scivolata: { dmg: 13, at: [30, -16], r: 30, via: [170, -600], start: 0.03, active: 0.36, rec: 0.14, pose: 'scivolata', low: true },
  piroetta: { dmg: 10, at: [0, -50], r: 76, via: [760, -300], start: 0.05, active: 0.36, rec: 0.16, pose: 'piroetta', spin: true },
};
const HEAVY = { dmg: 24, reach: 54, r: 34, kb: 1100, start: 0.06, active: 0.12, rec: 0.26, pose: 'pugno1', heavy: true };
const CURVA = { bomba: [330, 1700], colla: [220, 1500], granata: [190, 1150], gomma: [0, 500], dardo: [0, 260], palla: [0, 230], oggetto: [170, 900], pallone: [170, 1100] }; // spinta in su e peso dei colpi che cadono
const DASH_T = 0.17, DASH_V = 1050;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const num = (v) => (Number.isFinite(v) ? clamp(v, -1, 1) : 0);

export class Sim {
  constructor(arena, { rng = Math.random, lobby = false, suddenAt = 50, crazy = true, mut = [], respawn = 0, lives = null, king = false, bags = false, ghosts = false, eventi = false, kinds = null, mie = [], mieK = 0.24, palla = 0, contagio = false, gemme = null, ripari = 0, vietate = [], ritmo = 1, oggetti = 0, tesoro = false } = {}) {
    if (king) arena = { ...arena, solids: arena.solids.map((s) => ({ ...s })) }; // la cattedra si sposta
    const z = arena.size || 1; this.z = z; this.W = W * z; this.H = H * z; this.spawns = spawnsFor(arena);
    this.backIn = respawn; this.lives = lives; // chi viene steso ritorna: sempre, o finché ci sono vite
    this.gemme = gemme; this.gemma = null; // gemme: { t: secondi alla prossima, bag: eroi ancora da estrarre } condiviso tra i round
    this.contagio = contagio; this.meta = arena.meta || null; this.piani = arena.piani || null; this.arrivi = []; this.mieK = mieK; // contagio; corsa: campanella, piani e chi è arrivato
    this.mie = mie; this.palla = palla > 0 ? { x: this.W / 2, on: true, secs: 32 } : null; this.fuori = [[], []]; // palla avvelenata: la linea di metà campo e chi è uscito
    this.kinds = kinds; this.ghosts = ghosts; this.foeBack = false;
    this.evAt = eventi && !lobby ? 9 + rng() * 6 : Infinity; this.lastEv = ''; this.darkT = 0; this.wetT = 0; this.mop = null; // imprevisti
    this.score = [0, 0]; this.bags = bags ? [0, 1].map((t) => { const [x, y] = arena.spawns[t]; return { team: t, hx: x, hy: y + 4, x, y: y + 4, by: null, t: 0 }; }) : null;
    this.tesoro = null; if (tesoro) { const [a, b] = arena.spawns; this.tesoro = { hx: this.W / 2, hy: 0, x: this.W / 2, y: 0, by: null, t: 0, basi: [a, b].map(([x, y]) => [x, y + 4]) }; }
    this.deskT = 18; this.desk = king ? arena.solids.find((s) => s.desk) : null; this.king = null; // chi comanda la cattedra
    this.mines = []; this.wiper = arena.wiper ? { t: arena.wiper.every * 0.6, on: false, x: 0, dir: 1 } : null;
    this.mut = new Set(mut);
    this.K = this.mut.has('giganti') ? 1.5 : this.mut.has('minuscoli') ? 0.62 : 1; // grandezza degli omini
    this.solo = SOLO[mut.find((k) => SOLO[k])] || null; this.vietate = new Set(vietate); this.ritmo = ritmo; // vietate: armi che non devono cadere
    this.G = this.mut.has('luna') ? 0.45 : 1;
    this.arena = arena;
    this.rng = rng;
    this.lobby = lobby;
    this.suddenAt = suddenAt;
    this.crazy = crazy;
    this.glue = [];
    this.time = 0;
    this.freeze = 0; this.fermo = 0; // fermo: quanto fermo-immagine si è già usato da poco
    this.sudden = false;
    this.inkY = arena.inkY;
    this.fighters = [];
    this.shots = [];
    this.pickups = [];
    this.events = [];
    this.nextDrop = lobby ? 4 : 1.2; this.vicine = 1; this.cadute = []; // vicine: da quante cadute non arriva un'arma da lontano; cadute: le ultime arrivate
    this.uid = 1;
    this.allPlats = arena.plats.map((p) => ({ ...p, bx: p.x, by: p.y, dx: 0, dy: 0, wear: 0, gone: 0, ...(p.flip && { ft: p.flip.at }) }));
    this.plats = this.allPlats; // solo quelle che ora reggono
    this.spinners = (arena.spinners || []).map((s, i) => ({ ...s, a: i * 2 }));
    this.rain = [];
    this.nextRain = 2.5;
    this.porte = arena.porte || null; this.ripari = []; if (arena.ripari) this.piantaRipari(arena.ripari); else if (ripari && !arena.wiper) this.mettiRipari(ripari);
    if (this.tesoro) this.centro(); this.nOggetti = oggetti; this.nextOgg = 14; for (let i = 0; i < oggetti; i++) this.mettiOggetto();
    if (this.palla) for (let i = 0; i < palla; i++) this.pickups.push(this.pickup('palla', 1, this.W / 2 + (i - (palla - 1) / 2) * 60, -30 - (i % 3) * 40));
  }

  /** Banchi rovesciati e pile di libri dietro cui nascondersi: sono blocchi pieni finché reggono. */
  mettiRipari(n) {
    const A = this.arena, su = A.solids.filter((s) => s.w >= 260 && s.y > 200 && s.y < this.H - 40 && !s.desk && !s.qr && (this.inkY === null || s.y < this.inkY - 40)); if (!su.length) return;
    for (let i = 0; i < n * 14 && this.ripari.length < n; i++) {
      const s = su[Math.floor(this.rng() * su.length)], banco = this.rng() < 0.5, w = banco ? 84 : 54, h = banco ? 68 : 82, x0 = Math.max(s.x, 40) + 70, x1 = Math.min(s.x + s.w, this.W - 40) - 70 - w; if (x1 <= x0) continue; const x = Math.round(x0 + this.rng() * (x1 - x0)), y = s.y - h, cx = x + w / 2, lib = (q, d) => Math.abs(q - cx) > d;
      if (this.spawns.some((p) => Math.abs(p[1] - s.y) < 60 && !lib(p[0], w / 2 + 45)) || this.ripari.some((r) => Math.abs(r.y + r.h - s.y) < 60 && !lib(r.x + r.w / 2, 230)) || (this.porte || []).some((p) => !lib(p[0], 130))) continue;
      if (A.solids.some((q) => q !== s && q.x < x + w + 50 && q.x + q.w > x - 50 && q.y < s.y - 1 && q.y + q.h > y - 110) || this.allPlats.some((p) => p.x < x + w + 10 && p.x + p.w > x - 10 && p.y < s.y && p.y > y - 110)) continue;
      if (A.spikes.some((q) => q.x < x + w + 60 && q.x + q.w > x - 60 && Math.abs(q.y - s.y) < 60) || this.spinners.some((q) => Math.hypot(q.x - cx, q.y - y) < q.len + 70) || (A.fans || []).some((q) => q.x < x + w && q.x + q.w > x)) continue;
      const hp = banco ? 110 : 80; this.ripari.push({ id: this.uid++, riparo: banco ? 'banco' : 'libri', x, y, w, h, hp, hpMax: hp, flash: 0 });
    }
    this.arena = { ...A, solids: [...A.solids, ...this.ripari] };
  }
  /** Ripari decisi da chi ha disegnato l'arena: `y` è dove poggiano. */
  piantaRipari(l) {
    for (const q of l) { const banco = q.k === 'banco', w = banco ? 84 : 54, h = banco ? 68 : 82, hp = banco ? 110 : 80; this.ripari.push({ id: this.uid++, riparo: banco ? 'banco' : 'libri', x: q.x, y: q.y - h, w, h, hp, hpMax: hp, flash: 0 }); }
    this.arena = { ...this.arena, solids: [...this.arena.solids, ...this.ripari] };
  }
  /** Sedie, cestini e palloni: stanno per terra e aspettano qualcuno che li tiri. */
  mettiOggetto(alto = false) {
    const su = this.arena.solids.filter((s) => !s.riparo && !s.desk && s.w > 180 && s.y > 200 && s.y < this.H - 30 && (this.inkY === null || s.y < this.inkY - 30)); if (!su.length) return; const s = su[Math.floor(this.rng() * su.length)], x = clamp(s.x + 40 + this.rng() * (s.w - 80), 70, this.W - 70);
    if (this.solidAt(x, s.y - 20) || this.arena.spikes.some((q) => x > q.x - 20 && x < q.x + q.w + 20 && Math.abs(q.y - s.y) < 30) || (this.porte || []).some((p) => Math.abs(p[0] - x) < 60)) return;
    this.pickups.push(Object.assign(this.pickup(OGGETTI[Math.floor(this.rng() * 3)], 1, x, alto ? -30 : s.y - 4), { life: 1e9, fisso: true, rest: alto ? null : s }));
  }
  stepOggetti() { if (!this.nOggetti || (this.nextOgg -= DT) > 0) return; this.nextOgg = 9; if (this.pickups.filter((p) => WEAPONS[p.kind]?.oggetto).length < this.nOggetti) this.mettiOggetto(true); }

  // --- scorta la gemma: si prende in mezzo e si porta alla propria base; chi la tiene va piano e non può sparare
  centro() { const T = this.tesoro, s = [...this.arena.solids, ...this.allPlats.filter((p) => !p.move && !p.flip && !p.crumble)].filter((q) => !q.riparo && T.hx > q.x && T.hx < q.x + q.w && q.y > 150).sort((a, b) => a.y - b.y)[0]; T.hy = s ? s.y : this.H * 0.4; Object.assign(T, { x: T.hx, y: T.hy, by: null, t: 0 }); }
  porta(f) { return this.tesoro?.by === f.slot; }
  molla(f) { const T = this.tesoro; if (!T || T.by !== f.slot) return; Object.assign(T, { by: null, x: clamp(f.x, 40, this.W - 40), y: f.y, t: 9, no: f.slot, noT: 0.9 }); this.emit('gemmaterra', { slot: f.slot, x: T.x, y: T.y - 60 }); }
  stepTesoro() {
    const T = this.tesoro; if (!T || this.lobby) return; const casa = () => { Object.assign(T, { x: T.hx, y: T.hy, by: null, t: 0 }); this.emit('gemmacentro', { x: T.x, y: T.y - 60 }); }; T.noT = Math.max(0, (T.noT || 0) - DT);
    if (T.by !== null) {
      const c = this.fighters.find((f) => f.slot === T.by); if (!c || !c.alive) { T.by = null; if (!c || c.y > this.H - 20 || (this.inkY !== null && c.y > this.inkY - 10)) return casa(); Object.assign(T, { x: clamp(c.x, 40, this.W - 40), y: c.y, t: 9 }); this.emit('gemmaterra', { slot: c.slot, x: T.x, y: T.y - 60 }); return; }
      T.x = c.x; T.y = c.y; const [bx, by] = T.basi[c.team]; if (Math.abs(c.x - bx) < 56 && Math.abs(c.y - by) < 74) { this.score[c.team]++; this.emit('segna', { slot: c.slot, team: c.team, x: c.x, y: c.y - c.BH }); casa(); } return;
    }
    if (T.t > 0) { const s = [...this.arena.solids, ...this.plats].filter((q) => T.x > q.x && T.x < q.x + q.w && q.y >= T.y - 6).sort((p, q) => p.y - q.y)[0]; T.y = s ? Math.min(s.y, T.y + 520 * DT) : T.y + 520 * DT; if ((T.t -= DT) <= 0 || T.y > this.H) return casa(); }
    for (const f of this.fighters) if (f.alive && f.stun <= 0 && f.team !== null && !(T.noT > 0 && T.no === f.slot) && Math.abs(f.x - T.x) < 36 && Math.abs(f.y - T.y) < 64) { T.by = f.slot; if (f.weapon) { this.pickups.push(this.pickup(f.weapon.kind, f.weapon.ammo, f.x, f.y - 60, true)); f.weapon = null; } this.emit('gemmapresa', { slot: f.slot, team: f.team, x: f.x, y: f.y - f.BH }); break; }
  }

  colpisciRiparo(r, dmg, x, y) {
    if (r.hp <= 0) return; r.hp -= dmg; r.flash = this.time + 0.07; this.emit('riparocolpo', { x, y, dmg }); if (r.hp > 0) return;
    this.ripari = this.ripari.filter((q) => q !== r); this.arena = { ...this.arena, solids: this.arena.solids.filter((q) => q !== r) };
    for (const p of this.pickups) if (p.rest === r) p.rest = null; this.mines = this.mines.filter((m) => m.rest !== r); this.glue = this.glue.filter((g) => g.rest !== r);
    this.emit('riparorotto', { x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h, k: r.riparo });
  }
  /** Chi sta attaccato a un riparo ci spara sopra: il colpo non si ferma lì. */
  sporge(f) { return this.ripari.find((r) => f.y > r.y + 4 && f.y < r.y + r.h + 30 && (f.aimX > 0 ? r.x + r.w > f.x && r.x - f.x < 62 : r.x < f.x && f.x - r.x - r.w < 62))?.id ?? null; }

  // --- porte: si entra da una e si esce dall'altra, anche con i proiettili
  stepPorte() {
    if (this.porte) for (const f of this.fighters) {
      if (!f.alive || f.boss) continue; const i = this.porte.findIndex(([x, y]) => Math.abs(f.x - x) < 26 && f.y > y - 70 && f.y < y + 12); if (i < 0) { f.inPorta = false; continue; } if (f.inPorta) continue;
      const a = this.porte[i], b = this.porte[1 - i]; f.x = f.px = b[0]; f.y = f.py = b[1] + Math.min(0, f.y - a[1]); f.plat = null; f.ride = null; f.inPorta = true; f.invuln = Math.max(f.invuln, 0.12); this.emit('porta', { slot: f.slot, x: a[0], y: a[1], x1: b[0], y1: b[1] });
    }
  }

  /** Dove andrà il colpo di chi ha in mano un'arma che spara: serve per la linea di mira. */
  traiettoria(f, max = 620) {
    const g = f.weapon && WEAPONS[f.weapon.kind]?.gun; if (!g || !g.speed || !g.n || f.weapon.kind === 'lanciafiamme') return null; const [su, grav] = CURVA[g.kind] || [0, 0], id = this.sporge(f);
    let [x, y] = this.muzzle(f, ['bomba', 'colla'].includes(g.kind) ? 24 : 46), vx = f.aimX * g.speed + (g.kind === 'bomba' ? f.vx * 0.4 : 0), vy = f.aimY * g.speed - su, len = 0; const out = [[x, y]], fine = Math.min(max, g.speed * (g.life || 1.6));
    while (len < fine && out.length < 160) { const dt = Math.min(1 / 60, 16 / Math.hypot(vx, vy)); vy += grav * this.G * dt; x += vx * dt; y += vy * dt; len += Math.hypot(vx, vy) * dt; const w = this.solidAt(x, y); if (w && w.id !== id) break; if (y > this.H) break; out.push([x, y]); } return out;
  }

  /** Fermo-immagine sui colpi: in tanti si sommerebbero, quindi c'è una scorta che si ricarica piano. */
  stop(n, sempre = false) { const k = sempre ? n : Math.min(n, Math.max(0, Math.round(12 - this.fermo))); if (k > this.freeze) { this.fermo += k - this.freeze; this.freeze = k; } }
  /** Ritardo del telefono in millisecondi: allarga un po' i tempi di salto, parata e schivata. */
  setLag(slot, ms) { const f = this.fighters.find((g) => g.slot === slot); if (f) f.lag = clamp((Number(ms) || 0) / 2000, 0, 0.08); }

  emit(type, data) { this.events.push({ type, ...data }); }
  drain() { const e = this.events; this.events = []; return e; }

  addFighter(slot, { K = this.K, tal = null, mossa = null, hp = tal === 'roccia' ? 118 : 100, boss = false, foe = false, team = null } = {}) {
    const f = {
      K, HW: (BODY_W / 2) * K, BH: BODY_H * K, hpMax: hp, boss, foe, tal, mossa, mcd: 0, malato: false, piano: 0, lag: 0, jmax: tal === 'molla' ? 2 : 1, king: 0, deskIn: 0, ride: null,
      slot, team, fury: 0, furyT: 0, eroe: null, eroeT: 0, lcd: 0, base: null, freddo: 0, flk: 0, flkDir: 0, flkT: -9, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, facing: slot % 2 ? -1 : 1, aimX: 1, aimY: 0,
      input: { x: 0, y: 0, held: 0, pressed: 0 }, runPhase: 0,
    };
    this.resetFighter(f);
    this.fighters.push(f);
    return f;
  }

  removeFighter(slot) { this.fighters = this.fighters.filter((f) => f.slot !== slot); }

  resetFighter(f) {
    let [x, y] = f.boss ? this.arena.prof : this.spawns[f.slot % this.spawns.length];
    const mine = (this.bags || this.palla || this.tesoro) && f.team !== null ? this.spawns.filter((s) => (f.team ? s[0] > this.W / 2 : s[0] < this.W / 2)) : this.spawns;
    // I posti aggiunti per otto giocatori possono cadere sulla gemma.
    // Escludi sia il centro iniziale sia la posizione di una gemma lasciata a terra.
    const liberi=this.tesoro?mine.filter(([x,y])=>{
      const t=this.tesoro;
      return Math.hypot(x-t.hx,y-t.hy)>110 && (t.by!==null||Math.hypot(x-t.x,y-t.y)>110);
    }):mine;
    if (((this.backIn && this.time > 0) || this.bags || this.palla || this.tesoro) && !f.boss) { // si rientra lontano dai guai
      let bd = -1e9; for (const s of (liberi.length?liberi:mine)) { if (this.desk && this.bodyHits(f, s[0], s[1])) continue; const d = Math.min(2000, ...this.fighters.filter((o) => o.alive && o !== f && this.foes(f, o)).map((o) => Math.hypot(o.x - s[0], o.y - s[1]))) + this.rng() * 80 - (this.fighters.some((o) => o !== f && o.alive && Math.hypot(o.x - s[0], o.y - s[1]) < 70) ? 1500 : 0); if (d > bd) { bd = d; [x, y] = s; } }
    }
    if (this.piani && f.piano > 0) { const P = this.piani[f.piano]; x = P.da; y = P.y - 6; }
    Object.assign(f, {
      x, y, px: x, py: y, vx: 0, vy: 0, hp: f.hpMax, alive: true, facing: x < this.W / 2 ? 1 : -1,
      onGround: false, plat: null, wall: 0, coyote: 0, jumpBuf: 0, jumps: f.jmax, dropT: 0, ghost: null, gt: 0, boo: 0,
      atk: null, step: 0, comboT: 0, atkBuf: 0, cool: 0,
      blocking: false, blockT: 0, guard: 100, broken: 0, stun: 0, invuln: this.lobby ? 1 : 0.6,
      inkCool: 0, weapon: this.solo && !this.lobby && !f.boss && !f.foe && !f.malato ? this.primaArma(f) : null, male: 0, inPorta: false, lastHit: null, lastHitT: 0, respawn: 0, flash: 0,
      dash: 0, dashDir: 0, dashCd: 0, wantDash: 0, charge: 0, coffee: 0, magnet: 0, glued: 0, sp: null, colpi: 0, emo: null, emoT: 0, emoNext: 0, tele: null, back: false,
    });
    f.aimX = f.facing; f.aimY = 0; f.freddo = 0; if (f.eroe) this.armaEroe(f);
    f.input.pressed = 0;
  }

  primaArma(f) { const l = this.solo.filter((k) => k !== 'mine'), kind = l[f.slot % l.length]; return { kind, ammo: WEAPONS[kind].ammo }; }

  // I tap più brevi di un passo non si perdono: `pressed` resta finché non viene consumato.
  setInput(slot, x, y, held, bot = false) {
    const f = this.fighters.find((g) => g.slot === slot);
    if (!f) return;
    const h = (held | 0) & 31;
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
    if (s === f.flkDir && this.time - f.flkT < 0.32 + f.lag) { f.wantDash = s; f.flkT = -9; } else { f.flkDir = s; f.flkT = this.time; }
  }

  // Provocazione: dura un paio di secondi, si interrompe appena fai altro o ti colpiscono.
  emote(slot, id) {
    const f = this.fighters.find((g) => g.slot === slot);
    if (!f || !f.alive || !EMOTES.some((e) => e.id === id) || f.stun > 0 || f.broken > 0 || f.atk || this.time < f.emoNext) return false;
    f.emo = id; f.emoT = 0; f.emoNext = this.time + 1.2;
    this.emit('emote', { slot, id, x: f.x, y: f.y - f.BH });
    return true;
  }

  foes(a, b) { return a !== b && (a.team === null || a.team !== b.team); }

  alive() { return this.fighters.filter((f) => f.alive); }

  step() {
    if (this.freeze > 0) { this.freeze--; for (const f of this.fighters) { f.px = f.x; f.py = f.y; } return; }
    this.time += DT; this.fermo = Math.max(0, this.fermo - 4 * DT);
    this.movePlats();
    if (!this.lobby && !this.sudden && this.time > this.suddenAt) {
      this.sudden = true;
      this.inkY = Math.min(this.arena.inkY ?? this.H + 60, this.H + 60);
      this.emit('sudden', {});
    }
    if (this.sudden) this.inkY = Math.max(200 * this.z, this.inkY - 24 * this.z * DT);
    else if (this.arena.tide) this.inkY = this.arena.inkY - this.arena.tide.amp * Math.sin((this.time * Math.PI * 2) / this.arena.tide.period);
    this.stepDesk(); this.stepEvents();
    for (const f of this.fighters) this.stepFighter(f);
    this.stepPorte(); this.stepTesoro(); this.stepOggetti();
    this.separate();
    this.crumble();
    this.stepSpinners();
    this.stepWiper();
    this.stepMines();
    this.stepKing();
    this.stepBags();
    this.stepRain();
    this.stepGemme(); this.stepShots(); this.stepLine(); this.stepRace();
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
      if (p.flip && !this.lobby) { // banco che si ribalta: trema, poi molla tutti
        const was = p.ft; p.ft -= DT; p.wear = Math.max(0, 0.9 - p.ft);
        if (was > 0.9 && p.ft <= 0.9) this.emit('crack', { x: p.x + p.w / 2, y: p.y });
        if (p.ft <= 0) { p.ft = p.flip.every; this.vanish(p, 1.5); this.emit('flip', { x: p.x + p.w / 2, y: p.y }); }
        continue;
      }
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
    this.mines = this.mines.filter((g) => g.rest !== p);
  }

  // --- gemme e supereroi
  stepGemme() {
    const Q = this.gemme, G = this.gemma; if (!Q || this.lobby) return;
    if (G) { G.t += DT; G.y = G.y0 + Math.sin(G.t * 2.2) * 9; if ((G.life -= DT) <= 0 || this.sudden) { this.gemma = null; Q.t = 12; this.emit('gemmavia', { x: G.x, y: G.y }); } return; }
    if (this.sudden || (Q.t -= DT) > 0) return;
    const su = [...this.arena.solids.filter((s) => s.w > 150 && s.y > 260 && !s.desk), ...this.plats.filter((p) => !p.move && !p.crumble && !p.flip && p.y > 260)]; if (!su.length) { Q.t = 5; return; }
    let best = null; for (let i = 0; i < 12; i++) { const s = su[Math.floor(this.rng() * su.length)], x = clamp(s.x + 50 + this.rng() * Math.max(1, s.w - 100), 110, this.W - 110), y = s.y - 82; if (!this.solidAt(x, y) && !this.solidAt(x, y - 40) && !this.solidAt(x - 34, y + 30) && !this.solidAt(x + 34, y + 30) && !(this.porte || []).some((p) => Math.abs(p[0] - x) < 120 && Math.abs(p[1] - y) < 160) && !this.spinners.some((q) => Math.hypot(q.x - x, q.y - y) < q.len + 40)) { best = [x, y]; break; } } if (!best) { Q.t = 2; return; }
    const male = !!Q.male && Q.n !== undefined && this.rng() < Q.male; // la prima gemma non è mai maledetta
    if (!Q.bag.length) { const l = [...EROI_IDS]; while (l.length) Q.bag.push(l.splice(Math.floor(this.rng() * l.length), 1)[0]); for (const id of Q.tuoi || []) if (EROI[id]) Q.bag.splice(Q.bag.length - Math.floor(this.rng() * 4), 0, id); } // gli eroi disegnati escono tra i primi
    const hp = 50 + 18 * this.fighters.length; this.gemma = { x: best[0], y: best[1], y0: best[1], r: 34, hp, hpMax: hp, k: Q.n = ((Q.n ?? Math.floor(this.rng() * 6)) + 1) % GEMME.length, male, eroe: male ? null : [Q.bag.pop()].map((id) => (EROI[id] ? id : EROI_IDS[0]))[0], t: 0, life: Q.gemmaT || GEMMA_T, lifeMax: Q.gemmaT || GEMMA_T, flash: 0 };
    this.emit('gemma', { x: best[0], y: best[1], k: this.gemma.k, eroe: this.gemma.eroe, male });
  }
  /** Chi dà l'ultimo colpo alla gemma diventa il supereroe che c'è dentro. */
  colpisciGemma(dmg, slot, x, y) {
    const G = this.gemma, f = this.fighters.find((g) => g.slot === slot); if (!G || !f || G.t < 0.5) return false; G.hp -= dmg; G.flash = this.time + 0.08; this.emit('gemmacolpo', { slot, x, y, dmg });
    if (G.hp > 0) return true; this.gemma = null; this.gemme.t = 22; this.stop(8); this.emit('gemmarotta', { slot, x: G.x, y: G.y, k: G.k, eroe: G.eroe, male: G.male });
    if (G.male) { if (f.alive) { f.male = this.gemme.eroeT || EROE_T; this.emit('male', { slot, x: f.x, y: f.y - f.BH }); } return true; }
    const S = f.team === null ? [f] : this.fighters.filter((o) => o.alive && o.team === f.team && !o.boss && !o.foe), chi = S.length > 1 ? S[Math.floor(this.rng() * S.length)] : S[0]; if (chi?.alive) this.trasforma(chi, G.eroe, this.gemme.eroeT); return true; // a squadre può toccare a un compagno
  }
  trasforma(f, id, secs = EROE_T, nuovo = true) {
    const E = EROI[id]; if (!E) return; if (f.eroe) this.torna(f); if (f.weapon) this.pickups.push(this.pickup(f.weapon.kind, f.weapon.ammo, f.x, f.y - 60, true));
    f.base = { K: f.K, HW: f.HW, BH: f.BH, hpMax: f.hpMax, jmax: f.jmax }; f.eroe = id; f.eroeT = secs; f.eroeMax = nuovo ? secs : Math.max(secs, f.eroeMax || 0, this.gemme?.eroeT || EROE_T); f.lcd = f.mcd = 0; f.fury = f.furyT = 0; f.atk = f.sp = null; f.charge = 0; f.stun = f.broken = f.glued = 0;
    const K = f.K * (E.K || 1), alto = { HW: (BODY_W / 2) * K, BH: BODY_H * K }; if (K !== f.K && !this.bodyHits({ ...f, ...alto }, f.x, f.y)) Object.assign(f, alto, { K });
    const vita = this.lobby || secs > 1e6 ? 1 : Math.min(1, f.hp / f.hpMax + 0.1); f.hpMax = E.hp; f.hp = Math.max(1, Math.round(E.hp * vita)); // tiene la vita che ha, con un piccolo aiuto
    f.jmax = 1 + (E.salti || 0); f.invuln = Math.max(f.invuln, 0.9); this.armaEroe(f); this.emit('eroe', { slot: f.slot, id, x: f.x, y: f.y - f.BH, secs, nuovo });
  }
  /** Caccia all'eroe: supereroe per tutto il round, più resistente quanti più sono gli altri. */
  capo(f, id, n) { this.trasforma(f, id, 1e9); f.capo = true; f.hpMax = Math.round(f.hpMax * (0.36 + 0.44 * n + 0.07 * n * n)); f.hp = f.hpMax; f.invuln = 0.6; }
  armaEroe(f) { const a = EROI[f.eroe].arma; f.weapon = a ? { kind: a, ammo: 1e9 } : null; f.jumps = f.jmax; }
  torna(f) { const id = f.eroe; if (!id) return; const p = f.hp / f.hpMax; Object.assign(f, f.base, { eroe: null, eroeT: 0, lcd: 0, mcd: 0, weapon: null, atk: null, sp: null, base: null }); f.hp = Math.max(1, Math.min(f.hpMax, Math.round(f.hpMax * p))); this.emit('eroefine', { slot: f.slot, id, x: f.x, y: f.y - f.BH }); }

  // --- mosse speciali
  special(f) {
    if (f.eroe) return potere(this, f, 'm');
    const M = SPECIALI.find((q) => q.id === f.mossa); if (!M || f.mcd > 0 || f.dash > 0) return false;
    if (f.mossa === 'scivolata' && !f.onGround) return false;
    f.mcd = M.cd * (f.coffee > 0 ? 0.6 : 1); f.sp = { id: f.mossa, t: 0, dir: f.facing }; f.charge = 0; f.atkBuf = 0; f.atk = null; f.step = 0;
    const m = SPECIAL[f.mossa]; if (m) f.atk = { m: { ...m, sp: true, kb: 0, reach: 0 }, t: 0, hit: new Set(), weapon: null };
    if (f.mossa === 'gancio') { f.vy = -860; f.vx = f.facing * 240; f.onGround = false; f.plat = null; }
    if (f.mossa === 'capriola') { f.invuln = Math.max(f.invuln, 0.48); f.sp.ladro = false; }
    if (f.mossa === 'schianto' && f.onGround) { f.vy = -720; f.onGround = false; f.plat = null; }
    this.emit('mossa', { slot: f.slot, id: f.mossa, x: f.x, y: f.y - f.BH }); return true;
  }
  stepSpecial(f) {
    if (f.sp.eroe) return passo(this, f);
    const s = f.sp; s.t += DT;
    if (s.id === 'gancio' && s.t > 0.42) f.sp = null;
    if (s.id === 'scivolata') { if (s.t > 0.38 || !f.onGround) f.sp = null; else f.vx = s.dir * 820 * (1 - s.t); }
    if (s.id === 'piroetta') {
      f.vx *= 0.94; if (s.t > 0.42) f.sp = null;
      for (const q of this.shots) { const o = this.fighters.find((g) => g.slot === q.owner); if (q.owner !== f.slot && (!o || this.foes(f, o)) && !['bomba', 'provetta', 'palla'].includes(q.kind) && Math.hypot(q.x - f.x, q.y - f.y + 50 * f.K) < 100 * f.K) { q.vx *= -1; q.vy *= -1; q.owner = f.slot; q.life = Math.max(q.life, 0.6); if (q.hit) q.hit = []; this.emit('parry', { slot: f.slot, x: q.x, y: q.y }); } }
    }
    if (s.id === 'capriola') {
      if (s.t > 0.44) { f.sp = null; return; } f.vx = s.dir * 780; if (f.vy < 0) f.vy *= 0.8;
      if (!f.weapon && !this.palla) for (const o of this.fighters) if (o.alive && o.weapon && !o.boss && !o.eroe && this.foes(f, o) && Math.abs(o.x - f.x) < 40 && Math.abs(o.y - f.y) < 70) { f.weapon = o.weapon; o.weapon = null; o.atk = null; o.cool = 0.5; f.cool = 0.15; this.emit('scippo', { slot: f.slot, from: o.slot, weapon: f.weapon.kind, x: f.x, y: f.y - f.BH }); break; }
    }
    if (s.id === 'schianto') {
      if (s.t < 0.26) f.vx *= 0.96; else { f.vy = 1150; f.vx *= 0.9; }
      if (s.t > 0.26 && f.onGround) { f.sp = null; f.vy = 0; f.cool = Math.max(f.cool, 0.2); this.slam(f, 210 * f.K, 25); } else if (s.t > 1.6) f.sp = null;
    }
  }

  // Palla avvelenata: finché c'è la linea ognuno resta nella sua metà.
  stepLine() {
    const P = this.palla; if (!P?.on) return;
    if (this.time > P.secs) { P.on = false; this.emit('linea', { x: P.x, y: this.H * 0.4 }); return; }
    for (const f of this.fighters) if (f.alive && f.team !== null) { const x = f.team ? Math.max(f.x, P.x + f.HW + 3) : Math.min(f.x, P.x - f.HW - 3); if (x !== f.x) { f.x = x; f.vx = 0; } }
  }
  // Corsa: ricorda il piano più alto raggiunto e chi tocca la campanella.
  stepRace() {
    if (!this.meta) return;
    for (const f of this.fighters) {
      if (!f.alive || this.arrivi.includes(f.slot)) continue;
      if (f.onGround) for (let k = this.piani.length - 1; k > f.piano; k--) if (Math.abs(f.y - this.piani[k].y) < 6) { f.piano = k; this.emit('piano', { slot: f.slot, k, x: f.x, y: f.y - f.BH }); break; }
      if (Math.abs(f.x - this.meta.x) < 46 && Math.abs(f.y - this.meta.y) < 90) { this.arrivi.push(f.slot); this.emit('arrivo', { slot: f.slot, pos: this.arrivi.length, x: f.x, y: f.y - f.BH }); }
    }
  }
  /** Quanta strada ha fatto, per decidere chi è davanti. */
  strada(f) { const P = this.piani[f.piano]; return f.piano * 2000 + 1600 - Math.min(1600, Math.abs(f.x - P.varco)); }
  /** Presa al volo: esce chi ha tirato e rientra il primo dei compagni usciti. */
  presa(f, s) {
    const by = this.fighters.find((g) => g.slot === s.owner); this.stop(5); this.emit('presa', { slot: f.slot, by: s.owner, x: f.x, y: f.y - f.BH });
    if (!f.weapon) { f.weapon = { kind: 'palla', ammo: 1 }; f.cool = 0.25; } else this.pickups.push(this.pickup('palla', 1, f.x, f.y - 60, true));
    if (by?.alive) { by.lastHit = f.slot; by.lastHitT = 0; this.kill(by, 'presa'); }
    const primo = this.fuori[f.team]?.shift(), back = this.fighters.find((g) => g.slot === primo); if (back && !back.alive) { this.resetFighter(back); back.invuln = 1.2; this.emit('spawn', { slot: back.slot, x: back.x, y: back.y }); this.emit('rientro', { slot: back.slot, x: back.x, y: back.y - back.BH }); }
  }

  // Il cancellino: si annuncia, poi attraversa tutta l'arena spingendo via chiunque e pulendo per terra.
  stepWiper() {
    if (this.lobby) return;
    if (this.wiper) this.sweep(this.wiper, this.arena.wiper);
    if (this.mop) { const on = this.mop.on; this.sweep(this.mop, this.mop.A); if (on && !this.mop.on) this.mop = null; }
  }
  sweep(w, A) {
    if (!w.on) { const was = w.t; w.t -= DT; if (was > 1.4 && w.t <= 1.4) { w.dir = this.rng() < 0.5 ? 1 : -1; this.emit('warn', { x: w.dir > 0 ? 0 : this.W }); } if (w.t <= 0) { w.on = true; w.x = w.dir > 0 ? -A.w : this.W + A.w; } return; }
    w.x += w.dir * A.speed * this.z * DT;
    const x0 = w.x - A.w / 2, x1 = w.x + A.w / 2, hit = (x, y) => x > x0 && x < x1 && y > A.y - A.h && y < A.y + 14;
    for (const f of this.fighters) {
      if (!f.alive || f.inkCool > 0 || f.invuln > 0 || f.x + f.HW < x0 || f.x - f.HW > x1 || f.y < A.y - A.h + 12 || f.y - f.BH > A.y) continue;
      f.inkCool = 0.6; this.hurt(f, null, 12, w.dir * 820, -460, { unblockable: true, x: f.x, y: f.y - 50 });
    }
    this.pickups = this.pickups.filter((p) => !hit(p.x, p.y - 10)); this.glue = this.glue.filter((g) => !hit(g.x, g.y)); this.mines = this.mines.filter((g) => !hit(g.x, g.y - 4)); this.shots = this.shots.filter((s) => !hit(s.x, s.y));
    if (w.x < -A.w * 1.5 || w.x > this.W + A.w * 1.5) { w.on = false; w.t = A.every; }
  }

  stepMines() {
    for (const m of [...this.mines]) {
      m.arm -= DT; m.x += m.rest.dx || 0; m.y = m.rest.y;
      if ((m.life -= DT) <= 0) { this.mines = this.mines.filter((q) => q !== m); continue; }
      if (m.arm > 0) continue;
      if (this.fighters.some((f) => f.alive && f.invuln <= 0 && f.slot !== m.owner && (f.team === null || f.team !== m.team) && Math.abs(f.x - m.x) < f.HW + 32 && f.y > m.y - 26 && f.y - f.BH < m.y)) { this.mines = this.mines.filter((q) => q !== m); this.emit('mina', { owner: m.owner, x: m.x, y: m.y }); this.explode(m.x, m.y - 8, m.owner); }
    }
  }

  // Re della cattedra: il tempo corre solo se lassù c'è una squadra sola (o una persona sola).
  stepKing() {
    const d = this.desk; if (!d) return;
    const on = this.fighters.filter((f) => f.alive && f.x > d.x - 8 && f.x < d.x + d.w + 8 && f.y <= d.y + 6 && f.y > d.y - 170), own = new Set(on.map((f) => f.team ?? 's' + f.slot));
    this.contested = own.size > 1; for (const f of this.fighters) f.deskIn = on.includes(f) ? f.deskIn + DT : 0;
    // Se sono in più squadre comanda chi è lassù da più tempo, ma i secondi vanno a metà.
    const top = on.length ? on.reduce((a, b) => (b.deskIn > a.deskIn ? b : a)) : null, was = this.king; this.king = top ? top.slot : null;
    if (this.king !== null && this.king !== was && was !== undefined && this.lastKing !== this.king) { this.lastKing = this.king; this.emit('king', { slot: this.king, x: top.x, y: top.y - top.BH }); }
    if (top) { const mates = on.filter((f) => f === top || (top.team !== null && f.team === top.team)); for (const f of mates) f.king += (DT / mates.length) * (this.contested ? 0.5 : 1) * (this.time > 110 ? 3 : this.time > 60 ? 2 : 1); }
  }

  // Ogni tanto la cattedra trasloca, portandosi dietro chi ci sta sopra.
  stepDesk() {
    const d = this.desk; if (!d) return;
    d.dx = 0; if (!d.spots || d.spots.length < 2) return;
    if (this.deskTo !== undefined) { const v = 180 * this.z * DT; d.dx = clamp(this.deskTo - d.x, -v, v); d.x += d.dx; if (Math.abs(this.deskTo - d.x) < 0.5) { this.deskTo = undefined; this.deskT = 15; } return; }
    const was = this.deskT; this.deskT -= DT;
    if (was > 1.4 && this.deskT <= 1.4) this.emit('trasloco', { x: d.x + d.w / 2, y: d.y });
    if (this.deskT <= 0) { const o = d.spots.filter((x) => Math.abs(x - d.x) > 20); this.deskTo = o[Math.floor(this.rng() * o.length)]; }
  }

  // --- imprevisti a metà round
  stepEvents() {
    this.darkT = Math.max(0, this.darkT - DT); this.wetT = Math.max(0, this.wetT - DT);
    if (this.time < this.evAt) return;
    this.evAt = this.time + 20 + this.rng() * 8;
    const k = ['luce', 'incendio', 'merenda', 'verifica', ...(this.arena.wiper ? [] : ['bidello'])].filter((x) => x !== this.lastEv && !(x === 'luce' && this.mut.has('buio')) && !(x === 'incendio' && this.mut.has('bagnato')));
    this.surprise(k[Math.floor(this.rng() * k.length)]);
  }
  surprise(k) {
    this.lastEv = k; this.emit('evento', { k, x: this.W / 2, y: this.H * 0.3 });
    if (k === 'luce') this.darkT = 6;
    if (k === 'incendio') this.wetT = 8;
    if (k === 'merenda') for (let i = 0; i < 4; i++) { const x = this.spot(); if (x !== null) this.pickups.push(this.pickup('merenda', 1, x, -30 - i * 60)); }
    if (k === 'verifica') for (let i = 0; i < 6; i++) this.rain.push({ id: this.uid++, x: this.W * (0.08 + 0.84 * ((i + this.rng()) / 6)), y: -60, warn: 1 + i * 0.18, stuck: 0 });
    if (k === 'bidello') this.callMop();
  }
  callMop() {
    { const [sx, sy] = this.arena.spawns[0], s = this.arena.solids.filter((q) => sx > q.x && sx < q.x + q.w && q.y >= sy - 10).sort((a, b) => a.y - b.y)[0]; this.mop = { bidello: true, t: 1.41, on: false, x: 0, dir: 1, A: { y: s ? s.y : sy + 10, h: 120, w: 76, every: 1e9, speed: 560 } }; }
  }

  // --- ruba lo zaino
  stepBags() {
    if (!this.bags) return;
    for (const b of this.bags) {
      const home = () => Object.assign(b, { x: b.hx, y: b.hy, by: null, t: 0, rest: null }), c = b.by !== null ? this.fighters.find((f) => f.slot === b.by) : null;
      if (b.by !== null) {
        if (!c || !c.alive) { b.by = null; b.t = 7; b.x = c ? clamp(c.x, 40, this.W - 40) : b.hx; b.y = c ? c.y : b.hy; if (!c || c.y > this.H - 20 || (this.inkY !== null && c.y > this.inkY - 10)) { home(); this.emit('tornato', { team: b.team, x: b.x, y: b.y }); } continue; }
        b.x = c.x; b.y = c.y; const own = this.bags[c.team];
        if (Math.abs(c.x - own.hx) < 52 && Math.abs(c.y - own.hy) < 70) { this.score[c.team]++; home(); this.emit('segna', { slot: c.slot, team: c.team, x: c.x, y: c.y - c.BH }); }
        continue;
      }
      const away = b.t > 0;
      if (away) {
        const s = [...this.arena.solids, ...this.plats].filter((q) => b.x > q.x && b.x < q.x + q.w && q.y >= b.y - 6).sort((p, q) => p.y - q.y)[0]; b.y = s ? Math.min(s.y, b.y + 520 * DT) : b.y + 520 * DT;
        if ((b.t -= DT) <= 0 || b.y > this.H) { home(); this.emit('tornato', { team: b.team, x: b.x, y: b.y }); continue; }
      }
      for (const f of this.fighters) {
        if (!f.alive || f.stun > 0 || f.team === null || Math.abs(f.x - b.x) > 36 || Math.abs(f.y - b.y) > 60) continue;
        if (f.team !== b.team) { b.by = f.slot; b.t = 0; this.emit('preso', { slot: f.slot, team: b.team, x: f.x, y: f.y - f.BH }); break; }
        if (away) { home(); this.emit('tornato', { slot: f.slot, team: b.team, x: f.x, y: f.y - f.BH }); break; }
      }
    }
  }
  carries(f) { return !!this.bags?.some((b) => b.by === f.slot); }

  // Fantasma: vola dove vuole e con Colpisci fa BUU. Dà fastidio, ma non toglie vita.
  stepGhost(f) {
    f.gt += DT; f.boo = Math.max(0, f.boo - DT);
    if (f.gt < 0.9) return;
    if (!f.ghost) { f.ghost = true; f.x = clamp(f.x, 80, this.W - 80); f.y = clamp(f.y, 240, this.H - 120); f.px = f.x; f.py = f.y; f.vx = f.vy = 0; }
    const k = Math.min(1, DT * 5); f.vx += (f.input.x * 340 - f.vx) * k; f.vy += (f.input.y * 340 - f.vy) * k; if (Math.abs(f.vx) > 30) f.facing = Math.sign(f.vx);
    f.x = clamp(f.x + f.vx * DT, 40, this.W - 40); f.y = clamp(f.y + f.vy * DT, 200, this.H - 30);
    if (!(f.input.pressed & BTN.ATK) || f.boo > 0) return;
    f.boo = 4; this.emit('buu', { slot: f.slot, x: f.x, y: f.y - 60 });
    for (const o of this.fighters) if (this.foes(f, o) && o.alive && !o.boss && o.invuln <= 0 && Math.hypot(o.x - f.x, o.y - f.y) < 135) { o.vx += Math.sign(o.x - f.x || 1) * 240; o.vy = Math.min(o.vy, -170); o.onGround = false; o.plat = null; o.atk = null; o.charge = 0; o.stun = Math.max(o.stun, 0.16); }
  }

  // Provetta che si rompe: schizzo e pozza d'acido per terra.
  splash(x, y, owner, dmg, w = 190) {
    this.emit('acido', { x, y });
    const o = this.fighters.find((f) => f.slot === owner);
    for (const f of this.fighters) if (f.alive && f !== o && this.foes(o || f, f) && Math.hypot(f.x - x, f.y - 40 - y) < 95) this.hurt(f, owner, dmg, Math.sign(f.x - x || 1) * 320, -300, { from: x, x: f.x, y: f.y - 40 });
    const s = [...this.arena.solids, ...this.plats].filter((q) => x > q.x && x < q.x + q.w && q.y >= y - 24 && q.y < y + 130).sort((a, b) => a.y - b.y)[0];
    if (s) this.glue.push({ id: this.uid++, x, y: s.y, w, rest: s, life: 5, owner, team: o?.team ?? null, acid: true });
  }

  // Botta per terra: colpisce chi ha i piedi sullo stesso pavimento. Si evita saltando.
  slam(f, R, dmg) {
    this.emit('slam', { x: f.x, y: f.y, r: R }); this.stop(4);
    for (const o of this.fighters) {
      if (!this.foes(f, o) || !o.alive || !o.onGround || Math.abs(o.y - f.y) > 24 || Math.abs(o.x - f.x) > R) continue;
      const k = 1 - (Math.abs(o.x - f.x) / R) * 0.5; this.hurt(o, f.slot, Math.round(dmg * k), Math.sign(o.x - f.x || 1) * 420 * k, -720 * k, { unblockable: true, x: o.x, y: o.y });
    }
  }

  stepGlue() {
    this.glue = this.glue.filter((g) => {
      g.life -= DT; g.x += g.rest.dx || 0; g.y = g.rest.y;
      for (const f of this.fighters) {
        if (!f.alive || !f.onGround || Math.abs(f.y - g.y) > 4 || Math.abs(f.x - g.x) > g.w / 2 + 6) continue;
        if (f.slot === g.owner || (f.team !== null && f.team === g.team)) continue;
        if (!g.acid && f.glued <= 0) this.emit('glued', { slot: f.slot, x: f.x, y: f.y });
        if (g.acid) { if (f.inkCool <= 0 && f.invuln <= 0) { f.inkCool = 0.55; this.hurt(f, g.owner, 7, 0, -240, { unblockable: true, x: f.x, y: f.y }); } continue; }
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
          if (x < f.x - f.HW - 5 || x > f.x + f.HW + 5 || y < f.y - f.BH - 5 || y > f.y + 5) continue;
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
      const x = clamp(t && this.rng() < 0.7 ? t.x + (this.rng() - 0.5) * 160 : 80 + this.rng() * (this.W - 160), 60, this.W - 60);
      this.rain.push({ id: this.uid++, x, y: -60, warn: 0.95, stuck: 0 });
      this.emit('warn', { x });
    }
    this.rain = this.rain.filter((q) => {
      if (q.warn > 0) { q.warn -= DT; if (q.follow !== undefined && q.warn > 0.45) { const t = this.fighters.find((f) => f.slot === q.follow && f.alive); if (t) q.x += clamp(t.x - q.x, -360 * DT, 360 * DT); } return true; }
      if (q.stuck > 0) return (q.stuck -= DT) > 0;
      if (q.kind === 'fulmine') { this.emit('zap', { x: q.x }); const by = q.owner !== undefined ? this.fighters.find((g) => g.slot === q.owner) : null; for (const f of this.fighters) if (f.alive && (by ? this.foes(by, f) : !f.boss && !f.foe) && Math.abs(f.x - q.x) < f.HW + q.w) this.hurt(f, by ? by.slot : null, q.dmg, (f.x < q.x ? -1 : 1) * 300, -340, { unblockable: true, x: f.x, y: f.y - 50 }); return false; }
      const oy = q.y; q.y += 980 * DT;
      for (const f of this.fighters) {
        if (!f.alive || f.invuln > 0 || f.boss || Math.abs(f.x - q.x) > f.HW + (q.w || 9) || q.y < f.y - f.BH || oy - 50 > f.y) continue;
        if (q.w && f.foe) continue;
        this.hurt(f, null, q.dmg || 20, (f.x < q.x ? -1 : 1) * 320, -240, { unblockable: true, x: q.x, y: f.y - f.BH + 10 });
        if (!q.w) return false;
      }
      const s = [...this.arena.solids, ...(q.w ? [] : this.plats)].find((r) => q.x > r.x && q.x < r.x + r.w && oy <= r.y && q.y >= r.y);
      if (s) { q.y = s.y + 6; q.stuck = 0.8; this.emit('spark', { x: q.x, y: s.y }); return true; }
      return q.y < this.H + 150;
    });
  }

  stepFighter(f) {
    f.px = f.x; f.py = f.y;
    if (!f.alive) {
      if ((this.lobby || f.back) && (f.respawn -= DT) <= 0) { this.resetFighter(f); this.emit('spawn', { slot: f.slot, x: f.x, y: f.y }); return; }
      if (this.ghosts && !f.back && !f.boss && !f.foe && !this.lobby) this.stepGhost(f);
      f.input.pressed = 0;
      return;
    }
    const inp = f.input, pressed = inp.pressed;
    inp.pressed = 0;
    for (const k of ['coyote', 'jumpBuf', 'dropT', 'comboT', 'cool', 'broken', 'stun', 'invuln', 'inkCool', 'atkBuf', 'flash', 'dash', 'dashCd', 'mcd', 'lcd', 'coffee', 'magnet', 'glued']) f[k] = Math.max(0, f[k] - DT);
    f.lastHitT += DT; if (f.stun <= 0) f.colpi = Math.max(0, f.colpi - 0.7 * DT);
    if (f.fury >= 100 && !(f.furyT > 0)) f.furyT = FURY_T;
    if (f.fury >= 100 && !this.lobby && (f.furyT -= DT) <= 0) { f.fury = 0; f.furyT = 0; this.emit('furyout', { slot: f.slot, x: f.x, y: f.y - f.BH }); }
    f.freddo = Math.max(0, f.freddo - 0.35 * DT); const E = f.eroe ? EROI[f.eroe] : null;
    if (E) { if (E.cura) f.hp = Math.min(f.hpMax, f.hp + E.cura * DT); if ((f.eroeT -= DT) <= 0) this.torna(f); }
    if (f.male > 0) { f.hp = Math.max(Math.min(f.hp, 4), f.hp - 5 * DT); if ((f.male -= DT) <= 0) { f.male = 0; this.emit('malefine', { slot: f.slot, x: f.x, y: f.y - f.BH }); } } // gemma maledetta: fortissimo, ma si spegne piano
    if (this.mut.has('caffe')) f.coffee = Math.max(f.coffee, 0.5);
    if (f.emo && ((f.emoT += DT) > EMOTE_T || Math.abs(inp.x) > 0.3 || pressed || inp.held || f.stun > 0)) f.emo = null;
    const free = f.stun <= 0 && f.broken <= 0 && !f.sp;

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
    if (f.ride?.dx) f.x += f.ride.dx;
    for (const v of this.arena.fans || []) {
      if (f.boss || !fanOn(v, this.time) || f.x < v.x || f.x > v.x + v.w || f.y < v.y || f.y - f.BH > v.y + v.h) continue;
      if (v.up) { f.vy = Math.max(-620, f.vy - 4200 * DT); if (f.vy < 0) { f.onGround = false; f.plat = null; } } else if (!this.bodyHits(f, f.x + v.dir * 190 * DT, f.y)) f.x += v.dir * 190 * DT;
    }
    const maxRun = RUN * (f.blocking ? 0.32 : 1) * (f.charge > 0.1 ? 0.6 : 1) * (f.coffee > 0 ? 1.4 : 1) * (f.malato ? 1.1 : 1) * (E?.corsa || 1) * (f.male > 0 ? 1.25 : 1) * (this.tesoro && this.porta(f) ? 0.72 : 1) * (f.glued > 0 ? 0.25 : 1) * (this.bags && this.carries(f) ? 0.86 : 1);
    const want = free ? (Math.abs(inp.x) > 0.18 ? inp.x : 0) * maxRun : 0;
    const acc = (f.onGround ? ACC * (this.mut.has('bagnato') || this.wetT > 0 ? 0.13 : 1) : AIR_ACC) * (free ? 1 : f.onGround ? 0.35 : 0.06);
    if (want !== 0 || f.onGround) {
      const over = Math.abs(f.vx) > maxRun && Math.sign(want) === Math.sign(f.vx);
      const a = (over ? acc * 0.3 : acc) * DT;
      f.vx += clamp(want - f.vx, -a, a);
    } else f.vx *= free ? 0.975 : 0.995;
    if (f.onGround && Math.abs(f.vx) > 20) f.runPhase += (Math.abs(f.vx) * DT) / 26;

    // --- schivata: scatto breve in cui non ti colpisce niente
    if (f.wantDash && free && f.dashCd <= 0 && f.glued <= 0) {
      f.perfetta=false; f.dash = DASH_T; f.dashDir = f.wantDash; f.dashCd = (f.coffee > 0 ? 0.4 : 0.75) * (f.tal === 'anguilla' ? 0.4 : 1); f.invuln = Math.max(f.invuln, DASH_T + (f.tal === 'anguilla' ? 0.16 : 0.03));
      f.atk = null; f.charge = 0; f.blocking = false; f.plat = null;
      this.emit('dash', { slot: f.slot, x: f.x, y: f.y, dir: f.dashDir });
    }
    f.wantDash = 0;
    if (f.dash > 0) f.vx = f.dashDir * DASH_V;
    else if (f.dashDir) { f.vx = f.dashDir * RUN; f.dashDir = 0; }
    if (pressed & BTN.MOVE && free && !f.blocking && f.glued <= 0) this.special(f);
    if (f.sp) this.stepSpecial(f);

    // --- salto (normale, doppio, dal muro), con un po' di tolleranza
    if (pressed & BTN.JUMP) f.jumpBuf = 0.12 + f.lag;
    if (free && f.jumpBuf > 0) {
      if (f.onGround || f.coyote > 0) this.jump(f, JUMP_V);
      else if (f.wall) { f.vx = -f.wall * 520; f.facing = -f.wall; this.jump(f, JUMP_V * 0.94); }
      else if (f.jumps > 0) { f.jumps--; this.jump(f, JUMP2_V, true); }
    }
    let g = GRAV * this.G;
    if (f.vy < 0 && !(inp.held & BTN.JUMP) && free) g *= 1.7;
    if (free && inp.y > 0.6 && !f.onGround) g *= 1.35;
    f.vy = Math.min(FALL_MAX, f.vy + g * DT);
    if (E?.volo && free && inp.held & BTN.JUMP && !f.onGround && f.y > 230) f.vy = Math.max(-400, f.vy - 5400 * DT); // vola finché tieni premuto Salta
    if (f.dash > 0) f.vy = Math.min(f.vy, 0);
    if (f.wall && f.vy > 170 && free) f.vy = 170;
    if (f.onGround && f.plat && inp.y > 0.75 && Math.abs(inp.x) < 0.55 && free) { f.dropT = 0.18; f.onGround = false; f.plat = null; }

    // --- azioni
    if (pressed & BTN.ATK) f.atkBuf = 0.14;
    if (pressed && this.tesoro && this.porta(f)) { if (pressed & BTN.THROW) this.molla(f); f.atkBuf = 0; }
    else if (free && !f.blocking && !f.sp) {
      const gun = f.weapon && WEAPONS[f.weapon.kind].gun;
      if ((f.atkBuf > 0 || (gun?.auto && inp.held & BTN.ATK)) && !f.atk && f.cool <= 0 && f.dash <= 0) { f.atkBuf = 0; this.attack(f); }
      if (pressed & BTN.THROW) this.throwOrSwap(f);
    }
    // Colpo caricato: tieni premuto Colpisci, poi lascia. Vale a mani nude, con spada e mazza.
    const canCharge = free && !(this.tesoro && this.porta(f)) && !f.sp && !this.palla?.on && !f.blocking && !f.atk && f.dash <= 0 && (!f.weapon || WEAPONS[f.weapon.kind].melee);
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
    if (this.gemma) { const dx = this.gemma.x - f.x, dy = this.gemma.y - f.y + 58 * f.K, d = Math.hypot(dx, dy) || 1; if ((dx * ax + dy * ay) / d > (d < 130 ? 0.5 : 0.93)) { bx = dx / d; by = dy / d; } }
    for (const o of this.fighters) {
      if (!this.foes(f, o) || !o.alive) continue;
      const dx = o.x - f.x, dy = (o.y - 50 * o.K) - (f.y - 58 * f.K), d = Math.hypot(dx, dy) || 1;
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
    if (this.palla?.on && !f.weapon) return; // si gioca solo con la palla
    const w = f.weapon && WEAPONS[f.weapon.kind];
    if (w?.gun) return this.shoot(f, w.gun);
    let m;
    if (w) m = { pose: 'fendente', ...w.melee, ...(heavy && { dmg: Math.round(w.melee.dmg * 1.5), kb: w.melee.kb * 1.4, heavy }) };
    else if (heavy) m = HEAVY;
    else if (!f.onGround) m = AIR_KICK;
    else { if (f.comboT <= 0) f.step = 0; m = COMBO[f.step]; f.step = (f.step + 1) % COMBO.length; }
    const forza = !w && f.eroe && EROI[f.eroe].pugni; if (forza) m = { ...m, dmg: Math.round(m.dmg * forza), kb: m.kb * 1.35, reach: m.reach * 1.1 };
    f.atk = { m, t: 0, hit: new Set(), weapon: f.weapon?.kind || null };
    if (f.onGround && !w) f.vx += f.facing * 160;
    if (m.lunge) f.vx += f.facing * m.lunge;
    this.emit('swing', { slot: f.slot, x: f.x, y: f.y - 55, weapon: f.weapon?.kind || null, heavy });
  }

  stepAttack(f) {
    const a = f.atk, m = a.m, t0 = a.t;
    a.t += DT * (f.coffee > 0 ? 1.35 : 1) * ((f.eroe && EROI[f.eroe].svelto) || 1);
    if (m.slam && t0 < m.start && a.t >= m.start && f.onGround) this.slam(f, 180, m.slam);
    if (a.t >= m.start && a.t < m.start + m.active) {
      const K = f.K, hx = f.x + (m.sp ? m.at[0] * f.facing : f.aimX * m.reach) * K, hy = f.y + (m.sp ? m.at[1] : f.aimY * m.reach - 52) * K;
      const G = this.gemma; if (G && !a.hit.has('gemma') && Math.hypot(hx - G.x, hy - G.y) < m.r * K + G.r + 6) { a.hit.add('gemma'); this.colpisciGemma(m.dmg, f.slot, hx, hy); if (f.weapon && a.weapon === f.weapon.kind) f.weapon.ammo--; }
      for (const r of this.ripari) if (!a.hit.has(r) && Math.hypot(clamp(hx, r.x, r.x + r.w) - hx, clamp(hy, r.y, r.y + r.h) - hy) < m.r * K * 0.7) { a.hit.add(r); this.colpisciRiparo(r, m.dmg, hx, hy); }
      for (const o of this.fighters) {
        if (!this.foes(f, o) || !o.alive || a.hit.has(o.slot)) continue;
        const cx = clamp(hx, o.x - o.HW, o.x + o.HW), cy = clamp(hy, o.y - o.BH, o.y);
        if (Math.hypot(hx - cx, hy - cy) > m.r * K) continue;
        a.hit.add(o.slot);
        // Barra piena e mani nude: colpo della Furia.
        const fury = !a.weapon && !m.sp && !f.eroe && f.fury >= 100, dmg = fury ? (o.boss ? 150 : FURY_DMG) : m.dmg, kb = fury ? 1500 : m.kb;
        const res = this.hurt(o, f.slot, dmg, m.sp ? m.via[0] * (m.spin ? Math.sign(o.x - f.x || f.facing) : f.facing) : f.aimX * kb, m.sp ? m.via[1] : f.aimY * kb * 0.7 - kb * 0.35, { from: f.x, x: cx, y: cy, melee: true, bare: !a.weapon, heavy: m.heavy, fury });
        if (fury && res) { f.fury = 0; f.furyT = 0; this.emit('fury', { slot: f.slot, on: o.slot, res, x: cx, y: cy }); }
        if (res === 'parata') { if (f.boss) f.broken = 1.3; else { f.stun = 0.5; f.vx = -f.facing * 380; f.vy = -220; } f.atk = null; f.sp = null; return; }
        if (f.weapon && a.weapon === f.weapon.kind) f.weapon.ammo--;
      }
    }
    if (a.t >= m.start + m.active + m.rec) {
      f.atk = null; f.comboT = 0.35;
      if (f.weapon && f.weapon.ammo <= 0) { this.emit('break', { slot: f.slot, x: f.x, y: f.y - 50 }); f.weapon = null; }
    }
  }

  muzzle(f, d = 46) { return [f.x + f.aimX * d * f.K, f.y - 56 * f.K + f.aimY * d * f.K]; }

  shoot(f, g) {
    if (g.kind === 'mina') { // si posa per terra
      const rest = f.plat || (f.onGround && this.arena.solids.find((s) => f.x > s.x && f.x < s.x + s.w && Math.abs(f.y - s.y) < 2)); if (!rest) return;
      this.mines.push({ id: this.uid++, x: f.x, y: rest.y, rest, owner: f.slot, team: f.team, arm: 0.3, life: 20 });
    }
    f.cool = g.rate;
    if (g.kind === 'sega') for (const o of this.fighters) {
      if (!this.foes(f, o) || !o.alive) continue;
      const hx = f.x + f.aimX * 62 * f.K, hy = f.y - 54 * f.K + f.aimY * 62 * f.K, cx = clamp(hx, o.x - o.HW, o.x + o.HW), cy = clamp(hy, o.y - o.BH, o.y);
      if (Math.hypot(hx - cx, hy - cy) < 34 * f.K) this.hurt(o, f.slot, g.dmg, f.aimX * g.kb, -40, { from: f.x, x: cx, y: cy });
    }
    if (g.kind === 'sega' && this.gemma && Math.hypot(f.x + f.aimX * 62 - this.gemma.x, f.y - 54 + f.aimY * 62 - this.gemma.y) < 40 + this.gemma.r) { this.colpisciGemma(g.dmg, f.slot, this.gemma.x, this.gemma.y); if (f.eroe) return; } // appena trasformato ha un'altra arma
    if (g.kind === 'sega') for (const r of this.ripari) { const hx = f.x + f.aimX * 62 * f.K, hy = f.y - 54 * f.K + f.aimY * 62 * f.K; if (Math.hypot(clamp(hx, r.x, r.x + r.w) - hx, clamp(hy, r.y, r.y + r.h) - hy) < 26) this.colpisciRiparo(r, g.dmg, hx, hy); }
    const oltre = this.sporge(f), [mx, my] = this.muzzle(f, ['bomba', 'colla'].includes(g.kind) ? 24 : 46), base = Math.atan2(f.aimY, f.aimX);
    for (let i = 0; i < g.n; i++) {
      const a = base + (this.rng() - 0.5) * 2 * g.spread, sp = g.speed * (g.n > 1 ? 0.85 + this.rng() * 0.3 : 1);
      const s = { id: this.uid++, kind: g.kind || 'colpo', x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, owner: f.slot, dmg: g.dmg, kb: g.kb, r: 4, life: g.life || 1.6, grav: 0, oltre };
      if (g.kind === 'bomba') Object.assign(s, { grav: 1700, vx: s.vx + f.vx * 0.4, vy: s.vy - 330, r: 11, life: 1.5 });
      if (g.kind === 'gomma') Object.assign(s, { grav: 500, r: 13, life: 2.2 });
      if (g.kind === 'colla') Object.assign(s, { grav: 1500, vy: s.vy - 220, r: 12, life: 2.5 });
      if (g.kind === 'dardo') Object.assign(s, { grav: 260, r: 6 });
      if (g.kind === 'laser') Object.assign(s, { bounce: 3, r: 5 });
      if (g.kind === 'fiamma') Object.assign(s, { r: 13, vx: s.vx + f.vx * 0.5, life: g.life * (0.8 + this.rng() * 0.4) });
      if (g.kind === 'boomerang') Object.assign(s, { r: 15, life: 2.6, age: 0, hit: [], from: f.weapon });
      if (g.kind === 'palla') Object.assign(s, { grav: 230, r: 20, life: 4 });
      if (g.kind === 'razzo') Object.assign(s, { r: 9, life: 2.6 });
      if (g.kind === 'oggetto') Object.assign(s, { grav: 900, vy: s.vy - 170, r: 18, di: f.weapon.kind });
      if (g.kind === 'pallone') Object.assign(s, { grav: 1100, vy: s.vy - 170, r: 20, hit: [], basket: true });
      if (g.kind === 'granata') Object.assign(s, { grav: 1150, vy: s.vy - 190, r: 9, life: 2.4 });
      if (g.kind === 'missile') Object.assign(s, { r: 10, v: 660 });
      if (['scossa', 'stella', 'gelo', 'nero', 'carta', 'solare'].includes(g.kind)) s.r = 9;
      this.shots.push(s);
    }
    f.vx -= f.aimX * g.recoil;
    if (!f.onGround) f.vy -= f.aimY * g.recoil * 0.9;
    this.emit('shoot', { slot: f.slot, x: mx, y: my, ax: f.aimX, ay: f.aimY, weapon: f.weapon.kind });
    if (--f.weapon.ammo <= 0) { this.emit('empty', { slot: f.slot, x: f.x, y: f.y - 60 }); f.weapon = null; }
  }

  throwOrSwap(f) {
    if (f.malato) return; if (f.eroe) { potere(this, f, 'l'); return; }
    const near = this.pickups.find((p) => !ITEMS[p.kind] && !(f.weapon && WEAPONS[p.kind].oggetto) && Math.abs(p.x - f.x) < 48 && Math.abs(p.y - f.y + 30) < 70);
    if (!f.weapon) { if (near) this.take(f, near); return; }
    if (WEAPONS[f.weapon.kind].oggetto) { if (f.cool <= 0) { f.vx *= 0.6; this.shoot(f, WEAPONS[f.weapon.kind].gun); } return; }
    if (near && !WEAPONS[near.kind].oggetto) {
      const old = f.weapon;
      this.take(f, near);
      this.pickups.push(this.pickup(old.kind, old.ammo, f.x, f.y - 20, true));
      return;
    }
    if (f.weapon.kind === 'palla') { if (f.cool <= 0) this.shoot(f, WEAPONS.palla.gun); return; }
    const [x, y] = this.muzzle(f, 34);
    this.shots.push({ id: this.uid++, kind: 'lancio', weapon: f.weapon, x, y, vx: f.aimX * 1050 + f.vx * 0.3, vy: f.aimY * 1050 - 130, owner: f.slot, dmg: 18, kb: 520, r: 15, life: 3, grav: 1000 });
    f.weapon = null; f.atk = null; f.cool = 0.2;
    this.emit('throw', { slot: f.slot, x, y });
  }

  pickup(kind, ammo, x, y, used = false) { return { id: this.uid++, kind, ammo, used, x, y, vy: 0, rest: null, still: false, life: 22 }; }

  take(f, p) {
    if (ITEMS[p.kind]) {
      if (p.kind === 'merenda') f.hp = Math.min(f.hpMax, f.hp + ITEMS.merenda.heal);
      if (p.kind === 'caffe') f.coffee = ITEMS.caffe.time;
      if (p.kind === 'calamita') { // strappa le armi di mano agli avversari
        f.magnet = ITEMS.calamita.time;
        for (const o of this.fighters) if (o.alive && o.weapon && !o.eroe && !o.boss && this.foes(f, o) && Math.hypot(o.x - f.x, o.y - f.y) < 700) { this.pickups.push(this.pickup(o.weapon.kind, o.weapon.ammo, o.x, o.y - 60, true)); o.weapon = null; o.atk = null; o.cool = 0.6; }
      }
      this.pickups = this.pickups.filter((q) => q !== p);
      this.emit('item', { slot: f.slot, x: f.x, y: f.y - 50, item: p.kind });
      return;
    }
    f.weapon = { kind: p.kind, ammo: f.tal === 'mani' && !p.used && p.kind !== 'palla' ? Math.ceil(p.ammo * 1.7) : p.ammo };
    f.atk = null; f.cool = 0.15;
    this.pickups = this.pickups.filter((q) => q !== p);
    this.emit('pickup', { slot: f.slot, x: f.x, y: f.y - 50, weapon: p.kind });
  }

  // Ritorna 'parata' | 'bloccato' | 'colpito' | null
  /** Scarica elettrica: dal primo colpito salta ai più vicini. */
  catena(o, slot, n = 2) { const by = this.fighters.find((g) => g.slot === slot), l = this.fighters.filter((q) => q !== o && q.alive && q.invuln <= 0 && (!by || this.foes(by, q))).map((q) => [q, Math.hypot(q.x - o.x, q.y - o.y)]).filter((q) => q[1] < 290).sort((a, b) => a[1] - b[1]).slice(0, n); for (const [q] of l) { this.emit('fulminello', { x: o.x, y: o.y - 50, x1: q.x, y1: q.y - 50 }); this.hurt(q, slot, 8, 0, -60, { unblockable: true, x: q.x, y: q.y - 50 }); if (q.alive && !q.boss) q.stun = Math.max(q.stun, 0.28); } }

  hurt(o, bySlot, dmg, kx, ky, { from = o.x, x = o.x, y = o.y - 50, melee = false, unblockable = false, bare = false, heavy = false, fury = false } = {}) {
    if (!o.alive) return null;
    if (o.invuln > 0) {
      if (o.dash > DASH_T - 0.075 && o.dashCd > 0 && bySlot != null && bySlot !== o.slot && melee && !o.perfetta) {
        o.perfetta = true; o.dashCd *= 0.35; o.cool = 0;
        this.emit('perfetta', {slot:o.slot,x:o.x,y:o.y-o.BH});
      }
      return null;
    }
    const by = bySlot !== null && bySlot !== o.slot ? this.fighters.find((f) => f.slot === bySlot) : null;
    if (by && !this.foes(by, o)) return null; // niente fuoco amico
    if (by?.eroe && !by.capo && !by.boss) dmg = Math.round(dmg * 8) / 10; // i superpoteri contano più della forza
    if (by?.male > 0) { dmg = Math.round(dmg * 16) / 10; kx *= 1.25; } if (o.capo) { kx *= 0.55; ky *= 0.7; }
    if (o.boss) { kx *= 0.1; ky = 0; } if (o.eroe && EROI[o.eroe].saldo) { kx *= EROI[o.eroe].saldo; ky *= EROI[o.eroe].saldo; }
    const front = Math.sign(from - o.x) === o.facing || Math.abs(from - o.x) < 8;
    if (o.blocking && front && !unblockable) {
      if (o.blockT < 0.14 + o.lag || (o.eroe && EROI[o.eroe].arma === 'padella' && !melee)) { if (by && melee && !by.boss && o.blockT < 0.08) by.stun = Math.max(by.stun,0.18);
        o.guard = Math.min(100, o.guard + 15); this.stop(5); this.emit('parry', { slot: o.slot, x, y }); return 'parata'; }
      o.guard -= fury ? 999 : dmg * (heavy ? 3.4 : 1.7);
      o.vx += kx * 0.3;
      if (o.guard <= 0) { o.guard = 40; o.broken = 0.9; o.blocking = false; this.emit('guardbreak', { slot: o.slot, x: o.x, y: o.y - 90 }); }
      else this.emit('block', { slot: o.slot, x, y });
      return 'bloccato';
    }
    const dealt = this.mut.has('colposolo') && !o.boss && dmg > 0 ? o.hp : Math.min(o.hp, dmg);
    o.hp -= dealt;
    if (by && !fury && by.fury < 100 && !by.eroe) {
      by.fury = Math.min(100, by.fury + ((dealt * 100) / FURY_NEED) * (by.tal === 'testa' ? 1.6 : 1));
      if (by.fury > 99.5) { by.fury = 100; by.furyT = FURY_T; this.emit('furyfull', { slot: by.slot, x: by.x, y: by.y - 60 }); }
    }
    if (melee && this.mut.has('molla')) { kx *= 1.7; ky *= 1.5; }
    const k = 1 + (1 - o.hp / o.hpMax) * 0.8;
    o.vx = o.vx * 0.3 + kx * k;
    o.vy = Math.min(o.vy, 0) * 0.3 + ky * k;
    if (ky < -60) { o.onGround = false; o.plat = null; }
    const force = Math.hypot(kx, ky) * k;
    if (o.boss) { if (fury) { o.broken = 1.2; o.atk = null; } } else { // chi ne prende tante di fila si riprende sempre prima, e alla fine ha un attimo di respiro
      const st = (0.08 + Math.min(0.4, force / 2800)) * (o.capo ? 0.5 : 1) * Math.max(0.35, 1 - o.colpi * 0.5); o.colpi += Math.max(0, st - o.stun); o.stun = Math.max(o.stun, st); if (o.colpi > 1.1) { o.colpi = 0.3; o.invuln = Math.max(o.invuln, 0.55); }
    }
    if (o.stun > 0.14) { o.atk = null; o.sp = null; }
    o.flash = o.boss ? 0.075 : 0.12; o.charge = 0; o.dash = 0; o.dashDir = 0;
    if (bySlot !== null && bySlot !== o.slot) { o.lastHit = bySlot; o.lastHitT = 0; }
    if (melee || dmg > 15) this.stop(fury ? 15 : Math.ceil((dmg >= 18 ? 5 : dmg > 10 ? 3 : 2) * (this.fighters.length > 5 ? 0.5 : 1)), fury);
    this.emit('hit', { residuo:o.hp, slot: o.slot, by: bySlot, x, y, dmg, dealt, kx, ky, bare, fury });
    if (o.hp <= 0) this.kill(o, 'colpo');
    return 'colpito';
  }

  kill(o, cause) {
    if (!o.alive) return;
    o.alive = false; o.hp = 0; o.atk = null; o.blocking = false; o.respawn = this.lobby ? 1.4 : this.backIn * (this.bags && this.time > 120 ? 2.2 : 1); // zaino: alla lunga si torna più tardi, così qualcuno passa
    o.tele = null; o.sp = null; if (this.palla && o.team !== null) this.fuori[o.team].push(o.slot);
    if (this.backIn && o.foe) o.back = this.foeBack; else if (this.backIn && !o.boss) { o.back = this.lives === null || this.lives > 0; if (o.back && this.lives !== null) this.lives--; } o.charge = 0; o.coffee = o.magnet = 0;
    const by = o.lastHit !== null && o.lastHitT < 4 ? o.lastHit : null;
    if (o.eroe && !o.capo && by !== null && !this.lobby) { const k = this.fighters.find((g) => g.slot === by); if (k?.alive && k !== o && !k.eroe && !k.boss && !k.foe && !k.malato && k.fury < 100) { k.fury = 100; k.furyT = FURY_T; this.emit('cacciatore', { slot: by, on: o.slot }); this.emit('furyfull', { slot: by, x: k.x, y: k.y - 60 }); } } // stendere un supereroe riempie la Furia
    if (o.weapon && !o.eroe && cause !== 'vuoto') this.pickups.push(this.pickup(o.weapon.kind, o.weapon.ammo, o.x, o.y - 40, true));
    o.weapon = null;
    this.emit('ko', { slot: o.slot, by, cause, x: o.x, y: o.y, vx: o.vx, vy: o.vy });
    if (this.contagio && o.team === 0) { this.ammala(o); this.emit('contagio', { slot: o.slot, by, x: o.x, y: o.y - o.BH }); }
  }

  ammala(o) { o.team = 1; o.malato = true; o.hpMax = 60; o.hp = Math.min(o.hp, 60); o.weapon = null; }

  explode(x, y, owner, R = 150, dmg = 58) {
    if (this.gemma && Math.hypot(this.gemma.x - x, this.gemma.y - y) < R + this.gemma.r) this.colpisciGemma(Math.round(dmg * 0.8), owner, this.gemma.x, this.gemma.y);
    for (const r of this.ripari) if (Math.hypot(clamp(x, r.x, r.x + r.w) - x, clamp(y, r.y, r.y + r.h) - y) < R) this.colpisciRiparo(r, dmg, x, y);
    this.emit('explode', { x, y, r: R });
    this.stop(4);
    for (const o of this.fighters) {
      if (!o.alive) continue;
      const dx = o.x - x, dy = o.y - 45 * o.K - y, d = Math.max(0, Math.hypot(dx, dy) - (o.HW - 17));
      if (d > R + 20) continue;
      const f = 1 - (d / (R + 20)) * 0.6, own = o.slot === owner ? 0.6 : 1;
      this.hurt(o, owner, Math.round(dmg * f * own), (dx / (d || 1)) * 950 * f, (dy / (d || 1)) * 700 * f - 420 * f, { from: x, x: o.x, y: o.y - 45 });
    }
  }

  solidAt(x, y) { return this.arena.solids.find((s) => x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h); }

  stepShots() {
    const keep = [];
    for (const s of this.shots) {
      let dead = false;
      s.life -= DT;
      if (s.kind === 'fiamma') { s.vx *= 0.95; s.vy = s.vy * 0.95 - 260 * DT; }
      if (s.kind === 'missile') { // cerca il bersaglio più vicino e ci gira incontro
        const by = this.fighters.find((g) => g.slot === s.owner); let t = null, bd = 900; for (const o of this.fighters) if (o.alive && o.invuln <= 0 && o.slot !== s.owner && (!by || this.foes(by, o))) { const d = Math.hypot(o.x - s.x, o.y - 50 - s.y); if (d < bd) { bd = d; t = [o.x, o.y - 50 * o.K]; } } if (this.gemma && Math.hypot(this.gemma.x - s.x, this.gemma.y - s.y) < bd * 0.7) t = [this.gemma.x, this.gemma.y];
        const a = Math.atan2(s.vy, s.vx); let da = t ? Math.atan2(t[1] - s.y, t[0] - s.x) - a : 0; da = Math.atan2(Math.sin(da), Math.cos(da)); const na = a + clamp(da, -5.2 * DT, 5.2 * DT), v = Math.min(s.v, Math.hypot(s.vx, s.vy) + 900 * DT); s.vx = Math.cos(na) * v; s.vy = Math.sin(na) * v;
      }
      if (s.kind === 'padella' || s.kind === 'ombrello') { // la padella passa da un nemico all'altro, poi tornano tutti e due da chi li ha tirati
        s.age += DT; const o = this.fighters.find((f) => f.slot === s.owner), next = s.kind === 'padella' && s.hit.length && s.salti > 0 && this.fighters.filter((q) => q.alive && o && this.foes(o, q) && !s.hit.includes(q.slot) && Math.hypot(q.x - s.x, q.y - s.y) < 560).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
        const T = next ? [next.x, next.y - 50] : s.age > 0.42 && o?.alive ? [o.x, o.y - 50] : null; if (T) { const dx = T[0] - s.x, dy = T[1] - s.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, DT * 11); s.vx += ((dx / d) * 1300 - s.vx) * k; s.vy += ((dy / d) * 1300 - s.vy) * k; if (!next && d < 44) continue; }
      }
      if (s.kind === 'boomerang') { // va, rallenta e torna da chi l'ha tirato
        s.age += DT; const o = this.fighters.find((f) => f.slot === s.owner);
        if (s.age > 0.3 && o?.alive) {
          const dx = o.x - s.x, dy = o.y - 50 - s.y, d = Math.hypot(dx, dy) || 1, v = 1150, k = Math.min(1, DT * 6);
          s.vx += ((dx / d) * v - s.vx) * k; s.vy += ((dy / d) * v - s.vy) * k;
          if (d < 40 && s.age > 0.5) { if (!s.hit.length) { if (o.weapon?.kind === 'boomerang') o.weapon.ammo++; else if (!o.weapon) o.weapon = { kind: 'boomerang', ammo: 1 }; } continue; }
        }
      }
      s.vy += s.grav * this.G * DT;
      const n = Math.max(1, Math.ceil((Math.hypot(s.vx, s.vy) * DT) / 13));
      for (let i = 0; i < n && !dead; i++) {
        const ox = s.x, oy = s.y;
        s.x += (s.vx * DT) / n; s.y += (s.vy * DT) / n;
        if (this.porte && !s.porta) { const k = this.porte.findIndex(([x, y]) => Math.abs(s.x - x) < 20 && s.y < y && s.y > y - 112); if (k >= 0) { const a = this.porte[k], b = this.porte[1 - k]; s.x = b[0]; s.y += b[1] - a[1]; s.porta = true; break; } }
        let wall = this.solidAt(s.x, s.y); if (wall?.riparo) { if (wall.id === s.oltre) wall = null; else if (!['bomba', 'granata', 'razzo', 'missile', 'palla', 'pallone', 'colla', 'provetta'].includes(s.kind) && s.rotto !== wall.id) { this.colpisciRiparo(wall, s.kind === 'gelo' || s.kind === 'fiamma' ? s.dmg * 0.7 : s.dmg, ox, oy); s.rotto = s.bounce > 0 ? null : wall.id; } } // chi esplode ci pensa da solo
        if (s.kind === 'gomma') {
          const p = this.plats.find((q) => s.x > q.x - s.r && s.x < q.x + q.w + s.r && s.y > q.y - s.r && s.y < q.y + 20 + s.r);
          if (p) { dead = true; this.vanish(p, 7); this.emit('erase', { x: p.x, y: p.y, w: p.w }); break; }
        }
        const onPlat = s.grav && s.vy > 0 && this.plats.find((p) => s.x > p.x && s.x < p.x + p.w && oy + s.r <= p.y + 4 && s.y + s.r >= p.y);
        if (s.kind === 'pallone' && (wall || onPlat)) {
          if (wall && this.solidAt(s.x, oy) && !this.solidAt(ox, s.y)) { s.x = ox; s.vx *= -0.85; } else { s.y = oy; s.vy *= -0.82; if (Math.abs(s.vy) < 160) s.vy = -260; }
          this.emit('thud', { x: s.x, y: s.y }); break;
        }
        if (s.kind === 'palla' && (wall || onPlat)) { // chi tocca terra o muro non fa più male
          dead = true; this.emit('thud', { x: s.x, y: oy }); this.pickups.push(Object.assign(this.pickup('palla', 1, clamp(ox, 60, this.W - 60), oy, true), { vx: wall && this.solidAt(s.x, oy) ? s.vx * -0.25 : s.vx * 0.3 })); break;
        }
        if (s.kind === 'granata' && (wall || onPlat)) { dead = true; this.explode(ox, oy, s.owner, 120, 42); break; }
        if (s.kind === 'provetta' && (wall || onPlat)) { dead = true; this.splash(ox, oy, s.owner, s.dmg); break; }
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
        } else if (wall && (s.kind === 'padella' || s.kind === 'ombrello')) { s.age = Math.max(s.age, 0.42); // i muri non li fermano
        } else if (wall && s.kind === 'boomerang') { // passa attraverso i muri al ritorno
          if (s.age < 0.3) { s.age = 0.3; s.vx *= -0.6; s.vy *= -0.6; }
        } else if (wall && s.bounce > 0) {
          s.bounce--; const flat = !this.solidAt(s.x, oy); if (flat) s.vy *= -1; else s.vx *= -1; s.x = ox; s.y = oy; s.free = true; this.emit('spark', { x: ox, y: oy }); break;
        } else if (wall || (onPlat && (s.kind === 'lancio' || s.kind === 'oggetto'))) {
          dead = true;
          if (s.kind === 'razzo') this.explode(ox, oy, s.owner);
          else if (s.kind === 'missile') this.explode(ox, oy, s.owner, 60, s.dmg);
          else if (s.kind === 'lancio') this.dropThrown(s, ox, onPlat ? onPlat.y - 10 : oy);
          else if (s.kind === 'oggetto') this.emit('oggettorotto', { x: ox, y: oy, k: s.di });
          else this.emit('spark', { x: ox, y: oy });
          break;
        }
        const G = this.gemma; if (G && !s.hit?.includes('gemma') && !['palla', 'provetta', 'pallone', 'gesso', 'colla', 'gomma'].includes(s.kind) && Math.hypot(s.x - G.x, s.y - G.y) < G.r + s.r) { if (s.kind === 'razzo') this.explode(s.x, s.y, s.owner); else if (s.kind === 'granata') this.explode(s.x, s.y, s.owner, 120, 42); else if (s.kind === 'bomba') { s.life = Math.min(s.life, 0.05); break; } else this.colpisciGemma(s.dmg, s.owner, s.x, s.y); if (s.hit) s.hit.push('gemma'); else { dead = true; if (s.kind === 'lancio') this.dropThrown(s, s.x, s.y); break; } }
        for (const o of this.fighters) {
          if (!o.alive || o.invuln > 0 || (o.slot === s.owner && s.kind !== 'bomba')) continue;
          if (s.kind === 'bomba' && o.slot === s.owner) continue;
          if (o.team !== null && o.slot !== s.owner && this.fighters.find((f) => f.slot === s.owner)?.team === o.team) continue;
          if (s.x < o.x - o.HW - s.r || s.x > o.x + o.HW + s.r || s.y < o.y - o.BH * (o.sp?.id === 'scivolata' ? 0.45 : 1) - s.r || s.y > o.y + s.r) continue;
          if (s.kind === 'razzo') { dead = true; this.explode(s.x, s.y, s.owner); break; }
          if (s.kind === 'granata') { dead = true; this.explode(s.x, s.y, s.owner, 120, 42); break; }
          if (s.kind === 'bomba') { if (s.life > 0.05) s.life = 0.05; break; }
          if (s.kind === 'palla') {
            dead = true; const front = Math.sign(s.x - s.vx * 0.05 - o.x) === o.facing;
            if (o.blocking && front && o.blockT < 0.4 + o.lag) { this.presa(o, s); break; }
            this.pickups.push(Object.assign(this.pickup('palla', 1, s.x, s.y, true), { vx: s.vx * -0.25, vy: -260 }));
            if (o.blocking && front) { o.guard -= 50; if (o.guard <= 0) { o.guard = 40; o.broken = 0.9; o.blocking = false; this.emit('guardbreak', { slot: o.slot, x: o.x, y: o.y - 90 }); } else this.emit('block', { slot: o.slot, x: s.x, y: s.y }); break; }
            o.lastHit = s.owner; o.lastHitT = 0; o.vx = s.vx * 0.4; o.vy = -420; this.stop(5); this.emit('hit', { slot: o.slot, by: s.owner, x: s.x, y: s.y, dmg: 30, dealt: 30, kx: s.vx, ky: -200, bare: false, fury: false }); this.kill(o, 'palla'); break;
          }
          if (s.hit?.includes(o.slot)) continue;
          const l = Math.hypot(s.vx, s.vy) || 1;
          const res = this.hurt(o, s.owner, s.dmg, (s.vx / l) * s.kb, (s.vy / l) * s.kb * 0.5 - s.kb * 0.25, { from: s.x - s.vx * 0.05, x: s.x, y: s.y });
          if (res === 'parata') { s.vx *= -1; s.vy *= -1; s.owner = o.slot; s.life = Math.max(s.life, 0.6); break; }
          if (s.kind === 'provetta') { dead = true; this.splash(s.x, s.y, s.owner, Math.round(s.dmg * 0.5)); break; }
          if (s.kind === 'oggetto') { this.emit('oggettorotto', { x: s.x, y: s.y, k: s.di, slot: s.owner }); if (s.di === 'cestino' && res === 'colpito' && !o.boss && o.alive) o.stun = Math.max(o.stun, 0.8); dead = true; break; }
          if (s.kind === 'pallone') { s.hit.push(o.slot); s.vx *= -0.6; s.vy = -320; break; }
          if (s.kind === 'padella') s.salti--;
          if (['boomerang', 'padella', 'ombrello'].includes(s.kind)) { s.hit.push(o.slot); continue; }
          dead = true;
          if (s.kind === 'dardo' && res === 'colpito' && !o.boss) o.stun = Math.max(o.stun, 0.45); // inchioda per un attimo
          if (s.kind === 'scossa') { if (res === 'colpito' && o.alive && !o.boss) o.stun = Math.max(o.stun, 0.32); this.catena(o, s.owner); }
          if (s.kind === 'nero' && res === 'colpito') o.glued = Math.max(o.glued, 1);
          if (s.kind === 'gelo' && res === 'colpito' && !o.boss && o.alive) { o.glued = Math.max(o.glued, 0.35); o.freddo += 0.11; if (o.freddo >= 1) { o.freddo = 0; o.stun = Math.max(o.stun, 1); o.vx = 0; this.emit('ghiaccio', { slot: o.slot, x: o.x, y: o.y - o.BH }); } }
          if (s.kind === 'missile') this.emit('scoppietto', { x: s.x, y: s.y });
          if (s.kind === 'colla' && res === 'colpito') { o.glued = Math.max(o.glued, 1.4); this.emit('blob', { x: s.x, y: s.y }); }
          if (s.kind === 'lancio') this.dropThrown(s, s.x, s.y);
          break;
        }
      }
      if (!dead && s.life <= 0) {
        dead = true;
        if (s.kind === 'bomba' || s.kind === 'razzo') this.explode(s.x, s.y, s.owner);
        if (s.kind === 'granata') this.explode(s.x, s.y, s.owner, 120, 42);
      }
      if (s.x < -300 || s.x > this.W + 300 || s.y > this.H + 150 || s.y < -700) dead = true;
      if (!dead) keep.push(s);
    }
    this.shots = keep;
  }

  dropThrown(s, x, y) {
    if (s.weapon.ammo > 0) this.pickups.push(this.pickup(s.weapon.kind, s.weapon.ammo, x, y, true));
    this.emit('spark', { x, y });
  }

  stepPickups() {
    this.nextDrop -= DT;
    if (this.nextDrop <= 0 && !this.palla && !this.meta) {
      const crowd = Math.max(1, this.fighters.length / 4);
      this.nextDrop = ((this.lobby ? 7 : 2.6) + this.rng() * 2) / crowd / (this.lobby ? 1 : this.ritmo * (this.solo ? 1.5 : 1));
      if (this.pickups.filter((p) => !p.fisso).length < (this.lobby ? 2 : 4 * crowd * Math.max(1, this.ritmo))) this.dropWeapon();
    }
    for (const p of this.pickups) {
      if (p.kind !== 'palla') p.life -= DT;
      if (p.vx) { const nx = clamp(p.x + p.vx * DT, 60, this.W - 60); if (this.solidAt(nx, p.y - 12)) p.vx *= -0.5; else p.x = nx; p.vx *= p.rest ? 0.97 : 0.995; if (Math.abs(p.vx) < 8) p.vx = 0; }
      const m = this.fighters.find((f) => f.alive && !f.malato && f.magnet > 0 && ((!f.weapon && !f.eroe) || ITEMS[p.kind]) && Math.hypot(f.x - p.x, f.y - 40 - p.y) < 750);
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
      if (p.kind === 'palla' && p.y > this.H + 60) { p.x = this.W / 2; p.y = -30; p.vy = 0; p.vx = 0; p.rest = null; continue; }
      if (p.y > this.H + 100 || (this.inkY !== null && p.y > this.inkY + 10)) p.life = 0;
    }
    this.pickups = this.pickups.filter((p) => p.life > 0);
    for (const f of this.fighters) {
      if (!f.alive || f.stun > 0 || f.boss || f.malato) continue; // i contagiati usano solo le mani
      if (this.tesoro && this.porta(f)) continue;
      const p = this.pickups.find((q) => ((!f.weapon && !f.eroe && !WEAPONS[q.kind]?.oggetto) || ITEMS[q.kind]) && Math.abs(q.x - f.x) < 19 + f.HW && q.y > f.y - f.BH - 10 && q.y < f.y + 14);
      if (p && !(f.cool > 0)) this.take(f, p);
    }
  }

  // Un punto a caso sopra a un appoggio.
  spot() {
    const spots = [...this.arena.solids.filter((s) => s.w > 120 && s.y > 100), ...this.plats].filter((s) => this.inkY === null || s.y < this.inkY - 30);
    if (!spots.length) return null;
    const s = spots[Math.floor(this.rng() * spots.length)];
    return clamp(s.x + 30 + this.rng() * (s.w - 60), 80, this.W - 80);
  }

  dropWeapon() {
    let x = this.spot(); if (x === null) return; const largo = (q) => Math.min(1e4, ...this.pickups.map((p) => Math.abs(p.x - q))); for (let i = 0; i < 2; i++) { const q = this.spot(); if (largo(q) > largo(x)) x = q; } // lontano da quelle già per terra
    if (this.mie.length && !this.kinds && !this.solo && !this.mut.has('pugni') && this.rng() < this.mieK) { const k = this.mie[Math.floor(this.rng() * this.mie.length)]; if (WEAPONS[k]) { this.vicine++; this.pickups.push(this.pickup(k, WEAPONS[k].ammo, x, -30)); return; } }
    const lontano = this.vicine >= 1 || this.rng() < P_LONTANO; // mai due cadute di fila senza un'arma da lontano
    let set = this.mut.has('pugni') ? (this.crazy ? ['caffe'] : []) : this.solo && !this.lobby ? this.solo : this.crazy && this.rng() < P_PAZZI ? CRAZY_KINDS : this.kinds || (lontano ? DA_LONTANO : DA_VICINO);
    if (this.vietate.size && (set === DA_LONTANO || set === DA_VICINO)) { const si = (l) => l.filter((k) => !this.vietate.has(k)), l = si(set).length ? si(set) : si(set === DA_LONTANO ? DA_VICINO : DA_LONTANO), f = l.filter((k) => !this.cadute.slice(0, l.length > 6 ? 5 : l.length > 2 ? 1 : 0).includes(k)); set = f; }
    if (!set.length) return; if (set === DA_LONTANO || set === DA_VICINO) set = set.filter((k) => !this.cadute.includes(k)); // niente doppioni ravvicinati
    const kind = set[Math.floor(this.rng() * set.length)]; this.vicine = DA_LONTANO.includes(kind) ? 0 : this.vicine + 1; this.cadute = [kind, ...this.cadute].slice(0, 5);
    this.pickups.push(this.pickup(kind, WEAPONS[kind]?.ammo ?? 1, x, -30));
  }

  // Il regalo votato dal pubblico: un oggetto, o tre matite sulla testa di chi gioca.
  gift(kind) {
    if (kind === 'matite') {
      const a = this.alive().filter((f) => !f.boss); let x = this.W / 2;
      for (let i = 0; i < 3 && a.length; i++) { x = clamp(a[i % a.length].x + (i < a.length ? 0 : (this.rng() - 0.5) * 260), 60, this.W - 60); this.rain.push({ id: this.uid++, x, y: -60, warn: 0.95 + i * 0.25, stuck: 0 }); }
      this.emit('warn', { x }); this.emit('gift', { kind, x: this.W / 2 });
      return;
    }
    const x = this.spot() ?? this.W / 2;
    this.pickups.push(this.pickup(kind, WEAPONS[kind]?.ammo ?? 1, x, -30));
    this.emit('gift', { kind, x });
  }

  separate() {
    const a = this.fighters;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const p = a[i], q = a[j];
      if (!p.alive || !q.alive || Math.abs(p.y - q.y) > 60) continue;
      const d = q.x - p.x;
      const room = 15 * (p.K + q.K); if (Math.abs(d) >= room) continue;
      const push = (room - Math.abs(d)) * 0.12 * (d < 0 ? -1 : d > 0 ? 1 : i % 2 ? 1 : -1);
      if (!p.boss && !this.bodyHits(p, p.x - push, p.y)) p.x -= push;
      if (!q.boss && !this.bodyHits(q, q.x + push, q.y)) q.x += push;
    }
  }

  bodyHits(f, x, y) { return this.arena.solids.some((s) => x + f.HW > s.x && x - f.HW < s.x + s.w && y > s.y + 0.01 && y - f.BH < s.y + s.h); }

  collide(f) {
    const wasGround = f.onGround, vyIn = f.vy;
    f.x += f.vx * DT;
    f.wall = 0;
    for (const s of this.arena.solids) {
      if (f.x + f.HW <= s.x || f.x - f.HW >= s.x + s.w || f.y <= s.y + 0.01 || f.y - f.BH >= s.y + s.h) continue;
      if (f.y - s.y < 14 && f.vy >= 0) { f.y = s.y; continue; } // sale i gradini minimi
      const left = f.x < s.x + s.w / 2;
      f.x = left ? s.x - f.HW : s.x + s.w + f.HW;
      if (Math.abs(f.vx) > 700 && f.stun > 0) { if(s.riparo) this.colpisciRiparo(s,Math.min(60,Math.round(Math.abs(f.vx)/22)),f.x,f.y-45);
        f.vx *= -0.5; this.emit('thud', { slot:f.slot, x: f.x, y: f.y - 45 }); } else f.vx = 0;
      if (!f.onGround && s.h > 60 && Math.sign(f.input.x) === (left ? 1 : -1) && Math.abs(f.input.x) > 0.3) f.wall = left ? 1 : -1;
    }
    const oy = f.y;
    f.y += f.vy * DT;
    f.onGround = false;
    let ground = null;
    for (const s of this.arena.solids) {
      if (f.x + f.HW <= s.x || f.x - f.HW >= s.x + s.w || f.y <= s.y || f.y - f.BH >= s.y + s.h) continue;
      if (f.vy >= 0 && oy <= s.y + 16) { f.y = s.y; ground = s; }
      else if (f.vy < 0 && oy - f.BH >= s.y + s.h - 16) { f.y = s.y + s.h + f.BH; f.vy = 0; }
    }
    const C = this.arena.closed;
    if (C) {
      if (f.y - f.BH < C.top) { f.y = C.top + f.BH; f.vy = Math.max(0, f.vy); }
      f.x = clamp(f.x, C.x0 + f.HW, C.x1 - f.HW);
    }
    f.plat = null; f.ride = ground?.desk ? ground : null;
    if (!ground && f.vy >= 0 && f.dropT <= 0) {
      for (const p of this.plats) {
        if (f.x + f.HW * 0.6 <= p.x || f.x - f.HW * 0.6 >= p.x + p.w) continue;
        if (oy <= p.y + 5 + Math.abs(p.dy) && f.y >= p.y - (wasGround ? 3 : 0)) { f.y = p.y; ground = p; f.plat = p; break; }
      }
    }
    if (ground) {
      f.onGround = true; f.vy = 0; f.jumps = f.jmax; f.coyote = 0.09 + f.lag;
      if (!wasGround && vyIn > 380) this.emit('land', { slot: f.slot, x: f.x, y: f.y, v: vyIn });
    }
  }

  hazards(f) {
    for (const s of this.arena.spikes) {
      if (f.x > s.x && f.x < s.x + s.w && f.y > s.y - 26 && f.y < s.y + 14 && f.inkCool <= 0) {
        f.inkCool = 0.5; f.invuln = 0;
        this.hurt(f, null, 24, f.x < s.x + s.w / 2 ? -260 : 260, -760, { unblockable: true, x: f.x, y: f.y });
      }
    }
    if (this.inkY !== null && f.alive && f.y > this.inkY + 14 && f.inkCool <= 0) {
      f.inkCool = 0.4; f.invuln = 0; f.jumps = f.jmax;
      this.emit('splash', { x: f.x, y: this.inkY });
      this.hurt(f, null, 34, (this.rng() - 0.5) * 200, -900, { unblockable: true, x: f.x, y: f.y });
      if (f.alive) { f.vy = -980; f.stun = 0.1; }
    }
    if (f.alive && (f.y > this.H + 180 || f.x < -240 || f.x > this.W + 240)) this.kill(f, 'vuoto');
  }
}
