// Schermo grande: tiene la partita, riceve i telefoni, disegna.
import { conferma, dialoghi } from './dialoghi.js';
import { Match, GIOCHI, GRUPPI, gruppoDi, KING_GOAL, ZAINO_GOAL } from './match.js';
import { Commento } from './commento.js';
import { Diario } from './diario.js';
import { ANNO, MESI, AIUTO_DOPO, cleanAnno, reached } from './anno.js';
import { PROFS, MOSSE, MOSSE_NOMI, BOSS_SLOT } from './boss.js';
import { cleanGiorno, dayKey, sfidaDelGiorno } from './giorno.js';
import { Pezzi, decodeVoce } from './voce.js';
import { showFoto, showVideo } from './foto.js';
import { filmaKO, tipoVideo } from './video.js';
import { nomeVideo, aPezzi } from './spedizione.js';
import { Mondo, giornoN, nomeSquadra, aCaso, nuovoId } from './mondiale.js';
import { entra, pagellaFinale, risultati, idOf, sospendi, pronti, ripristina } from './sessione.js';
import { Imprese } from './album.js';
import { Campionato, COLORI, MAX_SQUADRE } from './campionato.js';
import { cleanProf, sameProf, setMio, encodeProf, decodeProf, MAX_PROF } from './professori.js';
import { avvia } from './aggiorna.js';
import { Ritmo } from './ritmo.js';
import { nuovi } from './comandi.js';
import { EROI_IDS, eroeDi } from './eroi.js';
import { cleanEroe, setEroe } from './tuoi.js';
import { segnoSVG, drawArt } from './stickman.js';
import { Season } from './torneo.js';
import { encodeArena, PUBLIC_URL } from './custom.js';
import { Renderer } from './render.js';
import { Sfx } from './audio.js';
import { createHost, DEAD_AFTER } from './net.js';
import { BTN, DT, MUTATORS, WEAPONS, WEAPON_KINDS, DA_LONTANO } from './sim.js';
import { MODES } from './arenas.js';
import { Music } from './music.js';
import { Editor } from './editor.js';
import { votoText } from './pagella.js';
import { ART, INKS, TEAMS, LESSONS, EMOTES } from './looks.js';
import { tr, lang, cambioLingua, watchPage } from './lingua.js';
import qrcode from '../vendor/qrcode.mjs';

const $ = (id) => document.getElementById(id);
watchPage(); dialoghi();
const canvas = $('view'), renderer = Object.assign(new Renderer(canvas), { sopra: $('sopra') }), sfx = new Sfx(), music = new Music(sfx);
const store = { get(k) { try { return localStorage.getItem('stecchiti.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('stecchiti.' + k, v); } catch { /* fa niente */ } } };
const pads = new Map(); // id connessione -> { slot, seen, last }
let net = { mode: 'attesa', send() {}, close() {}, call() {} };

const season = new Season(store.get('classifica'));
const diario = new Diario(store.get('diario'), store.get('guai')), anno = cleanAnno(store.get('anno'));
const sciolta = () => !!match.festa || match.coop || match.guida; // partite che non toccano classifica e tornei
let fotogramma = 16;
const imprese = new Imprese(), camp = new Campionato(store.get('campionato')); let campF = null; const saveCamp = () => store.set('campionato', JSON.stringify(camp));
const saveSeason = () => store.set('classifica', JSON.stringify(season));
// Un errore non deve fermare la serata: si annota nel riepilogo e si va avanti.
function guaio(e, dove) { if (diario.guaio(e, dove)) { console.error(e); store.set('guai', JSON.stringify(diario.guai)); } }
addEventListener('error', (e) => guaio(e.error || e.message, 'pagina')); addEventListener('unhandledrejection', (e) => guaio(e.reason, 'promessa'));
let finale, gains = new Map(), ends = new Map(); // fine partita: punti presi e riassunto per la carriera sul telefono
function closeMatch() {
  finale = pagellaFinale(match);
  gains = sciolta() ? new Map() : season.close(match.players.map((p) => ({ id: idOf(p), name: p.name, ink: p.ink, bot: p.type === 'bot', team: p.team, champ: match.isChamp(p), wins: p.wins, kos: p.kos, dmg: p.st.dmg })));
  saveSeason(); campF = null; if (!sciolta() && camp.on) { const r = camp.close(match.players.filter((p) => p.type === 'phone').map((p) => ({ pid: p.pid, gain: gains.get(idOf(p)) ?? 0, champ: match.isChamp(p) })), dayKey()); if (r) { campF = camp.table.map((q) => `${q.n} ${q.pt}`).join(', '); saveCamp(); } }
  if (!match.festa && match.gioco === 'anno') { const i = match.mese; if (match.bossWon) { anno.voti[i] = Math.max(anno.voti[i], match.votoMese); anno.persi[i] = 0; } else anno.persi[i]++; store.set('anno', JSON.stringify(anno)); }
  if (match.gioco === 'giorno') { const g = oggi(); g.record = match.punti > g.best; if (match.punti >= g.best) g.n = Math.max(1, Math.min(8, match.players.length)); g.best = Math.max(g.best, match.punti); g.tries++; store.set('giorno', JSON.stringify(g)); }
  diario.endMatch(match, [...pads.values()].filter((p) => p.slot !== null && p.rs?.length).map((p) => ({ avg: p.rs.reduce((a, b) => a + b, 0) / p.rs.length, max: Math.max(...p.rs) })), fotogramma); store.set('diario', JSON.stringify(diario.list));
  ends = risultati(match, imprese, season, sciolta());
}
// ---------- telecronaca: voce del browser, se parla italiano, e scritta in basso
const cronaca = new Commento(Math.random, lang), voce = { on: true };
let detto = { t: 0, pri: 0 };
function racconta(r, anyway = false) {
  if (!r || !voce.on) return;
  const now = performance.now(), age = now - detto.t; if (!anyway && age < (r.pri > detto.pri ? 900 : r.pri === 3 ? 1800 : 3600)) return;
  detto = { t: now, pri: r.pri }; $('detto').textContent = r.text; for (const c of lontani()) net.send(c, { t: 'detto', v: r.text }); $('detto').hidden = false; clearTimeout(racconta.off); racconta.off = setTimeout(() => { $('detto').hidden = true; }, 2600);
  const S = window.speechSynthesis, v = S?.getVoices().find((q) => q.lang.toLowerCase().startsWith(lang())); if (!v || !sfx.ctx) return;
  S.cancel(); const u = new SpeechSynthesisUtterance(r.text); u.voice = v; u.lang = v.lang; u.rate = 1.15; u.pitch = 1.05; u.volume = 0.95; S.speak(u);
}
let editor = null, riprendendo = false;
const match = new Match({
  onEvent(e) {
    renderer.onEvent(e, match); sfx.play(e);
    if (e.replay) return;
    if(e.type==='perfetta') racconta({text:tr('Neanche un graffio!'),pri:3});
    if(e.type==='riparorotto') racconta({text:tr('E il banco chi lo ripaga?'),pri:2});
    racconta(cronaca.on(e, match)); spiegazioni(e); diario.on(e, match); imprese.on(e, match);
    if (e.type === 'furyfull') buzz(e.slot, 180, 'furia');
    if (e.type === 'eroe') buzz(e.slot, 300, 'furia'); if (e.type === 'eroefine' || e.type === 'furyout') buzz(e.slot, 60, 'carica');
    if (e.type === 'charged') buzz(e.slot, 25, 'carica');
    if (e.type === 'hit') buzz(e.slot, Math.min(90, 20 + e.dmg * 2), 'colpo');
    if (e.type === 'ko') { buzz(e.slot, 250, 'ko'); const by = e.by !== null ? match.get(e.by >= 90 && match.umano !== null ? match.umano : e.by) : null; if (by?.urlo) sfx.voce(by.urlo); }
    if(e.type==='perfetta') buzz(e.slot,45,'parata');
    if (e.type === 'parry') buzz(e.slot, 30, 'parata');
    if (e.type === 'arrivo' || e.type === 'presa') buzz(e.slot, 160, 'furia');
  },
  onPhase(p) {
    this.faseFesta?.(p);
    if (p === 'replay') renderer.clearFx();
    if (p !== 'lobby' && editor?.open) editor.hide();
    if (p !== 'lobby' && $('import-prof').open) $('import-prof').close();
    if (p !== 'lobby') $('regole').hidden = $('armeria').hidden = true;
    if (p !== 'lobby') { news = ''; paintNotice(); }
    if (p !== 'lobby') $('classifica').hidden = $('condividi').hidden = true;
    if (p !== 'lobby') $('opzioni').hidden = true;
    if (p !== 'final') $('foto').hidden = true;
    if (p !== 'lobby') $('anno').hidden = true;
    if (p !== 'lobby') $('altro').hidden = $('lontani').hidden = $('camp').hidden = true; if (p !== 'final') $('mondo').hidden = true;
    if (p === 'count') {
      clip = null; finale = null; ends.clear();
      $('b-video').textContent = 'Video del KO';
    }
    if (p === 'count' && match.round > 1 && !sciolta()) store.set('sospesa', JSON.stringify(sospendi(match)));
    if (p === 'count' && match.round === 1 && !riprendendo) scorda();
    if (p === 'final') scorda();
    if (p === 'count' && match.round === 1) { diario.reset(); imprese.start(); for (const q of pads.values()) q.rs = []; }
    if (p === 'end') { diario.endRound(match); imprese.endRound(match); const r = cronaca.end(match, TEAMS); setTimeout(() => racconta(r, true), 1500); }
    if (p === 'count' && match.round === 1 && !sciolta()) { season.begin(match.tour); saveSeason(); }
    if (p === 'final') { imprese.endMatch(match); closeMatch(); sfx.play({ type: 'win' }); }
    if (p === 'end') sfx.play({ type: 'join' });
    queueMicrotask(refresh);
  },
  onPlayers: () => queueMicrotask(refresh),
});
renderer.setSim(match.sim); match.nomeBot = tr;

// ---------- telefoni
const padOf = (slot) => { for (const [id, p] of pads) if (p.slot === slot) return id; return null; };
const buzz = (slot, ms, k) => { const c = padOf(slot); if (c === null) return; const p = pads.get(c), now = performance.now(); if (k === 'colpo' && now - (p.bz || 0) < 90) return; p.bz = now; net.send(c, { t: 'buzz', ms, k }); };
const usedInks = () => match.players.map((p) => p.ink);
const lontani = () => [...pads].filter(([, p]) => p.guarda).map(([c]) => c); // schermi in altre case
const hello = (c) => net.send(c, { t: 'ciao', used: usedInks(), full: !match.open, attesa: match.phase !== 'lobby' });

function onMsg(c, m) { try { ricevi(c, m); } catch (e) { guaio(e, 'messaggio'); } }
function ricevi(c, m) {
  const pad = pads.get(c);
  if (!pad || !m || typeof m !== 'object') return;
  pad.seen = performance.now();
  const pl = pad.slot !== null ? match.get(pad.slot) : null;
  switch (m.t) {
    case 'festa': if(pl) match.festa?.azione(match,pl.slot,m); break;
    case 'ping': pad.rtt = Number.isFinite(m.r) ? Math.min(5000, Math.max(0, m.r)) : null; if (pad.rtt !== null) { (pad.rs ||= []).push(pad.rtt); if (pad.rs.length > 600) pad.rs.splice(0, 300); if (pl) match.sim.setLag(pl.slot, pad.rtt); } net.send(c, { t: 'pong', n: m.n }); break;
    case 'foto': if (match.phase === 'final') net.send(c, { t: 'foto', d: fotoData() }); break;
    case 'prof': if (pl && match.phase === 'lobby') { const d = cleanProf(m.d); if (d) addProf(d); } break;
    case 'eroe': if (pl) { pl.eroeMio = cleanEroe(m.d); if (match.phase === 'lobby' && match.sim.fighters.find((q) => q.slot === pl.slot)?.eroe?.startsWith('tuo')) prova(pl, 'mio'); } break;
    case 'prova': if (pl && match.phase === 'lobby') prova(pl, m.v); break;
    case 'camp': if (pl && match.phase === 'lobby' && camp.on) { camp.next(pl.pid); saveCamp(); schiera(); refresh(); if (!$('camp').hidden) paintCamp(); } break;
    case 'video': if (match.phase === 'final' && match.best && !pad.film) { pad.film = true; mandaVideo(c, m.r).catch(() => net.send(c, { t: 'video', r: m.r, no: 1 })).finally(() => { pad.film = false; }); } break;
    case 'dove': if (pl && !(pad.seen - pad.dove < 900)) { pad.dove = pad.seen; renderer.spot(pl.slot); } break;
    case 'voce': if (pl) { if (m.n === 0 || match.phase === 'final') { pl.urlo = pad.pz = null; break; } const t = (pad.pz ||= new Pezzi()).add(m.i, m.n, m.d); if (t) pl.urlo = decodeVoce(t); } break;
    case 'emo': if (pl) match.emote(pl.slot, String(m.v)); break;
    case 'guarda': if (!pl) { pad.crowd = true; pad.last = ''; match.crowd.add(c); refresh(); } break;
    case 'voto': match.vote(pl ? 'p' + pl.slot : c, m.id, m.i); break;
    case 'tifo': if (pad.crowd && !(pad.seen - pad.tifo < 500)) { pad.tifo = pad.seen; const e = { type: 'tifo', v: !!m.v }; renderer.onEvent(e, match); sfx.play(e); } break;
    case 'in': if (pl) for (const [x, y, b] of nuovi(pad, m)) match.input(pl.slot, x, y, b); break;
    case 'join': {
      if (pl && pl.pid !== m.pid) return;
      const { player: p, error, nuovo } = entra(match, m);
      if (!p) {
        if (error === 'fuori') hello(c);
        if (error) net.send(c, { t: error });
        return;
      }
      if(Number.isInteger(m.livello))p.stile=Math.min(3,Math.max(0,Math.floor(m.livello/2)));
      const old = padOf(p.slot);
      if (old !== null && old !== c) { pads.get(old).slot = null; net.close(old); }
      if (nuovo) sfx.play({ type: 'join' });
      schiera(); pad.slot = p.slot; pad.last = ''; pad.crowd = false; match.crowd.delete(c);
      refresh(); break;
    }
    case 'pronto': if (pl && match.phase === 'lobby') { pl.ready = !!m.v; refresh(); match.checkReady(); } break;
    case 'ancora': if (pl && match.phase === 'final') again(!!m.aiuto && canHelp()); break;
    case 'classe': if (pl && (match.phase === 'final' || match.paused)) backToLobby(); break;
    case 'pausa': if (pl) { if (m.v) match.pause(pl.name); else match.resume(); } break;
    case 'salta': if (pl) match.skipReplay(); break;
    case 'squadra': if (pl) match.swapTeam(pl.slot); break;
    case 'esci': if (pl) { pad.slot = null; pl.connected = false; match.remove(pl.slot); hello(c); net.send(c, { t: 'fuori' }); } break;
  }
}
/** Prima della partita si può provare un supereroe: `v` è il suo nome, 'mio' per quello disegnato, vuoto per tornare omini. */
function prova(p, v) {
  const f = match.sim.fighters.find((q) => q.slot === p.slot); if (!f || !f.alive) return; const id = v === 'mio' ? setEroe(p.slot, p.eroeMio) : EROI_IDS.includes(v) ? v : null; if (id) match.sim.trasforma(f, id, 60); else match.sim.torna(f);
}
function lost(c) {
  const pad = pads.get(c); pads.delete(c); if (pad?.guarda) queueMicrotask(refresh); if (match.crowd.delete(c)) queueMicrotask(refresh);
  const pl = pad && pad.slot !== null ? match.get(pad.slot) : null;
  if (!pl) return;
  pl.connected = false; pl.gone = performance.now(); match.sim.setInput(pl.slot, 0, 0, 0);
  refresh();
}
setInterval(() => {
  const now = performance.now();
  for (const [c, p] of pads) if (now - p.seen > DEAD_AFTER) { net.close(c); lost(c); }
  for (const p of [...match.players]) if (match.phase !== 'final' && !p.connected && now - p.gone > (match.phase === 'lobby' ? 8000 : 25000)) match.remove(p.slot);
}, 700);

// Stato sintetico per ogni telefono, inviato solo quando cambia.
setInterval(pushState, 90);
function pushState() {
  for (const [c, pad] of pads) {
    const p = pad.slot !== null ? match.get(pad.slot) : null;
    if (pad.guarda) { const s = schermo(), j = JSON.stringify(s); if (j !== pad.last) { pad.last = j; net.send(c, s); } continue; }
    if (!p) {
      if (!pad.crowd) continue;
      const s = { t: 'pubblico', fase: match.phase, posto: match.open, urna: urn(c), n: match.players.length }, j = JSON.stringify(s);
      if (j !== pad.last) { pad.last = j; net.send(c, s); }
      continue;
    }
    const capo = p.slot === match.umano, f = match.sim.fighters.find((g) => g.slot === (capo ? BOSS_SLOT : p.slot));
    const champ = match.phase === 'final' ? finale.vincitore : null;
    const s = { t: 'stato', festa: match.festa?.scheda(match,p.slot), partita: match.phase === 'lobby' ? null : match.id, fase: match.phase, gioco: match.gioco, malato: !!f?.malato && match.phase === 'fight', camp: camp.on && p.type === 'phone' ? camp.of(p.pid)?.n ?? '' : null, campF: match.phase === 'final' ? campF : null, nome: p.name, ink: p.ink, hat: p.hat, pronto: p.ready, hp: f ? Math.ceil((f.hp * 100) / f.hpMax) : 0, vivo: !!f?.alive, eroe: f?.eroe ? { n: eroeDi(f.eroe).name, t: f.eroeT > 1e6 ? 0 : Math.max(1, Math.ceil(f.eroeT)), f: f.eroeT > 1e6 ? match.sim.time < 6 : f.eroeT > f.eroeMax - 4, m: eroeDi(f.eroe).m, l: eroeDi(f.eroe).l, v: !!eroeDi(f.eroe).volo } : null, male: f?.male > 0 ? Math.ceil(f.male) : 0, lp: !f || !(f.lcd > 0), furiaT: f?.fury >= 100 ? Math.max(1, Math.ceil(f.furyT)) : 0, arma: capo || f?.eroe ? null : f?.weapon?.kind ?? null, armaN: capo || !f?.weapon || f.eroe ? '' : WEAPONS[f.weapon.kind]?.name ?? '', mossa: capo ? null : f?.mossa ?? null, mp: !f || f.mcd <= 0, video: match.phase === 'final' && !!match.best && !!tipoVideo(), mosse: capo ? MOSSE[match.profKind].map((k, i) => (f?.eroe && i > 1 ? eroeDi(f.eroe)[i === 2 ? 'm' : 'l'][0] : MOSSE_NOMI[k])) : null, pronte: capo ? match.boss?.ready() ?? 0 : 0, aiuto: canHelp(), risultato: match.phase === 'final' && match.gioco === 'giorno' ? risultato() : null, colpi: f?.weapon?.ammo ?? 0, vit: match.phase === 'lobby' ? '' : match.coop ? `Vite: ${match.sim.lives ?? 0}` : match.gioco === 'cattedra' ? `${p.wins} di ${match.goal} s` : match.aCasa ? `${p.wins} di ${match.goal}` : punti(p.wins), torna: !!f?.back && !f.alive, spettro: !!f?.ghost, zaino: match.phase !== 'fight' || !f ? 0 : match.sim.tesoro ? (match.sim.porta(f) ? 2 : 0) : +match.sim.carries(f), guida: (match.guida || match.gioco === 'palla') && (match.phase === 'count' || (match.phase === 'fight' && match.sim.time < 7)) ? (match.guida ? match.sim.arena.hint : 'Colpisci tira la palla, Para la prende al volo') : null, servono: needed(), n: match.active().length, esito: match.phase !== 'final' ? null : match.coop ? (capo ? (match.bossWon ? 'La classe ti ha mandato al tappeto!' : 'Hai vinto tu! Classe bocciata.') : esitoSfida()) : match.isChamp(p) ? (p.team !== null ? 'Avete vinto voi!' : 'Hai vinto tu!') : champ ? `Vince ${champ.team !== null ? 'la squadra ' + TEAMS[champ.team].name : champ.name}.` : '', io: match.isChamp(p), furia: Math.floor(f?.fury ?? p.fury), pausa: match.paused?.name ?? null, prova: match.phase === 'lobby' ? match.lesson(p) : null, squadra: p.team, voto: match.phase === 'final' && match.grades?.has(p.slot) ? { v: votoText(match.grades.get(p.slot).voto), t: match.grades.get(p.slot).titolo, n: match.grades.get(p.slot).nota } : null, urna: match.canVote(p) ? urn('p' + p.slot) : null, serie: match.phase === 'final' ? standing(p) : null, ancora: match.phase === 'final' ? againText() : null, fine: match.phase === 'final' ? ends.get(p.pid) ?? null : null, used: usedInks() };
    const j = JSON.stringify(s);
    if (j !== pad.last) { pad.last = j; net.send(c, s); }
  }
}

// ---------- schermi in altre case: vedono e sentono in diretta quello che succede qui
let far = null;
const stato = (p) => (!p.connected ? 'scollegato…' : p.type === 'bot' ? p.bot.c.note : p.type === 'key' ? 'tastiera' : p.ready ? 'pronto!' : `si scalda ${match.lesson(p)}/${LESSONS.length}`);
function schermo() {
  const fin = match.phase === 'final' && match.grades ? { ...fotoData(), s: $('fin-s').textContent } : null; if (fin) fin.g = fin.g.map(({ n, i, v, k }) => ({ n, i, v, k }));
  return { t: 'schermo', fase: match.phase, gioco: GIOCHI[match.gioco].name, nota: GIOCHI[match.gioco].note, url: net.url, max: match.max, posti: match.players.map((p) => ({ n: p.name, i: p.ink, s: stato(p) })), pausa: match.paused ? match.paused.name || '' : null, fin };
}
function trasmetti(c) {
  if (lontani().length > 3) { net.send(c, { t: 'pieno' }); setTimeout(() => net.close(c), 400); return; }
  if (!far) { const v = canvas.captureStream(30).getVideoTracks(); for (const t of v) t.contentHint = 'motion'; far = new MediaStream([...v, ...(sfx.stream()?.getAudioTracks() ?? [])]); }
  net.call(c, far, (pc) => { for (const s of pc.getSenders()) if (s.track?.kind === 'video') { const q = s.getParameters(); if (!q.encodings?.length) continue; Object.assign(q.encodings[0], { maxBitrate: 3.5e6, maxFramerate: 30, scaleResolutionDownBy: Math.max(1, canvas.width / 1280) }); q.degradationPreference = 'maintain-framerate'; s.setParameters(q).catch(() => {}); } });
  refresh();
}
const linkLontani = () => { const u = new URL('guarda.html', location.href); u.search = ''; u.hash = net.code; return u.href; };

// ---------- video del KO più bello
let clip = null;
function video() {
  if (clip) return clip;
  const job = filmaKO(match.best, sfx).catch(() => null).then((b) => {
    if (!b && clip === job) clip = null;
    return b;
  });
  return clip = job;
}
async function mandaVideo(c, r) {
  const id = match.id;
  net.send(c, { t: 'video', r, attesa: 1 });
  const b = await video();
  if (!b) return net.send(c, { t: 'video', r, no: 1 });
  const p = await aPezzi(b);
  for (let i = 0; i < p.length && pads.has(c) && id === match.id && match.phase === 'final'; i++) {
    net.send(c, { t: 'video', r, i, n: p.length, m: b.type, d: p[i] });
    if (i % 6 === 5) await new Promise((ok) => setTimeout(ok, 50));
  }
}

const urn = (who) => (match.ballot ? { id: match.ballot.id, o: match.ballot.o, m: match.ballot.votes.get(who) ?? null } : null);
const punti = (n) => `${n} ${n === 1 ? 'punto' : 'punti'}`;
const needed = () => (match.gioco === 'prof' && match.profUmano ? 2 : match.coop ? 1 : match.minimo);
const canHelp = () => match.phase === 'final' && match.gioco === 'anno' && match.bossWon === false && anno.persi[match.mese] >= AIUTO_DOPO;
let giorno = cleanGiorno(store.get('giorno'));
function oggi() { if (giorno.key !== dayKey()) giorno = cleanGiorno(null); return giorno; }
function risultato() {
  const M = match.sfida, data = new Date().toLocaleDateString(lang() === 'en' ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long' }), muts = M.mut.map((k) => tr(MUTATORS[k].name)).join(' + '), n = match.players.filter((p) => p.type !== 'bot').length;
  return `${tr('Stecchiti!')} ${tr('Sfida del giorno')}, ${data} (${muts})\n${tr(`${match.punti} punti`)}, ${tr(`in ${n}`)}. ${tr('Fate di meglio:')} ${location.protocol === 'https:' ? location.origin + location.pathname : PUBLIC_URL}`;
}
const primo = () => match.mese < MESI;
function esitoSfida() {
  const w = match.bossWon, M = match.sfida;
  if (match.gioco === 'giorno') return `${match.punti} punti. ${oggi().record ? 'È il vostro record di oggi!' : `Il vostro record di oggi: ${oggi().best}.`}`;
  if (match.gioco === 'anno') return w ? `${M.mese} superato con ${votoText(match.votoMese)}!${match.mese % MESI === MESI - 1 ? ' Buone vacanze!' : ''}` : `Bocciati! ${M.mese} si ripete.`;
  const chi = match.prof?.chi || PROFS[M.prof].name; return w ? `Promossi! ${chi} è al tappeto.` : `Bocciati! Vince ${chi}.`;
}
// Ancora una: nell'anno scolastico, se è andata bene, si passa al mese dopo.
function again(help = false) { if(match.festa)return; match.aiuto = help === true; if (match.gioco === 'anno' && match.bossWon && match.mese < ANNO.length - 1) match.mese++; match.guida = false; match.start(); }
const againText = () => (match.gioco === 'anno' ? (!match.bossWon ? 'Riprova' : match.mese === MESI - 1 ? 'Avanti: secondo anno' : match.mese < ANNO.length - 1 ? `Avanti: ${ANNO[match.mese + 1].mese}` : 'Rifai gli esami') : match.gioco === 'giorno' ? 'Riprovate' : !season.tour || sciolta() ? 'Rivincita' : season.over ? 'Nuovo torneo' : 'Prossima partita');
function standing(p) {
  const w = sciolta() ? null : season.place(idOf(p)); if (!w) return null;
  if (season.over) return w.pos === 1 ? 'Hai vinto il torneo!' : `Torneo finito: sei ${w.pos}° con ${punti(w.pts)}`;
  return season.tour ? `Torneo, partita ${season.tour.n} di ${season.tour.total}: sei ${w.pos}° con ${punti(w.pts)}` : `In classifica sei ${w.pos}° con ${punti(w.pts)}`;
}

// ---------- pannelli
let inksSent = '';
function refresh() {
  const ph = match.phase;
  document.body.classList.toggle('lotta', ph !== 'lobby' && ph !== 'final');
  $('pausa').hidden = !match.paused; if (match.paused) $('pausa-chi').textContent = match.paused.name ? `L’ha chiesta ${match.paused.name}` : '';
  document.body.classList.toggle('ferma', !!match.paused); document.body.classList.toggle('corsa', match.gioco === 'corsa');
  const ij = usedInks().join() + '/' + match.open; // chi sta ancora scegliendo vede gli inchiostri occupati
  if (ij !== inksSent) { inksSent = ij; for (const [c, p] of pads) if (p.slot === null && !p.guarda) hello(c); }
  $('lobby').hidden = ph !== 'lobby' || !!editor?.open; $('finale').hidden = ph !== 'final'; $('b-pause').hidden = ph === 'lobby' || ph === 'final' || !!match.paused; $('b-skip').hidden = ph !== 'replay';
  document.body.classList.toggle('classe', ph === 'lobby');
  const ul = $('posti'); ul.replaceChildren();
  ul.classList.toggle('fitti', match.players.length > 5); $('quanti').textContent = `${match.players.length} di ${match.max}`;
  if (!match.players.length) ul.append(Object.assign(document.createElement('li'), { className: 'libero', textContent: 'Ancora nessuno' }));
  for (const p of match.players) {
    const li = document.createElement('li');
    li.style.setProperty('--c', INKS[p.ink].ink);
    const n = document.createElement('span'), s = document.createElement('span');
    n.className = 'nome'; n.append(segnoSVG(p.ink), p.name); s.className = 'stato';
    s.textContent = !p.connected ? 'scollegato…' : p.type === 'bot' ? p.bot.c.note : slow(p) ? 'collegamento lento' : p.type === 'key' ? 'tastiera' : p.ready ? 'pronto!' : match.lesson(p) < LESSONS.length ? `si scalda ${match.lesson(p)}/${LESSONS.length}` : 'sa tutto';
    if (p.ready && p.type === 'phone') li.className = 'pronto';
    li.append(n);
    if (p.team !== null) { const t = Object.assign(document.createElement('button'), { className: 'squadra', textContent: TEAMS[p.team].name, onclick: () => match.swapTeam(p.slot) }); t.style.setProperty('--s', TEAMS[p.team].color); t.setAttribute('aria-label', `${p.name} è nelle ${TEAMS[p.team].name}: cambia squadra`); li.append(t); }
    li.append(s);
    if (p.type !== 'phone' || !p.connected) { const b = document.createElement('button'); b.textContent = 'togli'; b.setAttribute('aria-label', `Togli ${p.name}`); b.onclick = () => { if (p.type === 'key') keySlot = null; match.remove(p.slot); }; li.append(b); }
    ul.append(li);
  }
  const n = match.active().length, gc = match.gioco;
  $('b-scuola').textContent=gc==='botte'&&Object.hasOwn(SCUOLA,match.scuola)?tr(SCUOLA[match.scuola].name):tr('Arene');
  const gr = gruppoDi(gc); for (const b of $('gruppi').children) b.setAttribute('aria-pressed', b.dataset.k === gr.id); for (const b of $('giochi').children) { b.setAttribute('aria-pressed', b.dataset.g === gc); b.hidden = !gr.giochi.includes(b.dataset.g); }
  $('b-lontani').hidden = net.mode !== 'p2p' || !canvas.captureStream; $('b-mondo').hidden = !mondo.on; $('lo-nota').textContent = lontani().length ? `Schermi collegati: ${lontani().length}` : '';
  $('r-teams').hidden = $('r-target').hidden = $('r-tour').hidden = match.coop; $('r-teams').hidden ||= match.teamGame || ['contagio', 'caccia'].includes(gc); $('r-target').firstElementChild.textContent = gc === 'cattedra' ? 'Vince chi comanda per' : gc === 'scorta' ? 'Vince chi porta alla base' : gc === 'zaino' ? 'Vince chi porta a casa' : 'Vince chi arriva a';
  $('gioco-nota').textContent = gc === 'anno' || gc === 'prof' ? '' : GIOCHI[gc].note; $('b-mese').hidden = gc !== 'anno'; $('b-mese').textContent = `${primo() ? '' : '2° anno, '}${ANNO[match.mese].mese}: ${ANNO[match.mese].titolo}`; $('b-umano').hidden = gc !== 'prof'; $('b-umano').setAttribute('aria-pressed', match.profUmano); $('b-prof-link').hidden = $('b-prof-via').hidden = gc !== 'prof' || match.profKind !== 'mio'; $('modi-box').hidden = gc === 'giorno';
  if (gc === 'giorno') { const M = sfidaDelGiorno(); $('gioco-nota').replaceChildren(...[M.nota, `Regole di oggi: ${M.mut.map((k) => MUTATORS[k].name).join(' + ')}`, oggi().tries ? `Il vostro record di oggi: ${oggi().best}.` : 'Oggi non l’avete ancora provata.'].map((t) => Object.assign(document.createElement('span'), { textContent: t }))); } $('profs').hidden = gc !== 'prof'; for (const b of $('profs').children) b.setAttribute('aria-pressed', b.dataset.p === match.profKind && (b.dataset.p !== 'mio' || Number(b.dataset.i) === mioN));
  for (const b of document.querySelectorAll('[data-extra]')) b.setAttribute('aria-pressed', !!match[b.dataset.extra]);
  for (const b of $('r-target').querySelectorAll('button')) b.textContent = gc === 'cattedra' ? `${KING_GOAL[b.dataset.v]} secondi` : gc === 'zaino' ? `${ZAINO_GOAL[b.dataset.v]} zaini` : gc === 'scorta' ? `${ZAINO_GOAL[b.dataset.v]} gemme` : `${b.dataset.v} punti`;
  $('b-start').disabled = !match.canStart(); $('b-start').textContent = !match.canStart() && n < needed() ? (needed() === 1 ? 'Serve un giocatore' : `Servono ${needed()} giocatori`) : gc === 'giorno' ? 'Comincia la sfida' : gc === 'anno' ? `Comincia ${ANNO[match.mese].mese.toLowerCase()}` : match.coop ? 'Affrontatelo' : !match.canStart() ? 'Una squadra è vuota' : !match.tour ? 'Inizia la partita' : season.tour && !season.over && season.tour.n && season.tour.total === match.tour ? `Partita ${season.tour.n + 1} di ${match.tour}` : 'Inizia il torneo';
  $('b-ripresa').hidden = !ripresa(); $('b-subito').hidden = ripresa(); if (ripresa()) { $('b-ripresa').textContent = `Riprendi la partita${sospesa.nomi?.length ? `: ${sospesa.nomi.join(', ')}` : ''}`; }
  $('pubblico').hidden = !match.crowd.size; $('pubblico').textContent = `Nel pubblico: ${match.crowd.size}`;
  $('b-bot').disabled = match.freeSlot() < 0; $('b-key').disabled = keySlot !== null || match.freeSlot() < 0;
  $('b-key').hidden = keySlot !== null; $('tasti').hidden = keySlot === null;
  for (const b of $('modi').children) { b.setAttribute('aria-pressed', b.dataset.m === match.mode); b.hidden = b.dataset.m === 'mie' && !canMine(); }
  $('modo-nota').textContent = match.coop ? { facile: 'Nemici di buon umore, due vite in più', normale: 'Una vita in più', difficile: 'Nemici cattivi, nessuna vita in più' }[match.mode] : gc === 'cattedra' ? { facile: 'Aule chiuse: non si cade fuori', normale: 'Occhio al vuoto', difficile: 'Compassi, inchiostro e banchi che si ribaltano', mie: 'Si gioca nelle tue arene con la cattedra' }[match.mode] : gc === 'corsa' ? { facile: 'Pochi ostacoli', normale: 'Compassi e banchi che si ribaltano', difficile: 'Trappole ovunque, e il bidello' }[match.mode] : gc === 'caccia' ? { facile: 'Arene chiuse: non si cade fuori', normale: 'Occhio al vuoto', difficile: 'Compassi, matite dal cielo e righelli crepati', mie: 'Si gioca nelle tue arene' }[match.mode] : gc === 'contagio' ? { facile: 'Arene chiuse: non si cade fuori', normale: 'Chi cade nel vuoto si ammala', difficile: 'Chi cade nel vuoto si ammala, e i bot sono svegli' }[match.mode] : gc === 'palla' ? { facile: 'Palestre vuote', normale: 'Spalliere e materassi dietro cui ripararsi', difficile: 'Ventilatori, banchi che si ribaltano e cancellino' }[match.mode] : gc === 'zaino' ? { facile: 'Aule chiuse: non si cade fuori', normale: 'Occhio al vuoto', difficile: 'Matite dal cielo, cancellino e compassi' }[match.mode] : match.mode === 'mie' ? (match.custom.length === 1 ? 'Si gioca nell’arena che hai disegnato' : `Si gioca nelle tue ${match.custom.length} arene`) : MODES[match.mode].note;
  for (const g of document.querySelectorAll('[data-regola]')) for (const b of g.children) {
    b.setAttribute('aria-pressed', Number(b.dataset.v) === Number(match[g.dataset.regola]));
    if (g.dataset.regola === 'max') b.disabled = Number(b.dataset.v) < match.players.length;
  }
  for (const b of $('ar-armi').children) b.setAttribute('aria-pressed', !match.vietate.includes(b.dataset.k)); $('ar-tutte').textContent = match.vietate.length ? 'Tutte' : 'Nessuna'; $('ar-nota').textContent = match.vietate.length === WEAPON_KINDS.length ? 'Nessuna arma: si combatte a mani nude.' : 'Le armi disegnate e gli oggetti pazzi si spengono dalle regole.';
  paintPronte(); $('mutatori').hidden = match.mut !== 2; for (const b of $('mutatori').children) b.setAttribute('aria-pressed', match.picked.includes(b.dataset.k));
  $('mut-nota').textContent = match.mut === 0 ? 'Regole strambe che cambiano la lotta: bassa gravità, omini giganti, buio…' : match.mut === 1 ? 'Ogni round ne esce uno diverso.' : match.picked.length ? match.picked.map((k) => MUTATORS[k].note).join('. ') + '.' : 'Scegline almeno uno.';
  if (ph === 'final') {
    const w = finale.vincitore, T = sciolta() ? null : season.tour, top = T && season.over ? T.rows[0] : null;
    $('b-again').textContent = againText(); $('b-aiuto').hidden = !canHelp(); $('b-risultato').hidden = gc !== 'giorno'; $('b-mondo2').hidden = gc !== 'giorno' || !mondo.on; $('b-verticale').hidden = $('b-video').hidden = !match.best || !tipoVideo(); $('fin-c').textContent = T ? 'Torneo' : 'Punti'; $('fin-c').hidden = sciolta(); $('fin-v').textContent = match.coop ? 'Subiti' : gc === 'cattedra' ? 'Secondi' : gc === 'zaino' ? 'Zaini' : gc === 'scorta' ? 'Gemme' : 'Vittorie'; $('finale').classList.toggle('tanti', finale.elenco.length > 5);
    $('fin-s').textContent = match.coop ? esitoSfida() : match.guida ? 'Adesso sapete tutto: scegliete voi come continuare' : campF ? `Campionato: ${campF}` : !T ? '' : top ? `Classifica finale: ${T.rows.slice(0, 4).map((r, i) => `${i + 1}° ${r.name} ${r.pts}`).join(', ')}` : `Partita ${T.n} di ${T.total} del torneo`;
    $('fin-t').textContent = match.coop ? (gc === 'giorno' ? `${match.punti} punti!` : match.bossWon ? 'Promossi!' : match.prof?.chi ? `${match.prof.chi} boccia tutti!` : 'Bocciati!') : !w ? 'Fine!' : w.team !== null ? `Vincono le ${TEAMS[w.team].name}!` : `${w.name} vince!`; if (match.coop) $('finale').style.setProperty('--c', match.bossWon ? '#0c7f45' : '#d3202f'); else if (w) $('finale').style.setProperty('--c', w.team !== null ? TEAMS[w.team].color : INKS[w.ink].ink);
    if (top) { $('fin-t').textContent = `${top.name} vince il torneo!`; $('finale').style.setProperty('--c', INKS[top.ink]?.ink ?? INKS[0].ink); }
    $('fin-p').replaceChildren(...finale.premi.map((q) => { const p = finale.elenco.find((v) => v.slot === q.slot), li = document.createElement('li'), n = Object.assign(document.createElement('b'), { className: 'nome', textContent: p?.name ?? '' }); if (p) n.style.color = INKS[p.ink].ink; li.append(Object.assign(document.createElement('i'), { textContent: q.t }), n, Object.assign(document.createElement('span'), { textContent: q.n })); return li; }));
    $('fin-r').replaceChildren(...[...finale.elenco].sort((a, b) => b.wins - a.wins || b.kos - a.kos).map((p) => {
      const tr = document.createElement('tr'), g = p.voto, td = (v, cl = '') => { const e = Object.assign(document.createElement('td'), { className: cl }); e.append(v); tr.append(e); return e; };
      td(g ? votoText(g.voto) : '–', 'voto');
      const n = Object.assign(document.createElement('b'), { className: 'nome' }), t = Object.assign(document.createElement('span'), { textContent: g ? `${g.titolo}. ${g.nota}` : '' }); n.append(segnoSVG(p.ink), p.name); n.style.color = INKS[p.ink].ink; td(n).append(t);
      for (const v of [match.coop ? p.subiti : p.wins, p.kos, p.danni]) td(String(v));
      if (sciolta()) return tr;
      const own = (T ? T.rows : season.rows).find((r) => r.id === idOf(p)), up = gains.get(idOf(p)) ?? 0, k = td(own ? String(own.pts) : '–', 'punti'); if (own) k.append(Object.assign(document.createElement('small'), { textContent: ` +${up}` }));
      return tr;
    }));
  }
  pushState();
}
// Segnale del telefono: oltre un sesto di secondo si sente.
const slow = (p) => { const c = padOf(p.slot); return c !== null && (pads.get(c).rtt ?? 0) > 170; };
function fotoData() {
  const best = [...finale.elenco].sort((a, b) => b.vinto - a.vinto || b.wins - a.wins || b.kos - a.kos);
  return { t: tr($('fin-t').textContent), c: $('finale').style.getPropertyValue('--c').trim(), s: `${tr(GIOCHI[match.gioco].name)}, ${new Date(finale.data).toLocaleDateString(lang() === 'en' ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}`, g: best.map((p) => { const q = p.voto; return { n: p.name, i: p.ink, h: p.hat, a: p.art, u: p.veste, v: q ? votoText(q.voto) : '', k: q?.titolo ?? '', w: p.vinto }; }), p: finale.premi.map((q) => ({ t: q.t, n: finale.elenco.find((v) => v.slot === q.slot)?.name ?? '' })) };
}
let annoTab = 0;
for (const b of $('anni').children) b.onclick = () => { annoTab = Number(b.dataset.a); paintAnno(); };
$('b-umano').onclick = () => { match.profUmano = !match.profUmano; store.set('umano', +match.profUmano); refresh(); };
$('b-aiuto').onclick = () => again(true); $('b-risultato').onclick = async () => { try { await navigator.clipboard.writeText(risultato()); $('b-risultato').textContent = 'Copiato!'; } catch { $('b-risultato').textContent = 'Non riesco a copiare'; } setTimeout(() => { $('b-risultato').textContent = 'Copia il risultato'; }, 1800); };
$('b-mese').onclick = () => { closePanels(); annoTab = Math.floor(match.mese / MESI); paintAnno(); $('anno').hidden = false; }; $('b-anno-ok').onclick = () => { $('anno').hidden = true; };
function paintAnno() {
  const max = reached(anno);
  for (const b of $('anni').children) { b.setAttribute('aria-pressed', Number(b.dataset.a) === annoTab); b.disabled = Number(b.dataset.a) * MESI > max; }
  $('mesi').replaceChildren(...ANNO.slice(annoTab * MESI, (annoTab + 1) * MESI).map((M, k) => {
    const i = annoTab * MESI + k;
    const li = document.createElement('li'), b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', disabled: i > max, onclick: () => { match.mese = i; store.set('mese', i); paintAnno(); refresh(); } });
    b.setAttribute('aria-pressed', i === match.mese); b.append(Object.assign(document.createElement('b'), { textContent: M.mese }), Object.assign(document.createElement('span'), { textContent: i > max ? 'Prima supera il mese precedente' : `${M.titolo}. ${M.nota}` }), Object.assign(document.createElement('em'), { textContent: anno.voti[i] ? votoText(anno.voti[i]) : '' })); li.append(b); return li;
  }));
}
// ---------- professori inventati: arrivano dai telefoni o da un link
let miei = [], mioN = 0; try { miei = JSON.parse(store.get('professori')).map(cleanProf).filter(Boolean).slice(0, MAX_PROF); } catch { /* ancora nessuno */ }
function scegliMio(i) { if (!miei[i]) return false; mioN = i; setMio(miei[i]); match.profKind = 'mio'; store.set('prof', 'mio'); store.set('mio', i); return true; }
function salvaProf(d, i) {
  miei[i] = d;
  store.set('professori', JSON.stringify(miei));
  scegliMio(i); paintProfs(); setGioco('prof');
}
function addProf(d) {
  const dlg = $('import-prof');
  if (match.phase !== 'lobby' || dlg.open) return false;
  const same = miei.findIndex((q) => sameProf(q, d));
  if (same >= 0) { scegliMio(same); setGioco('prof'); return true; }
  const esiste = (nome) => miei.some((q) => q.n === nome);
  const pieno = miei.length >= MAX_PROF;
  if (!pieno && !esiste(d.n)) { salvaProf(d, miei.length); return true; }

  // Anteprima per tutte le fonti (link, telefono, codice). Nessuna sostituzione predefinita.
  const nome = $('ip-nome'), scelta = $('ip-quale'), cambia = $('ip-cambia');
  const ink = INKS[d.i].ink, canvas = $('ip-faccia'), ctx = canvas.getContext('2d');
  nome.textContent = d.n; nome.style.color = ink;
  ctx.resetTransform(); ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(canvas.width / ART.size, canvas.height / ART.size);
  ctx.translate(ART.cx, ART.cy); ctx.scale(ART.r / 14.2, ART.r / 14.2);
  ctx.lineWidth = 4; ctx.strokeStyle = ctx.fillStyle = ink;
  ctx.beginPath(); ctx.arc(0, 0, 14.2, 0, 7); ctx.stroke();
  if (d.a?.eyes !== false) for (const x of [0, 8]) {
    ctx.beginPath(); ctx.arc(x, -1.5, 2.1, 0, 7); ctx.fill();
  }
  if (d.a) drawArt(ctx, d.a, ink);
  $('ip-mosse').textContent = d.m.map((k) => tr(MOSSE_NOMI[k])).join(' · ');
  $('ip-nota').textContent = pieno ? 'Hai già otto professori.' : 'Questo nome è già in uso.';
  let copia = d.n;
  for (let j = 2; esiste(copia); j++) copia = Array.from(d.n).slice(0, 10).join('') + ' ' + j;
  const salva = (q, i) => {
    if (!dlg.open || match.phase !== 'lobby') return;
    dlg.close(); salvaProf(q, i);
  };
  $('ip-copia').hidden = pieno;
  $('ip-copia').textContent = tr('Salva una copia') + ' · ' + copia;
  $('ip-copia').onclick = () => { if (!pieno) salva({ ...d, n: copia }, miei.length); };
  scelta.replaceChildren(new Option(tr('Scegli un professore'), ''), ...miei.map((q, i) => new Option(q.n, String(i))));
  cambia.disabled = true;
  scelta.onchange = () => { cambia.disabled = scelta.value === ''; };
  cambia.onclick = () => {
    if (!scelta.value) return;
    const i = Number(scelta.value);
    salva(esiste(d.n) && miei[i].n !== d.n ? { ...d, n: copia } : d, i);
  };
  $('ip-no').onclick = () => dlg.close();
  dlg.showModal();
  return false;
}
$('b-prof-via').onclick = () => {
  if (!miei[mioN] || !conferma($('b-prof-via'), miei[mioN])) return;
  miei.splice(mioN, 1); store.set('professori', JSON.stringify(miei));
  match.profKind = 'mate'; store.set('prof', 'mate'); paintProfs(); refresh();
};
$('b-prof-link').onclick = () => { const d = miei[mioN], code = encodeProf(d); if (code) condividi({ t: d.n, link: sito() + '#prof=' + code, code }); };
function paintProfs() { $('profs').querySelectorAll('[data-p=mio]').forEach((b) => b.remove()); $('profs').append(...miei.map((d, i) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: d.n, onclick: () => { scegliMio(i); refresh(); } }); b.dataset.p = 'mio'; b.dataset.i = i; b.dataset.nt = ''; b.style.color = INKS[d.i].ink; return b; })); }
$('profs').append(...Object.entries(PROFS).map(([k, P]) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: P.materia, onclick: () => { match.profKind = k; store.set('prof', k); refresh(); } }); b.dataset.p = k; return b; }));
const closePanels = () => { for (const id of ['regole', 'classifica', 'opzioni', 'anno', 'condividi', 'altro', 'lontani', 'mondo', 'camp', 'armeria']) $(id).hidden = true; $('b-altro').setAttribute('aria-expanded', false); $('b-regole').setAttribute('aria-expanded', false); };
const canMine = () => (match.gioco === 'botte' && match.custom.length > 0) || (match.gioco === 'cattedra' && match.custom.some((a) => a.solids.some((s) => s.desk)));
// Gioca subito: sceglie tutto da sola e spiega una cosa nuova a ogni round.
$('b-subito').onclick = () => {
  if (match.phase !== 'lobby') return;
  if (!match.players.length) $('b-key').click();
  match.setGioco('botte'); match.setTeams(false, false); while (match.active().length < 2 && match.addBot()); if (match.players.filter((p) => p.type !== 'bot').length === 1 && match.players.length === 2) match.addBot();
  match.guida = true; store.set('gioco', 'botte'); match.start();
};
$('b-diario').onclick = async () => { const t = diario.text(); if (!t) { $('cl-nota').textContent = 'Ancora niente da copiare: finite prima una partita.'; return; } try { await navigator.clipboard.writeText(t); $('cl-nota').textContent = 'Riepilogo copiato: incollalo nella chat.'; } catch { $('cl-nota').textContent = 'Il browser non mi lascia copiare.'; } };
$('b-verticale').onclick=async()=>{
  const b=$('b-verticale'),id=match.id;
  b.disabled=true;b.textContent='Preparo il video…';
  const v=await filmaKO(match.best,sfx,true,match.highlights.slice(1)).catch(()=>null);
  b.disabled=false;b.textContent=v?'Video 9:16':'Il video non è riuscito';
  if(v&&match.id===id&&match.phase==='final')showVideo($('foto'),v,nomeVideo(v.type));
};
$('b-video').onclick = async () => { const b = $('b-video'); b.disabled = true; b.textContent = 'Preparo il video…'; const id = match.id, v = await video(); b.disabled = false; b.textContent = v ? 'Video del KO' : 'Il video non è riuscito'; if (v && id === match.id && match.phase === 'final') showVideo($('foto'), v, nomeVideo(v.type)); };
$('b-altro').onclick = () => { const was = $('altro').hidden; closePanels(); $('altro').hidden = !was; $('b-altro').setAttribute('aria-expanded', was); };
$('b-lontani').onclick = () => { closePanels(); $('lontani').hidden = false; refresh(); }; $('lo-ok').onclick = () => { $('lontani').hidden = true; };
$('lo-copia').onclick = async () => { try { await navigator.clipboard.writeText(linkLontani()); $('lo-nota').textContent = 'Link copiato.'; } catch { $('lo-nota').textContent = linkLontani(); } };

// ---------- campionato
/** Se ci sono proprio due squadre, nei giochi a squadre ognuna sta dalla sua parte. */
function schiera() { if (match.phase !== 'lobby' || !match.teams || !camp.on) return; const ph = match.players.filter((p) => p.type === 'phone'), m = camp.sides(ph.map((p) => p.pid)); if (!m) return; for (const p of ph) { const t = m.get(p.pid); if (t >= 0) p.team = t; } match.syncTeams(); }
const stemma = (q) => { const s = segnoSVG(q.s); s.style.color = COLORI[q.c]; return s; };
function paintCamp(msg = '') {
  const el = (tag, o = {}, ...k) => { const e = Object.assign(document.createElement(tag), o); e.append(...k); return e; }, tab = camp.table;
  $('ca-tab').hidden = !tab.length; $('ca-tab').replaceChildren(el('tr', {}, ...['', 'Squadra', 'Punti', 'Vinte', 'Partite', ''].map((t) => el('th', { textContent: t }))), ...tab.map((q, i) => el('tr', {}, el('td', { textContent: `${i + 1}°` }), el('td', { className: 'nome' }, stemma(q), q.n), ...[q.pt, q.v, q.g].map((v) => el('td', { textContent: v })), el('td', {}, el('button', { type: 'button', className: 'togli', textContent: 'togli', onclick: (e) => { if (!conferma(e.currentTarget, q.id)) return; camp.remove(q.id); saveCamp(); paintCamp(); refresh(); } })))));
  $('ca-form').hidden = camp.squadre.length >= MAX_SQUADRE; const ph = match.players.filter((p) => p.type === 'phone');
  $('ca-chi').replaceChildren(...(ph.length ? ph.map((p) => { const q = camp.of(p.pid), b = el('button', { type: 'button', className: 'btn', disabled: !camp.on, onclick: () => { camp.next(p.pid); saveCamp(); schiera(); paintCamp(); refresh(); } }); if (q) b.append(stemma(q), el('span', { className: 'nome', textContent: q.n })); else b.textContent = 'Nessuna squadra'; const n = el('span', { className: 'nome', textContent: p.name }); n.style.color = INKS[p.ink].ink; return el('li', {}, n, b); }) : [el('li', { textContent: 'Prima fate entrare i telefoni.' })]));
  $('ca-nota').textContent = msg || (!camp.on ? 'Servono almeno due squadre.' : camp.serate.length ? `Serate giocate: ${camp.serate.length}` : 'Contano le partite normali con almeno due squadre in campo.');
}
$('b-camp').onclick = () => { closePanels(); $('camp').hidden = false; paintCamp(); }; $('ca-ok').onclick = () => { $('camp').hidden = true; };
$('ca-form').onsubmit = (e) => { e.preventDefault(); const q = camp.add($('ca-nome').value); if (q) { $('ca-nome').value = ''; saveCamp(); } paintCamp(q ? '' : 'Scrivi un nome nuovo.'); refresh(); };
$('ca-via').onclick = () => { if (!conferma($('ca-via'), camp, 'Sicuro? Cancella i punti')) return; camp.clear(); saveCamp(); paintCamp(); };

// ---------- classifica mondiale della sfida del giorno (solo se config.js ha un indirizzo)
const mondo = new Mondo(); let squadra = null; try { squadra = JSON.parse(store.get('squadra')); } catch { /* prima volta */ }
if (!Number.isInteger(squadra?.a) || !Number.isInteger(squadra?.b) || !squadra.id) { squadra = { ...aCaso(), id: nuovoId() }; store.set('squadra', JSON.stringify(squadra)); }
const nomeMio = () => nomeSquadra(squadra.a, squadra.b, lang() === 'en');
let richiestaMondo = 0;
async function paintMondo(msg = '') {
  const id = ++richiestaMondo;
  const g = giornoN(); $('mo-nome').textContent = nomeMio(); $('mo-manda').disabled = !oggi().best; $('mo-testo').textContent = msg || 'Cerco la classifica di oggi…';
  try {
    const top = await mondo.top(g), i = top.findIndex((e) => e.id === squadra.id);
    if (id !== richiestaMondo) return;
    $('mo-lista').replaceChildren(...top.slice(0, 10).map((e, k) => { const li = Object.assign(document.createElement('li'), { className: e.id === squadra.id ? 'io' : '' }); li.append(Object.assign(document.createElement('b'), { textContent: `${k + 1}°` }), Object.assign(document.createElement('span'), { className: 'nome', textContent: nomeSquadra(e.a, e.b, lang() === 'en') }), Object.assign(document.createElement('em'), { textContent: `${e.p} punti` })); return li; }));
    $('mo-testo').textContent = i >= 0 ? `Siete al posto ${i + 1} su ${top.length}${top.length > 99 ? ' e più' : ''}` : top.length ? 'Non avete ancora mandato il punteggio di oggi.' : 'Oggi non ha ancora giocato nessuno: siete i primi.';
  } catch { if (id !== richiestaMondo) return; $('mo-lista').replaceChildren(); $('mo-testo').textContent = 'La classifica non risponde. Riprovate tra poco.'; }
}
const openMondo = () => { closePanels(); $('mondo').hidden = false; paintMondo(); };
$('b-mondo').onclick = $('b-mondo2').onclick = openMondo; $('mo-ok').onclick = () => { $('mondo').hidden = true; };
$('mo-cambia').onclick = () => { Object.assign(squadra, aCaso()); store.set('squadra', JSON.stringify(squadra)); $('mo-nome').textContent = nomeMio(); };
$('mo-manda').onclick = async () => {
  const id = ++richiestaMondo;
  $('mo-manda').disabled = true;
  $('mo-testo').textContent = 'Mando il punteggio…';
  try {
    const ok = await mondo.send(giornoN(), squadra.id, { p: oggi().best, n: oggi().n || 1, a: squadra.a, b: squadra.b });
    if (ok) { squadra.id = mondo.owner; store.set('squadra', JSON.stringify(squadra)); }
    if (id !== richiestaMondo) return;
    if (ok) return paintMondo();
    $('mo-testo').textContent = 'Invio rifiutato. Il record sul dispositivo è salvo.';
  } catch {
    if (id === richiestaMondo) $('mo-testo').textContent = 'Invio non riuscito. Riprova tra poco.';
  } finally {
    if (id === richiestaMondo) $('mo-manda').disabled = !oggi().best;
  }
};
$('b-foto').onclick = () => showFoto($('foto'), fotoData());
const ultimi = {}; // l'ultimo gioco scelto in ogni gruppo
function setGioco(g) { if (!Object.hasOwn(GIOCHI, g) || match.phase !== 'lobby') return; ultimi[gruppoDi(g).id] = g; match.setGioco(g); schiera(); if (match.mode === 'mie' && !canMine()) match.mode = 'normale'; store.set('gioco', g); refresh(); }
$('gruppi').append(...GRUPPI.map((G) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', onclick: () => { if (!G.giochi.includes(match.gioco)) setGioco(ultimi[G.id] || G.giochi[0]); } }); b.dataset.k = G.id; b.append(Object.assign(document.createElement('b'), { textContent: G.name }), Object.assign(document.createElement('span'), { textContent: G.note })); return b; }));
$('giochi').append(...Object.entries(GIOCHI).map(([g, G]) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', onclick: () => setGioco(g) }); b.dataset.g = g; b.textContent = G.name; return b; }));
const validMode = (m) => Object.hasOwn(MODES, m) || (m === 'mie' && canMine());
function setMode(m) { if (!validMode(m) || match.phase !== 'lobby') return; match.mode = m; match.first = undefined; store.set('modo', m); refresh(); }
function backToLobby() { if(match.festa && match.phase==="final")return; scorda(); match.champion = null; match.toLobby(); }
// Schermo ricaricato a metà partita: i telefoni rientrano da soli e i punti si possono rimettere.
let sospesa = null; try { const s = JSON.parse(store.get('sospesa')); if (s && (s.v == null || s.v === 1) && Date.now() - s.t < 15 * 60e3 && Object.hasOwn(GIOCHI, s.gioco) && s.punti && typeof s.punti === 'object') sospesa = s; } catch { /* niente in sospeso */ }
function scorda() { sospesa = null; store.set('sospesa', ''); }
const ripresa = () => pronti(match, sospesa);
$('b-ripresa').onclick = () => {
  if (!ripresa()) return;
  const s = sospesa;
  setGioco(s.gioco); setMode(s.mode); setRule('target', s.target);
  riprendendo = true;
  try {
    if (ripristina(match, s)) {
      keySlot = match.players.find((q) => q.type === 'key')?.slot ?? null;
      sospesa = null;
      store.set('sospesa', JSON.stringify(sospendi(match)));
    }
  } finally { riprendendo = false; refresh(); }
};

// ---------- regole
const RULES = { target: [3, 5, 10], teams: [0, 1], crazy: [0, 1], replays: [0, 1], tour: [0, 3, 5], mut: [0, 1, 2], max: [4, 6, 8], eventi: [0, 1], ghosts: [0, 1], talenti: [0, 1], speciali: [0, 1], disegnate: [0, 1], gemme: [0, 1], ripari: [0, 1], oggetti: [0, 1], mira: [0, 1], ritmo: [0.6, 1, 1.7], eroeT: [5, 10, 20], gemmaT: [10, 15, 25] };
function setRule(k, v) {
  if (!RULES[k]?.includes(v) || (k === 'max' && v < match.players.length)) return;
  if (k === 'teams') { match.wantTeams = !!v; match.setTeams(!!v); } else match[k] = ['target', 'tour', 'mut', 'max', 'ritmo', 'eroeT', 'gemmaT'].includes(k) ? v : !!v;
  if (k === 'crazy' && match.phase === 'lobby') match.sim.crazy = match.crazy;
  saveRules(); refresh();
}
const saveRules = () => store.set('regole', JSON.stringify({ target: match.target, teams: +match.wantTeams, eventi: +match.eventi, ghosts: +match.ghosts, talenti: +match.talenti, speciali: +match.speciali, disegnate: +match.disegnate, gemme: +match.gemme, ripari: +match.ripari, oggetti: +match.oggetti, mira: +match.mira, ritmo: match.ritmo, eroeT: match.eroeT, gemmaT: match.gemmaT, vietate: match.vietate, crazy: +match.crazy, replays: +match.replays, tour: match.tour, max: match.max, mut: match.mut, picked: match.picked }));
function toggleMut(k) {
  const on = match.picked.includes(k), other = { giganti: ['minuscoli'], minuscoli: ['giganti'], pugni: ['cecchini', 'esplosivi'], cecchini: ['pugni', 'esplosivi'], esplosivi: ['pugni', 'cecchini'] }[k] || [];
  match.picked = on ? match.picked.filter((q) => q !== k) : [...match.picked.filter((q) => !other.includes(q)), k];
  saveRules(); refresh();
}
$('mutatori').append(...Object.entries(MUTATORS).map(([k, M]) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: M.name, onclick: () => toggleMut(k) }); b.dataset.k = k; return b; }));
for (const g of document.querySelectorAll('[data-regola]')) for (const b of g.children) { b.type = 'button'; b.onclick = () => {
    if (g.dataset.regola === 'teams' && $('r-teams').hidden) return;
    setRule(g.dataset.regola, Number(b.dataset.v));
  }; }
for (const b of document.querySelectorAll('[data-extra]')) b.onclick = () => setRule(b.dataset.extra, +!match[b.dataset.extra]);
// Quali armi cadono: prima quelle da lontano, poi quelle da vicino.
const armiTutte = [...DA_LONTANO, ...WEAPON_KINDS.filter((k) => !DA_LONTANO.includes(k))];
const vieta = (l) => { match.vietate = l; saveRules(); refresh(); };
$('ar-armi').append(...armiTutte.map((k) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: WEAPONS[k].name, onclick: () => vieta(match.vietate.includes(k) ? match.vietate.filter((q) => q !== k) : [...match.vietate, k]) }); b.dataset.k = k; return b; }));
$('ar-tutte').onclick = () => vieta(match.vietate.length ? [] : [...armiTutte]); $('b-armeria').onclick = () => { closePanels(); $('armeria').hidden = false; }; $('ar-ok').onclick = () => { $('armeria').hidden = true; toggleRules(true); };
// Regole pronte: cambiano solo come si combatte, non quanti punti servono o le squadre.
const TUTTO = { crazy: true, eventi: true, ghosts: true, gemme: true, talenti: true, speciali: true, disegnate: true, ripari: true, oggetti: true, ritmo: 1, eroeT: 10, gemmaT: 15, vietate: [], mut: 0 };
const PRONTE = {
  Classica: TUTTO, 'Solo armi': { ...TUTTO, crazy: false, eventi: false, gemme: false, talenti: false, speciali: false, disegnate: false, oggetti: false, ritmo: 1.7, vietate: WEAPON_KINDS.filter((k) => !DA_LONTANO.includes(k)) },
  Caos: { ...TUTTO, ritmo: 1.7, eroeT: 20, gemmaT: 25, mut: 1 }, Tranquilla: { ...TUTTO, crazy: false, eventi: false, ghosts: false, gemme: false, talenti: false, ritmo: 0.6 },
};
const regoleOra = () => Object.fromEntries(Object.keys(TUTTO).map((k) => [k, match[k]])), uguali = (q) => Object.keys(TUTTO).every((k) => (k === 'vietate' ? [...q[k]].sort().join() === [...match[k]].sort().join() : q[k] === match[k]));
let nostre = null; try { const q = JSON.parse(store.get('nostre')); if (q && typeof q === 'object') { nostre = { ...TUTTO, picked: Array.isArray(q.picked) ? q.picked.filter((k) => Object.hasOwn(MUTATORS, k)) : [] }; for (const k of Object.keys(TUTTO)) if (k === 'vietate') nostre[k] = Array.isArray(q[k]) ? q[k].filter((w) => WEAPON_KINDS.includes(w)) : []; else if (RULES[k].includes(Number(q[k]))) nostre[k] = typeof TUTTO[k] === 'boolean' ? !!q[k] : Number(q[k]); } } catch { /* mai salvate */ }
function usaRegole(q) { Object.assign(match, Object.fromEntries(Object.keys(TUTTO).map((k) => [k, k === 'vietate' ? [...q[k]] : q[k]]))); if (q.picked) match.picked = [...q.picked]; if (match.phase === 'lobby') match.sim.crazy = match.crazy; saveRules(); refresh(); }
const bottone = (t, f, k = t) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: t, onclick: f }); b.dataset.k = k; return b; };
$('pronte').append(...Object.entries(PRONTE).map(([k, q]) => bottone(k, () => usaRegole(q))), bottone('La vostra', () => usaRegole(nostre)), bottone('Salva queste', () => { nostre = { ...regoleOra(), vietate: [...match.vietate], picked: [...match.picked] }; store.set('nostre', JSON.stringify(nostre)); refresh(); const b = $('pronte').lastChild; b.textContent = 'Salvate!'; setTimeout(() => { b.textContent = 'Salva queste'; }, 1500); }));
const paintPronte = () => { for (const b of $('pronte').children) { const q = PRONTE[b.dataset.k] || (b.dataset.k === 'La vostra' ? nostre : null); if (b.dataset.k === 'La vostra') b.hidden = !nostre; if (b.dataset.k !== 'Salva queste') b.setAttribute('aria-pressed', !!q && uguali(q)); } };

// ---------- le cose nuove si spiegano da sole, le prime due volte che capitano
let visto = {}; try { visto = JSON.parse(store.get('visto')) || {}; } catch { /* prima serata */ }
function spiega(k, txt, x, y) { if ((visto[k] || 0) >= 2 || match.guida || renderer.note.length > 2) return; visto[k] = (visto[k] || 0) + 1; store.set('visto', JSON.stringify(visto)); renderer.spiega(txt, x, y); }
function spiegazioni(e) {
  const S = match.sim; if (match.phase !== 'fight') return;
  if (e.type === 'gemma') { if (e.male) spiega('maledetta', 'Forza in cambio di vita: conviene?', e.x, e.y - 135); else spiega('gemma', 'Rompila: diventi il supereroe scritto sopra', e.x, e.y - 135); }
  if (e.type !== 'go') return; const p = S.porte?.[0], r = S.ripari[0], o = S.pickups.find((q) => WEAPONS[q.kind]?.oggetto);
  if (S.tesoro) spiega('scorta', 'Prendila e portala alla base del tuo colore', S.tesoro.x, S.tesoro.y - 110); if (p) spiega('porta', 'Porta: esci da quella uguale', p[0], p[1] - 150); if (o) spiega('oggetto', 'Vicino a questa premi Lancia: la prendi e la tiri', o.x, o.y - 80); if (r) spiega('riparo', 'Riparo: ferma i colpi, finché regge', r.x + r.w / 2, r.y - 50);
}
const toggleRules = (on) => { if (on) closePanels(); $('regole').hidden = !on; $('b-regole').setAttribute('aria-expanded', on); };
$('b-regole').onclick = () => toggleRules($('regole').hidden); $('b-regole-ok').onclick = () => toggleRules(false);

// ---------- classifica
function paintTable() {
  const table = (title, rows) => {
    const box = document.createElement('div');
    const h = Object.assign(document.createElement('h3'), { textContent: title }), t = document.createElement('table'), row = (vals, tag, ink) => { const tr = document.createElement('tr'); vals.forEach((v, i) => { const e = Object.assign(document.createElement(tag), { textContent: v }); if (ink && i === 1) { e.style.color = ink; e.className = 'nome'; } tr.append(e); }); return tr; };
    t.append(row(['', 'Giocatore', 'Punti', 'Vittorie', 'KO', 'Partite'], 'th'), ...rows.map((r, i) => row([`${i + 1}°`, r.name, r.pts, r.won, r.kos, r.games], 'td', INKS[r.ink]?.ink ?? INKS[0].ink)));
    box.append(h, t); return [box];
  };
  const T = season.tour, out = [];
  if (T?.rows.length) out.push(...table(season.over ? 'Torneo finito' : `Torneo, partita ${T.n} di ${T.total}`, T.rows.slice(0, 8)));
  if (season.rows.length) out.push(...table(season.since ? `Dal ${new Date(season.since).toLocaleDateString(lang() === 'en' ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long' })}` : 'Tutte le partite', season.rows.slice(0, 8)));
  if (!out.length) out.push(Object.assign(document.createElement('p'), { textContent: 'Ancora vuota: si riempie alla fine della prima partita.' }));
  $('cl-corpo').replaceChildren(...out); $('b-cl-via').hidden = !season.rows.length && !T;
}
$('b-classifica').onclick = () => { const was = $('classifica').hidden; closePanels(); $('classifica').hidden = was; $('cl-nota').textContent = ''; paintTable(); $('b-cl-via').textContent = 'Azzera'; $('classifica').hidden = !was; };
$('b-cl-ok').onclick = () => { $('classifica').hidden = true; };
$('b-cl-via').onclick = () => {
  if (!conferma($('b-cl-via'), season, 'Sicuro? Cancella tutto')) return;
  season.clear(); saveSeason(); paintTable(); refresh();
};

// ---------- arene disegnate
const syncArenas = () => { match.custom = editor.arenas(); if (match.mode === 'mie' && !canMine()) match.mode = 'normale'; };
editor = new Editor({
  renderer, canvas, root: $('editor'), onChange: syncArenas, onClose: refresh, onShare: openShare,
  onPlay(d) {
    editor.hide(); syncArenas(); setGioco('botte'); setMode('mie'); match.first = editor.indexOf(d);
    if (!match.players.length) $('b-key').click();
    while (match.active().length < 2 && match.addBot());
    if (!match.canStart()) match.setTeams(false);
    match.start();
  },
});
syncArenas();
let shared = null;
function sito() { return location.protocol === 'https:' ? location.origin + location.pathname : PUBLIC_URL; }
function openShare(d) { condividi({ t: d.name || 'La mia arena', link: sito() + '#arena=' + encodeArena(d), code: encodeArena(d) }); }
function condividi(d) {
  shared = d; $('co-t').textContent = `Condividi «${d.t}»`; $('co-nota').textContent = ''; $('co-testo').value = ''; $('condividi').hidden = false;
  const q = qrcode(0, 'L'); q.addData(d.link); q.make();
  const n = q.getModuleCount(), k = Math.max(4, Math.floor(640 / (n + 8))), cv = $('co-qr'), x = cv.getContext('2d'); cv.width = cv.height = (n + 8) * k;
  x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.width); x.fillStyle = '#10131c'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 4) * k, (i + 4) * k, k, k);
}
const copy = async (text, done) => { try { await navigator.clipboard.writeText(text); $('co-nota').textContent = done; } catch { $('co-testo').value = text; $('co-testo').select(); $('co-nota').textContent = 'Copialo dalla casella qui sopra.'; } };
$('co-link').onclick = () => copy(shared.link, 'Link copiato.'); $('co-codice').onclick = () => copy(shared.code, 'Codice copiato.');
$('co-ok').onclick = () => { $('condividi').hidden = true; };
$('co-form').onsubmit = (e) => { e.preventDefault(); const d = decodeProf($('co-testo').value); if (d) { $('co-nota').textContent = addProf(d) ? 'Professore aggiunto: lo trovi tra i professori.' : ''; return; } const r = editor.add($('co-testo').value); if (typeof r === 'string') { $('co-nota').textContent = r; return; } openShare(r.d); $('co-nota').textContent = r.neu ? 'Arena aggiunta: la trovi tra le tue.' : 'Questa ce l’hai già.'; };
// Link ricevuto: l'arena si aggiunge alle mie e la prossima partita si gioca lì.
let noteT = 0, news = '';
function fromLink() {
  if (location.hash.startsWith('#prof=')) {
    const d = decodeProf(location.hash); history.replaceState(null, '', location.pathname + location.search); if (d && !addProf(d)) return;
    news = d ? `${d.n} è arrivato: lo trovi tra i professori.` : 'Codice non valido: controlla di averlo copiato tutto.'; paintNotice(); clearTimeout(noteT); noteT = setTimeout(() => { news = ''; paintNotice(); }, 8000); return;
  }
  if (!location.hash.startsWith('#arena=')) return;
  const r = editor.add(location.hash); history.replaceState(null, '', location.pathname + location.search);
  if (typeof r !== 'string') { syncArenas(); if (match.phase === 'lobby') { setGioco('botte'); setMode('mie'); match.first = editor.indexOf(r.d); } }
  news = typeof r === 'string' ? r : `Arena «${r.d.name}» aggiunta: ${match.phase === 'lobby' ? 'la prossima partita si gioca lì' : 'la trovi tra le tue'}.`; paintNotice(); clearTimeout(noteT); noteT = setTimeout(() => { news = ''; paintNotice(); }, 8000);
}
addEventListener('hashchange', fromLink);
$('b-arene').onclick = () => { closePanels(); editor.show(); refresh(); };
$('modi').append(...Object.entries({ ...MODES, mie: { name: 'Le mie' } }).map(([id, M]) => { const b = Object.assign(document.createElement('button'), { className: 'btn', type: 'button', textContent: M.name, onclick: () => setMode(id) }); b.dataset.m = id; return b; }));
if (Object.hasOwn(GIOCHI, store.get('gioco'))) match.setGioco(store.get('gioco'));
if (validMode(store.get('modo'))) match.mode = store.get('modo');
match.mese = Math.min(reached(anno), Math.max(0, Number(store.get('mese')) || 0)); paintProfs(); if (store.get('prof') === 'mio') scegliMio(Number(store.get('mio')) || 0); else if (Object.hasOwn(PROFS, store.get('prof'))) match.profKind = store.get('prof'); match.profUmano = store.get('umano') === '1';
$('b-bot').onclick = () => match.addBot();
$('b-start').onclick = () => { match.aiuto = false; match.start(); };
$('b-again').onclick = () => again();
$('b-lobby').onclick = $('b-lascia').onclick = backToLobby;
$('b-pause').onclick = () => match.pause(''); $('b-riprendi').onclick = () => match.resume(); $('b-skip').onclick = () => match.skipReplay();
addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || $('import-prof').open || (e.code !== 'Escape' && e.target.matches?.('input:not([type=range]), select'))) return;
  if (e.code === 'KeyP' || e.code === 'Escape') { if (!$('regole').hidden) toggleRules(false); else if (!$('classifica').hidden) $('classifica').hidden = true; else if (!$('anno').hidden) $('anno').hidden = true; else if (!$('opzioni').hidden) $('opzioni').hidden = true; else if (!$('foto').hidden) $('foto').hidden = true; else if (!$('altro').hidden || !$('lontani').hidden || !$('mondo').hidden || !$('camp').hidden) closePanels(); else if (!$('condividi').hidden) $('condividi').hidden = true; else if (match.paused) match.resume(); else match.pause(''); }
});
const audioButton = (id, what, key, name) => {
  const paint = () => { $(id).textContent = `${name} ${what.on ? 'sì' : 'no'}`; $(id).setAttribute('aria-pressed', what.on); };
  what.on = store.get(key) !== 'no'; paint();
  $(id).onclick = () => { what.on = !what.on; store.set(key, what.on ? 'sì' : 'no'); paint(); };
};
audioButton('b-snd', sfx, 'effetti', 'Effetti'); audioButton('b-mus', music, 'musica', 'Musica'); audioButton('b-voce', voce, 'voce', 'Telecronaca'); audioButton('b-cam', renderer.cam, 'telecamera', 'Telecamera');
const paintBig = () => { $('b-grandi').textContent = `Scritte grandi ${renderer.big ? 'sì' : 'no'}`; $('b-grandi').setAttribute('aria-pressed', renderer.big); document.body.classList.toggle('grande', renderer.big); };
renderer.big = store.get('grandi') === '1'; paintBig(); $('b-grandi').onclick = () => { renderer.big = !renderer.big; store.set('grandi', +renderer.big); paintBig(); };
$('b-voce').addEventListener('click', () => { if (!voce.on) { window.speechSynthesis?.cancel(); $('detto').hidden = true; } });
for (const [id, what, key] of [['v-mus', music, 'vmusica'], ['v-fx', sfx, 'veffetti']]) { const v0 = store.get(key), v = v0 === null ? 70 : Math.max(0, Math.min(100, Number(v0) || 0)); $(id).value = v; what.setLevel(v / 100); $(id).oninput = () => { what.setLevel($(id).value / 100); store.set(key, $(id).value); }; if (id === 'v-fx') $(id).onchange = () => sfx.play({ type: 'hit', dmg: 25 }); }
window.speechSynthesis?.getVoices(); // alcuni browser caricano le voci solo dopo la prima richiesta
$('b-opzioni').onclick = () => { const was = $('opzioni').hidden; closePanels(); $('opzioni').hidden = !was; if (match.phase !== 'lobby' && match.phase !== 'final') match.pause(''); };
cambioLingua($('b-lang'), refresh);
$('b-op-ok').onclick = () => { $('opzioni').hidden = true; };
if (!document.fullscreenEnabled) $('b-full').hidden = true;
$('b-full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); };
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { sfx.unlock(); music.start(); });
addEventListener('click', (e) => { if (e.detail && e.target instanceof HTMLButtonElement) e.target.blur(); }); // così Spazio salta e non ripreme il pulsante

// Scheda nascosta: il gioco va in pausa da solo. E finché si gioca lo schermo non si spegne.
let sveglio = null; const sveglia = async () => { if (document.hidden || sveglio || !match.players.length) return; try { sveglio = await navigator.wakeLock?.request('screen') ?? null; sveglio?.addEventListener('release', () => { sveglio = null; }); } catch { /* non si può */ } };
setInterval(sveglia, 20000); document.addEventListener('visibilitychange', () => { if (document.hidden) match.pause(''); else { last = performance.now(); sveglia(); } });
let mouseT; addEventListener('pointermove', () => { document.body.classList.add('mouse'); clearTimeout(mouseT); mouseT = setTimeout(() => document.body.classList.remove('mouse'), 2000); });

// ---------- giocatore da tastiera
let keySlot = null;
const keys = new Set();
const KEYMAP = { Space: BTN.JUMP, KeyF: BTN.ATK, KeyG: BTN.BLOCK, KeyH: BTN.THROW, KeyJ: BTN.MOVE };
$('b-key').onclick = () => { const p = match.add({ type: 'key', name: tr('Tastiera'), ink: 0, hat: 5 }); if (p) { keySlot = p.slot; refresh(); } };
function pushKeys() {
  if (keySlot === null) return;
  let b = 0; for (const [k, v] of Object.entries(KEYMAP)) if (keys.has(k)) b |= v;
  const on = (...k) => (k.some((x) => keys.has(x)) ? 1 : 0);
  match.input(keySlot, on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp'), b);
}
addEventListener('keydown', (e) => { if (keySlot === null || document.querySelector('dialog[open], [role=dialog]:not([hidden])') || e.metaKey || e.ctrlKey || e.target.matches?.('input, select')) return; const em = /^Digit([1-4])$/.exec(e.code); if (em && !e.repeat) { match.emote(keySlot, EMOTES[em[1] - 1].id); return; } if (document.activeElement === document.body && (KEYMAP[e.code] || e.code.startsWith('Arrow'))) e.preventDefault(); keys.add(e.code); pushKeys(); });
addEventListener('keyup', (e) => { keys.delete(e.code); pushKeys(); });
addEventListener('blur', () => { keys.clear(); pushKeys(); });

// ---------- ciclo
let last = performance.now(), acc = 0, rotti = 0; const ritmo = new Ritmo();
function frame(now) {
  requestAnimationFrame(frame); // prima di tutto: se qualcosa va storto il gioco non si blocca
  try { fotogrammaNuovo(now); rotti = 0; } catch (e) { guaio(e, `fotogramma ${match.gioco} ${match.phase}`); if (++rotti > 30) { rotti = 0; try { match.toLobby(); } catch (x) { guaio(x, 'ritorno in classe'); } } }
}
function fotogrammaNuovo(now) {
  fotogramma = fotogramma * 0.98 + Math.min(100, now - last) * 0.02; if (match.phase === 'fight' && ritmo.passo(now - last)) { renderer.qual = ritmo.g.q; renderer.lite = ritmo.g.lite; } const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
  if (keySlot !== null && !match.paused && match.phase !== 'count') pushKeys();
  while (acc >= DT) { acc -= DT; match.tick(); }
  const r = $('stage').getBoundingClientRect();
  renderer.resize(r.width, r.height, Math.min(2, devicePixelRatio || 1));
  if (editor.open) editor.draw(dt);
  else renderer.draw(match, dt, match.replay ? match.replay.frac : match.paused ? 1 : match.slow < 1 ? Math.min(1, match.acc) : acc / DT);
  const ph = match.phase; music.set(ph === 'lobby' ? 'classe' : ph === 'final' ? 'finale' : match.sim.sudden && ph === 'fight' ? 'allarme' : tema(), !!match.paused || ph === 'replay');
}
const tema = () => { const M = match.sfida; return M?.tipo === 'boss' ? M.prof : match.kingGame ? 'cattedra' : match.gioco === 'palla' ? 'ginna' : match.bagGame || match.gioco === 'scorta' ? 'zaino' : match.duello ? 'duello' : 'lotta'; };
requestAnimationFrame(frame);
document.fonts?.ready.then(() => { if (renderer.sim) renderer.paintBase(); });

// ---------- rete
let trouble = '';
function notice(t) { trouble = t; paintNotice(); }
function paintNotice() { const t = trouble || news; $('avviso').hidden = !t; $('avviso').textContent = t; }
try { const r = JSON.parse(store.get('regole')); if (Array.isArray(r?.picked)) match.picked = r.picked.filter((k) => Object.hasOwn(MUTATORS, k)); if (Array.isArray(r?.vietate)) match.vietate = [...new Set(r.vietate)].filter((k) => WEAPON_KINDS.includes(k)); if (r) for (const k of Object.keys(RULES)) if (k in r) setRule(k, Number(r[k])); } catch { /* regole di partenza */ }
refresh(); fromLink();
createHost({
  onOpen(c, o) { pads.set(c, { slot: null, seen: performance.now(), last: '', guarda: !!o?.guarda }); if (o?.guarda) trasmetti(c); else hello(c); },
  onMsg, onClose: lost,
  onStatus(s) { notice(s === 'altrove' ? 'Il gioco è stato aperto in un’altra scheda: continua lì.' : s === 'errore' ? 'Non riesco a collegarmi a internet: i telefoni non possono entrare. Riprovo…' : s === 'cerco' && match.phase === 'lobby' && net.url ? 'Collegamento caduto, riprovo…' : ''); },
}).then((h) => {
  net = h; refresh();
  if (h.mode === 'off') {
    $('invito').textContent = 'Anteprima: aggiungi la tastiera e un bot';
    $('sotto').classList.add('dentro'); $('indirizzo').textContent = 'Nel gioco completo qui c’è il codice QR per entrare con il telefono';
    return;
  }
  const q = qrcode(0, 'M'); q.addData(h.url); q.make();
  const n = q.getModuleCount();
  renderer.setQR(Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => q.isDark(y, x))));
  $('codice').textContent = h.code;
  $('indirizzo').textContent = tr(`Oppure scrivi il codice su\n${h.url.replace(/^https?:\/\//, '').replace(/\/(pad\.html)?#.*/, '')}`);
}).catch(() => { $('indirizzo').textContent = 'Collegamento telefoni non riuscito. Ricarica la pagina.'; });
avvia(() => match.phase === 'lobby' && !match.players.length && !pads.size && !editor.open, (usa) => { $('b-nuova').hidden = !usa || match.phase !== 'lobby' || editor.open; $('b-nuova').onclick = usa; }); // con qualcuno già dentro si chiede: ricaricando, i telefoni rientrano da soli
import { SCUOLA } from './scuola.js';
import { regia } from './festa-ui.js';
regia(match,$('b-key'),()=>setGioco('botte'));
window.__stecchiti = { ritmo, guaio, onMsg, camp, imprese, match, renderer, pads, music, sfx, season, diario, anno, get editor() { return editor; }, get net() { return net; } }; // per i test
