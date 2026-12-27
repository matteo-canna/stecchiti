// Griglia del report, con semi espliciti per ripetere una partita lunga.
import assert from 'node:assert/strict';
import { Match, GIOCHI } from '../web/js/match.js';
import { seeded } from '../web/js/giorno.js';
import { ANNO } from '../web/js/anno.js';
import { DT } from '../web/js/sim.js';

let tot = 0, ok = 0;
const start = Date.now();
function game(gioco, n, mode, mese = 0) {
  const seed = 26000 + (++tot);
  const m = new Match({ rng: seeded(seed) });
  m.setGioco(gioco);
  Object.assign(m, { mode, target: 3, mese, replays: false });
  for (let i = 0; i < n; i++) m.addBot();
  assert.ok(m.start(), 'Mancata partenza con seme ' + seed);
  let t = 0;
  while (m.phase !== 'final' && t * DT < (gioco === 'contagio' ? 900 : 600)) { m.tick(); t++; }
  const pass = m.phase === 'final' && (m.players.some((p) => m.isChamp(p)) || (m.coop && m.bossWon === false));
  console.log([seed, gioco, n, mode, mese + 1, m.round, Math.round(t * DT), pass ? 'OK' : m.phase,
    m.coop ? +m.bossWon : '-', m.players.map((p) => p.wins).join('/')].join(' '));
  if (pass) ok++;
}
for (const gioco of Object.keys(GIOCHI).filter((g) => !['caccia', 'scorta'].includes(g))) {
  const livelli = gioco === 'giorno' ? ['normale'] : ['facile', 'normale', 'difficile'];
  for (const n of [gioco === 'contagio' ? 3 : 2, 4, 8]) for (const mode of livelli) game(gioco, n, mode);
}
for (let mese = 1; mese < ANNO.length; mese++) game('anno', 4, 'normale', mese);
for (let i = 0; i < 10; i++) game('zaino', 8, 'normale');
for (const gioco of ['caccia', 'scorta']) for (const n of [gioco === 'caccia' ? 3 : 2, 4, 8]) {
  for (const mode of ['facile', 'normale', 'difficile']) game(gioco, n, mode);
}
assert.equal(ok, tot);
console.log(ok, 'su', tot, 'in', Math.round((Date.now() - start) / 1000), 's');
