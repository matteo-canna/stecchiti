import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, BTN, WEAPONS, WEAPON_KINDS } from '../web/js/sim.js';
import { Match, GIOCHI, MAX_PLAYERS, KING_GOAL } from '../web/js/match.js';
import { MODES, KING, AULA, LOBBY, W, H, enlarge, spawnsFor, fanOn } from '../web/js/arenas.js';
import { Boss, BOSS_SLOT, PROF } from '../web/js/boss.js';
import { CHARS } from '../web/js/bot.js';
import { BOTS, INKS, TEAMS } from '../web/js/looks.js';
import { Commento, LINES, armiDette } from '../web/js/commento.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const flat = { name: 't', theme: 'righe', solids: [{ x: 0, y: 700, w: 1600, h: 200 }], plats: [], spikes: [], inkY: null, spawns: [[400, 700], [460, 700], [1000, 700], [1200, 700]] };
const run = (s, n) => { for (let i = 0; i < n; i++) s.step(); };
const duel = (arena = flat, o = {}) => { const s = new Sim(arena, { rng: rng(1), ...o }); s.nextDrop = 1e9; const a = s.addFighter(0), b = s.addFighter(1); run(s, 60); s.drain(); return { s, a, b }; };
const hold = (s, slot, b, n, x = 0) => { s.setInput(slot, x, 0, b); run(s, n); s.setInput(slot, 0, 0, 0); };
const play = (o, n = 4, limit = 60 * 420) => { const m = new Match({ rng: rng(o.seed || 7) }); Object.assign(m, { replays: false, target: 3, ...o }); m.setGioco(o.gioco || 'botte'); for (let i = 0; i < n; i++) assert.ok(m.addBot()); assert.ok(m.start()); let t = 0; while (m.phase !== 'final' && t++ < limit) { m.tick(); for (const f of m.sim.fighters) assert.ok(Number.isFinite(f.x + f.y + f.vx + f.vy + f.hp)); } return m; };

test('partenze: otto posti distinti, appoggiati e dentro ogni arena, anche ingrandita', () => {
  assert.equal(LOBBY.spawns.length, MAX_PLAYERS); assert.ok(INKS.length >= MAX_PLAYERS); assert.ok(BOTS.length >= MAX_PLAYERS); for (const b of BOTS) assert.ok(CHARS[b.char]);
  for (const A of [...Object.values(MODES).flatMap((m) => m.arenas), ...Object.values(KING).flat(), AULA]) for (const z of [1, 1.35]) {
    const a = z > 1 ? enlarge(A, z) : A, sp = spawnsFor(a); assert.equal(sp.length, 8, a.name);
    for (let i = 0; i < 8; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(sp[i][0] - sp[j][0], sp[i][1] - sp[j][1]) > 40, `${a.name} ${i} ${j}`);
    const s = new Sim(a, { rng: rng(2) }); s.nextDrop = 1e9; for (let i = 0; i < 8; i++) s.addFighter(i); assert.equal(s.W, W * (a.size || 1)); assert.equal(s.H, H * (a.size || 1));
    run(s, 50); for (const f of s.fighters) assert.ok(f.alive && f.hp === 100 && f.onGround, `${a.name} ×${z} posto ${f.slot}: ${f.x},${f.y}`);
  }
});

test('ogni gioco e difficoltà arriva in fondo, da 2 a 8 giocatori', () => {
  for (const gioco of Object.keys(GIOCHI)) for (const mode of Object.keys(MODES)) for (const n of [['contagio', 'caccia'].includes(gioco) ? 3 : 2, 8]) { const m = play({ gioco, mode, seed: n * 31 }, n, 60 * (gioco === 'contagio' ? 900 : 420)); assert.equal(m.phase, 'final', `${gioco} ${mode} ${n}`); assert.equal(m.grades.size, n); }
});

test('cattedra: comanda chi è lassù da più tempo, ma se è contesa i secondi vanno a metà; chi viene steso ritorna', () => {
  const m = new Match({ rng: rng(3) }); m.setGioco('cattedra'); m.eventi = false; m.mode = 'facile'; for (const p of ['a', 'b']) m.add({ type: 'phone', name: p, ink: 0, pid: p }); m.start(); while (m.phase !== 'fight') m.tick();
  const s = m.sim, d = s.desk, [a, b] = s.fighters; s.nextDrop = 1e9; const top = (f, x) => Object.assign(f, { x, y: d.y, px: x, py: d.y, vx: 0, vy: 0 });
  top(a, d.x + 80); for (let i = 0; i < 90; i++) m.tick(); assert.ok(a.king > 1.3); assert.equal(s.king, 0); assert.equal(m.players[0].wins, 1);
  top(b, d.x + d.w - 60); m.tick(); const k = a.king; for (let i = 0; i < 60; i++) m.tick(); assert.ok(Math.abs(a.king - k - 0.5) < 0.05); assert.equal(b.king, 0); assert.ok(s.contested);
  s.kill(b, 'colpo'); assert.ok(b.back); for (let i = 0; i < 60 * 3; i++) m.tick(); assert.ok(b.alive); assert.equal(m.phase, 'fight');
  a.king = KING_GOAL[m.target] - 0.01; top(a, d.x + 80); b.x = 200; m.tick(); m.tick(); assert.equal(m.phase, 'end'); assert.equal(m.champion, 0);
});

test('cattedra a squadre: i secondi dei compagni si sommano', () => {
  const m = new Match({ rng: rng(3) }); m.gioco = 'cattedra'; for (let i = 0; i < 4; i++) m.add({ type: 'phone', name: 'g' + i, ink: 0, pid: 'g' + i }); m.setTeams(true); m.start(); while (m.phase !== 'fight') m.tick();
  m.sim.fighters[0].king = 10; m.sim.fighters[2].king = 7; assert.equal(m.kingTime(m.players[0]), 17); assert.equal(m.kingTime(m.players[2]), 17); assert.equal(m.kingTime(m.players[1]), 0);
});

const boss = (n = 2) => { const m = new Match({ rng: rng(5) }); m.gioco = 'prof'; for (let i = 0; i < n; i++) m.add({ type: 'phone', name: 'g' + i, ink: 0, pid: 'g' + i }); assert.ok(m.start()); while (m.phase !== 'fight') m.tick(); m.sim.nextDrop = 1e9; return { m, s: m.sim, f: m.sim.fighters.find((x) => x.boss) }; };

test('Professore: anche da soli; vite condivise; si vince o si perde tutti insieme', () => {
  const { m, s, f } = boss(1); assert.equal(f.slot, BOSS_SLOT); assert.ok(f.hp > 500); assert.equal(m.get(BOSS_SLOT).name, 'Il Professore'); assert.equal(m.players.length, 1);
  assert.equal(s.lives, 1 + PROF.normale.lives); s.kill(s.fighters[0], 'colpo'); assert.equal(s.lives, 1); m.boss.think = () => {}; for (let i = 0; i < 60 * 4; i++) m.tick(); assert.ok(s.fighters[0].alive);
  s.lives = 0; s.kill(s.fighters[0], 'colpo'); m.tick(); assert.equal(m.phase, 'end'); assert.equal(m.bossWon, false); assert.ok(!m.isChamp(m.players[0]));
  const w = boss(2); w.s.kill(w.f, 'colpo'); w.m.tick(); assert.equal(w.m.bossWon, true); assert.ok(w.m.players.every((p) => w.m.isChamp(p)));
  while (w.m.phase !== 'final') w.m.tick(); assert.equal(w.m.grades.size, 2); w.m.toLobby(); assert.equal(w.m.get(BOSS_SLOT), null);
});

test('Professore: ogni attacco parte dopo un annuncio, e una parata perfetta lo stordisce', () => {
  for (const k of ['righello', 'salto', 'gessi', 'nota', 'verifica']) {
    const { m, s, f } = boss(1), p = s.fighters[0]; p.x = f.x - 120; p.y = f.y; m.boss.target = p; m.boss.last = '';
    const seq = m.boss.rng; let first = true; m.boss.rng = () => (first ? ((first = false), 0) : seq()); const orig = m.boss.choose.bind(m.boss);
    m.boss.choose = (S, F, d, a) => { m.boss.rng = seq; for (let i = 0; i < 400; i++) { orig(S, F, d, true); if (m.boss.act.k === k) return; m.boss.act = null; F.atk = null; S.events = []; } }; m.boss.wait = 0;
    let hurtAt = null, toldAt = null; for (let i = 0; i < 60 * 5 && hurtAt === null; i++) { const act = m.boss.act; m.boss.think(s, 1 / 60); s.step(); p.vx = 0; if (!act && m.boss.act) toldAt ??= i; for (const e of s.drain()) if (e.type === 'hit' && e.slot === p.slot) hurtAt = i; if (k === 'verifica' && s.rain.length) break; }
    assert.notEqual(toldAt, null, k); if (k !== 'verifica') { assert.notEqual(hurtAt, null, k + ' colpisce'); assert.ok(hurtAt - toldAt > 20, `${k}: ${hurtAt - toldAt} passi di preavviso`); }
  }
  const { s, f } = boss(1), p = s.fighters[0]; p.x = f.x - 110; p.y = f.y; p.facing = 1; p.invuln = 0; p.blocking = true; p.blockT = 0.05; f.atk = { m: { ...WEAPONS.righello.melee, start: 0, pose: 'fendente' }, t: 0, hit: new Set(), weapon: 'righello' }; f.aimX = -1; f.aimY = 0.25; s.stepAttack(f); assert.ok(f.broken > 1); assert.equal(p.hp, 100);
});

test('arene vive: ventilatore, banchi che si ribaltano, cancellino', () => {
  const fan = { x: 300, y: 300, w: 300, h: 400, up: 1, on: 5, off: 5 }; assert.ok(fanOn(fan, 1)); assert.ok(!fanOn(fan, 6)); let { s, a, b } = duel({ ...flat, fans: [fan] }); assert.ok(a.y < 690 && b.y < 690, 'spinge in alto');
  ({ s, a, b } = duel({ ...flat, plats: [{ x: 350, y: 560, w: 200, flip: { every: 5, at: 1.5 } }] })); a.x = a.px = 450; a.y = a.py = 560; a.vy = 0; run(s, 10); assert.ok(a.plat); run(s, 40); assert.ok(!a.plat, 'il banco lo molla'); run(s, 100); assert.equal(s.plats.length, 1, 'e poi torna');
  ({ s, a, b } = duel({ ...flat, wiper: { y: 700, h: 120, w: 90, every: 8, speed: 640 } })); s.pickups.push(s.pickup('spada', 5, 800, 690)); s.wiper.t = 0.01; s.drain(); let hits = 0; for (let i = 0; i < 60 * 5; i++) { s.step(); hits += s.drain().filter((e) => e.type === 'hit').length; } assert.ok(hits >= 2); assert.equal(s.pickups.length, 0); assert.ok(!s.wiper.on);
});

test('armi nuove: tutte raggiungibili, mine e boomerang fanno il loro mestiere', () => {
  for (const k of ['tridente', 'martello', 'motosega', 'balestra', 'laser', 'lanciafiamme', 'boomerang', 'mine']) assert.ok(WEAPON_KINDS.includes(k)); assert.ok(!WEAPON_KINDS.includes('righello'));
  let { s, a, b } = duel(); a.weapon = { kind: 'mine', ammo: 3 }; hold(s, 0, BTN.ATK, 3); assert.equal(s.mines.length, 1); run(s, 60); assert.equal(s.mines.length, 1, 'chi la posa non la fa scoppiare'); b.x = s.mines[0].x; s.step(); assert.equal(s.mines.length, 0); assert.ok(b.hp < 70);
  ({ s, a, b } = duel()); b.x = 1500; a.facing = 1; a.weapon = { kind: 'boomerang', ammo: 1 }; hold(s, 0, BTN.ATK, 3); assert.equal(a.weapon, null); run(s, 150); assert.equal(a.weapon?.kind, 'boomerang', 'se manca torna in mano');
  ({ s, a, b } = duel({ ...flat, solids: [...flat.solids, { x: 900, y: 300, w: 60, h: 400 }] })); a.facing = 1; b.x = 420; b.y = 700; a.x = 600; a.weapon = { kind: 'laser', ammo: 1 }; hold(s, 0, BTN.ATK, 60, 0.3); assert.ok(b.hp < 100, 'il laser rimbalza');
});

test('telecronaca: ogni frase si completa, ogni arma ha un nome, e non ripete subito la stessa', () => {
  assert.ok(armiDette); const c = new Commento(rng(4)); for (const k of Object.keys(LINES)) for (let i = 0; i < 20; i++) assert.doesNotMatch(c.pick(k, { a: 'Anna', b: 'Bruno', w: 'la spada' }), /[{}]|undefined/);
  let last = ''; for (let i = 0; i < 30; i++) { const t = c.pick('mani', { a: 'A', b: 'B' }); assert.notEqual(t, last); last = t; }
  const said = []; const m = new Match({ rng: rng(8), onEvent: (e) => { const r = c.on(e, m); if (r) said.push(r.text); }, onPhase: (p) => { if (p === 'end') said.push(c.end(m, TEAMS).text); } }); m.replays = false; m.target = 3; for (let i = 0; i < 6; i++) m.addBot(); m.start(); let t = 0; while (m.phase !== 'final' && t++ < 60 * 300) m.tick();
  assert.ok(said.length > 15); for (const x of said) assert.doesNotMatch(x, /undefined|null|\{/); assert.ok(m.players.some((p) => said.at(-1).includes(p.name)));
});
