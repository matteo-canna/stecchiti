import test from 'node:test';
import assert from 'node:assert/strict';
import * as LO from '../web/js/looks.js';
import * as MA from '../web/js/match.js';
import * as SI from '../web/js/sim.js';
import * as AR from '../web/js/arenas.js';
import * as BO from '../web/js/boss.js';
import * as AN from '../web/js/anno.js';
import { CHARS } from '../web/js/bot.js';
import { THEME_NAMES } from '../web/js/custom.js';
import { LINES, Commento } from '../web/js/commento.js';
import { LINES_EN, ARMI_EN, EN } from '../web/js/inglese.js';
import { cerca, tr, setLang, lang } from '../web/js/lingua.js';
import { sfidaDelGiorno, dayKey, punteggio, cleanGiorno } from '../web/js/giorno.js';
import { addMatch, cleanCareer, unlocked } from '../web/js/carriera.js';
import { encodeVoce, decodeVoce, pezzi, Pezzi, pulisci, CHUNK, MAX_SECS, RATE } from '../web/js/voce.js';
import { FIGURINE } from '../web/js/album.js';
import { EROI } from '../web/js/eroi.js';
import { TEMI } from '../web/js/music.js';

const { Match } = MA, rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const people = (n, o = {}) => { const m = new Match({ rng: rng(5) }); Object.assign(m, o); if (o.gioco) m.setGioco(o.gioco); for (let i = 0; i < n; i++) m.add({ type: 'phone', name: 'g' + i, ink: i, pid: 'g' + i }); return m; };
const go = (m) => { assert.ok(m.start()); while (m.phase !== 'fight') m.tick(); m.sim.nextDrop = 1e9; return m; };

test('uno fa il professore: guida lui il gigante, a turno, e gli altri sono contro', () => {
  const m = people(3, { gioco: 'prof', profUmano: true }); const seen = [];
  for (let i = 0; i < 4; i++) { go(m); seen.push(m.umano); assert.equal(m.sim.fighters.filter((f) => !f.boss).length, 2); assert.ok(!m.sim.fighters.some((f) => f.slot === m.umano)); m.champion = 1; m.bossWon = true; m.closeRound(); }
  assert.equal(new Set(seen.slice(0, 3)).size, 3, 'tutti fanno il prof'); assert.notEqual(seen[3], seen[2]);
  go(m); const f = m.sim.fighters.find((x) => x.boss), x0 = f.x; m.input(m.umano, -1, 0, 0); for (let i = 0; i < 40; i++) m.tick(); assert.ok(f.x < x0 - 60, 'cammina');
  const got = []; m.onEvent = (e) => { if (e.type === 'prof') got.push(e.k); }; for (const [i, b] of BO.TASTI.entries()) { m.boss.cd = [0, 0, 0, 0]; m.input(m.umano, 0, 0, b); m.input(m.umano, 0, 0, 0); for (let k = 0; k < 240; k++) { for (const o of m.sim.fighters) o.hp = o.hpMax; m.tick(); } assert.equal(got.at(-1), BO.MOSSE.mate[i]); }
  const n = got.length; m.boss.cd = [9, 9, 9, 9]; m.input(m.umano, 0, 0, SI.BTN.ATK); for (let k = 0; k < 20; k++) m.tick(); assert.equal(got.length, n, 'serve la ricarica'); assert.equal(m.boss.ready(), 0);
  m.sim.lives = 0; for (const o of m.sim.fighters) if (!o.boss) { m.sim.kill(o, 'colpo'); o.back = false; } m.tick(); assert.equal(m.bossWon, false); assert.ok(m.isChamp(m.get(m.umano))); assert.ok(m.players.filter((p) => p.slot !== m.umano).every((p) => !m.isChamp(p)));
});

test('uno fa il professore: serve almeno un avversario, mai un bot; se esce continua il computer', () => {
  const m = people(1, { gioco: 'prof', profUmano: true }); assert.ok(!m.canStart()); m.addBot(); assert.ok(m.canStart()); go(m); assert.equal(m.get(m.umano).type, 'phone'); m.remove(m.umano); assert.equal(m.umano, null); assert.equal(m.boss.human, null); for (let i = 0; i < 200; i++) m.tick(); assert.ok(m.phase !== 'lobby');
  for (const [k, l] of Object.entries(BO.MOSSE)) { assert.equal(l.length, 4); for (const x of l) { assert.ok(BO.PROFS[k].moves[x] || k, x); assert.ok(BO.MOSSE_NOMI[x]); } }
});

test('due professori insieme: si vince stendendoli tutti e due', () => {
  const m = go(people(2, { gioco: 'anno', mese: 15 })), b = m.sim.fighters.filter((f) => f.boss); assert.equal(b.length, 2); assert.notEqual(m.get(b[0].slot).name, m.get(b[1].slot).name);
  for (let i = 0; i < 300; i++) { for (const f of m.sim.fighters) f.hp = f.hpMax; m.tick(); } assert.equal(m.phase, 'fight'); m.sim.kill(b[0], 'colpo'); m.tick(); assert.equal(m.phase, 'fight'); m.sim.kill(b[1], 'colpo'); m.tick(); assert.equal(m.bossWon, true);
});

test('secondo anno: lo zaino di classe, la fuga dal bidello, l’aiuto', () => {
  let m = go(people(2, { gioco: 'anno', mese: 11 })); assert.equal(m.sim.bags.length, 2); assert.ok(m.foes().every((f) => f.team === 1)); m.sim.score[0] = m.sfida.goal; m.tick(); assert.equal(m.bossWon, true);
  m = go(people(2, { gioco: 'anno', mese: 12 })); let mops = 0, was = null; for (let i = 0; i < 60 * 20; i++) { for (const f of m.sim.fighters) f.hp = f.hpMax; m.tick(); if (m.sim.mop && m.sim.mop !== was) { mops++; was = m.sim.mop; } } assert.ok(mops >= 3, String(mops));
  const a = go(people(2, { gioco: 'anno', mese: 0 })).lives0; m = go(people(2, { gioco: 'anno', mese: 0, aiuto: true })); assert.ok(m.lives0 >= a + 2); m.wave = 9; for (const f of m.foes()) m.sim.kill(f, 'colpo'); m.tick(); assert.equal(m.votoMese, AN.AIUTO_VOTO, 'con l’aiuto il voto si ferma');
  assert.deepEqual(AN.cleanAnno('{"persi":[3,-1,"x"]}').persi.slice(0, 3), [3, 0, 0]);
});

test('sfida del giorno: uguale per tutti, diversa ogni giorno, sempre giocabile', () => {
  const d = new Date(2026, 11, 25, 9), a = sfidaDelGiorno(d), b = sfidaDelGiorno(new Date(2026, 11, 25, 23)); assert.deepEqual(a, b); assert.equal(dayKey(d), '2026-12-25');
  const kinds = new Set(), all = new Set(); for (let i = 0; i < 60; i++) { const s = sfidaDelGiorno(new Date(2027, 0, 1 + i)); kinds.add(s.tipo); all.add(JSON.stringify([s.tipo, s.mut, s.prof, s.arena?.name])); assert.ok(s.mut.length >= 1 && s.mut.every((k) => SI.MUTATORS[k])); assert.ok(!(s.mut.includes('giganti') && s.mut.includes('minuscoli'))); } assert.equal(kinds.size, 5); assert.ok(all.size > 40);
  const run = (day) => { const m = new Match({ rng: rng(1) }); m.replays = false; m.setGioco('giorno'); m.addBot(); m.addBot(); const real = sfidaDelGiorno(day); Object.defineProperty(m, 'sfida', { get: () => real }); assert.ok(m.start()); let t = 0; while (m.phase !== 'final' && t++ < 60 * 300) m.tick(); return m; };
  const types = new Map(); for (let i = 0; types.size < 5; i++) { const day = new Date(2027, 0, 1 + i), s = sfidaDelGiorno(day); if (types.has(s.tipo)) continue; types.set(s.tipo, 1); const m = run(day); assert.equal(m.phase, 'final', s.tipo); assert.ok(m.punti > 0); }
  assert.ok(punteggio({ tipo: 'ondate' }, true, 200, 0) > punteggio({ tipo: 'ondate' }, false, 300, 0)); assert.ok(punteggio({ tipo: 'boss' }, true, 40, 2) > punteggio({ tipo: 'boss' }, true, 90, 2));
  assert.equal(cleanGiorno('{"key":"2020-01-01","best":900}').best, 0); assert.equal(cleanGiorno('x').tries, 0); assert.equal(cleanGiorno(JSON.stringify({ key: dayKey(), best: 900, tries: 2 })).best, 900);
});

test('vestiti: si sbloccano come i cappelli', () => {
  const c = cleanCareer(null); assert.ok(unlocked(1, c, LO.VESTI)); assert.ok(!unlocked(3, c, LO.VESTI)); let r = addMatch({ ...c, vinte: 4 }, { id: 'a', vinto: true, zaini: 4, mani: 700, mese: true }); assert.deepEqual(r.vesti.map((i) => LO.VESTI[i].id), ['guantoni', 'cartella', 'mantello']); assert.equal(r.career.mesi, 1);
  const full = Object.fromEntries(LO.VESTI.filter((v) => v.k).map((v) => [v.k, 1e6])); for (let i = 0; i < LO.VESTI.length; i++) assert.ok(unlocked(i, cleanCareer(full), LO.VESTI), LO.VESTI[i].id);
});

test('urlo: andata e ritorno in pezzi piccoli; dati strani rifiutati', () => {
  const f = Float32Array.from({ length: 20000 }, (_, i) => (i < 3000 ? 0 : 0.4 * Math.sin(i * 0.2))), c = pulisci(f); assert.ok(c.length <= RATE * MAX_SECS + 1); assert.ok(Math.max(...c) > 0.9); assert.ok(Math.abs(c[200]) > 0 || Math.abs(c[201]) > 0);
  const t = encodeVoce(c), p = pezzi(t); assert.ok(p.length <= 4 && p.every((x) => x.length <= CHUNK && JSON.stringify({ t: 'voce', i: 0, n: 4, d: x }).length < 8192)); const P = new Pezzi(); let got = null; p.forEach((d, i) => { got = P.add(i, p.length, d); }); assert.equal(got, t); const back = decodeVoce(t); let err = 0; for (let i = 0; i < back.length; i++) err = Math.max(err, Math.abs(back[i] - c[i])); assert.ok(err < 0.05, String(err));
  assert.equal(pulisci(new Float32Array(9000)), null); for (const bad of [null, 5, '', 'ab', '§'.repeat(300), 'A'.repeat(20000)]) assert.equal(decodeVoce(bad), null); assert.equal(P.add(0, 99, 'x'), null); assert.equal(P.add(-1, 2, 'x'), null); assert.equal(P.add(0, 1, 7), null);
});

test('inglese: tutto quello che il gioco nomina è tradotto', () => {
  const miss = [], need = (...v) => { for (const s of v) if (s && cerca(s) === null) miss.push(s); };
  for (const x of [...LO.INKS, ...LO.HATS, ...LO.VESTI, ...LO.TEAMS, ...LO.EMOTES, ...LO.BOTS]) need(x.name, x.how); for (const x of LO.TALENTI) need(x.name, x.note); for (const x of LO.SPECIALI) need(x.name, x.note, `Molla + ${x.name}`); for (const x of MA.GRUPPI) need(x.name, x.note); for (const x of FIGURINE) need(x.name, x.how); for (const x of Object.values(EROI)) need(x.note, x.name, x.name.toUpperCase() + '!', x.m[0], x.l[0], x.m[0].toUpperCase() + '!', x.l[0].toUpperCase() + '!'); for (const x of LO.LESSONS) need(x.text, `Prova 1 di 7: ${x.text}`);
  for (const x of Object.values(MA.GIOCHI)) need(x.name, x.note); for (const x of MA.GUIDA) need(x.note); for (const x of [...Object.values(SI.WEAPONS), ...Object.values(SI.ITEMS), ...Object.values(SI.MUTATORS)]) need(x.name, x.note);
  for (const a of [...Object.values(AR.MODES).flatMap((m) => m.arenas), ...Object.values(AR.KING).flat(), ...Object.values(AR.ZAINO).flat(), ...Object.values(AR.PALLA).flat(), ...Object.values(AR.CORSA).flat(), AR.AULA]) need(a.name, a.hint); for (const m of Object.values(AR.MODES)) need(m.name, m.note);
  for (const p of Object.values(BO.PROFS)) need(p.name, p.materia); need(...Object.values(BO.MOSSE_NOMI)); for (const m of AN.ANNO) need(m.mese, m.titolo, m.nota, `${m.titolo}. ${m.nota}`, `2° anno, ${m.mese}: ${m.titolo}`, `Comincia ${m.mese.toLowerCase()}`, `${m.mese} superato con 8½!`); for (const c of Object.values(CHARS)) need(c.note); need(...Object.values(THEME_NAMES));
  for (let i = 0; i < 40; i++) need(sfidaDelGiorno(new Date(2027, 2, i)).nota); assert.deepEqual(miss, []);
  for (const [k, v] of Object.entries(EN)) assert.ok(v && !/[àèìòù]/.test(v), k);
});

test('inglese: frasi composte e nomi delle persone', () => {
  assert.equal(cerca('Bocciati! Vince La Preside.'), 'You failed! The Headmistress wins.'); assert.equal(cerca('Marzo superato! '.trim()), 'March passed!'); assert.equal(cerca('Hai vinto tu! Il tuo voto: 9, «Anguilla»'), 'You won! Your grade: 9, “Eel”'); assert.equal(cerca('Torneo, partita 1 di 3: sei 2° con 4 punti'), 'Tournament, match 1 of 3: you’re no. 2 with 4 points'); assert.equal(cerca('1 punto'), '1 point'); assert.equal(cerca('Tutto al buio + Omini giganti'), 'Lights out + Giant stickmen'); assert.equal(cerca('Mago: metti a segno 3 colpi della Furia (1 di 3)'), 'Wizard: land 3 Rage hits (1 of 3)'); assert.equal(cerca('Rosa vince!'), 'Rosa wins!'); assert.equal(cerca('Collegamento lento: 210 ms. Avvicinati al Wi-Fi.'), 'Connection slow: 210 ms. Get closer to the Wi-Fi.');
  setLang('en', false); assert.equal(tr('Annulla '), 'Undo '); assert.equal(tr('Gianfranco'), 'Gianfranco'); assert.equal(tr('12'), '12'); setLang('it', false); assert.equal(tr('Annulla'), 'Annulla'); assert.equal(lang(), 'it');
});

test('telecronaca in inglese: stesse frasi, stessi segnaposto', () => {
  assert.deepEqual(Object.keys(LINES_EN).sort(), Object.keys(LINES).sort()); const slots = (a) => [...new Set(a.join(' ').match(/\{\w\}/g) || [])].sort().join(); for (const k of Object.keys(LINES)) assert.equal(slots(LINES_EN[k]), slots(LINES[k]), k); for (const k of Object.keys(SI.WEAPONS)) if ((!SI.WEAPONS[k].boss || SI.WEAPONS[k].eroe) && !SI.WEAPONS[k].mia) assert.ok(ARMI_EN[k], k);
  const c = new Commento(rng(3), () => 'en'), said = [], m = new Match({ rng: rng(4), onEvent: (e) => { const r = c.on(e, m); if (r) said.push(r.text); } }); m.replays = false; m.setGioco('prof'); m.profKind = 'preside'; m.addBot(); m.addBot(); m.start(); let t = 0; while (m.phase !== 'final' && t++ < 60 * 300) m.tick(); assert.ok(said.some((x) => /the Headmistress/.test(x)), said[0]); for (const x of said) assert.doesNotMatch(x, /undefined|null|\{| è /);
});

test('musica: ogni professore e ogni gioco speciale ha il suo tema', () => { for (const k of [...Object.keys(BO.PROFS), 'zaino', 'cattedra']) assert.ok(TEMI.includes(k), k); });
