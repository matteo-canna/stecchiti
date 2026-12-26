import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim, BTN, DT, MUTATORS, ITEMS, WEAPONS } from '../web/js/sim.js';
import { Match, BALLOT } from '../web/js/match.js';
import { Season, score } from '../web/js/torneo.js';
import { addMatch, cleanCareer, unlocked, progress } from '../web/js/carriera.js';
import { HATS, FREE_HATS, EMOTES } from '../web/js/looks.js';
import { blank, cleanDraft, encodeArena, decodeArena, buildArena, LIMITS } from '../web/js/custom.js';
import { layout, cleanCfg } from '../web/js/padlayout.js';
import { MODES } from '../web/js/arenas.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const flat = { name: 't', theme: 'righe', solids: [{ x: 0, y: 700, w: 1600, h: 200 }], plats: [], spikes: [], inkY: null, spawns: [[400, 700], [460, 700], [1000, 700], [1200, 700]] };
const run = (s, n) => { for (let i = 0; i < n; i++) s.step(); };
const sim = (mut = []) => { const s = new Sim(flat, { rng: rng(1), mut }); s.nextDrop = 1e9; const a = s.addFighter(0), b = s.addFighter(1); run(s, 60); s.drain(); return { s, a, b }; };
const jumpH = (mut) => { const { s, a } = sim(mut); let top = a.y; s.setInput(0, 0, 0, BTN.JUMP); for (let i = 0; i < 120; i++) { s.step(); top = Math.min(top, a.y); } return 700 - top; };
const row = (id, o = {}) => ({ id, name: id, ink: 0, bot: false, team: null, champ: false, wins: 0, kos: 0, dmg: 0, ...o });

test('mutatori: gravità, grandezza, pavimento, pugni a molla', () => {
  assert.ok(jumpH(['luna']) > jumpH([]) * 1.7);
  for (const [m, k] of [['giganti', 1.5], ['minuscoli', 0.62]]) {
    const { s, a, b } = sim([m]); assert.equal(s.K, k); assert.equal(a.y, 700);
    b.x = a.x + 50 * k; a.facing = 1; s.setInput(0, 0, 0, BTN.ATK); s.setInput(0, 0, 0, 0); run(s, 20); assert.ok(b.hp < 100, m + ': il pugno arriva');
  }
  const slide = (m) => { const { s, a } = sim(m); a.vx = 430; run(s, 20); return a.vx; };
  assert.equal(slide([]), 0); assert.ok(slide(['bagnato']) > 200);
  const push = (m) => { const { s, b } = sim(m); s.hurt(b, 0, 10, 300, 0, { melee: true }); return b.vx; };
  assert.ok(push(['molla']) > push([]) * 1.5);
});

test('mutatori: solo mani nude non fa cadere armi; caffè per tutti accelera', () => {
  const s = new Sim(flat, { rng: rng(4), mut: ['pugni'] }); for (let i = 0; i < 300; i++) { s.pickups = []; s.dropWeapon(); assert.ok(s.pickups.every((p) => ITEMS[p.kind])); }
  const { s: q, a } = sim(['caffe']); q.setInput(0, -1, 0, 0); run(q, 40); assert.ok(Math.abs(a.vx) > 550);
});

test('mutatori: a sorpresa escono tutti prima di ripetersi; partite intere con ogni mutatore e modalità', () => {
  const m = new Match({ rng: rng(9) }); m.mut = 1; const n = Object.keys(MUTATORS).length;
  assert.equal(new Set(Array.from({ length: n }, () => m.roundMuts()[0])).size, n);
  for (const mode of Object.keys(MODES)) for (const k of Object.keys(MUTATORS)) {
    const g = new Match({ rng: rng(5) }); g.mode = mode; g.mut = 2; g.picked = [k]; g.target = 1; g.replays = false; g.addBot(); g.addBot(); g.start();
    let t = 0; while (g.phase !== 'final' && t++ < 60 * 240) { g.tick(); for (const f of g.sim.fighters) assert.ok(Number.isFinite(f.x + f.y + f.vx + f.vy)); }
    assert.equal(g.phase, 'final', `${mode} ${k}`);
  }
});

test('provocazioni: durano poco, si interrompono muovendosi o se ti colpiscono', () => {
  const { s, a } = sim();
  assert.ok(!s.emote(0, 'boh')); assert.ok(s.emote(0, 'balla')); assert.equal(a.emo, 'balla'); assert.ok(!s.emote(0, 'ridi'), 'c’è una pausa tra una e l’altra');
  run(s, 60 * 3); assert.equal(a.emo, null);
  s.emote(0, 'ridi'); s.setInput(0, 1, 0, 0); run(s, 2); assert.equal(a.emo, null); s.setInput(0, 0, 0, 0); run(s, 90);
  assert.ok(s.emote(0, 'dormi')); s.hurt(a, 1, 10, 500, 0); s.step(); assert.equal(a.emo, null);
  assert.equal(EMOTES.length, 4);
});

const fight = () => { const m = new Match({ rng: rng(2) }); for (const n of ['a', 'b', 'c']) m.add({ type: 'phone', name: n, ink: 0, pid: n }); m.start(); while (m.phase !== 'fight') m.tick(); m.sim.nextDrop = 1e9; return m; };
const wait = (m, s) => { for (let i = 0; i < s / DT; i++) { for (const f of m.sim.fighters) if (f.alive) f.hp = 100; m.tick(); } };

test('pubblico: senza nessuno che guarda non si vota; il più votato cade nell’arena', () => {
  const m = fight(); wait(m, BALLOT.first + 1); assert.equal(m.ballot, null);
  m.crowd.add(7); m.crowd.add(8); m.tick(); const b = m.ballot; assert.equal(b.o.length, 3); for (const k of b.o) assert.ok(WEAPONS[k] || ITEMS[k] || k === 'matite', k);
  assert.ok(!m.vote(9, b.id, 0), 'chi non è nel pubblico non vota'); assert.ok(!m.vote('p0', b.id, 0), 'chi è in piedi non vota'); assert.ok(!m.vote(7, b.id, 5)); assert.ok(!m.vote(7, b.id + 1, 0));
  b.o[1] = 'merenda'; assert.ok(m.vote(7, b.id, 0)); assert.ok(m.vote(7, b.id, 1)); assert.deepEqual(m.tally(), [0, 1, 0]);
  wait(m, BALLOT.open + 0.1); assert.equal(m.ballot, null); assert.ok(m.sim.pickups.some((p) => p.kind === 'merenda'));
});

test('pubblico: vota anche chi è stato steso; il voto finisce col round', () => {
  const m = fight(); m.sim.kill(m.sim.fighters[2], 'colpo'); wait(m, BALLOT.first + 0.1); assert.ok(m.ballot); assert.equal(m.voters(), 1);
  assert.ok(m.vote('p2', m.ballot.id, 2)); wait(m, 1.2); assert.equal(m.ballot, null, 'hanno votato tutti: non si aspetta');
  m.sim.gift('matite'); assert.ok(m.sim.rain.length >= 3);
  m.crowd.add(1); m.openBallot(); m.sim.kill(m.sim.fighters[1], 'colpo'); m.tick(); m.tick(); assert.notEqual(m.phase, 'fight'); assert.equal(m.ballot, null);
});

test('merenda: ridà vita senza superare il massimo', () => {
  const { s, a } = sim(); a.hp = 50; s.take(a, s.pickup('merenda', 1, 0, 0)); assert.equal(a.hp, 80); s.take(a, s.pickup('merenda', 1, 0, 0)); assert.equal(a.hp, 100);
});

test('classifica: un punto per ogni avversario dietro, due in più a chi vince', () => {
  const g = Object.fromEntries(score([row('c', { wins: 1 }), row('a', { champ: true, wins: 5 }), row('d'), row('b', { wins: 3 })]).map((p) => [p.id, p.gain]));
  assert.deepEqual(g, { a: 5, b: 2, c: 1, d: 0 });
  const t = Object.fromEntries(score([row('a', { team: 0, champ: true }), row('b', { team: 1 }), row('c', { team: 0, champ: true }), row('d', { team: 1 })]).map((p) => [p.id, p.gain]));
  assert.deepEqual(t, { a: 4, b: 0, c: 4, d: 0 });
});

test('torneo: dura le partite scelte, si salva, poi ne comincia uno nuovo; i bot non entrano in classifica', () => {
  let s = new Season(null); const play = (w) => { s.begin(3); s.close(['a', 'b', 'bot:x'].map((id) => row(id, { champ: id === w, wins: id === w ? 5 : 0, bot: id.startsWith('bot') })), 1e12); };
  play('a'); s = new Season(JSON.stringify(s)); play('b'); assert.equal(s.tour.n, 2); assert.ok(!s.over); play('b');
  assert.ok(s.over); assert.equal(s.table[0].id, 'b'); assert.equal(s.place('b').pos, 1); assert.equal(s.tour.rows.length, 3); assert.equal(s.rows.length, 2); assert.equal(s.rows[0].games, 3);
  s.begin(3); assert.equal(s.tour.n, 0); s.begin(0); assert.equal(s.tour, null);
  for (const bad of ['', '{', '[]', '{"rows":5,"tour":{"total":"x"}}', '{"rows":[null,{"id":1}]}']) assert.deepEqual(new Season(bad).rows, []);
});

test('cappelli: si sbloccano giocando, e ogni partita conta una volta sola', () => {
  let c = cleanCareer(null); assert.equal(FREE_HATS, 8);
  for (let i = 0; i < HATS.length; i++) { assert.equal(unlocked(i, c), i < FREE_HATS); if (i >= FREE_HATS) assert.ok(progress(i, c).includes(HATS[i].name)); }
  assert.ok(!unlocked(99, c)); assert.ok(!unlocked(undefined, c));
  let r = addMatch(c, { id: 'x', ko: 6, voto: 9 }); assert.deepEqual(r.news.map((i) => HATS[i].id), ['tocco']);
  assert.deepEqual(addMatch(r.career, { id: 'x', ko: 6 }).news, []); assert.equal(addMatch(r.career, { id: 'x', ko: 6 }).career.ko, 6);
  r = addMatch(r.career, { id: 'y', ko: 6 }); assert.deepEqual(r.news.map((i) => HATS[i].id).sort(), ['coniglio', 'pirata']);
  c = { ...cleanCareer(null), corse: 1e6, contagi: 1e6, mie: 1e6, partite: 1e6, ko: 1e6, danni: 1e6, furia: 1e6, parate: 1e6, schivate: 1e6, versi: 1e6, bei: 1e6, tornei: 1e6, prof: 1e6 }; for (let i = 0; i < HATS.length; i++) assert.ok(unlocked(i, c), HATS[i].id + ' si può sbloccare');
});

test('arene in un codice: andata e ritorno, anche al massimo; codici rovinati rifiutati', () => {
  const r = rng(3), n = (a, b) => a + Math.floor(r() * (b - a)), full = { name: 'È l’arena più bella di 5ª', theme: 'lavagna', closed: true, ink: true, solids: [], plats: [], spikes: [], spinners: [], spawns: [[100, 300], [400, 300], [700, 300], [1500, 900]] };
  for (let i = 0; i < LIMITS.solids; i++) full.solids.push({ x: n(0, 1600), y: n(0, 900), w: n(0, 1600), h: n(0, 900) });
  for (let i = 0; i < LIMITS.plats; i++) full.plats.push({ x: n(0, 1600), y: n(0, 900), w: n(0, 900), kind: ['fisso', 'crepato', 'mobile'][i % 3] });
  for (let i = 0; i < LIMITS.spikes; i++) full.spikes.push({ x: n(0, 1600), y: n(0, 900), w: n(0, 900) });
  for (let i = 0; i < LIMITS.spinners; i++) full.spinners.push({ x: n(0, 1600), y: n(0, 900) });
  const vive = { ...full, name: 'Vive', plats: full.plats.map((p, i) => ({ ...p, kind: i % 2 ? 'banco' : p.kind })), fans: [0, 1, 2, 3].map((i) => ({ x: i * 300, y: 300, w: 200 + i * 100, h: 260, dir: ['su', 'dx', 'sx'][i % 3] })), wiper: { y: 700 }, desk: { x: 600, y: 640, w: 300, h: 120 } };
  for (const d of [blank(), full, vive, { ...blank(), desk: vive.desk }, { ...blank(), wiper: vive.wiper }]) { const c = encodeArena(d); assert.ok(c.length < 450, String(c.length)); assert.deepEqual(decodeArena(c), cleanDraft(d)); assert.deepEqual(decodeArena(`https://x.it/#arena=${c}\n`), cleanDraft(d)); }
  const c = encodeArena(blank()); assert.ok(buildArena(decodeArena(c)));
  for (const bad of ['', null, 'ciao', c.slice(0, -3), c.slice(3), c.replace(/.$/, (x) => (x === 'A' ? 'Q' : 'A')), 'A'.repeat(60), c + 'AAAA']) if (bad !== c) assert.equal(decodeArena(bad), null, String(bad));
});

test('telefono: il pulsante delle provocazioni non finisce mai su un altro pulsante', () => {
  for (const [w, h] of [[568, 320], [667, 375], [844, 390], [932, 430], [1180, 820], [320, 568], [390, 664], [430, 932]]) for (const size of [0, 50, 100]) for (const dist of [0, 50, 100]) for (const swap of [false, true]) {
    const g = layout(w, h, { t: 0, r: 0, b: 0, l: 0 }, cleanCfg({ size, dist, swap }));
    for (const b of g.btns) assert.ok(Math.hypot(b.x - g.emo.x, b.y - g.emo.y) >= b.r + g.emo.r + 4, `${w}x${h} ${b.name} ${size} ${dist}`);
    assert.ok(g.emo.x > 26 && g.emo.x < w - 26 && g.emo.y > 90 && g.emo.y < h - 26);
  }
});
