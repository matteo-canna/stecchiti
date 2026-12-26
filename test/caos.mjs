// Mette in crisi il gioco: comandi assurdi, gente che entra ed esce, giochi e regole a caso. node test/caos.mjs [seme] [secondi]
import { Match, GIOCHI } from '../web/js/match.js';
import { MUTATORS, WEAPON_KINDS } from '../web/js/sim.js';
import { ABILITA, ARMI_TUE } from '../web/js/tuoi.js';
import { TALENTI, SPECIALI, TEAMS } from '../web/js/looks.js';
import { ARMI_BOT } from '../web/js/armi.js';
import { Imprese } from '../web/js/album.js';
import { Commento } from '../web/js/commento.js';
import { Diario } from '../web/js/diario.js';
import { fileURLToPath } from 'node:url';

const casuale = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const TETTI = { shots: 400, pickups: 120, glue: 60, mines: 120, rain: 120 };

/** Una partita impazzita, sempre uguale a parità di seme. Lancia un errore se qualcosa non torna. */
export function caos(seme, passi = 3600) {
  const r = casuale(seme * 31 + 7); for (let i = 0; i < 8; i++) r(); const any = (a) => a[Math.floor(r() * a.length)], I = new Imprese(), C = new Commento(r), D = new Diario(null); let m = null, pid = 0;
  m = new Match({ rng: r, onEvent: (e) => { if (!m || e.replay) return; I.on(e, m); C.on(e, m); D.on(e, m); }, onPhase: (p) => { if (!m) return; if (p === 'count' && m.round === 1) { I.start(); D.reset(); } if (p === 'end') { D.endRound(m); I.endRound(m); C.end(m, TEAMS); } if (p === 'final') { I.endMatch(m); D.endMatch(m, [], 16); } } });
  const regole = () => { m.mode = any(['facile', 'normale', 'difficile']); m.setGioco(any(Object.keys(GIOCHI))); m.target = any([3, 5]); m.mut = any([0, 1, 2]); m.picked = [any(Object.keys(MUTATORS)), any(Object.keys(MUTATORS))]; m.mese = Math.floor(r() * 20); m.profKind = any(['mate', 'ginna', 'scienze', 'preside', 'supplente']); m.profUmano = r() < 0.5; m.guida = r() < 0.1; m.aiuto = r() < 0.3; m.replays = r() < 0.7; m.max = any([4, 6, 8]); m.setTeams(r() < 0.3); for (const k of ['crazy', 'ghosts', 'eventi', 'talenti', 'speciali', 'disegnate', 'gemme', 'ripari', 'oggetti']) m[k] = r() < 0.7; m.ritmo = any([0.6, 1, 1.7]); m.eroeT = any([5, 10, 20]); m.vietate = r() < 0.3 ? WEAPON_KINDS.filter(() => r() < 0.6) : []; };
  regole();
  for (let t = 0; t < passi; t++) {
    const x = r(), p = m.players.length ? any(m.players) : null;
    if (x < 0.02) { if (p) m.input(p.slot, any([-1, 0, 1, NaN, r() * 2 - 1, 'x', null]), any([-1, 0, 1, undefined, r() * 2 - 1]), any([Math.floor(r() * 32), -5, 1e9, '2', null, 2.5])); }
    else if (x < 0.023) { if (r() < 0.5) m.addBot(); else m.add({ type: 'phone', pid: 'p' + pid++, name: 'n' + pid, ink: Math.floor(r() * 9) - 1, hat: 3, tal: any([...TALENTI.map((q) => q.id), 'zz']), mossa: any(SPECIALI).id, eroeMio: r() < 0.5 ? { n: 'Ero' + pid, i: 2, w: any(ARMI_TUE), m: any(Object.keys(ABILITA)), l: any(Object.keys(ABILITA)), a: null } : null, arma: r() < 0.5 ? any(ARMI_BOT) : null }); for (const q of m.players) q.ready = true; }
    else if (x < 0.0242) { if (p) m.remove(p.slot); } else if (x < 0.0255) { if (p) p.connected = !p.connected; }
    else if (x < 0.0265) m.pause('x'); else if (x < 0.03) m.resume(); else if (x < 0.0305) { m.toLobby(); regole(); }
    else if (x < 0.034) { if (m.phase === 'lobby' || m.phase === 'final') m.start(); } else if (x < 0.036) m.skipReplay();
    else if (x < 0.04) { m.openBallot(); m.crowd.add(7); m.vote(any([7, 'p0', 'p1', null]), m.ballotN, Math.floor(r() * 5) - 1); } else if (x < 0.045) { if (p) m.emote(p.slot, any(['balla', 'dormi', 'boh'])); }
    else if (x < 0.0452) { if (m.sim.fighters.length) m.sim.kill(any(m.sim.fighters), any(['colpo', 'vuoto', 'palla'])); } else if (x < 0.0455) m.sim.surprise(any(['luce', 'incendio', 'bidello', 'merenda', 'verifica'])); else if (x < 0.0458) m.sim.dropWeapon(); else if (x < 0.047) { if (p) m.sim.setLag(p.slot, any([0, 90, 1e9, NaN, 'x', null])); }
    m.tick(); if (t % 30) continue; const S = m.sim, qui = `${m.gioco} ${m.phase} passo ${t}`;
    for (const f of S.fighters) for (const k of ['x', 'y', 'vx', 'vy', 'hp', 'fury', 'guard', 'aimX', 'aimY', 'stun', 'lag']) if (!Number.isFinite(f[k])) throw new Error(`${k} non è un numero: ${qui}`);
    for (const [k, n] of Object.entries(TETTI)) if (S[k].length > n) throw new Error(`troppi ${k}: ${S[k].length}, ${qui}`); if (new Set(S.fighters.map((f) => f.slot)).size !== S.fighters.length) throw new Error('due nello stesso posto: ' + qui);
    if (m.phase === 'fight' && S.time > 400) throw new Error('round che non finisce: ' + qui);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const seme = Number(process.argv[2]) || 1, fine = Date.now() + (Number(process.argv[3]) || 30) * 1000, errori = new Map(); let n = 0; while (Date.now() < fine) { const s = seme * 100000 + n++; try { caos(s, 5400); } catch (e) { const k = e.message.replace(/\d+/g, '#'); if (!errori.has(k)) errori.set(k, `seme ${s}\n${e.stack}`); } } console.log(`${n} partite, ${errori.size} errori diversi`); for (const v of errori.values()) console.log(v); process.exit(errori.size ? 1 : 0);
}
