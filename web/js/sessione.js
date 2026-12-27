// Le connessioni cambiano, l'identità di un partecipante resta la stessa.
import { cleanArma } from './armi.js';
import { INKS, HATS, VESTI, cleanTal, cleanMossa, cleanName, cleanIndex, cleanArt } from './looks.js';

export const idOf = (p) => (p.type === 'phone' ? p.pid : p.type === 'key' ? 'tastiera' : 'bot:' + p.name);

export function entra(match, m) {
  const pid = String(m.pid || '').slice(0, 40);
  if (!pid) return {};
  const old = match.players.find((q) => q.type === 'phone' && q.pid === pid);
  if (!old && m.back) return { error: 'fuori' };
  if (!old && !match.open) return { error: 'pieno' };
  if (old) old.connected = true;
  if (m.back || match.phase !== 'lobby') return { player: old };
  const dati = {
    name: cleanName(m.name) || 'Anonimo', ink: cleanIndex(m.ink, INKS.length),
    hat: cleanIndex(m.hat, HATS.length), veste: cleanIndex(m.veste, VESTI.length),
    art: cleanArt(m.art), tal: cleanTal(m.tal), mossa: cleanMossa(m.mossa), arma: cleanArma(m.arma),
  };
  if (!old) {
    const player = match.add({ type: 'phone', pid, ...dati });
    return player ? { player, nuovo: true } : { error: 'pieno' };
  }
  Object.assign(old, dati, { ink: match.freeInk(dati.ink, old.slot) });
  const f = match.sim.fighters.find((g) => g.slot === old.slot);
  if (f) f.mossa = old.mossa;
  return { player: old };
}

// La pagella e la foto non leggono i posti live né la data di un rientro successivo.
export function pagellaFinale(match) {
  const elenco = match.players.map((p) => Object.freeze({
    slot: p.slot, type: p.type, pid: p.pid, name: p.name, team: p.team, ink: p.ink,
    hat: p.hat, art: p.art, veste: p.veste, wins: p.wins, kos: p.kos,
    danni: Math.round(p.st.dmg), subiti: Math.round(p.st.taken),
    voto: Object.freeze({ ...match.grades.get(p.slot) }), vinto: match.isChamp(p),
  }));
  return Object.freeze({
    elenco: Object.freeze(elenco), vincitore: elenco.find((p) => p.slot === match.champion),
    data: Date.now(), premi: match.premi.map(({ slot, t }) => ({ slot, t })),
  });
}

// Solo chi ha giocato riceve il riepilogo, anche quando si ricollega dopo la finale.
export function risultati(match, imprese, season, libera) {
  const primi = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)]).sort((a, b) => b[1] - a[1]).slice(0, 8));
  const fine = new Map();
  for (const p of match.players) {
    if (p.type !== 'phone') continue;
    const { st, slot } = p, vinto = match.isChamp(p);
    fine.set(p.pid, {
      id: match.id, vinto, ko: p.kos, danni: Math.round(st.dmg), furia: st.fury,
      parate: st.parry, schivate: st.dash, versi: st.emo, mani: Math.round(st.bare),
      zaini: st.zaini, prese: st.prese, mosse: st.mosse, contagi: st.contagi, corse: st.corse,
      mie: Math.round(st.w.mia || 0), imprese: imprese.list(slot),
      mese: match.gioco === 'anno' && match.bossWon === true, voto: match.grades?.get(slot)?.voto ?? 0,
      armi: primi(st.w), vittime: primi(st.v),
      prof: match.sfida?.tipo === 'boss' && vinto && slot !== match.umano,
      torneo: !libera && season.over && season.tour.rows[0]?.id === idOf(p),
    });
  }
  return fine;
}

const chiave = (q) => q.pid ?? q.type + q.name;
export function sospendi(match, t = Date.now()) {
  const { gioco, mode, target, round, teams, players } = match;
  const posti = players.map(({ type, pid, name, ink, hat, veste, tal, mossa, arma, team, bot }) =>
    type === 'phone' ? { type, pid, team } : { type, name, ink, hat, veste, tal, mossa, arma, team, char: bot?.char });
  const caccia = gioco === 'caccia' ? match.prede.map(({ slot, id }) => ({
    idGiocatore: chiave(match.get(slot)), idEroe: id,
  })) : undefined;
  return { v: 1, scuola:match.scuola, t, gioco, mode, target, round, teams, posti, caccia,
    turni: gioco === 'caccia' ? players.filter((q) => match.cacce.has(chiave(q))).map((q) => [chiave(q), match.cacce.get(chiave(q))]) : undefined,
    punti: Object.fromEntries(players.map((q) => [chiave(q), q.wins])),
    nomi: players.filter((q) => q.wins).map((q) => q.name + ' ' + q.wins).slice(0, 4) };
}

// I vecchi salvataggi contengono solo i punti. Non sostituire i presenti né creare telefoni fittizi.
export function composizione(s) {
  if (Array.isArray(s.posti)) return s.posti;
  return Object.keys(s.punti).map((k) => {
    if (k.startsWith('key')) return { type: 'key', name: k.slice(3), hat: 5 };
    if (k.startsWith('bot')) return { type: 'bot', name: k.slice(3) };
    return { type: 'phone', pid: k };
  });
}
export function pronti(match, s) {
  if (!s || !Number.isFinite(s.t) || match.phase !== 'lobby' || Date.now() - s.t >= 900000) return false;
  const posti = composizione(s);
  if (posti.length < (['contagio', 'caccia'].includes(s.gioco) ? 3 : 2) || posti.length > match.max) return false;
  if (!posti.every((q) => q && ['key', 'bot', 'phone'].includes(q.type) && typeof (q.type === 'phone' ? q.pid : q.name) === 'string')) return false;
  const presenti = new Set(match.active().map(chiave)), attesi = new Set(posti.map(chiave));
  return attesi.size === posti.length && presenti.size === match.players.length &&
    [...presenti].every((id) => attesi.has(id)) &&
    posti.every((q) => q.type !== 'phone' || presenti.has(q.pid));
}
export function ripristina(match, s) {
  if (!pronti(match, s)) return false;
  match.scuola=typeof s.scuola==='string' ? s.scuola : null;
  match.setGioco(s.gioco);
  if (typeof s.teams === 'boolean' && !match.teamGame) match.setTeams(s.teams);
  for (const q of composizione(s)) {
    const p = match.players.find((x) => chiave(x) === chiave(q)) ?? match.add(q);
    if (match.teams && (q.team === 0 || q.team === 1)) p.team = q.team;
  }
  match.syncTeams();
  if (s.gioco === 'caccia' && Array.isArray(s.turni)) {
    for (const pair of s.turni) {
      if (Array.isArray(pair) && typeof pair[0] === 'string' && Number.isInteger(pair[1])) match.cacce.set(pair[0], pair[1]);
    }
  }
  return match.riprendi(s);
}
