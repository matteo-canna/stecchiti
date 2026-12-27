import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../web/js/match.js';
import { entra, risultati, sospendi, pronti, ripristina } from '../web/js/sessione.js';
import { encodeProf, decodeProf, cleanProf } from '../web/js/professori.js';
import { Mondo } from '../web/js/mondiale.js';

test('la finale non cambia vincitore, carriera o roster durante ingressi e rientri', () => {
  const m = new Match();
  m.max = 4;
  const { player } = entra(m, { pid: 'io', name: 'Isa' });
  const bot = m.addBot();
  m.addBot(); m.addBot();
  m.start();
  assert.equal(entra(m, { pid: 'altro' }).error, 'pieno');
  m.champion = bot.slot;
  m.closeRound();
  assert.equal(m.phase, 'final');
  const fine = risultati(m, { list: () => [] }, {}, true);
  assert.equal(fine.size, 1);
  assert.equal(fine.get('io').vinto, false);
  assert.equal(entra(m, { pid: 'tardi', name: 'Ora' }).error, 'pieno');
  assert.equal(fine.has('tardi'), false);
  assert.equal(m.addBot(), null);
  m.remove(bot.slot);
  assert.equal(m.get(m.champion), bot);
  player.connected = false;
  assert.equal(entra(m, { pid: 'io', name: 'Nuovo' }).player, player);
  assert.equal(player.name, 'Isa');
  assert.equal(player.connected, true);
  assert.equal(m.open, false);
  m.toLobby();
  assert.equal(entra(m, { pid: 'tardi' }).nuovo, true);
});

for (const type of ['key', 'phone']) test('riprende punti, squadre e bot con ' + type, () => {
  const m = new Match();
  m.setTeams(true);
  const a = m.add({ type, name: 'Ada', pid: type === 'phone' ? 'ada' : null });
  const b = m.addBot();
  m.start();
  a.wins = 2; b.wins = 1; m.nextRound();
  const s = JSON.parse(JSON.stringify(sospendi(m)));
  const n = new Match();
  assert.equal(pronti(n, s), type === 'key');
  if (type === 'phone') entra(n, { pid: a.pid, name: 'Ada' });
  assert.equal(pronti(n, { ...s, t: Date.now() - 901000 }), false);
  assert.ok(ripristina(n, s));
  assert.equal(n.round, 2);
  assert.deepEqual(n.players.map((q) => [q.name, q.wins, q.team, q.bot?.char]),
    m.players.map((q) => [q.name, q.wins, q.team, q.bot?.char]));
  assert.equal(pronti(n, s), false);
});

test('la ripresa legge i salvataggi precedenti e non caccia chi è entrato', () => {
  const m = new Match(), s = { t: Date.now(), gioco: 'botte', round: 3, punti: { keyTastiera: 2, botPippo: 1 } };
  const p = entra(m, { pid: 'ospite' }).player;
  assert.equal(ripristina(m, s), false);
  assert.equal(m.get(p.slot), p);
  m.remove(p.slot);
  assert.ok(ripristina(m, s));
  assert.deepEqual(m.players.map((q) => q.wins), [2, 1]);
});

test('limite dei posti anche dopo rimozioni che lasciano buchi', () => {
  const m = new Match();
  for (let i = 0; i < 8; i++) m.addBot();
  m.max = 4;
  assert.equal(m.start(), false);
  for (let i = 0; i < 4; i++) m.remove(i);
  assert.equal(m.freeSlot(), -1);
  assert.equal(m.addBot(), null);
  m.remove(5);
  assert.equal(m.addBot().slot, 0);
  assert.equal(m.canStart(), true);
});

test('Contagio lascia intatta la preferenza di Botte in entrambi i versi', () => {
  for (const pref of [true, false]) {
    const m = new Match();
    m.setTeams(pref); m.setGioco('contagio'); m.setTeams(!pref);
    assert.equal(m.teams, false);
    m.setGioco('botte');
    assert.equal(m.teams, pref);
  }
});

test('codici dei professori compatibili con tratti da 1 a 300 punti', () => {
  for (const n of [1, 254, 255, 256, 300]) {
    const s = [[2, ...Array.from({ length: 2 * n }, (_, i) => (i * 7) % 120)]];
    const d = cleanProf({ n: 'Prof', i: 5, m: ['salto', 'gessi', 'corsa', 'timbro'], a: { s } });
    const code = encodeProf(d);
    assert.deepEqual(decodeProf('#prof=' + code), d);
    assert.equal(decodeProf(code.slice(1)), null);
  }
});

test('classifica autenticata, credenziale rinnovabile e rifiuto visibile al chiamante', async () => {
  const paths = [];
  let i = 0;
  const db = new Mondo('https://db.example', async (url) => {
    paths.push(url); return { ok: paths.length === 1, json: async () => ({}) };
  }, async () => ({ uid: 'proprietario', getIdToken: async () => 'token/' + (++i) }));
  const r = { p: 42, a: 2, b: 3, n: 1 };
  assert.ok(await db.send(3, 'nomeLocale', r));
  assert.equal(await db.send(3, 'nomeLocale', r), false);
  assert.deepEqual(paths, [1, 2].map((n) => 'https://db.example/giorno/3/proprietario.json?auth=token%2F' + n));
});

test('ripresa del duello con i punteggi già applicati alla scelta dell’arena', () => {
  const m = new Match();
  m.addBot(); m.addBot(); m.start();
  for (const p of m.players) p.wins = m.goal - 1;
  m.nextRound();
  assert.ok(m.duello);
  const n = new Match();
  assert.ok(ripristina(n, sospendi(m)));
  assert.ok(n.duello);
  assert.equal(n.sim.arena.name, m.sim.arena.name);
});

test('Caccia all’eroe conserva ruoli e turni con due eroi e ingressi in ordine inverso', () => {
  const m = new Match(), n = new Match();
  m.setGioco('caccia');
  for (let i = 0; i < 8; i++) entra(m, { pid: 'p' + i, name: 'P' + i });
  m.start(); m.nextRound();
  const s = JSON.parse(JSON.stringify(sospendi(m)));
  for (const p of [...m.players].reverse()) entra(n, p);
  assert.ok(ripristina(n, s));
  assert.deepEqual(sospendi(n).caccia, s.caccia);
  assert.deepEqual(n.cacce, m.cacce);
});
