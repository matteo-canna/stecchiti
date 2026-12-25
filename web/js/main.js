// Schermo grande: tiene la partita, riceve i telefoni, disegna.
import { Match } from './match.js';
import { Renderer } from './render.js';
import { Sfx } from './audio.js';
import { createHost, DEAD_AFTER } from './net.js';
import { BTN, DT } from './sim.js';
import { MODES } from './arenas.js';
import { Music } from './music.js';
import { Editor } from './editor.js';
import { votoText } from './pagella.js';
import { INKS, HATS, TEAMS, LESSONS, cleanName, cleanIndex, cleanArt } from './looks.js';
import qrcode from '../vendor/qrcode.mjs';

const $ = (id) => document.getElementById(id);
const canvas = $('view'), renderer = new Renderer(canvas), sfx = new Sfx(), music = new Music(sfx);
const store = { get(k) { try { return localStorage.getItem('stecchiti.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('stecchiti.' + k, v); } catch { /* fa niente */ } } };
const pads = new Map(); // id connessione -> { slot, seen, last }
let net = { mode: 'attesa', send() {}, close() {} };

let editor = null;
const match = new Match({
  onEvent(e) {
    renderer.onEvent(e, match); sfx.play(e);
    if (e.replay) return;
    if (e.type === 'furyfull') buzz(e.slot, 180);
    if (e.type === 'charged') buzz(e.slot, 25);
    if (e.type === 'hit') buzz(e.slot, Math.min(90, 20 + e.dmg * 2));
    if (e.type === 'ko') buzz(e.slot, 250);
    if (e.type === 'parry') buzz(e.slot, 30);
  },
  onPhase(p) {
    if (p === 'replay') renderer.clearFx();
    if (p !== 'lobby' && editor?.open) editor.hide();
    if (p !== 'lobby') $('regole').hidden = true;
    if (p === 'final') sfx.play({ type: 'win' });
    if (p === 'end') sfx.play({ type: 'join' });
    queueMicrotask(refresh);
  },
  onPlayers: () => queueMicrotask(refresh),
});
renderer.setSim(match.sim);

// ---------- telefoni
const padOf = (slot) => { for (const [id, p] of pads) if (p.slot === slot) return id; return null; };
const buzz = (slot, ms) => { const c = padOf(slot); if (c !== null) net.send(c, { t: 'buzz', ms }); };
const usedInks = () => match.players.map((p) => p.ink);
const hello = (c) => net.send(c, { t: 'ciao', used: usedInks(), full: match.freeSlot() < 0 && !match.players.some((p) => p.type === 'bot') });

function onMsg(c, m) {
  const pad = pads.get(c);
  if (!pad || !m || typeof m !== 'object') return;
  pad.seen = performance.now();
  const pl = pad.slot !== null ? match.get(pad.slot) : null;
  switch (m.t) {
    case 'ping': net.send(c, { t: 'pong' }); break;
    case 'in': if (pl) match.input(pl.slot, m.x, m.y, m.b); break;
    case 'join': {
      const pid = String(m.pid || '').slice(0, 40), name = cleanName(m.name) || 'Anonimo', hat = cleanIndex(m.hat, HATS.length), ink = cleanIndex(m.ink, INKS.length), art = cleanArt(m.art);
      if (!pid) return;
      let p = match.players.find((q) => q.pid === pid);
      if (p) { // rientro dopo una disconnessione, o cambio d'aspetto
        const old = padOf(p.slot); if (old !== null && old !== c) { pads.get(old).slot = null; net.close(old); }
        p.connected = true; if (!m.back) { p.name = name; p.hat = hat; p.art = art; p.ink = match.freeInk(ink, p.slot); }
      } else {
        if (m.back) { hello(c); net.send(c, { t: 'fuori' }); return; }
        p = match.add({ type: 'phone', name, ink, hat, art, pid });
        if (!p) { net.send(c, { t: 'pieno' }); return; }
        sfx.play({ type: 'join' });
      }
      pad.slot = p.slot; pad.last = '';
      refresh(); break;
    }
    case 'pronto': if (pl && match.phase === 'lobby') { pl.ready = !!m.v; refresh(); match.checkReady(); } break;
    case 'ancora': if (pl && match.phase === 'final') match.start(); break;
    case 'classe': if (pl && (match.phase === 'final' || match.paused)) backToLobby(); break;
    case 'pausa': if (pl) { if (m.v) match.pause(pl.name); else match.resume(); } break;
    case 'salta': if (pl) match.skipReplay(); break;
    case 'squadra': if (pl) match.swapTeam(pl.slot); break;
    case 'esci': if (pl) { pad.slot = null; match.remove(pl.slot); hello(c); net.send(c, { t: 'fuori' }); } break;
  }
}
function lost(c) {
  const pad = pads.get(c); pads.delete(c);
  const pl = pad && pad.slot !== null ? match.get(pad.slot) : null;
  if (!pl) return;
  pl.connected = false; pl.gone = performance.now(); match.sim.setInput(pl.slot, 0, 0, 0);
  refresh();
}
setInterval(() => {
  const now = performance.now();
  for (const [c, p] of pads) if (now - p.seen > DEAD_AFTER) { net.close(c); lost(c); }
  for (const p of [...match.players]) if (!p.connected && now - p.gone > (match.phase === 'lobby' ? 8000 : 25000)) match.remove(p.slot);
}, 700);

// Stato sintetico per ogni telefono, inviato solo quando cambia.
setInterval(pushState, 90);
function pushState() {
  for (const [c, pad] of pads) {
    const p = pad.slot !== null ? match.get(pad.slot) : null;
    if (!p) continue;
    const f = match.sim.fighters.find((g) => g.slot === p.slot);
    const champ = match.champion !== null && match.champion !== undefined ? match.get(match.champion) : null;
    const s = { t: 'stato', fase: match.phase, nome: p.name, ink: p.ink, hat: p.hat, pronto: p.ready, hp: Math.ceil(f?.hp ?? 0), vivo: !!f?.alive, arma: f?.weapon?.kind ?? null, colpi: f?.weapon?.ammo ?? 0, vit: p.wins, n: match.active().length, vince: match.phase === 'final' && champ ? (champ.team !== null ? 'la squadra ' + TEAMS[champ.team].name : champ.name) : null, io: match.isChamp(p), furia: Math.floor(f?.fury ?? p.fury), pausa: match.paused?.name ?? null, prova: match.phase === 'lobby' ? match.lesson(p) : null, squadra: p.team, voto: match.phase === 'final' && match.grades?.has(p.slot) ? { v: votoText(match.grades.get(p.slot).voto), t: match.grades.get(p.slot).titolo, n: match.grades.get(p.slot).nota } : null, used: usedInks() };
    const j = JSON.stringify(s);
    if (j !== pad.last) { pad.last = j; net.send(c, s); }
  }
}

// ---------- pannelli
let inksSent = '';
function refresh() {
  const ph = match.phase;
  document.body.classList.toggle('lotta', ph !== 'lobby' && ph !== 'final');
  $('pausa').hidden = !match.paused; if (match.paused) $('pausa-chi').textContent = match.paused.name ? `L’ha chiesta ${match.paused.name}` : '';
  document.body.classList.toggle('ferma', !!match.paused);
  const ij = usedInks().join() + match.freeSlot(); // chi sta ancora scegliendo vede gli inchiostri occupati
  if (ij !== inksSent) { inksSent = ij; for (const [c, p] of pads) if (p.slot === null) hello(c); }
  $('lobby').hidden = ph !== 'lobby' || !!editor?.open; $('finale').hidden = ph !== 'final'; $('b-pause').hidden = ph === 'lobby' || ph === 'final' || !!match.paused; $('b-skip').hidden = ph !== 'replay';
  document.body.classList.toggle('classe', ph === 'lobby');
  const ul = $('posti'); ul.replaceChildren();
  for (let i = 0; i < 4; i++) {
    const p = match.get(i), li = document.createElement('li');
    if (!p) { li.className = 'libero'; li.textContent = 'Banco libero'; ul.append(li); continue; }
    li.style.setProperty('--c', INKS[p.ink].ink);
    const n = document.createElement('span'), s = document.createElement('span');
    n.className = 'nome'; n.textContent = p.name; s.className = 'stato';
    s.textContent = !p.connected ? 'scollegato…' : p.type === 'bot' ? 'bot' : p.type === 'key' ? 'tastiera' : p.ready ? 'pronto!' : match.lesson(p) < LESSONS.length ? `si scalda ${match.lesson(p)}/${LESSONS.length}` : 'sa tutto';
    if (p.ready && p.type === 'phone') li.className = 'pronto';
    li.append(n);
    if (p.team !== null) { const t = Object.assign(document.createElement('button'), { className: 'squadra', textContent: TEAMS[p.team].name, onclick: () => match.swapTeam(p.slot) }); t.style.setProperty('--s', TEAMS[p.team].color); t.setAttribute('aria-label', `${p.name} è nelle ${TEAMS[p.team].name}: cambia squadra`); li.append(t); }
    li.append(s);
    if (p.type !== 'phone' || !p.connected) { const b = document.createElement('button'); b.textContent = 'togli'; b.setAttribute('aria-label', `Togli ${p.name}`); b.onclick = () => { if (p.type === 'key') keySlot = null; match.remove(p.slot); }; li.append(b); }
    ul.append(li);
  }
  const n = match.active().length;
  $('b-start').disabled = !match.canStart(); $('b-start').textContent = n < 2 ? 'Servono 2 giocatori' : match.canStart() ? 'Inizia la partita' : 'Una squadra è vuota';
  $('b-bot').disabled = match.freeSlot() < 0; $('b-key').disabled = keySlot !== null || match.freeSlot() < 0;
  $('b-key').hidden = keySlot !== null; $('tasti').hidden = keySlot === null;
  for (const b of $('modi').children) { b.setAttribute('aria-pressed', b.dataset.m === match.mode); b.hidden = b.dataset.m === 'mie' && !match.custom.length; }
  $('modo-nota').textContent = match.mode === 'mie' ? (match.custom.length === 1 ? 'Si gioca nell’arena che hai disegnato' : `Si gioca nelle tue ${match.custom.length} arene`) : MODES[match.mode].note;
  for (const g of document.querySelectorAll('[data-regola]')) for (const b of g.children) b.setAttribute('aria-pressed', Number(b.dataset.v) === Number(match[g.dataset.regola]));
  if (ph === 'final') {
    const w = match.get(match.champion);
    $('fin-t').textContent = !w ? 'Fine!' : w.team !== null ? `Vincono le ${TEAMS[w.team].name}!` : `${w.name} vince!`; if (w) $('finale').style.setProperty('--c', w.team !== null ? TEAMS[w.team].color : INKS[w.ink].ink);
    $('fin-r').replaceChildren(...[...match.players].sort((a, b) => b.wins - a.wins || b.kos - a.kos).map((p) => { 
      const tr = document.createElement('tr'), g = match.grades?.get(p.slot), td = (v, cl = '') => { const e = Object.assign(document.createElement('td'), { className: cl }); e.append(v); tr.append(e); return e; };
      td(g ? votoText(g.voto) : '–', 'voto');
      const n = Object.assign(document.createElement('b'), { textContent: p.name }), t = Object.assign(document.createElement('span'), { textContent: g ? `${g.titolo}. ${g.nota}` : '' }); n.style.color = INKS[p.ink].ink; td(n).append(t);
      for (const v of [p.wins, p.kos, Math.round(p.st.dmg)]) td(String(v));
      return tr;
    }));
  }
  pushState();
}
const validMode = (m) => Object.hasOwn(MODES, m) || (m === 'mie' && match.custom.length > 0);
function setMode(m) { if (!validMode(m) || match.phase !== 'lobby') return; match.mode = m; store.set('modo', m); refresh(); }
function backToLobby() { match.champion = null; match.toLobby(); }

// ---------- regole
const RULES = { target: [3, 5, 10], teams: [0, 1], crazy: [0, 1], replays: [0, 1] };
function setRule(k, v) {
  if (!RULES[k]?.includes(v)) return;
  if (k === 'teams') match.setTeams(!!v); else match[k] = k === 'target' ? v : !!v;
  if (k === 'crazy' && match.phase === 'lobby') match.sim.crazy = match.crazy;
  store.set('regole', JSON.stringify({ target: match.target, teams: +match.teams, crazy: +match.crazy, replays: +match.replays })); refresh();
}
for (const g of document.querySelectorAll('[data-regola]')) for (const b of g.children) { b.type = 'button'; b.onclick = () => setRule(g.dataset.regola, Number(b.dataset.v)); }
const toggleRules = (on) => { $('regole').hidden = !on; $('b-regole').setAttribute('aria-expanded', on); };
$('b-regole').onclick = () => toggleRules($('regole').hidden); $('b-regole-ok').onclick = () => toggleRules(false);

// ---------- arene disegnate
const syncArenas = () => { match.custom = editor.arenas(); if (match.mode === 'mie' && !match.custom.length) match.mode = 'normale'; };
editor = new Editor({
  renderer, canvas, root: $('editor'), onChange: syncArenas, onClose: refresh,
  onPlay(d) {
    editor.hide(); syncArenas(); setMode('mie'); match.first = editor.indexOf(d);
    if (!match.players.length) $('b-key').click();
    while (match.active().length < 2 && match.addBot());
    if (!match.canStart()) match.setTeams(false);
    match.start();
  },
});
syncArenas();
$('b-arene').onclick = () => { toggleRules(false); editor.show(); refresh(); };
$('modi').append(...Object.entries({ ...MODES, mie: { name: 'Le mie' } }).map(([id, M]) => { const b = Object.assign(document.createElement('button'), { className: 'btn', type: 'button', textContent: M.name, onclick: () => setMode(id) }); b.dataset.m = id; return b; }));
if (validMode(store.get('modo'))) match.mode = store.get('modo');
$('b-bot').onclick = () => match.addBot();
$('b-start').onclick = () => match.start();
$('b-again').onclick = () => match.start();
$('b-lobby').onclick = $('b-lascia').onclick = backToLobby;
$('b-pause').onclick = () => match.pause(''); $('b-riprendi').onclick = () => match.resume(); $('b-skip').onclick = () => match.skipReplay();
addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.target.matches?.('input, select')) return;
  if (e.code === 'KeyP' || e.code === 'Escape') { if (!$('regole').hidden) toggleRules(false); else if (match.paused) match.resume(); else match.pause(''); }
});
const audioButton = (id, what, key, name) => {
  const paint = () => { $(id).textContent = `${name} ${what.on ? 'sì' : 'no'}`; $(id).setAttribute('aria-pressed', what.on); };
  what.on = store.get(key) !== 'no'; paint();
  $(id).onclick = () => { what.on = !what.on; store.set(key, what.on ? 'sì' : 'no'); paint(); };
};
audioButton('b-snd', sfx, 'effetti', 'Effetti'); audioButton('b-mus', music, 'musica', 'Musica');
if (!document.fullscreenEnabled) $('b-full').hidden = true;
$('b-full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); };
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { sfx.unlock(); music.start(); });
addEventListener('click', (e) => { if (e.detail && e.target instanceof HTMLButtonElement) e.target.blur(); }); // così Spazio salta e non ripreme il pulsante

let mouseT; addEventListener('pointermove', () => { document.body.classList.add('mouse'); clearTimeout(mouseT); mouseT = setTimeout(() => document.body.classList.remove('mouse'), 2000); });

// ---------- giocatore da tastiera
let keySlot = null;
const keys = new Set();
const KEYMAP = { Space: BTN.JUMP, KeyF: BTN.ATK, KeyG: BTN.BLOCK, KeyH: BTN.THROW };
$('b-key').onclick = () => { const p = match.add({ type: 'key', name: 'Tastiera', ink: 0, hat: 5 }); if (p) { keySlot = p.slot; refresh(); } };
function pushKeys() {
  if (keySlot === null) return;
  let b = 0; for (const [k, v] of Object.entries(KEYMAP)) if (keys.has(k)) b |= v;
  const on = (...k) => (k.some((x) => keys.has(x)) ? 1 : 0);
  match.input(keySlot, on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp'), b);
}
addEventListener('keydown', (e) => { if (keySlot === null || e.metaKey || e.ctrlKey) return; if (document.activeElement === document.body && (KEYMAP[e.code] || e.code.startsWith('Arrow'))) e.preventDefault(); keys.add(e.code); pushKeys(); });
addEventListener('keyup', (e) => { keys.delete(e.code); pushKeys(); });
addEventListener('blur', () => { keys.clear(); pushKeys(); });

// ---------- ciclo
let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
  if (keySlot !== null && !match.paused && match.phase !== 'count') pushKeys();
  while (acc >= DT) { acc -= DT; match.tick(); }
  const r = $('stage').getBoundingClientRect();
  renderer.resize(r.width, r.height, Math.min(2, devicePixelRatio || 1));
  if (editor.open) editor.draw(dt);
  else renderer.draw(match, dt, match.replay ? match.replay.frac : match.paused ? 1 : match.slow < 1 ? Math.min(1, match.acc) : acc / DT);
  const ph = match.phase; music.set(ph === 'lobby' ? 'classe' : ph === 'final' ? 'finale' : match.sim.sudden && ph === 'fight' ? 'allarme' : 'lotta', !!match.paused || ph === 'replay');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.fonts?.ready.then(() => { if (renderer.sim) renderer.paintBase(); });

// ---------- rete
function notice(t) { $('avviso').hidden = !t; $('avviso').textContent = t || ''; }
try { const r = JSON.parse(store.get('regole')); if (r) for (const k of Object.keys(RULES)) setRule(k, Number(r[k])); } catch { /* regole di partenza */ }
refresh();
createHost({
  onOpen(c) { pads.set(c, { slot: null, seen: performance.now(), last: '' }); hello(c); },
  onMsg, onClose: lost,
  onStatus(s) { notice(s === 'altrove' ? 'Il gioco è stato aperto in un’altra scheda: continua lì.' : s === 'errore' ? 'Non riesco a collegarmi a internet: i telefoni non possono entrare. Riprovo…' : s === 'cerco' && match.phase === 'lobby' && net.url ? 'Collegamento caduto, riprovo…' : ''); },
}).then((h) => {
  net = h;
  if (h.mode === 'off') {
    $('passi-t').textContent = 'Anteprima'; $('passi').replaceChildren(...['Premi «Gioca con la tastiera»', 'Aggiungi uno o più bot', 'Inizia la partita'].map((t) => Object.assign(document.createElement('li'), { textContent: t })));
    $('sotto').classList.add('dentro'); $('indirizzo').textContent = 'Nel gioco completo qui c’è il codice QR per entrare con il telefono';
    return;
  }
  const q = qrcode(0, 'M'); q.addData(h.url); q.make();
  const n = q.getModuleCount();
  renderer.setQR(Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => q.isDark(y, x))));
  $('codice').textContent = h.code;
  $('indirizzo').textContent = h.url.replace(/^https?:\/\//, '').replace(/#.*/, '');
}).catch(() => { $('indirizzo').textContent = 'Collegamento telefoni non riuscito. Ricarica la pagina.'; });
window.__stecchiti = { match, renderer, pads, music, sfx, get editor() { return editor; }, get net() { return net; } }; // per i test
