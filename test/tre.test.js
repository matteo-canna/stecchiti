import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Match, GIOCHI, GRUPPI, gruppoDi } from '../web/js/match.js';
import { Sim, BTN, DT, WEAPONS, WEAPON_KINDS, setMia } from '../web/js/sim.js';
import { EASY, PALLA, spawnsFor } from '../web/js/arenas.js';
import { SPECIALI, SEGNI, INKS, cleanMossa } from '../web/js/looks.js';
import { cleanArma, colpo, doti, MIE, FOGLIO } from '../web/js/armi.js';
import { Mondo, NOMI, DOTI, MAX_PUNTI, nomeSquadra, giornoN, pulita, nuovoId, aCaso } from '../web/js/mondiale.js';
import { punteggio } from '../web/js/giorno.js';
import { Rimonta, PEZZO, aPezzi, nomeVideo } from '../web/js/spedizione.js';
import { didascalia } from '../web/js/video.js';
import { setLang } from '../web/js/lingua.js';
import { layout, cleanCfg, pick } from '../web/js/padlayout.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const duel = (mossa, x2 = 60, o = {}) => { const s = new Sim(EASY[0], { rng: rng(3), ...o }); s.nextDrop = 1e9; const a = s.addFighter(0, { mossa, team: 0 }), b = s.addFighter(1, { team: 1 }); a.x = a.px = 700; b.x = b.px = 700 + x2; a.y = b.y = EASY[0].solids[0].y; a.facing = 1; b.facing = -1; a.invuln = b.invuln = 0; for (let i = 0; i < 30; i++) s.step(); a.facing = 1; b.facing = 1; s.drain(); const ev = []; return { s, a, b, ev, run(n, held = 0) { for (let i = 0; i < n; i++) { s.setInput(0, 0, 0, held); s.step(); ev.push(...s.drain()); } } }; };
const line = (pts, c = 0) => ({ s: [[c, ...pts]] });

test('mosse speciali: ognuna fa la sua cosa, poi si ricarica', () => {
  let d = duel('gancio', 40); d.run(3, BTN.MOVE); d.run(20); assert.ok(d.b.hp < 100 && d.ev.some((e) => e.type === 'mossa')); assert.ok(d.ev.some((e) => e.type === 'hit' && e.ky < -900), 'lancia in aria');
  const hp = d.b.hp, n = d.ev.filter((e) => e.type === 'mossa').length; d.run(40); d.run(3, BTN.MOVE); d.run(20); assert.equal(d.ev.filter((e) => e.type === 'mossa').length, n, 'non si ripete subito'); d.run(60 * 5); d.run(3, BTN.MOVE); d.run(5); assert.equal(d.ev.filter((e) => e.type === 'mossa').length, n + 1); assert.ok(hp > 0);
  d = duel('scivolata', 150); const x0 = d.a.x; d.run(3, BTN.MOVE); d.run(24); assert.ok(d.a.x > x0 + 120 && d.b.hp < 100);
  d = duel('piroetta', -60); d.b.x = d.b.px = d.a.x - 60; d.run(3, BTN.MOVE); d.run(12); assert.ok(d.b.hp < 100, 'colpisce anche dietro'); assert.ok(d.ev.some((e) => e.type === 'hit' && e.kx < 0));
  d = duel('piroetta', 600); d.s.shots.push({ id: 9, kind: 'colpo', x: d.a.x + 90, y: d.a.y - 50, vx: -900, vy: 0, owner: 1, dmg: 14, kb: 200, r: 4, life: 1, grav: 0 }); d.run(4, BTN.MOVE); assert.ok(d.s.shots.every((q) => q.vx > 0 && q.owner === 0)); assert.equal(d.a.hp, 100);
  d = duel('capriola', 90); d.b.weapon = { kind: 'spada', ammo: 5 }; d.run(3, BTN.MOVE); d.b.atk = { m: { dmg: 90, reach: 40, r: 60, kb: 10, start: 0, active: 0.3, rec: 0.1 }, t: 0, hit: new Set(), weapon: null }; d.run(20); assert.equal(d.a.hp, 100); assert.equal(d.a.weapon?.kind, 'spada'); assert.equal(d.b.weapon, null);
  d = duel('schianto', 110); d.run(3, BTN.MOVE); d.run(60); assert.ok(d.ev.some((e) => e.type === 'slam') && d.b.hp < 100);
  for (const M of SPECIALI) { d = duel(M.id, 500); d.run(3, BTN.MOVE); d.run(150); assert.equal(d.a.sp, null, M.id); assert.ok(d.a.alive && Number.isFinite(d.a.x + d.a.y)); d.run(30); } assert.equal(cleanMossa('boh'), SPECIALI[0].id);
});

test('mosse speciali: si possono spegnere, e nella guida non ci sono', () => {
  const m = new Match({ rng: rng(1) }); m.addBot(); m.addBot(); m.speciali = false; m.start(); assert.ok(m.sim.fighters.every((f) => f.mossa === null)); m.toLobby(); m.speciali = true; m.start(); assert.ok(m.sim.fighters.every((f) => f.mossa)); m.toLobby(); m.guida = true; m.start(); assert.ok(m.sim.fighters.every((f) => f.mossa === null));
});

test('armi disegnate: la forma decide, i valori restano giusti, i dati strani no', () => {
  const lunga = cleanArma(line([26, 60, 236, 60])), corta = cleanArma(line([26, 60, 90, 60])), scar = cleanArma({ s: [[1, ...Array.from({ length: 200 }, (_, i) => (i % 2 ? (i % 4 === 1 ? 10 : 110) : 30 + i))]] });
  assert.ok(colpo(lunga).melee.reach > colpo(corta).melee.reach + 30); assert.ok(colpo(scar).melee.dmg > colpo(corta).melee.dmg + 5); assert.ok(colpo(scar).melee.start > colpo(corta).melee.start + 0.1);
  const r = rng(4); for (let i = 0; i < 300; i++) { const a = cleanArma({ s: Array.from({ length: 1 + Math.floor(r() * 8) }, () => [Math.floor(r() * 8), ...Array.from({ length: 2 + 2 * Math.floor(r() * 30) }, (_, k) => r() * (k % 2 ? 120 : 240))]) }); if (!a) continue; const c = colpo(a), m = c.melee; assert.ok(m.dmg >= 12 && m.dmg <= 42 && m.reach >= 50 && m.reach <= 102 && m.r <= 44 && c.ammo >= 6 && c.ammo <= 10, JSON.stringify(m)); for (const v of Object.values(doti(a))) assert.ok(v >= 0 && v <= 1); assert.deepEqual(cleanArma(JSON.parse(JSON.stringify(a))), a); }
  for (const bad of [null, 5, {}, { s: [] }, { s: [[0, 26, 60]] }, line([26, 60, 30, 61]), { s: 'x' }, { s: [['a', NaN, null]] }]) assert.equal(cleanArma(bad), null);
  const big = cleanArma({ s: Array.from({ length: 99 }, () => [0, ...Array.from({ length: 400 }, (_, k) => (k * 7) % 240)]) }); assert.ok(big.s.length <= FOGLIO.maxStrokes && JSON.stringify(big).length < 2600);
});

test('armi disegnate: cadono in partita, colpiscono e si rompono; nella sfida del giorno no', () => {
  const m = Object.assign(new Match({ rng: rng(6) }), { ripari: false }), art = cleanArma(line([26, 60, 200, 40, 236, 60])); for (let i = 0; i < 2; i++) m.add({ type: 'phone', name: 'g' + i, pid: 'g' + i, ink: i, arma: i ? null : art }); m.start(); assert.deepEqual(m.sim.mie, ['mia0']); assert.equal(WEAPONS.mia0.name, 'L’arma di g0'); assert.ok(!WEAPON_KINDS.includes('mia0'));
  while (m.phase !== 'fight') m.tick(); m.sim.nextDrop = 1e9; let n = 0; for (let i = 0; i < 400; i++) { m.sim.pickups = []; m.sim.dropWeapon(); n += m.sim.pickups[0]?.kind === 'mia0'; } assert.ok(n > 60 && n < 140, String(n));
  const [a, b] = m.sim.fighters; a.weapon = { kind: 'mia0', ammo: 2 }; b.x = b.px = a.x + 60; b.y = a.y; a.facing = 1; b.invuln = 0; b.facing = 1; m.input(0, 0, 0, BTN.ATK); m.tick(); m.input(0, 0, 0, 0); for (let i = 0; i < 40; i++) m.tick(); assert.ok(b.hp < 90); assert.equal(m.get(0).st.w.mia > 5, true);
  m.toLobby(); m.disegnate = false; m.start(); assert.deepEqual(m.sim.mie, []); m.toLobby(); m.disegnate = true; m.setGioco('giorno'); m.start(); assert.deepEqual(m.sim.mie, []); setMia(0, null); assert.equal(MIE.size, 0); assert.equal(WEAPONS.mia0, undefined);
});

test('palla avvelenata: linea, tiro, presa al volo e rientro', () => {
  const s = new Sim(PALLA.facile[0], { rng: rng(2), palla: 3 }); for (let i = 0; i < 4; i++) s.addFighter(i, { team: i % 2 }); for (const f of s.fighters) assert.ok(f.team ? f.x > 800 : f.x < 800); for (let i = 0; i < 90; i++) s.step(); assert.equal(s.pickups.filter((p) => p.kind === 'palla').length, 3);
  const [a, b, c, d] = s.fighters; for (let i = 0; i < 200; i++) { s.setInput(0, 1, 0, 0); s.step(); } assert.ok(a.x < 800, 'non si passa la linea'); s.setInput(0, 0, 0, 0);
  const tiro = (from, to, held = 0, wait = 0) => { s.pickups = s.pickups.filter((p) => p.kind !== 'palla' || Math.abs(p.x - 800) > 5000); s.shots = []; for (const f of s.fighters) { f.weapon = null; f.invuln = 0; f.cool = 0; } to.x = to.px = to.team ? 1200 : 400; from.x = from.px = from.team ? 1000 : 600; to.facing = Math.sign(from.x - to.x); from.weapon = { kind: 'palla', ammo: 1 }; from.facing = Math.sign(to.x - from.x); const o = s.fighters.find((f) => f !== to && f.team === to.team && f.alive); if (o) o.x = o.px = o.team ? 1500 : 100; s.setInput(from.slot, 0, 0, BTN.ATK); for (let i = 0; i < 90; i++) { if (i === 2) s.setInput(from.slot, 0, 0, 0); s.setInput(to.slot, 0, 0, i >= wait ? held : 0); s.step(); } s.setInput(to.slot, 0, 0, 0); for (let i = 0; i < 5; i++) s.step(); };
  tiro(a, b); assert.equal(b.alive, false, 'colpito: fuori'); assert.deepEqual(s.fuori[1], [1]); s.drain();
  tiro(a, d, BTN.BLOCK, 24); const ev = s.drain(); assert.ok(ev.some((e) => e.type === 'presa'), 'presa'); assert.equal(a.alive, false, 'esce chi ha tirato'); assert.ok(b.alive && b.x > 800, 'rientra il compagno ' + JSON.stringify([b.alive, b.x, ev.map((e) => e.type)])); assert.deepEqual(s.fuori, [[0], []]);
  tiro(d, c, BTN.BLOCK, 0); assert.ok(c.alive, 'parata troppo presto: respinge ma non prende'); assert.equal(a.alive, false);
  s.time = 40; s.step(); assert.equal(s.palla.on, false); assert.ok(s.drain().some((e) => e.type === 'linea'));
});

test('palla avvelenata: partite intere tra bot in tutte le palestre, sempre a squadre', () => {
  for (const [k, list] of Object.entries(PALLA)) for (const A of list) { const p = spawnsFor(A); assert.equal(p.length, 8); assert.equal(p.filter((q) => q[0] < 800).length, 4, A.name); }
  for (const mode of ['facile', 'normale', 'difficile']) { const m = new Match({ rng: rng(8) }); m.replays = false; m.mode = mode; m.setGioco('palla'); assert.ok(m.teams); m.target = 3; for (let i = 0; i < 5; i++) m.addBot(); m.start(); assert.ok(!m.sim.ghosts); let t = 0; while (m.phase !== 'final' && t++ < 60 * 700) m.tick(); assert.equal(m.phase, 'final', mode); assert.ok(m.isChamp(m.get(m.champion))); m.setGioco('botte'); m.toLobby(); m.setGioco('botte'); assert.equal(m.teams, false); }
});

test('tre modi di giocare: ogni gioco sta in un gruppo solo', () => { assert.equal(GRUPPI.length, 3); assert.deepEqual(GRUPPI.flatMap((g) => g.giochi).sort(), Object.keys(GIOCHI).sort()); for (const g of Object.keys(GIOCHI)) assert.ok(gruppoDi(g)); });
test('un segno diverso per ogni inchiostro', () => { assert.equal(SEGNI.length, INKS.length); assert.equal(new Set(SEGNI).size, SEGNI.length); });

test('il KO più bello: resta da parte con i nomi di allora, e il video viaggia a pezzi', async () => {
  const m = new Match({ rng: rng(12) }); m.replays = false; m.target = 3; for (let i = 0; i < 3; i++) m.addBot(); m.start(); let t = 0; while (m.phase !== 'final' && t++ < 60 * 600) m.tick(); assert.ok(m.best && m.best.rec.frames.length > 30); setLang('it', false); const txt = didascalia(m.best); assert.match(txt, / stende | da sé/); const n = m.best.people.size; m.remove(m.players[0].slot); assert.equal(m.best.people.size, n); m.start(); assert.equal(m.best, null);
  const data = new Uint8Array(70000).map((_, i) => (i * 31) % 256), p = await aPezzi(new Blob([data], { type: 'video/mp4' })); assert.ok(p.length > 3 && p.every((x) => x.length <= PEZZO)); const R = new Rimonta(); let b = null; p.forEach((d, i) => { b = R.add({ i, n: p.length, d, m: 'video/mp4' }); }); assert.deepEqual(new Uint8Array(await b.arrayBuffer()), data); assert.equal(b.type, 'video/mp4'); assert.equal(nomeVideo('video/mp4'), 'stecchiti-ko.mp4');
  for (const bad of [{ i: 0, n: 9999, d: '' }, { i: -1, n: 2, d: '' }, { i: 0, n: 2, d: 5 }, { i: 1, n: 7, d: 'AA==' }]) assert.equal(R.add(bad), null);
});

test('classifica mondiale: solo numeri, nomi composti, ordine giusto; spenta se manca l’indirizzo', async () => {
  assert.equal(new Mondo('').on, false); assert.equal(NOMI.length, 16); assert.equal(DOTI.length, 16); assert.equal(nomeSquadra(0, 0), 'Gomme Furiose'); assert.equal(nomeSquadra(0, 0, true), 'Furious Erasers'); assert.equal(nomeSquadra(99, -4), 'Gomme Furiose'); assert.ok(nuovoId().length >= 20 && nuovoId() !== nuovoId()); assert.equal(giornoN(new Date(2026, 11, 25, 23, 59)), giornoN(new Date(2026, 11, 25, 0, 1)));
  assert.ok(punteggio({ tipo: 'ondate' }, true, 0, 9) <= MAX_PUNTI); const calls = [], db = { x: { p: 900, n: 2, a: 1, b: 2 }, y: { p: 1500, n: 1, a: 3, b: 3 }, z: { p: 1e9, n: 1, a: 0, b: 0 }, w: { p: 5, n: 1, a: 'ciao', b: 0 } };
  const M = new Mondo('https://db.example/', async (u, o) => { calls.push([u, o.method, o.body]); return { ok: true, json: async () => (o.method ? {} : db) }; }); assert.deepEqual((await M.top(20000)).map((e) => e.id), ['y', 'x']); assert.equal(await M.send(20000, 'abc', { p: 1200, n: 3, ...aCaso(rng(1)) }), true); assert.match(calls[1][0], /^https:\/\/db\.example\/giorno\/20000\/abc\.json$/); assert.deepEqual(Object.keys(JSON.parse(calls[1][2])).sort(), ['a', 'b', 'g', 'n', 'p', 't']);
  assert.equal(await M.send(20000, 'abc', { p: 99999, n: 3, a: 0, b: 0 }), false); assert.equal(calls.length, 2); assert.equal(pulita({ p: 1.5, n: 1, a: 0, b: 0 }), false); const R = JSON.parse(readFileSync(new URL('../mondo/regole.json', import.meta.url))).rules.giorno.$g; assert.match(R.$id.p['.validate'], new RegExp(`<= ${MAX_PUNTI} `));
});

test('telefono: il pulsante Mossa si tocca senza coprire gli altri né la levetta', () => {
  for (const [w, h] of [[568, 320], [667, 331], [844, 342], [390, 664], [375, 550], [1024, 700]]) for (const swap of [false, true]) for (const size of [0, 50, 100]) for (const dist of [0, 50, 100]) {
    const g = layout(w, h, { t: 0, r: 0, b: 0, l: 0 }, cleanCfg({ size, dist, swap })), k = g.btns[4]; assert.equal(pick(g, k.x, k.y), BTN.MOVE); assert.ok(k.r >= 24);
    for (const q of g.btns.slice(0, 4)) assert.ok(Math.hypot(q.x - k.x, q.y - k.y) >= q.r + k.r + 10, `${w}x${h} ${size} ${dist}`); assert.ok(swap ? k.x + k.r <= g.split + 14 : k.x - k.r >= g.split - 14, `${w}x${h} ${swap} ${size} ${dist} ${Math.round(k.x)} ${Math.round(k.r)} ${g.split}`); assert.ok(k.y - k.r >= 40, `alto ${w}x${h} ${size} ${dist} ${Math.round(k.y - k.r)}`);
  }
});
