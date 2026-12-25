// Telefono: crea l'omino e fa da controller.
import { createPad, cleanCode, newId } from './net.js';
import { INKS, HATS, cleanName } from './looks.js';
import { pose, drawPose, drawHat } from './stickman.js';
import { BTN, WEAPONS } from './sim.js';
import { layout, pick, slide, onStickSide, cleanCfg } from './padlayout.js';

const $ = (id) => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem('stecchiti.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('stecchiti.' + k, v); } catch { /* navigazione privata */ } } };
let pid = store.get('pid'); if (!pid) { pid = newId(); store.set('pid', pid); }
let me = { name: '', ink: Math.floor(Math.random() * INKS.length), hat: 1 + Math.floor(Math.random() * (HATS.length - 1)) };
try { const s = JSON.parse(store.get('me')); if (s) me = { name: cleanName(s.name), ink: INKS[s.ink] ? s.ink : 0, hat: HATS[s.hat] ? s.hat : 0 }; } catch { /* niente di salvato */ }

let net = null, joined = false, wantBack = true, st = null, used = [], linked = false;
const show = (id) => { for (const p of ['p-codice', 'p-crea', 'p-imp', 'comandi']) $(p).hidden = p !== id; };
const veil = (t, p = '', b = false) => { $('velo').hidden = !t; $('v-t').textContent = t || ''; $('v-p').textContent = p; $('v-b').hidden = !b; };

// ---------- collegamento
function connect(code) {
  net?.stop(); joined = false; wantBack = true;
  net = createPad(code, {
    onState(s) {
      linked = s === 'dentro';
      if (s === 'collego') veil('Mi collego…');
      if (s === 'assente') veil('Partita non trovata', `Il codice ${code} non risponde. Controlla che il gioco sia aperto sullo schermo grande. Riprovo da solo.`, true);
      if (s === 'errore') veil('Non riesco a collegarmi', 'Metti telefono e computer sulla stessa rete Wi-Fi. Riprovo da solo.', true);
      if (s === 'dentro') { reset(); veil(''); if (joined) rejoin(); else if (wantBack) net.send({ t: 'join', pid, back: true }); else form(); }
    },
    onMsg,
  });
}
const rejoin = () => net.send({ t: 'join', pid, name: me.name, ink: me.ink, hat: me.hat });
function form() { joined = false; setOpen = false; show('p-crea'); if (!$('nome').value) $('nome').value = me.name; paintForm(); }

function onMsg(m) {
  if (m.t === 'ciao') { used = m.used || []; $('nota').textContent = m.full ? 'La classe è piena: 4 giocatori.' : ''; if (joined) rejoin(); /* lo schermo si è ricaricato */ else if (used.includes(me.ink)) me.ink = INKS.findIndex((_, i) => !used.includes(i)); paintForm(); }
  if (m.t === 'fuori') { wantBack = false; form(); }
  if (m.t === 'pieno') { $('nota').textContent = 'La classe è piena: 4 giocatori.'; }
  if (m.t === 'buzz') { buzz(Math.min(400, m.ms | 0)); flash = 1; }
  if (m.t === 'stato') {
    if (setOpen && st?.fase === 'lobby' && m.fase !== 'lobby') closeSettings(); // si comincia!
    st = m; used = (m.used || []).filter((i) => i !== m.ink);
    if (!joined) { joined = true; wantBack = true; if (!editing && !setOpen) { show('comandi'); resizePad(); } }
    me.ink = m.ink; me.hat = m.hat; me.name = m.nome;
    if (editing && m.fase !== 'lobby') { editing = false; show('comandi'); resizePad(); }
    paintState();
  }
}

// ---------- crea l'omino
let editing = false;
$('inks').append(...INKS.map((k, i) => { const b = Object.assign(document.createElement('button'), { type: 'button' }); b.setAttribute('aria-label', k.name); b.style.setProperty('--c', k.ink); b.innerHTML = '<span class="macchia"></span>'; b.onclick = () => { me.ink = i; paintForm(); }; return b; }));
$('hats').append(...HATS.map((h, i) => {
  const b = Object.assign(document.createElement('button'), { type: 'button' }), c = Object.assign(document.createElement('canvas'), { width: 92, height: 92 });
  b.setAttribute('aria-label', h.name); c.style.width = c.style.height = '46px'; b.append(c); b.onclick = () => { me.hat = i; paintForm(); }; return b;
}));
function paintForm() {
  [...$('inks').children].forEach((b, i) => { b.setAttribute('aria-pressed', i === me.ink); b.disabled = used.includes(i); });
  [...$('hats').children].forEach((b, i) => {
    b.setAttribute('aria-pressed', i === me.hat);
    const c = b.firstChild.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 92, 92); c.setTransform(1.45, 0, 0, 1.45, 44, 60);
    c.strokeStyle = INKS[me.ink].ink; c.lineWidth = 4; c.fillStyle = '#fbfdff'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.stroke(); drawHat(c, i, INKS[me.ink].ink, '#fbfdff', 1);
  });
}
$('f-crea').onsubmit = (e) => {
  e.preventDefault();
  me.name = cleanName($('nome').value);
  if (!me.name) { $('nota').textContent = 'Scrivi un nome.'; $('nome').focus(); return; }
  $('nome').blur(); store.set('me', JSON.stringify(me)); editing = false; joined = false;
  net.send({ t: 'join', pid, name: me.name, ink: me.ink, hat: me.hat });
  document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  navigator.wakeLock?.request('screen').catch(() => {});
};
function preview(t) {
  if (!$('p-crea').hidden) {
    const cv = $('anteprima'), d = Math.min(3, devicePixelRatio || 1);
    if (cv.width !== Math.round(150 * d)) { cv.width = Math.round(150 * d); cv.height = Math.round(190 * d); }
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(1.4 * d, 0, 0, 1.4 * d, 75 * d, 180 * d);
    const f = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, onGround: true, runPhase: 0, aimX: 1, aimY: 0, atk: null, stun: 0, broken: 0, slot: 0, cheer: Math.floor(t / 2600) % 2 };
    drawPose(c, pose(f, t / 1000), { color: INKS[me.ink].ink, paper: '#fbfdff', hat: me.hat, facing: 1, seed: Math.floor(t / 130) });
  }
  if (!$('comandi').hidden) drawPad();
  requestAnimationFrame(preview);
}
requestAnimationFrame(preview);

// ---------- controller
const cv = $('tasti'), cx = cv.getContext('2d');
let PW = 1, PH = 1, D = 1, flash = 0, geo = null;
const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, fingers = new Map();
let lastSent = '', lastT = 0;
let cfg = cleanCfg(null); try { cfg = cleanCfg(JSON.parse(store.get('comandi'))); } catch { /* valori di partenza */ }
const buzz = (ms) => { if (cfg.vibe) try { navigator.vibrate?.(ms); } catch { /* non disponibile */ } };

// Margini del telefono (tacca, barra in basso).
function insets() { const s = getComputedStyle($('bordi')), n = (k) => parseFloat(s[k]) || 0; return { t: n('paddingTop'), r: n('paddingRight'), b: n('paddingBottom'), l: n('paddingLeft') }; }
function resizePad() {
  const r = $('comandi').getBoundingClientRect(); if (!r.width) return;
  D = Math.min(2, devicePixelRatio || 1); PW = r.width; PH = r.height; cv.width = PW * D; cv.height = PH * D;
  geo = layout(PW, PH, insets(), cfg); $('comandi').classList.toggle('girato', cfg.swap);
}
addEventListener('resize', () => { reset(); sendInput(); resizePad(); if (st) paintState(); if (setOpen) paintSettings(); });

function moveStick(x, y) {
  const S = geo.throwR; let dx = x - stick.ox, dy = y - stick.oy; const d = Math.hypot(dx, dy);
  if (d > S * 1.35) { stick.ox += dx * (1 - (S * 1.35) / d); stick.oy += dy * (1 - (S * 1.35) / d); } // la base segue il pollice
  const k = Math.max(d, S); stick.x = dx / k; stick.y = dy / k;
}
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* puntatore già finito */ }
  const x = e.clientX, y = e.clientY;
  if (onStickSide(geo, x)) { if (stick.id === null) { stick.id = e.pointerId; stick.ox = x; stick.oy = y; stick.x = stick.y = 0; } }
  else { const b = pick(geo, x, y); fingers.set(e.pointerId, b); if (b) buzz(12); }
  sendInput();
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerId === stick.id) moveStick(e.clientX, e.clientY); else if (fingers.has(e.pointerId)) { const was = fingers.get(e.pointerId), b = slide(geo, e.clientX, e.clientY, was); if (b !== was) { fingers.set(e.pointerId, b); buzz(12); } } else return;
  sendInput();
});
const lift = (e) => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } fingers.delete(e.pointerId); sendInput(); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('lostpointercapture', lift);
for (const ev of ['touchstart', 'touchmove']) cv.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
for (const ev of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault());
function reset() { stick.id = null; stick.x = stick.y = 0; fingers.clear(); lastSent = ''; }
addEventListener('blur', () => { reset(); sendInput(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { reset(); sendInput(); } else if (joined) navigator.wakeLock?.request('screen').catch(() => {}); });

const held = () => { let b = 0; for (const v of fingers.values()) b |= v || 0; return b; };
let later = 0, lastB = 0;
// I pulsanti partono subito; la levetta al massimo 60 volte al secondo.
function sendInput() {
  if (!linked || !joined) return;
  const b = held(), x = Math.round(stick.x * 100) / 100, y = Math.round(stick.y * 100) / 100, s = `${x},${y},${b}`, now = performance.now();
  if (s === lastSent) return;
  if (b === lastB && now - lastT < 16) { later ||= setTimeout(() => { later = 0; sendInput(); }, 16); return; }
  lastSent = s; lastT = now; lastB = b; net.send({ t: 'in', x, y, b });
}

function drawPad() {
  if (!geo) return;
  cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, PW, PH);
  if (flash > 0) { cx.fillStyle = `rgba(255,255,255,${flash * 0.35})`; cx.fillRect(0, 0, PW, PH); flash = Math.max(0, flash - 0.08); }
  drawControls(cx, geo, INKS[me.ink].ink, held(), stick, !!st?.arma);
}
// I due pulsanti principali sono pieni, gli altri due solo contorno; premuti si ingrandiscono.
function drawControls(c, g, col, b, s, armed) {
  c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round';
  const on = s.id !== null, sx = on ? s.ox : g.stick.x, sy = on ? s.oy : g.stick.y, S = g.throwR;
  c.globalAlpha = on ? 0.9 : 0.55; c.beginPath(); c.arc(sx, sy, S, 0, 7); c.stroke(); c.globalAlpha = 1;
  c.beginPath(); c.arc(sx + s.x * S, sy + s.y * S, Math.max(24, Math.min(36, S * 0.55)), 0, 7); c.fill();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const k of g.btns) {
    const dn = b & k.b, R = k.r * (dn ? 1.12 : 1), solid = !!k.main !== !!dn, off = k.b === BTN.THROW && !armed && !dn;
    c.globalAlpha = off ? 0.5 : 1; c.fillStyle = c.strokeStyle = '#fff';
    c.beginPath(); c.arc(k.x, k.y, R, 0, 7); if (solid) c.fill(); c.stroke();
    if (dn) { c.globalAlpha = 0.5; c.beginPath(); c.arc(k.x, k.y, R + 7, 0, 7); c.stroke(); c.globalAlpha = 1; }
    c.fillStyle = c.strokeStyle = solid ? col : '#fff';
    icon(c, k.b, k.x, k.y - R * 0.2, R * 0.42);
    c.font = `${Math.max(13, R * 0.36)}px "Patrick Hand", sans-serif`; c.fillText(k.name, k.x, k.y + R * 0.52);
  }
  c.globalAlpha = 1;
}
function icon(c, b, x, y, r) {
  c.beginPath();
  if (b === BTN.JUMP) { c.moveTo(x - r, y + r * 0.35); c.lineTo(x, y - r * 0.65); c.lineTo(x + r, y + r * 0.35); }
  if (b === BTN.ATK) { for (let i = 0; i <= 16; i++) { const a = (i * Math.PI) / 8, q = i % 2 ? r * 0.5 : r * 1.05; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } }
  if (b === BTN.BLOCK) { c.moveTo(x - r * 0.75, y - r * 0.8); c.lineTo(x + r * 0.75, y - r * 0.8); c.lineTo(x + r * 0.7, y + r * 0.15); c.lineTo(x, y + r * 0.9); c.lineTo(x - r * 0.7, y + r * 0.15); c.closePath(); }
  if (b === BTN.THROW) { c.arc(x - r * 0.1, y + r * 0.35, r * 0.95, Math.PI * 1.05, Math.PI * 1.8); c.moveTo(x + r * 0.95, y - r * 0.65); c.lineTo(x + r * 0.75, y - r * 0.1); c.lineTo(x + r * 0.2, y - r * 0.35); }
  c.stroke();
}

let centerKey = '';
function paintState() {
  const col = INKS[me.ink].ink; $('comandi').style.setProperty('--c', col);
  $('t-nome').textContent = me.name; $('t-vita').style.transform = `scaleX(${st.hp / 100})`;
  $('t-vit').textContent = st.fase === 'lobby' ? '' : `${st.vit} ${st.vit === 1 ? 'punto' : 'punti'}`;
  $('t-arma').textContent = st.arma ? `${WEAPONS[st.arma]?.name ?? ''} ×${st.colpi}` : 'Mani nude';
  const key = [st.fase, st.pronto, st.vivo, st.n, st.vince, st.io, innerHeight > innerWidth].join();
  if (key === centerKey) return; centerKey = key;
  const box = $('centro'), els = [];
  const btn = (t, f, cl = '') => { const b = Object.assign(document.createElement('button'), { textContent: t, className: cl, onclick: f }); els.push(b); };
  const p = (t) => els.push(Object.assign(document.createElement('p'), { textContent: t }));
  if (st.fase === 'lobby') {
    if (innerHeight > innerWidth) p('Gira il telefono: in orizzontale si gioca più comodi');
    if (st.pronto) { p(st.n < 2 ? 'Pronto! Serve almeno un altro giocatore' : 'Pronto! Aspetto gli altri'); btn('Aspetta, non ancora', () => net.send({ t: 'pronto', v: false }), 'piano'); }
    else { btn('Sono pronto', () => net.send({ t: 'pronto', v: true })); btn('Cambia omino', () => { editing = true; $('nome').value = me.name; $('b-entra').textContent = 'Salva'; show('p-crea'); paintForm(); }, 'piano'); }
  } else if (st.fase === 'final') { p(st.io ? 'Hai vinto tu!' : `Vince ${st.vince}`); btn('Rivincita', () => net.send({ t: 'ancora' })); btn('Torna in classe', () => net.send({ t: 'classe' }), 'piano'); }
  else if (!st.vivo) p('Stecchito! Aspetta il prossimo round');
  else if (st.fase === 'count') p('Guarda lo schermo grande');
  box.replaceChildren(...els);
}

// ---------- impostazioni
let setOpen = false;
function openSettings() {
  reset(); sendInput(); setOpen = true;
  $('i-sens').value = cfg.sens; $('i-size').value = cfg.size; $('i-dist').value = cfg.dist; $('i-vibe').checked = cfg.vibe;
  $('l-vibe').hidden = !navigator.vibrate; show('p-imp'); paintSettings();
}
function closeSettings() { setOpen = false; show('comandi'); resizePad(); }
function setCfg(c) { cfg = cleanCfg({ ...cfg, ...c }); store.set('comandi', JSON.stringify(cfg)); paintSettings(); }
function paintSettings() {
  $('o-sens').textContent = cfg.sens < 35 ? 'morbida' : cfg.sens > 65 ? 'scattante' : 'media';
  $('i-sx').setAttribute('aria-pressed', !cfg.swap); $('i-dx').setAttribute('aria-pressed', cfg.swap);
  const W = innerWidth, H = innerHeight, m = $('mini'), w = m.clientWidth, d = Math.min(3, devicePixelRatio || 1), k = (w / W) * d;
  if (!w) return;
  m.style.aspectRatio = `${W} / ${H}`; m.width = w * d; m.height = (w * d * H) / W;
  const c = m.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = INKS[me.ink].ink; c.fillRect(0, 0, W, H);
  drawControls(c, layout(W, H, insets(), cfg), INKS[me.ink].ink, 0, { id: null, x: 0, y: 0 }, true);
}
for (const k of ['sens', 'size', 'dist']) $('i-' + k).oninput = (e) => setCfg({ [k]: Number(e.target.value) });
$('i-sx').onclick = () => setCfg({ swap: false }); $('i-dx').onclick = () => setCfg({ swap: true });
$('i-vibe').onchange = (e) => { setCfg({ vibe: e.target.checked }); buzz(40); };
$('i-reset').onclick = () => { cfg = cleanCfg(null); store.set('comandi', JSON.stringify(cfg)); openSettings(); };
$('f-imp').onsubmit = (e) => { e.preventDefault(); closeSettings(); };
$('b-imp').onclick = openSettings;

// ---------- avvio
$('codice').addEventListener('input', () => { $('codice').value = cleanCode($('codice').value); });
$('f-codice').onsubmit = (e) => { e.preventDefault(); const c = cleanCode($('codice').value); if (c.length >= 4) location.hash = c; };
$('v-b').onclick = () => { net?.stop(); net = null; history.replaceState(null, '', location.pathname); boot(); };
addEventListener('hashchange', boot);
function boot() { const c = cleanCode(location.hash.slice(1)); if (c.length >= 4) connect(c); else { veil(''); show('p-codice'); } }
boot();
