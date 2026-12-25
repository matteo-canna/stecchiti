// Schermo grande: tiene la partita, riceve i telefoni, disegna.
import { Match } from './match.js';
import { Renderer } from './render.js';
import { Sfx } from './audio.js';
import { createHost, DEAD_AFTER } from './net.js';
import { BTN, DT } from './sim.js';
import { MODES } from './arenas.js';
import { INKS, HATS, cleanName, cleanIndex } from './looks.js';
import qrcode from '../vendor/qrcode.mjs';

const $ = (id) => document.getElementById(id);
const canvas = $('view'), renderer = new Renderer(canvas), sfx = new Sfx();
const pads = new Map(); // id connessione -> { slot, seen, last }
let net = { mode: 'attesa', send() {}, close() {} };

const match = new Match({
  onEvent(e) {
    renderer.onEvent(e, match); sfx.play(e);
    if (e.type === 'hit') buzz(e.slot, Math.min(90, 20 + e.dmg * 2));
    if (e.type === 'ko') buzz(e.slot, 250);
    if (e.type === 'parry') buzz(e.slot, 30);
  },
  onPhase(p) {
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
      const pid = String(m.pid || '').slice(0, 40), name = cleanName(m.name) || 'Anonimo', hat = cleanIndex(m.hat, HATS.length), ink = cleanIndex(m.ink, INKS.length);
      if (!pid) return;
      let p = match.players.find((q) => q.pid === pid);
      if (p) { // rientro dopo una disconnessione, o cambio d'aspetto
        const old = padOf(p.slot); if (old !== null && old !== c) { pads.get(old).slot = null; net.close(old); }
        p.connected = true; if (!m.back) { p.name = name; p.hat = hat; p.ink = match.freeInk(ink, p.slot); }
      } else {
        if (m.back) { hello(c); net.send(c, { t: 'fuori' }); return; }
        p = match.add({ type: 'phone', name, ink, hat, pid });
        if (!p) { net.send(c, { t: 'pieno' }); return; }
        sfx.play({ type: 'join' });
      }
      pad.slot = p.slot; pad.last = '';
      refresh(); break;
    }
    case 'pronto': if (pl && match.phase === 'lobby') { pl.ready = !!m.v; refresh(); match.checkReady(); } break;
    case 'ancora': if (pl && match.phase === 'final') match.start(); break;
    case 'classe': if (pl && match.phase === 'final') match.toLobby(); break;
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
    const s = { t: 'stato', fase: match.phase, nome: p.name, ink: p.ink, hat: p.hat, pronto: p.ready, hp: Math.ceil(f?.hp ?? 0), vivo: !!f?.alive, arma: f?.weapon?.kind ?? null, colpi: f?.weapon?.ammo ?? 0, vit: p.wins, n: match.active().length, vince: match.phase === 'final' && champ ? champ.name : null, io: match.champion === p.slot, used: usedInks() };
    const j = JSON.stringify(s);
    if (j !== pad.last) { pad.last = j; net.send(c, s); }
  }
}

// ---------- pannelli
let inksSent = '';
function refresh() {
  const ph = match.phase;
  document.body.classList.toggle('lotta', ph === 'count' || ph === 'fight' || ph === 'end');
  const ij = usedInks().join() + match.freeSlot(); // chi sta ancora scegliendo vede gli inchiostri occupati
  if (ij !== inksSent) { inksSent = ij; for (const [c, p] of pads) if (p.slot === null) hello(c); }
  $('lobby').hidden = ph !== 'lobby'; $('finale').hidden = ph !== 'final'; $('b-quit').hidden = ph === 'lobby' || ph === 'final';
  const ul = $('posti'); ul.replaceChildren();
  for (let i = 0; i < 4; i++) {
    const p = match.get(i), li = document.createElement('li');
    if (!p) { li.className = 'libero'; li.textContent = 'Banco libero'; ul.append(li); continue; }
    li.style.setProperty('--c', INKS[p.ink].ink);
    const n = document.createElement('span'), s = document.createElement('span');
    n.className = 'nome'; n.textContent = p.name; s.className = 'stato';
    s.textContent = !p.connected ? 'scollegato…' : p.type === 'bot' ? 'bot' : p.type === 'key' ? 'tastiera' : p.ready ? 'pronto!' : 'si scalda';
    if (p.ready && p.type === 'phone') li.className = 'pronto';
    li.append(n, s);
    if (p.type !== 'phone' || !p.connected) { const b = document.createElement('button'); b.textContent = 'togli'; b.setAttribute('aria-label', `Togli ${p.name}`); b.onclick = () => { if (p.type === 'key') keySlot = null; match.remove(p.slot); }; li.append(b); }
    ul.append(li);
  }
  const n = match.active().length;
  $('b-start').disabled = n < 2; $('b-start').textContent = n < 2 ? 'Servono 2 giocatori' : 'Inizia la partita';
  $('b-bot').disabled = match.freeSlot() < 0; $('b-key').disabled = keySlot !== null || match.freeSlot() < 0;
  $('b-key').hidden = keySlot !== null; $('tasti').hidden = keySlot === null;
  for (const b of $('modi').children) b.setAttribute('aria-pressed', b.dataset.m === match.mode);
  $('modo-nota').textContent = MODES[match.mode].note;
  $('b-target').textContent = `Vince chi arriva a ${match.target}`;
  if (ph === 'final') {
    const w = match.get(match.champion);
    $('fin-t').textContent = w ? `${w.name} vince!` : 'Fine!'; if (w) $('finale').style.setProperty('--c', INKS[w.ink].ink);
    $('fin-r').replaceChildren(...[...match.players].sort((a, b) => b.wins - a.wins || b.kos - a.kos).map((p) => { const tr = document.createElement('tr'); for (const v of [p.name, p.wins, p.kos]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } return tr; }));
  }
  pushState();
}
function setMode(m) { if (!Object.hasOwn(MODES, m) || match.phase !== 'lobby') return; match.mode = m; try { localStorage.setItem('stecchiti.modo', m); } catch { /* fa niente */ } refresh(); }
$('modi').append(...Object.entries(MODES).map(([id, M]) => { const b = Object.assign(document.createElement('button'), { className: 'btn', type: 'button', textContent: M.name, onclick: () => setMode(id) }); b.dataset.m = id; return b; }));
try { const m = localStorage.getItem('stecchiti.modo'); if (Object.hasOwn(MODES, m)) match.mode = m; } catch { /* resta Normale */ }
$('b-bot').onclick = () => match.addBot();
$('b-target').onclick = () => { match.target = { 3: 5, 5: 10, 10: 3 }[match.target]; refresh(); };
$('b-start').onclick = () => match.start();
$('b-again').onclick = () => match.start();
$('b-lobby').onclick = $('b-quit').onclick = () => { match.champion = null; match.toLobby(); };
$('b-snd').onclick = () => { sfx.on = !sfx.on; $('b-snd').textContent = sfx.on ? 'Audio sì' : 'Audio no'; $('b-snd').setAttribute('aria-pressed', sfx.on); };
if (!document.fullscreenEnabled) $('b-full').hidden = true;
$('b-full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); };
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => sfx.unlock());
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
  if (keySlot !== null && match.phase !== 'count') pushKeys();
  while (acc >= DT) { acc -= DT; match.tick(); }
  const r = $('stage').getBoundingClientRect();
  renderer.resize(r.width, r.height, Math.min(2, devicePixelRatio || 1));
  renderer.draw(match, dt, match.slow < 1 ? Math.min(1, match.acc) : acc / DT);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.fonts?.ready.then(() => { if (renderer.sim) renderer.paintBase(); });

// ---------- rete
function notice(t) { $('avviso').hidden = !t; $('avviso').textContent = t || ''; }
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
window.__stecchiti = { match, renderer, pads, get net() { return net; } }; // per i test
