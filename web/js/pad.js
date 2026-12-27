// Telefono: crea l'omino e fa da controller.
import { telefono } from './festa-ui.js';
import { createPad, cleanCode, newId } from './net.js';
import { Invio } from './comandi.js';
import { leggiQR, haFotocamera, inquadra, daFoto } from './scansiona.js';
import { encodeVoce, decodeVoce, pezzi, registra, suona } from './voce.js';
import { tr, cambioLingua, watchPage } from './lingua.js';
import { INKS, HATS, VESTI, FREE_HATS, TALENTI, cleanTal, SPECIALI, cleanMossa, EMOTES, LESSONS, TEAMS, ART, cleanName, cleanArt } from './looks.js';
import { pose, drawPose, drawHat, drawArt, drawIcon, drawLock, segnoSVG } from './stickman.js';
import { BTN, WEAPONS, ITEMS } from './sim.js';
import {obiettivi,profilo} from './profilo.js';
import { cleanCareer, addMatch, unlocked, progress, top } from './carriera.js';
import { showFoto, showVideo } from './foto.js';
import { Rimonta, nomeVideo } from './spedizione.js';
import { FIGURINE, cleanAlbum } from './album.js';
import { MOSSE_PROF, cleanProf } from './professori.js';
import { MOSSE_NOMI } from './boss.js';
import { EROI, EROI_IDS, ARMI_EROI } from './eroi.js';
import { ABILITA, ARMI_TUE, cleanEroe, setEroe, encodeEroe, decodeEroe } from './tuoi.js';
import { PUBLIC_URL } from './custom.js';
import { drawGemma } from './eroidraw.js';
import { avvia } from './aggiorna.js';
import { FOGLIO, cleanArma, colpo, drawMia } from './armi.js';
import { layout, pick, slide, onStickSide, cleanCfg } from './padlayout.js';

const $ = (id) => document.getElementById(id);
watchPage();
const store = { get(k) { try { return localStorage.getItem('stecchiti.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('stecchiti.' + k, v); } catch { /* navigazione privata */ } } };
let pid = store.get('pid'); if (!pid) { pid = newId(); store.set('pid', pid); }
let career = cleanCareer(null); try { career = cleanCareer(JSON.parse(store.get('carriera'))); } catch { /* prima partita */ }
let sfide=obiettivi();
try{sfide=obiettivi(JSON.parse(store.get('sfide')));}catch{}
let me = { name: '', ink: Math.floor(Math.random() * INKS.length), hat: 1 + Math.floor(Math.random() * (FREE_HATS - 1)), art: null, tal: TALENTI[0].id, mossa: SPECIALI[0].id, arma: null, veste: 0 };
try { const s = JSON.parse(store.get('me')); if (s) me = { name: cleanName(s.name), ink: INKS[s.ink] ? s.ink : 0, hat: unlocked(s.hat, career) ? s.hat : 0, art: cleanArt(s.art), tal: cleanTal(s.tal), mossa: cleanMossa(s.mossa), arma: cleanArma(s.arma), veste: unlocked(s.veste, career, VESTI) ? s.veste : 0 }; } catch { /* niente di salvato */ }

let gyro=false, zero=null, tilt=0;
let net = null, joined = false, wantBack = true, st = null, used = [], linked = false, watching = false, full = false, fresh = [], freshV = []; // watching: nel pubblico; fresh: cappelli appena sbloccati
let diretto = false, automatico = false, stanza = ''; // diretto: chi ha già il suo omino entra subito; automatico: ultima partita, senza che l'abbia chiesto
const show = (id) => { for (const p of ['p-codice', 'p-crea', 'p-pubblico', 'p-talento', 'p-record', 'p-disegna', 'p-arma', 'p-prof', 'p-eroi', 'p-mio', 'p-album', 'p-imp', 'p-scan', 'comandi']) $(p).hidden = p !== id; };
const veil = (t, p = '', b = false) => { $('velo').hidden = !t; $('v-t').textContent = t || ''; $('v-p').textContent = p; $('v-b').hidden = !b; };

// ---------- collegamento
function connect(code) {
  resetVoice(); net?.stop(); joined = false; wantBack = true; diretto = !!me.name; stanza = code;
  net = createPad(code, {
    onState(s) {
      linked = s === 'dentro';
      if (s === 'collego') veil('Mi collego…');
      if (s === 'assente' && automatico) { store.set('ultimo', ''); lascia('L’ultima partita è finita. Entra in una nuova.'); return; }
      if (s === 'assente') veil('Partita non trovata', `Il codice ${code} non risponde. Controlla che il gioco sia aperto sullo schermo grande. Riprovo da solo.`, true);
      if (s === 'errore') veil('Non riesco a collegarmi', 'Metti telefono e computer sulla stessa rete Wi-Fi. Riprovo da solo.', true);
      if (s === 'dentro') { sentVoice = sentEroe = false; reset(); veil(''); if (watching) net.send({ t: 'guarda' }); else if (joined) rejoin(); else if (wantBack) net.send({ t: 'join', pid, back: true }); else form(); }
    },
    onMsg, onRtt: paintSignal,
  });
}
const rejoin = () => net.send({ t: 'join', pid, livello:profilo(career,sfide).lv, name: me.name, ink: me.ink, hat: me.hat, art: me.art, tal: me.tal, mossa: me.mossa, arma: me.arma, veste: me.veste });
function form() { if (['p-disegna', 'p-arma', 'p-talento', 'p-prof', 'p-mio'].some((k) => !$(k).hidden)) return; joined = false; setOpen = false; show('p-crea'); if (!$('nome').value) $('nome').value = me.name; paintForm(); }

function onMsg(m) {
  if (m.t === 'ciao' || (m.t === 'stato' && !joined)) { automatico = false; store.set('ultimo', JSON.stringify({ c: stanza, t: Date.now() })); } // lo schermo ha risposto: la stanza c'è davvero
  if (m.t === 'ciao') { used = m.used || []; setFull(m.full, m.attesa); if (watching) { net.send({ t: 'guarda' }); return; } if (joined) rejoin(); /* lo schermo si è ricaricato */ else if (used.includes(me.ink)) me.ink = Math.max(0, INKS.findIndex((_, i) => !used.includes(i))); /* tutti presi: classe piena */ paintForm(); }
  if (m.t === 'fuori') { telefono({},()=>{}); wantBack = false; if (diretto && !joined) { diretto = false; rejoin(); } else form(); }
  if (m.t === 'pieno') { setFull(true); watch(); }
  if (m.t === 'pubblico' && watching) { crowd = m; paintCrowd(); }
  if (m.t === 'buzz') { buzz(Math.min(400, m.ms | 0)); feel(m.k); }
  if (m.t === 'foto' && m.d) showFoto($('foto'), m.d);
  if (m.t === 'video') film(m);
  if (m.t === 'stato') {
    telefono(m,x=>net.send(x));
    if (setOpen && st?.fase === 'lobby' && m.fase !== 'lobby') closeSettings(); // si comincia!
    if ((m.fase === 'final' && st?.fase !== 'final') || (st?.partita && st.partita !== m.partita)) resetVoice();
    st = m; used = (m.used || []).filter((i) => i !== m.ink);
    if (!joined) { joined = true; wantBack = true; if (!editing && !setOpen) { show('comandi'); resizePad(); } }
    watching = false; sendVoice(); sendEroe(); if (m.fase !== 'final' && !$('foto').hidden) { $('foto').hidden = true; $('foto').replaceChildren(); } if (m.fine) endMatch(m.fine);
    me.ink = m.ink; me.hat = m.hat; me.name = m.nome;
    if (editing && m.fase !== 'lobby') { editing = false; me.art = mine; me.arma = mineArma; me.mossa = mineMossa; me.tal = mineTal; show('comandi'); resizePad(); }
    paintState();
  }
}

let album = [], nuove = []; try { album = cleanAlbum(JSON.parse(store.get('album'))); } catch { /* album vuoto */ }
// Fine partita: la carriera cresce e può sbloccare cappelli.
function endMatch(f) {
  const r = addMatch(career, f); if (r.career.ultima === career.ultima) return;
  const got = cleanAlbum(f.imprese).filter((k) => !album.includes(k)); if (got.length) { album = [...album, ...got]; nuove = got; store.set('album', JSON.stringify(album)); }
  sfide=obiettivi(sfide,f);store.set("sfide",JSON.stringify(sfide));career = r.career; fresh = r.news; freshV = r.vesti; store.set('carriera', JSON.stringify(career)); if (fresh.length || freshV.length) buzz([60, 60, 60, 60, 200]);
}
function setFull(v, attesa = false) {
  full = !!v; if (joined) return;
  $('b-entra').textContent = full ? 'Entra nel pubblico' : 'Entra in classe'; $('b-guarda').hidden = full;
  $('nota').textContent = attesa ? 'Puoi giocare al ritorno in classe. Intanto entra nel pubblico.' : full ? 'La classe è piena. Intanto puoi votare dal pubblico.' : '';
}

// ---------- pubblico
let crowd = null;
function watch() { watching = true; joined = false; $('nome').blur(); show('p-pubblico'); crowd = null; paintCrowd(); net.send({ t: 'guarda' }); navigator.wakeLock?.request('screen').catch(() => {}); }
$('b-guarda').onclick = watch;
$('pu-gioca').onclick = () => { watching = false; show('p-crea'); if (!$('nome').value) $('nome').value = me.name; paintForm(); };
$('pu-bravi').onclick = () => net.send({ t: 'tifo', v: 1 }); $('pu-buu').onclick = () => net.send({ t: 'tifo', v: 0 });
const giftName = (k) => (k === 'matite' ? 'Matite dal cielo' : (WEAPONS[k] || ITEMS[k])?.name ?? '');
// Tre pulsanti con il disegno dell'oggetto. `urna`: { id, o: oggetti, m: il mio voto }
function ballotButtons(urna) {
  return urna.o.map((k, i) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'voto', onclick: () => net.send({ t: 'voto', id: urna.id, i }) }), c = Object.assign(document.createElement('canvas'), { width: 192, height: 120 });
    b.setAttribute('aria-pressed', urna.m === i); const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 48 * 2, 34 * 2); x.scale(1, 1);
    drawIcon(x, k, 0, 0, '#222736', '#fbfdff');
    b.append(c, Object.assign(document.createElement('span'), { textContent: giftName(k) })); return b;
  });
}
let crowdKey = '';
function paintCrowd() {
  const u = crowd?.urna, key = JSON.stringify(crowd); if (key === crowdKey) return; crowdKey = key;
  $('pu-t').textContent = u ? (u.m === null ? 'Vota: cosa facciamo cadere?' : 'Votato! Puoi ancora cambiare idea') : crowd?.fase === 'fight' ? 'Tra poco si vota: decidi tu cosa cade nell’arena' : 'Quando inizia la lotta voti cosa far cadere nell’arena';
  $('pu-urna').replaceChildren(...(u ? ballotButtons(u) : [])); $('pu-gioca').disabled = !crowd?.posto; $('pu-gioca').textContent = crowd && !crowd.posto ? (crowd.fase === 'lobby' ? 'Posti finiti' : 'Aspetta il ritorno in classe') : 'Voglio giocare';
}

// ---------- crea l'omino
let editing = false, mineArma = me.arma, mineMossa = me.mossa, mineTal = me.tal, mine = me.art; // `mine`: il disegno prima delle modifiche
$('inks').append(...INKS.map((k, i) => { const b = Object.assign(document.createElement('button'), { type: 'button' }); b.setAttribute('aria-label', k.name); b.style.setProperty('--c', k.ink); b.innerHTML = '<span class="macchia"></span>'; b.firstChild.append(segnoSVG(i)); b.onclick = () => { me.ink = i; paintForm(); }; return b; }));
$('hats').append(...HATS.map((h, i) => {
  const b = Object.assign(document.createElement('button'), { type: 'button' }), c = Object.assign(document.createElement('canvas'), { width: 92, height: 92 });
  b.setAttribute('aria-label', h.name); c.style.width = c.style.height = '46px'; b.append(c); b.onclick = () => { if (unlocked(i, career)) { me.hat = i; $('cappello').textContent = ''; } else $('cappello').textContent = progress(i, career); paintForm(); }; return b;
}));
$('vesti').append(...VESTI.map((h, i) => {
  const b = Object.assign(document.createElement('button'), { type: 'button' }), c = Object.assign(document.createElement('canvas'), { width: 92, height: 92 }); c.style.width = c.style.height = '46px'; b.append(c);
  b.onclick = () => { if (unlocked(i, career, VESTI)) { me.veste = i; $('cappello').textContent = ''; } else $('cappello').textContent = progress(i, career, VESTI); paintForm(); }; return b;
}));
const tab = (v) => { $('hats').hidden = v; $('vesti').hidden = !v; $('tab-testa').setAttribute('aria-pressed', !v); $('tab-addosso').setAttribute('aria-pressed', v); $('cappello').textContent = ''; paintForm(); };
$('tab-testa').onclick = () => tab(false); $('tab-addosso').onclick = () => tab(true);
const FERMO = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, onGround: true, runPhase: 0, aimX: 1, aimY: 0, atk: null, stun: 0, broken: 0, slot: 0 };
function paintForm() {
  if (!$('vesti').hidden) [...$('vesti').children].forEach((b, i) => {
    const open = unlocked(i, career, VESTI), c = b.firstChild.getContext('2d'); b.setAttribute('aria-pressed', i === me.veste); b.setAttribute('aria-label', open ? VESTI[i].name : `${VESTI[i].name}, da sbloccare: ${VESTI[i].how}`);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 92, 92); c.setTransform(0.92, 0, 0, 0.92, 44, 86); c.globalAlpha = open ? 1 : 0.35; drawPose(c, pose(FERMO, 1), { color: INKS[me.ink].ink, paper: '#fbfdff', hat: 0, veste: i, facing: 1 }); c.globalAlpha = 1;
    if (!open) { c.setTransform(1.8, 0, 0, 1.8, 74, 72); drawLock(c, 0, 0); }
  });
  $('b-talento').textContent = `${TALENTI.find((t) => t.id === me.tal).name} + ${SPECIALI.find((t) => t.id === me.mossa).name}`; $('b-arma').textContent = me.arma ? 'Ritocca l’arma' : 'Disegna un’arma';
  if (!editing) setFullLabel();
  $('b-guarda').hidden = full || editing; $('b-disegna').textContent = me.art ? 'Ritocca il disegno' : 'Disegna la faccia';
  [...$('inks').children].forEach((b, i) => { b.setAttribute('aria-pressed', i === me.ink); b.disabled = used.includes(i); });
  [...$('hats').children].forEach((b, i) => {
    const open = unlocked(i, career); b.setAttribute('aria-pressed', i === me.hat); b.setAttribute('aria-label', open ? HATS[i].name : `${HATS[i].name}, da sbloccare: ${HATS[i].how}`);
    const c = b.firstChild.getContext('2d'), z = i >= FREE_HATS ? 1.2 : 1.45; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 92, 92); c.setTransform(z, 0, 0, z, 44, i >= FREE_HATS ? 64 : 60); c.globalAlpha = open ? 1 : 0.3;
    c.strokeStyle = INKS[me.ink].ink; c.lineWidth = 4; c.fillStyle = '#fbfdff'; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.stroke(); drawHat(c, i, INKS[me.ink].ink, '#fbfdff', 1);
    if (!open) { c.globalAlpha = 1; c.setTransform(1.8, 0, 0, 1.8, 72, 72); drawLock(c, 0, 0); }
  });
}
const setFullLabel = () => { $('b-entra').textContent = full ? 'Entra nel pubblico' : 'Entra in classe'; };
$('f-crea').onsubmit = (e) => {
  e.preventDefault();
  if (full && !editing) return watch();
  me.name = cleanName($('nome').value);
  if (!me.name) { $('nota').textContent = 'Scrivi un nome.'; $('nome').focus(); return; }
  unlockSound(); $('nome').blur(); store.set('me', JSON.stringify(me)); editing = false; joined = false;
  rejoin();
  tuttoSchermo();
};
// Serve un tocco: chi entra diretto lo fa con il primo dito sui comandi.
function tuttoSchermo() { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); navigator.wakeLock?.request('screen').catch(() => {}); }
$('comandi').addEventListener('pointerup', tuttoSchermo, { once: true });
// ---------- talento e record
for (const [id, L, k] of [['talenti', TALENTI, 'tal'], ['speciali', SPECIALI, 'mossa']]) $(id).append(...L.map((t) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', onclick: () => { me[k] = t.id; paintTal(); } }); b.dataset.t = t.id; b.append(Object.assign(document.createElement('b'), { textContent: t.name }), Object.assign(document.createElement('span'), { textContent: t.note })); return b; }));
const paintTal = () => { for (const [id, v] of [['talenti', me.tal], ['speciali', me.mossa]]) for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.t === v); };
$('b-talento').onclick = () => { $('nome').blur(); paintTal(); show('p-talento'); }; $('ta-ok').onclick = () => { show('p-crea'); paintForm(); };
const armaName = (k) => (k === 'mani' ? 'Mani nude' : k === 'mia' ? 'Arma disegnata' : WEAPONS[k]?.name ?? k);
$('esporta').onclick=()=>{
  const a=document.createElement('a');
  a.download='stecchiti-carriera.json';
  a.href=URL.createObjectURL(new Blob([JSON.stringify({v:1,career,album,sfide},null,2)],{type:'application/json'}));
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
$('b-record').onclick = () => {
  const c = career, a = top(c.armi), v = top(c.vittime), rows = [['Partite', c.partite], ['Vinte', c.partite ? `${c.vinte} (${Math.round((c.vinte * 100) / c.partite)}%)` : 0], ['Avversari stesi', c.ko], ['Danni fatti', c.danni], ['Arma preferita', a ? `${armaName(a[0])}, ${a[1]} danni` : 'Ancora nessuna'], ['Vittima preferita', v ? `${v[0]}, ${v[1]} volte` : 'Ancora nessuna'], ['Voto più alto', c.meglio ? `${Math.floor(c.meglio / 2)}${c.meglio % 2 ? '½' : ''}` : '-'], ['Colpi della Furia', c.furia], ['Tornei vinti', c.tornei], ['Professori battuti', c.prof], ['Cappelli', `${HATS.filter((_, i) => unlocked(i, c)).length} di ${HATS.length}`]];
  sfide=obiettivi(sfide);
  const {xp,lv,titolo}=profilo(c,sfide);
  rows.unshift(['Livello',lv],['XP',xp],['Titolo',titolo],['Partite oggi',Math.min(3,sfide.oggi)+'/3 · +50 XP'],['KO settimanali',Math.min(15,sfide.settimana)+'/15 · +150 XP']);
  for(const [nome,num] of Object.entries(c.vittime).sort((a,b)=>b[1]-a[1]).slice(0,3))rows.push(['Rivalità',nome+' · '+num+' KO']);
  $('record').replaceChildren(...rows.flatMap(([k, x]) => [Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: String(x) })])); show('p-record');
};
$('b-rec-ok').onclick = () => { show('p-imp'); paintSettings(); };
let pari = false;
function preview(t) {
  if (!$('p-crea').hidden && (pari = !pari)) {
    const cv = $('anteprima'), d = Math.min(3, devicePixelRatio || 1);
    if (cv.width !== Math.round(150 * d) || cv.height !== Math.round(190 * d)) { cv.width = Math.round(150 * d); cv.height = Math.round(190 * d); }
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(1.4 * d, 0, 0, 1.4 * d, 75 * d, 180 * d);
    const f = { x: 0, y: 0, vx: 0, vy: 0, facing: 1, onGround: true, runPhase: 0, aimX: 1, aimY: 0, atk: null, stun: 0, broken: 0, slot: 0, cheer: Math.floor(t / 2600) % 2 };
    drawPose(c, pose(f, t / 1000), { color: INKS[me.ink].ink, paper: '#fbfdff', hat: me.hat, art: me.art, veste: me.veste, facing: 1, seed: Math.floor(t / 130) });
  }
  if (!$('comandi').hidden) drawPad();
  requestAnimationFrame(preview);
}
requestAnimationFrame(preview);

// ---------- controller
const cv = $('tasti'), cx = cv.getContext('2d');
let PW = 1, PH = 1, D = 1, flash = 0, geo = null, pieno = null, usata = -1e9, usataL = -1e9; // pieno: con tutti i pulsanti; usata: quando è partita la mossa speciale
const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, fingers = new Map();
let lastSent = '', lastT = 0;
let cfg = cleanCfg(null); try { cfg = cleanCfg(JSON.parse(store.get('comandi'))); } catch { /* valori di partenza */ }
// Colpi e Furia si sentono e si vedono anche sul telefono: gli iPhone non vibrano dal browser.
let ac = null, tint = '255,255,255';
function unlockSound() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { /* niente audio */ } }
addEventListener('pointerdown', unlockSound);
function beep(type, a, b, dur, gain, wait = 0) {
  if (!cfg.suoni || ac?.state !== 'running') return;
  const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
}
function feel(k) {
  if (k === 'carica') return beep('square', 700, 1200, 0.08, 0.06);
  flash = k === 'ko' ? 1.6 : 1; tint = { furia: '255,212,46', parata: '90,220,255', ko: '20,20,30' }[k] || '255,255,255';
  if (k === 'colpo') beep('sine', 190, 60, 0.12, 0.5);
  if (k === 'ko') { beep('sawtooth', 420, 60, 0.5, 0.25); flash = 2; }
  if (k === 'parata') beep('triangle', 1200, 1900, 0.16, 0.25);
  if (k === 'furia') [330, 440, 660].forEach((n, i) => beep('sawtooth', n, n * 1.02, 0.14, 0.16, i * 0.08));
}
// Tacche del segnale: ritardo tra telefono e schermo, andata e ritorno.
let rtt = null;
function paintSignal(ms) {
  rtt = ms; const n = ms < 70 ? 3 : ms < 170 ? 2 : 1, el = $('t-segnale'), word = ['', 'lento', 'discreto', 'ottimo'][n];
  el.dataset.n = n; el.setAttribute('aria-label', `Collegamento ${word}, ${ms} millisecondi`); $('i-rtt').textContent = `Collegamento ${word}: ${ms} ms.${n === 1 ? ' Avvicinati al Wi-Fi.' : ''}`;
}
const buzz = (ms) => { if (cfg.vibe) try { navigator.vibrate?.(ms); } catch { /* non disponibile */ } };

// Margini del telefono (tacca, barra in basso).
function insets() { const s = getComputedStyle($('bordi')), n = (k) => parseFloat(s[k]) || 0; return { t: n('paddingTop'), r: n('paddingRight'), b: n('paddingBottom'), l: n('paddingLeft') }; }
function resizePad() {
  const r = $('comandi').getBoundingClientRect(); if (!r.width) return;
  D = Math.min(2, devicePixelRatio || 1); PW = r.width; PH = r.height; cv.width = PW * D; cv.height = PH * D;
  ultimoPad = ''; pieno = layout(PW, PH, insets(), cfg); tasti(); $('emo').style.translate = `${geo.emo.x}px ${geo.emo.y}px`; $('comandi').classList.toggle('girato', cfg.swap);
}
// Il pulsante Mossa c'è solo quando serve.
function tasti() { if (pieno) geo = { ...pieno, btns: pieno.btns.filter((b) => b.b !== BTN.MOVE || (st?.mossa && !st.mosse)) }; }
addEventListener('resize', () => { reset(); sendInput(); resizePad(); if (st) paintState(); if (setOpen) paintSettings(); paintTela(); paintArma(); });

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
for (const ev of ['contextmenu', 'gesturestart', 'dblclick']) $('comandi').addEventListener(ev, (e) => e.preventDefault());
function reset() { zero=null;tilt=0;stick.id = null; stick.x = stick.y = 0; fingers.clear(); lastSent = ''; }
addEventListener('blur', () => { reset(); sendInput(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { reset(); sendInput(); } else if (joined) navigator.wakeLock?.request('screen').catch(() => {}); });

const held = () => { let b = 0; for (const v of fingers.values()) b |= v || 0; return b; };
let later = 0, lastB = 0; const invio = new Invio();
// I pulsanti partono subito; la levetta al massimo 60 volte al secondo.
addEventListener('orientationchange',()=>{zero=null;tilt=0;sendInput();});
function orienta(e){
  if(!gyro||setOpen||document.hidden||e.beta===null)return;
  const ang=screen.orientation?.angle??window.orientation??0;
  const value=ang===0||ang===180?e.gamma:e.beta;
  if(!Number.isFinite(value))return;
  zero??=value;
  const d=(value-zero)*(ang===270||ang===-90?-1:1);
  tilt=Math.abs(d)<4?0:Math.max(-1,Math.min(1,d/25));
  sendInput();
}
$('inclina').onclick=async()=>{
  try{
    if(!gyro){
      if(!window.DeviceOrientationEvent||DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();
      addEventListener('deviceorientation',orienta);
    }else removeEventListener('deviceorientation',orienta);
    gyro=!gyro;zero=null;tilt=0;sendInput();
    $('inclina').textContent=gyro?'Usa la levetta':'Inclina per muoverti';
  }catch{$('inclina').textContent='Sensore non disponibile';}
};
addEventListener('blur',()=>{zero=null;tilt=0;sendInput();});
function sendInput() {
  if (!linked || !joined) return;
  const b = held(), x = Math.round((stick.id===null?tilt:stick.x) * 100) / 100, y = Math.round(stick.y * 100) / 100, s = `${x},${y},${b}`, now = performance.now();
  if (s === lastSent) return;
  if (b === lastB && now - lastT < 16) { later ||= setTimeout(() => { later = 0; sendInput(); }, 16); return; }
  lastSent = s; lastT = now; lastB = b; net.svelto(invio.stato(x, y, b));
}

let ultimoPad = '';
function drawPad() {
  if (!geo) return;
  // Si ridisegna solo se è cambiato qualcosa: la batteria ringrazia.
  const caldo = st?.furia >= 100 && !st.arma && !st.mosse, car = ricarica(), k = `${PW},${PH},${geo.btns.length},${me.ink},${held()},${stick.id === null ? '' : [stick.ox, stick.oy, stick.x, stick.y].map((v) => v.toFixed(2)).join()},${!!st?.arma},${st?.eroe?.n},${st?.lp ? 1 : Math.floor(ricaricaL() * 40)},${st?.mosse?.join() ?? ''},${st?.pronte},${st?.mossa},${car < 1 ? Math.floor(car * 40) : 1},${caldo ? Math.floor(performance.now() / 60) : ''}`;
  if (k === ultimoPad && flash <= 0) return; ultimoPad = flash > 0 ? '' : k;
  cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, PW, PH);
  if (flash > 0) { cx.fillStyle = `rgba(${tint},${Math.min(0.6, flash * 0.38)})`; cx.fillRect(0, 0, PW, PH); flash = Math.max(0, flash - 0.08); }
  drawControls(cx, geo, INKS[me.ink].ink, held(), stick, !!st?.arma, st?.furia >= 100 && !st.arma && !st.mosse, st?.mosse, st?.pronte, ricarica(), st?.eroe, ricaricaL());
}
// I due pulsanti principali sono pieni, gli altri due solo contorno; premuti si ingrandiscono.
// Quanto manca alla mossa speciale: 1 se è pronta.
const ricarica = () => (!st || st.mp ? 1 : Math.min(0.97, (performance.now() - usata) / 1000 / (st.eroe?.m[1] || SPECIALI.find((q) => q.id === st.mossa)?.cd || 5)));
const ricaricaL = () => (!st?.eroe || st.lp ? 1 : Math.min(0.97, (performance.now() - usataL) / 1000 / st.eroe.l[1]));
function drawControls(c, g, col, b, s, armed, fury = false, mosse = null, pronte = 15, carica = 1, eroe = null, caricaL = 1) {
  c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round';
  const on = s.id !== null, sx = on ? s.ox : g.stick.x, sy = on ? s.oy : g.stick.y, S = g.throwR;
  c.globalAlpha = on ? 0.9 : 0.55; c.beginPath(); c.arc(sx, sy, S, 0, 7); c.stroke(); c.globalAlpha = 1;
  c.beginPath(); c.arc(sx + s.x * S, sy + s.y * S, Math.max(24, Math.min(36, S * 0.55)), 0, 7); c.fill();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const k of g.btns) {
    if (k.b === BTN.MOVE) { drawMossa(c, k, col, b & k.b, carica, eroe?.m[0]); continue; }
    if (eroe && k.b === BTN.THROW) { drawMossa(c, k, col, b & k.b, caricaL, eroe.l[0]); continue; }
    const dn = b & k.b, R = k.r * (dn ? 1.12 : 1), solid = !!k.main !== !!dn, mi = [BTN.ATK, BTN.JUMP, BTN.BLOCK, BTN.THROW].indexOf(k.b), off = mosse ? !(pronte & (1 << mi)) : k.b === BTN.THROW && !armed && !dn;
    c.globalAlpha = off ? 0.5 : 1; c.fillStyle = c.strokeStyle = '#fff';
    const hot = fury && k.b === BTN.ATK && !dn;
    if (hot) { const r = R + 9 + Math.sin(performance.now() / 90) * 4; c.fillStyle = '#ffd42e'; c.beginPath(); for (let i = 0; i < 32; i++) { const a = (i * Math.PI) / 16, q = i % 2 ? r - 5 : r + 7; c[i ? 'lineTo' : 'moveTo'](k.x + Math.cos(a) * q, k.y + Math.sin(a) * q); } c.closePath(); c.fill(); }
    c.beginPath(); c.arc(k.x, k.y, R, 0, 7); if (solid) c.fill(); c.stroke();
    if (dn) { c.globalAlpha = 0.5; c.beginPath(); c.arc(k.x, k.y, R + 7, 0, 7); c.stroke(); c.globalAlpha = 1; }
    c.fillStyle = c.strokeStyle = solid ? col : '#fff';
    if (!mosse) icon(c, k.b, k.x, k.y - R * 0.2, R * 0.42);
    c.font = `${Math.max(13, R * 0.36)}px "Patrick Hand", sans-serif`; const txt = tr(mosse ? mosse[mi] : hot ? 'Furia!' : k.name); if (mosse) c.font = `400 ${Math.min(24, (R * 2.9) / txt.length)}px "Londrina Solid", sans-serif`; c.fillText(txt, k.x, k.y + (mosse ? 0 : R * 0.52), R * 1.8);
  }
  c.globalAlpha = 1;
}
function drawMossa(c, k, col, dn, carica, nome) {
  const R = k.r * (dn ? 1.12 : 1), on = carica >= 1; c.globalAlpha = on ? 1 : 0.55; c.fillStyle = c.strokeStyle = '#fff'; c.beginPath(); c.arc(k.x, k.y, R, 0, 7); if (dn) c.fill(); c.stroke();
  if (!on) { c.fillStyle = '#fff'; c.globalAlpha = 0.45; c.beginPath(); c.moveTo(k.x, k.y); c.arc(k.x, k.y, R - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * carica); c.closePath(); c.fill(); c.globalAlpha = 0.55; }
  c.fillStyle = dn ? col : '#fff'; const t = tr(nome || SPECIALI.find((q) => q.id === (st?.mossa || me.mossa))?.name || 'Mossa'); c.font = `400 ${Math.min(k.small ? 18 : 22, (R * 3.3) / t.length)}px "Londrina Solid", sans-serif`; c.fillText(t, k.x, k.y, R * 1.8); c.globalAlpha = 1;
}
function icon(c, b, x, y, r) {
  c.beginPath();
  if (b === BTN.JUMP) { c.moveTo(x - r, y + r * 0.35); c.lineTo(x, y - r * 0.65); c.lineTo(x + r, y + r * 0.35); }
  if (b === BTN.ATK) { for (let i = 0; i <= 16; i++) { const a = (i * Math.PI) / 8, q = i % 2 ? r * 0.5 : r * 1.05; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } }
  if (b === BTN.BLOCK) { c.moveTo(x - r * 0.75, y - r * 0.8); c.lineTo(x + r * 0.75, y - r * 0.8); c.lineTo(x + r * 0.7, y + r * 0.15); c.lineTo(x, y + r * 0.9); c.lineTo(x - r * 0.7, y + r * 0.15); c.closePath(); }
  if (b === BTN.THROW) { c.arc(x - r * 0.1, y + r * 0.35, r * 0.95, Math.PI * 1.05, Math.PI * 1.8); c.moveTo(x + r * 0.95, y - r * 0.65); c.lineTo(x + r * 0.75, y - r * 0.1); c.lineTo(x + r * 0.2, y - r * 0.35); }
  c.stroke();
}

// ---------- provocazioni
let emoT = 0;
function emoMenu(on) { $('emo-menu').hidden = !on; $('b-emo').setAttribute('aria-expanded', on); clearTimeout(emoT); if (on) emoT = setTimeout(() => emoMenu(false), 3500); }
$('emo-menu').append(...EMOTES.map((e) => Object.assign(document.createElement('button'), { type: 'button', textContent: e.name, onclick: () => { net.send({ t: 'emo', v: e.id }); buzz(12); emoMenu(false); } })));
$('b-emo').onclick = () => emoMenu($('emo-menu').hidden);

let centerKey = '', nomeKey = '', mpPrima = true, lpPrima = true, mossaPrima = null;
const learned = store.get('imparato') === '1';
function paintState() {
  const col = INKS[me.ink].ink; $('comandi').style.setProperty('--c', col);
  if (nomeKey !== me.name + me.ink) { nomeKey = me.name + me.ink; $('t-nome').replaceChildren(segnoSVG(me.ink), me.name); }
  if (!st.mp && mpPrima) usata = performance.now(); mpPrima = st.mp; if (!st.lp && lpPrima) usataL = performance.now(); lpPrima = st.lp; if (!!st.mossa !== !!mossaPrima) { mossaPrima = st.mossa; tasti(); }
  $('t-vita').style.transform = `scaleX(${st.hp / 100})`;
  $('t-vit').textContent = st.vit;
  $('t-arma').textContent = st.eroe ? `${tr(st.eroe.n)}${st.eroe.t ? ` ${st.eroe.t}″` : ''}` : st.arma ? `${st.armaN} ×${st.colpi}` : 'Mani nude';
  $('t-furia').style.transform = `scaleX(${st.furia / 100})`; $('b-furia').classList.toggle('piena', st.furia >= 100);
  $('b-pausa').hidden = !['count', 'fight', 'end', 'replay'].includes(st.fase) || st.pausa !== null;
  $('comandi').classList.toggle('finita', st.fase === 'final');
  const canEmo = !st.mosse && st.pausa === null && st.vivo && ['lobby', 'fight', 'end', 'final'].includes(st.fase); $('emo').hidden = !canEmo; if (!canEmo) emoMenu(false);
  if (st.fase !== 'final' && st.fase !== 'lobby') { fresh = []; nuove = []; } if (st.fase !== 'final') resetVideo();
  // Le mosse da provare in classe, finché non le ha fatte tutte una volta.
  const done = st.prova >= LESSONS.length; if (done) store.set('imparato', '1');
  const teach = st.fase === 'lobby' && !st.pronto && (!learned || done), tip = teach ? (done ? 'Le sai tutte!' : `Prova ${st.prova + 1} di ${LESSONS.length}: ${LESSONS[st.prova].text}`)
    : st.fase === 'fight' && st.mosse ? 'Il professore sei tu! Levetta per muoverti, quattro pulsanti per le mosse' : st.vivo && st.male ? `Maledizione: sei fortissimo ma perdi vita, ancora ${st.male} secondi` : st.vivo && st.eroe?.f ? `Sei ${tr(st.eroe.n)}! ${st.eroe.v ? 'Tieni premuto Salta per volare' : 'Prova i pulsanti nuovi'}` : st.vivo && st.furia >= 100 ? (st.arma ? `Furia: hai ${st.furiaT} secondi! Lancia l’arma e colpisci` : `Furia: hai ${st.furiaT} secondi, colpisci!`) : st.zaino ? 'Hai lo zaino: corri dalla tua parte!' : st.malato ? 'Sei contagiato! Stendi i sani a mani nude' : '';
  const say = st.fase==='fight' && st.vivo && st.zaino===2
    ? 'Hai la gemma: corri alla tua base! Con Lancia la lasci a terra'
    : st.guida || tip;
  $('prova').hidden = !say || st.pausa !== null; $('prova').textContent = say;
  const key = JSON.stringify([st.pausa, st.squadra, st.voto?.t, st.fase, st.pronto, !!st.eroe, st.vivo, st.n, st.esito, st.torna, st.spettro, st.aiuto, st.risultato, st.video, filmando, erroreVideo, JSON.stringify(st.camp), st.campF, st.gioco, nuove.length, freshV.length, st.servono, st.serie, st.ancora, fresh.length, JSON.stringify(st.urna), innerHeight > innerWidth]); // vuoto e assente sono cose diverse
  if (key === centerKey) return; centerKey = key;
  const box = $('centro'), els = [];
  const btn = (t, f, cl = '') => { const b = Object.assign(document.createElement('button'), { textContent: t, className: cl, onclick: f }); els.push(b); };
  const p = (t) => els.push(Object.assign(document.createElement('p'), { textContent: t }));
  const team = () => { if (st.squadra !== null) btn(`Squadra: ${TEAMS[st.squadra].name}`, () => net.send({ t: 'squadra' }), 'piano'); };
  if (st.pausa !== null) { p(st.pausa ? `Pausa chiesta da ${st.pausa}` : 'Pausa'); btn('Riprendi', () => net.send({ t: 'pausa', v: false })); btn('Torna in classe', () => net.send({ t: 'classe' }), 'piano'); }
  else if (st.fase === 'lobby') {
    if (innerHeight > innerWidth) p('Gira il telefono: in orizzontale si gioca più comodi');
    if (st.pronto) { if (st.camp) p('Campionato: ' + st.camp); p(st.n < st.servono ? 'Pronto! Serve almeno un altro giocatore' : 'Pronto! Aspetto gli altri'); btn('Aspetta, non ancora', () => net.send({ t: 'pronto', v: false }), 'piano'); }
    else { btn('Sono pronto', () => net.send({ t: 'pronto', v: true })); btn('Cambia omino', () => { editing = true; $('nome').value = me.name; $('b-entra').textContent = 'Salva'; mine = me.art; mineArma = me.arma; mineMossa = me.mossa; mineTal = me.tal; show('p-crea'); paintForm(); }, 'piano'); if (st.eroe) btn('Torna omino', () => net.send({ t: 'prova', v: '' }), 'piano'); else btn('Prova un supereroe', apriEroi, 'piano'); team(); if (st.camp != null) btn(st.camp ? 'Cambia squadra · ' + st.camp : 'Scegli la squadra', () => net.send({ t: 'camp' }), 'piano'); if (st.gioco === 'prof') btn('Crea un professore', apriProf, 'piano'); }
  } else if (st.fase === 'final') { p(`${st.esito}${st.voto ? ` Il tuo voto: ${st.voto.v}, «${st.voto.t}»` : ''}`); if (fresh.length) p(`${fresh.length > 1 ? 'Nuovi cappelli' : 'Nuovo cappello'}: ${fresh.map((i) => HATS[i].name).join(', ')}. ${fresh.length > 1 ? 'Li' : 'Lo'} trovi in «Cambia omino»`); else if (st.serie) p(st.serie); if (nuove.length) p(`${nuove.length > 1 ? 'Nuove figurine' : 'Nuova figurina'}: ${nuove.map((k) => FIGURINE.find((q) => q.id === k).name).join(', ')}`); if (st.campF) p(`Campionato: ${st.campF}`); if (freshV.length) p(`Nuovo da indossare: ${freshV.map((i) => VESTI[i].name).join(', ')}`); btn(st.ancora || 'Rivincita', () => net.send({ t: 'ancora' })); if (st.aiuto) btn('Riprovate con un aiuto', () => net.send({ t: 'ancora', aiuto: 1 })); if (st.risultato) btn('Manda il risultato', () => share(st.risultato), 'piano'); if (st.video) { if (erroreVideo) p('Il video non è riuscito'); btn(filmando || (erroreVideo ? 'Riprova' : 'Video del KO'), chiediVideo, 'piano'); } btn('Foto ricordo', () => net.send({ t: 'foto' }), 'piano'); btn('Torna in classe', () => net.send({ t: 'classe' }), 'piano'); }
  else if (st.fase === 'replay') { p('Guarda il replay'); btn('Salta il replay', () => net.send({ t: 'salta' }), 'piano'); }
  else if (!st.vivo && st.torna) p('Stecchito! Torni tra un attimo');
  else if (!st.vivo && st.urna) { p(st.urna.m === null ? st.spettro ? 'Sei un fantasma: vola, e con Colpisci fai BUU. Intanto vota' : 'Stecchito! Intanto vota: cosa cade?' : 'Votato!'); const d = Object.assign(document.createElement('div'), { className: 'urna' }); d.append(...ballotButtons(st.urna)); els.push(d); }
  else if (!st.vivo) p(st.spettro ? 'Sei un fantasma: vola con la levetta, e con Colpisci fai BUU!' : st.fase === 'fight' && st.gioco === 'palla' ? 'Sei fuori! Una presa al volo dei tuoi ti fa rientrare' : st.fase === 'fight' ? 'Stecchito! Tra poco voti cosa far cadere' : 'Stecchito! Aspetta il prossimo round');
  else if (st.fase === 'count') p('Guarda lo schermo grande');
  box.replaceChildren(...els);
}

// ---------- video del KO: arriva a pezzi dallo schermo grande
let filmando = '', erroreVideo = false, rimonta, attesaVideo, richiesta = 0;
function resetVideo() {
  clearTimeout(attesaVideo); filmando = ''; erroreVideo = false; rimonta = null;
}
function chiediVideo() {
  if (filmando) return;
  resetVideo(); rimonta = new Rimonta(); filmando = 'Preparo il video…';
  const r = ++richiesta;
  attesaVideo = setTimeout(() => film({ r, no: 1 }), 30000);
  net.send({ t: 'video', r }); paintState();
}
function film(m) {
  if (!filmando || m.attesa || st?.fase !== 'final' || (m.r != null && m.r !== richiesta)) return;
  if (m.no) { resetVideo(); erroreVideo = true; paintState(); return; }
  const b = rimonta.add(m);
  if (b) { resetVideo(); showVideo($('foto'), b, nomeVideo(b.type)); paintState(); }
  else if (m.i % 8 === 0) { filmando = 'Video: ' + Math.round((m.i * 100) / m.n) + '%'; paintState(); }
}

// ---------- disegno sulla testa
const tela = $('tela'); let art = null, color = 0, stroke = null, tid = null;
const points = () => art.s.reduce((n, t) => n + (t.length - 1) / 2, 0);
$('colori').append(...ART.colors.map((k, i) => { const b = Object.assign(document.createElement('button'), { type: 'button' }); b.setAttribute('aria-label', ['Il tuo inchiostro', 'Nero', 'Bianco', 'Rosso', 'Giallo', 'Verde', 'Rosa', 'Azzurro'][i]); b.innerHTML = '<span class="macchia"></span>'; b.onclick = () => { color = i; paintTela(); }; return b; }));
let faccia = null; // per chi si disegna: { get, set, ink, hat, back }
const MIA = { get: () => me.art, set: (a) => { me.art = a; }, ink: () => me.ink, hat: () => me.hat, back() { show('p-crea'); paintForm(); } };
$('b-disegna').onclick = () => apriFaccia(MIA);
function apriFaccia(q) { faccia = q; $('nome').blur(); const old = q.get(); art = old ? { eyes: old.eyes, s: old.s.map((t) => [...t]) } : { eyes: true, s: [] }; $('d-occhi').checked = art.eyes; $('d-nota').textContent = ''; show('p-disegna'); paintTela(); }
function paintTela() {
  if ($('p-disegna').hidden || !art) return;
  const w = tela.clientWidth, d = Math.min(3, devicePixelRatio || 1), ink = INKS[faccia.ink()].ink, c = tela.getContext('2d'); if (!w) return;
  tela.width = tela.height = w * d; c.setTransform((w * d) / ART.size, 0, 0, (w * d) / ART.size, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, ART.size, ART.size);
  c.save(); c.translate(ART.cx, ART.cy); const k = ART.r / 14.2; c.scale(k, k); c.lineWidth = 5; c.strokeStyle = ink; c.fillStyle = '#fbfdff'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 14); c.lineTo(0, 40); c.stroke(); c.beginPath(); c.arc(0, 0, 14.2, 0, 7); c.fill(); c.stroke();
  if (art.eyes) { c.fillStyle = ink; c.beginPath(); c.arc(0.4, -1.5, 2.1, 0, 7); c.arc(8, -1.5, 2.1, 0, 7); c.fill(); }
  drawHat(c, faccia.hat(), ink, '#fbfdff', 1); drawArt(c, art, ink, 1); c.restore();
  [...$('colori').children].forEach((b, i) => { b.setAttribute('aria-pressed', i === color); b.style.setProperty('--c', ART.colors[i] || ink); });
  $('d-indietro').disabled = $('d-via').disabled = !art.s.length;
}
const telaAt = (e) => { const r = tela.getBoundingClientRect(), f = (v) => Math.max(0, Math.min(ART.size, Math.round(v))); return [f(((e.clientX - r.left) / r.width) * ART.size), f(((e.clientY - r.top) / r.height) * ART.size)]; };
tela.addEventListener('pointerdown', (e) => {
  if (tid !== null) return; e.preventDefault();
  if (points() >= ART.maxPoints || art.s.length >= ART.maxStrokes) { $('d-nota').textContent = 'Foglio pieno: annulla qualche tratto.'; return; }
  tid = e.pointerId; try { tela.setPointerCapture(tid); } catch { /* */ } stroke = [color, ...telaAt(e)]; art.s.push(stroke); paintTela();
});
tela.addEventListener('pointermove', (e) => {
  if (e.pointerId !== tid) return; const [x, y] = telaAt(e), n = stroke.length;
  if (Math.hypot(x - stroke[n - 2], y - stroke[n - 1]) < 4 || points() >= ART.maxPoints) return;
  stroke.push(x, y); paintTela();
});
for (const ev of ['pointerup', 'pointercancel']) tela.addEventListener(ev, (e) => { if (e.pointerId === tid) { tid = null; if (points() >= ART.maxPoints) $('d-nota').textContent = 'Foglio pieno: annulla qualche tratto.'; } });
for (const ev of ['touchstart', 'touchmove']) tela.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
$('d-indietro').onclick = () => { art.s.pop(); $('d-nota').textContent = ''; paintTela(); };
$('d-via').onclick = () => { art.s = []; $('d-nota').textContent = ''; paintTela(); };
$('d-occhi').onchange = (e) => { art.eyes = e.target.checked; paintTela(); };
$('d-fatto').onclick = () => { faccia.set(cleanArt(art)); faccia.back(); };

// ---------- l'arma disegnata
const tela2 = $('tela2'); let arma = null, col2 = 0, tr2 = null, tid2 = null;
const punti2 = () => arma.s.reduce((n, t) => n + (t.length - 1) / 2, 0);
$('colori2').append(...ART.colors.map((k, i) => { const b = Object.assign(document.createElement('button'), { type: 'button' }); b.setAttribute('aria-label', ['Il tuo inchiostro', 'Nero', 'Bianco', 'Rosso', 'Giallo', 'Verde', 'Rosa', 'Azzurro'][i]); b.innerHTML = '<span class="macchia"></span>'; b.onclick = () => { col2 = i; paintArma(); }; return b; }));
$('b-arma').onclick = () => { $('nome').blur(); arma = { s: me.arma ? me.arma.s.map((t) => [...t]) : [] }; $('a-nota').textContent = ''; show('p-arma'); paintArma(); };
function paintArma() {
  if ($('p-arma').hidden || !arma) return; const w = tela2.clientWidth, d = Math.min(3, devicePixelRatio || 1), ink = INKS[me.ink].ink, c = tela2.getContext('2d'); if (!w) return;
  tela2.width = w * d; tela2.height = (w * d) / 2; const k = tela2.width / FOGLIO.w; c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, FOGLIO.w, FOGLIO.h);
  c.strokeStyle = '#cfe0f5'; c.lineWidth = 0.7; c.beginPath(); for (let x = 20; x < FOGLIO.w; x += 20) { c.moveTo(x, 0); c.lineTo(x, FOGLIO.h); } for (let y = 20; y < FOGLIO.h; y += 20) { c.moveTo(0, y); c.lineTo(FOGLIO.w, y); } c.stroke();
  c.save(); c.translate(FOGLIO.x, FOGLIO.y); c.scale(1 / FOGLIO.scala, 1 / FOGLIO.scala); drawMia(c, arma, ink); c.restore();
  c.strokeStyle = ink; c.lineWidth = 2; c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(FOGLIO.x, FOGLIO.y, 9, 0, 7); c.fill(); c.stroke();
  [...$('colori2').children].forEach((b, i) => { b.setAttribute('aria-pressed', i === col2); b.style.setProperty('--c', ART.colors[i] || ink); });
  const ok = cleanArma(arma), m = ok && colpo(ok).melee, bar = (id, v) => { $(id).style.width = `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`; }; bar('a-danno', m ? (m.dmg - 8) / 30 : 0); bar('a-vel', m ? 1.15 - (m.start + m.rec - 0.2) * 2.8 : 0); bar('a-port', m ? (m.reach - 30) / 74 : 0);
  $('a-indietro').disabled = $('a-via').disabled = !arma.s.length;
}
const tela2At = (e) => { const r = tela2.getBoundingClientRect(); return [Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * FOGLIO.w), Math.round(Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * FOGLIO.h)]; };
tela2.addEventListener('pointerdown', (e) => {
  if (tid2 !== null) return; e.preventDefault(); if (punti2() >= FOGLIO.maxPoints || arma.s.length >= FOGLIO.maxStrokes) { $('a-nota').textContent = 'Foglio pieno: annulla qualche tratto.'; return; }
  tid2 = e.pointerId; try { tela2.setPointerCapture(tid2); } catch { /* */ } tr2 = [col2, ...tela2At(e)]; arma.s.push(tr2); $('a-nota').textContent = ''; paintArma();
});
tela2.addEventListener('pointermove', (e) => { if (e.pointerId !== tid2) return; const [x, y] = tela2At(e), n = tr2.length; if (Math.hypot(x - tr2[n - 2], y - tr2[n - 1]) < 6 || punti2() >= FOGLIO.maxPoints) return; tr2.push(x, y); paintArma(); });
for (const ev of ['pointerup', 'pointercancel']) tela2.addEventListener(ev, (e) => { if (e.pointerId === tid2) tid2 = null; });
for (const ev of ['touchstart', 'touchmove']) tela2.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
$('a-indietro').onclick = () => { arma.s.pop(); paintArma(); }; $('a-via').onclick = () => { arma.s = []; paintArma(); };
$('a-fatto').onclick = () => { const a = cleanArma(arma); if (!a && arma.s.length) { $('a-nota').textContent = 'Troppo piccola: falla più lunga.'; return; } me.arma = a; show('p-crea'); paintForm(); };

// Risultato della sfida del giorno: menu di condivisione, altrimenti negli appunti.
async function share(t) { try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); veil('Copiato!'); setTimeout(() => veil(''), 900); } } catch { /* annullato */ } }
$('t-nome').onclick = () => net?.send({ t: 'dove' });

// ---------- il mio urlo: resta su questo telefono e va solo allo schermo della partita
let voice = store.get('urlo') || '', sentVoice = false;
function resetVoice() {
  if (sentVoice) net?.send({ t: 'voce', n: 0 });
  $('u-invia').checked = false; sentVoice = false;
}
$('u-invia').onchange = () => { if ($('u-invia').checked) sendVoice(); else resetVoice(); };
function sendVoice() { if (sentVoice || !linked || !joined || !voice || !$('u-invia').checked || st?.fase === 'final') return; sentVoice = true; const p = pezzi(voice); p.forEach((d, i) => net.send({ t: 'voce', i, n: p.length, d })); }
const canRec = () => !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
function paintVoice(t) { $('u-invia').disabled = !voice || st?.fase === 'final'; $('u-play').hidden = $('u-via').hidden = !voice; $('u-rec').textContent = voice ? 'Registra di nuovo e condividi' : 'Registra e condividi'; $('u-rec').disabled = !canRec() || st?.fase === 'final'; $('u-nota').textContent = t || (canRec() ? 'Si sente quando stendi qualcuno.' : 'Il microfono funziona solo sul sito online.'); }
const playVoice = () => { const f = decodeVoce(voice); if (f && ac) suona(ac, ac.destination, f); };
$('u-rec').onclick = async () => {
  unlockSound(); $('u-rec').disabled = true;
  try { const v = await registra(ac, () => paintRec()); if (!v) return paintVoice('Non ho sentito niente: riprova più forte.'); voice = v; store.set('urlo', v); sentVoice = false; $('u-invia').checked = st?.fase !== 'final'; if (joined) sendVoice(); paintVoice('Fatto! Ecco come viene.'); playVoice(); } catch { paintVoice('Non posso usare il microfono: controlla i permessi.'); }
};
const paintRec = () => { $('u-nota').textContent = 'Urla adesso!'; $('u-rec').textContent = 'Registro…'; $('u-rec').disabled = true; };
$('u-play').onclick = () => { unlockSound(); playVoice(); };
$('u-via').onclick = () => { voice = ''; store.set('urlo', ''); resetVoice(); paintVoice(); };

// ---------- icona sulla schermata Home
let install = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install = e; });
$('i-icona').hidden = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
$('i-icona').onclick = () => { if (install) { install.prompt(); install = null; return; } $('i-come').textContent = /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'In Safari tocca Condividi, poi «Aggiungi alla schermata Home». Si apre a tutto schermo.' : 'Dal menu del browser scegli «Aggiungi a schermata Home» o «Installa app».'; };
cambioLingua($('i-lang'), () => { if (st) paintState(); });

// ---------- crea un professore: faccia, nome, colore e quattro mosse
let prof = { n: '', i: 1, m: [], a: null }; try { const s = JSON.parse(store.get('prof')); if (s) prof = { n: cleanName(s.n), i: INKS[s.i] ? s.i : 1, m: Array.isArray(s.m) ? s.m.filter((k) => MOSSE_PROF.includes(k)).slice(0, 4) : [], a: cleanArt(s.a) }; } catch { /* mai creato */ }
$('pr-inks').append(...INKS.map((k, i) => { const b = Object.assign(document.createElement('button'), { type: 'button', onclick: () => { prof.i = i; paintProf(); } }); b.setAttribute('aria-label', k.name); b.style.setProperty('--c', k.ink); b.innerHTML = '<span class="macchia"></span>'; return b; }));
$('pr-mosse').append(...MOSSE_PROF.map((k) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: MOSSE_NOMI[k], onclick: () => { if (prof.m.includes(k)) prof.m = prof.m.filter((q) => q !== k); else if (prof.m.length < 4) prof.m.push(k); else { $('pr-nota').textContent = 'Quattro bastano: prima togline una.'; return; } paintProf(); } }); b.dataset.k = k; return b; }));
function apriProf() { reset(); sendInput(); setOpen = true; $('pr-nome').value = prof.n; show('p-prof'); paintProf(); }
function paintProf() {
  $('pr-nota').textContent = ''; $('pr-conta').textContent = `${prof.m.length} di 4`; for (const b of $('pr-mosse').children) b.setAttribute('aria-pressed', prof.m.includes(b.dataset.k)); [...$('pr-inks').children].forEach((b, i) => b.setAttribute('aria-pressed', i === prof.i));
  const c = $('pr-cv').getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 300, 300); c.setTransform(3.4, 0, 0, 3.4, 150, 420); drawPose(c, pose({ ...FERMO, weapon: prof.m.includes('righello') ? 'righello' : null }, 1), { color: INKS[prof.i].ink, paper: '#fbfdff', hat: 0, art: prof.a, facing: 1, weapon: prof.m.includes('righello') ? 'righello' : null });
}
$('pr-nome').oninput = () => { prof.n = cleanName($('pr-nome').value); };
$('pr-faccia').onclick = () => { $('pr-nome').blur(); apriFaccia({ get: () => prof.a, set: (a) => { prof.a = a; }, ink: () => prof.i, hat: () => 0, back() { show('p-prof'); paintProf(); } }); };
$('pr-no').onclick = () => { store.set('prof', JSON.stringify(prof)); closeSettings(); };
$('f-prof').onsubmit = (e) => {
  e.preventDefault(); prof.n = cleanName($('pr-nome').value); if (!prof.n) { $('pr-nota').textContent = 'Scrivi un nome.'; $('pr-nome').focus(); return; } if (prof.m.length < 4) { $('pr-nota').textContent = 'Scegli quattro mosse.'; return; }
  $('pr-nome').blur(); store.set('prof', JSON.stringify(prof)); if (st?.fase !== 'lobby') { $('pr-nota').textContent = 'Salvato. Mandalo quando siete in classe.'; return; } net.send({ t: 'prof', d: cleanProf(prof) }); closeSettings();
};
$('b-prof').onclick = apriProf;

// ---------- supereroi: provarli in classe e inventarne uno
let mio = { n: '', i: 7, w: '', q: [], a: null }, sentEroe = false; try { const s = JSON.parse(store.get('eroe')); if (s) mio = { n: cleanName(s.n), i: INKS[s.i] ? s.i : 7, w: ARMI_TUE.includes(s.w) ? s.w : '', q: Array.isArray(s.q) ? s.q.filter((k) => Object.hasOwn(ABILITA, k)).slice(0, 2) : [], a: cleanArt(s.a) }; } catch { /* mai creato */ }
const mioD = () => cleanEroe({ ...mio, m: mio.q[0], l: mio.q[1] });
function sendEroe() { if (sentEroe || !linked) return; sentEroe = true; const d = mioD(); if (d) net.send({ t: 'eroe', d }); }
const ritratto = (cv, id, k = 1.05, y = 132) => { const c = cv.getContext('2d'), a = EROI[id].arma; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); const z = (k * cv.width) / 130; c.setTransform(z, 0, 0, z, cv.width * 0.42, (y * cv.width) / 130); drawPose(c, pose({ ...FERMO, weapon: a || null }, 1), { color: EROI[id].ink, paper: '#fbfdff', hat: 0, facing: 1, seed: 3, weapon: a || null, eroe: id }); };
function apriEroi() {
  reset(); sendInput(); setOpen = true; show('p-eroi'); const d = mioD(), box = (id, v, nome, nota) => { const b = Object.assign(document.createElement('button'), { type: 'button', onclick: () => { net.send({ t: 'prova', v }); closeSettings(); } }), cv = Object.assign(document.createElement('canvas'), { width: 220, height: 250 }), t = Object.assign(document.createElement('b'), { textContent: nome }); if (v === 'mio') t.dataset.nt = ''; b.append(cv, t, Object.assign(document.createElement('span'), { textContent: nota })); ritratto(cv, id); return b; };
  const nuovo = Object.assign(document.createElement('button'), { type: 'button', className: 'nuovo', onclick: apriMio }); nuovo.append(Object.assign(document.createElement('b'), { textContent: d ? 'Cambia il tuo' : 'Crea il tuo' }), Object.assign(document.createElement('span'), { textContent: 'Testa disegnata, arma e due abilità: poi esce dalle gemme' }));
  $('er-lista').replaceChildren(...(d ? [box(setEroe(99, d), 'mio', d.n, 'Inventato da te')] : []), nuovo, ...EROI_IDS.map((id) => box(id, id, EROI[id].name, EROI[id].note)));
}
$('er-ok').onclick = () => closeSettings();
$('mi-inks').append(...INKS.map((k, i) => { const b = Object.assign(document.createElement('button'), { type: 'button', onclick: () => { mio.i = i; paintMio(); } }); b.setAttribute('aria-label', k.name); b.style.setProperty('--c', k.ink); b.innerHTML = '<span class="macchia"></span>'; return b; }));
const tasto = (testo, k, f) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: testo, onclick: f }); b.dataset.k = k; return b; };
$('mi-armi').append(...ARMI_TUE.map((k) => tasto(k ? ARMI_EROI[k].name : 'Pugni forti', k, () => { mio.w = k; paintMio(); })));
$('mi-mosse').append(...Object.entries(ABILITA).map(([k, [nome]]) => tasto(nome, k, () => { if (mio.q.includes(k)) mio.q = mio.q.filter((q) => q !== k); else if (mio.q.length < 2) mio.q.push(k); else { $('mi-nota').textContent = 'Due bastano: prima togline una.'; return; } paintMio(); })));
function apriMio() { $('mi-titolo').textContent = ospite ? 'Ti mandano un eroe!' : 'Crea un supereroe'; reset(); sendInput(); setOpen = true; $('mi-nome').value = mio.n; show('p-mio'); paintMio(); }
function paintMio() {
  $('mi-nota').textContent = ''; $('mi-conta').textContent = `${mio.q.length} di 2`; for (const b of $('mi-mosse').children) b.setAttribute('aria-pressed', mio.q.includes(b.dataset.k)); for (const b of $('mi-armi').children) b.setAttribute('aria-pressed', mio.w === b.dataset.k); [...$('mi-inks').children].forEach((b, i) => b.setAttribute('aria-pressed', i === mio.i));
  ritratto($('mi-cv'), setEroe(98, { n: 'x', i: mio.i, w: mio.w, m: 'cosmo.m', l: 'cosmo.l', a: mio.a }), 1, 122);
}
const salvaMio = () => { mio.n = cleanName($('mi-nome').value); store.set('eroe', JSON.stringify(mio)); };
$('mi-faccia').onclick = () => { $('mi-nome').blur(); if (ospite) mio.n = cleanName($('mi-nome').value); else salvaMio(); apriFaccia({ get: () => mio.a, set: (a) => { mio.a = a; }, ink: () => mio.i, hat: () => 0, back() { show('p-mio'); paintMio(); } }); };
$('mi-manda').onclick = () => { if (ospite) mio.n = cleanName($('mi-nome').value); else salvaMio(); const c = encodeEroe(mioD()); if (!c) { $('mi-nota').textContent = 'Prima scegli nome e due abilità.'; return; } share(tr(`${mio.n}, un supereroe di Stecchiti! Aprilo dal telefono: ${location.protocol === 'https:' ? location.origin + location.pathname : PUBLIC_URL + 'pad.html'}#eroe=${c}`)); };
/** Aperto da un link con un supereroe: lo mostra, e lo tiene solo chi tocca Fatto. */
let ospite = null;
function eroeArrivato() { const d = decodeEroe(location.hash); history.replaceState(null, '', location.pathname + location.search); ospite = { ...mio, q: [...mio.q] }; if (d) mio = { n: d.n, i: d.i, w: d.w, q: [d.m, d.l], a: d.a }; veil(''); apriMio(); $('mi-nota').textContent = d ? 'È arrivato un supereroe! Tocca Fatto per tenerlo: prende il posto del tuo.' : 'Questo link è rovinato: fattelo rimandare.'; }
const chiudiMio = () => { const da = ospite; ospite = null; if (linked) closeSettings(); else if (da) { setOpen = false; boot(); } else closeSettings(); };
$('mi-no').onclick = () => { if (ospite) mio = ospite; else salvaMio(); chiudiMio(); }; $('b-mio').onclick = apriMio;
$('f-mio').onsubmit = (e) => {
  e.preventDefault(); salvaMio(); if (!mio.n) { $('mi-nota').textContent = 'Scrivi un nome.'; $('mi-nome').focus(); return; } if (mio.q.length < 2) { $('mi-nota').textContent = 'Scegli due abilità.'; return; }
  $('mi-nome').blur(); sentEroe = false; sendEroe(); chiudiMio(); if (st?.fase === 'lobby') net.send({ t: 'prova', v: 'mio' });
};

// ---------- album di figurine
function figurina(q, open) {
  const cv = Object.assign(document.createElement('canvas'), { width: 180, height: 180 }), c = cv.getContext('2d'); c.fillStyle = open ? q.bg : '#e8ecf3'; c.fillRect(0, 0, 180, 180); if (!open) { c.fillStyle = '#9fb0cc'; c.font = '900 110px "Londrina Solid", sans-serif'; c.textAlign = 'center'; c.fillText('?', 90, 128); return cv; }
  if (q.gem !== undefined) { c.setTransform(1, 0, 0, 1, 0, 14); drawGemma(c, { x: 90, y: 88, r: 46, hp: 1, hpMax: 2, k: q.gem, flash: 0 }, 1, true, '#222736', q.bg, ''); return cv; }
  if (q.ic) { c.setTransform(3, 0, 0, 3, 90, 92); drawIcon(c, q.ic, 0, 0, '#222736', '#fbfdff'); return cv; }
  const [k, hat, veste] = q.om, col = k === 'malato' ? '#4a8f1c' : INKS[(FIGURINE.indexOf(q) * 3) % INKS.length].ink, f = { ...FERMO, ...({ festa: { cheer: true }, balla: { emo: 'balla', emoT: 0.45 }, dormi: { emo: 'dormi' }, corsa: { vx: 430, runPhase: 0.7 }, volo: { onGround: false, vy: 300 }, malato: { malato: true }, capriola: { sp: { id: 'capriola' } }, stanco: { broken: 1 }, pugno: { atk: { m: { pose: 'pugno1', start: 0, active: 1, rec: 1 }, t: 0.5 } }, furia: { atk: { m: { pose: 'pugno1', start: 0, active: 1, rec: 1 }, t: 0.5 } } }[k] || {}) };
  c.setTransform(1.36, 0, 0, 1.36, k === 'capriola' ? 90 : 84, k === 'capriola' ? 84 : 160); if (k === 'capriola') { c.rotate(2.4); c.translate(0, 40); } drawPose(c, pose(f, 0.35), { color: col, paper: '#fbfdff', hat, veste, facing: 1, seed: 1, fury: k === 'furia' ? 1 : 0, hurt: k === 'stanco' }); return cv;
}
$('b-album').onclick = () => {
  $('al-n').textContent = `${album.length} di ${FIGURINE.length}`; $('al-come').textContent = 'Tocca una figurina per sapere come si prende.';
  $('al-lista').replaceChildren(...FIGURINE.map((q) => { const open = album.includes(q.id), b = Object.assign(document.createElement('button'), { type: 'button', onclick: () => { $('al-come').textContent = `${q.name}: ${q.how}`; $('al-come').scrollIntoView({ block: 'nearest' }); } }); b.classList.toggle('presa', open); b.append(figurina(q, open), Object.assign(document.createElement('span'), { textContent: open ? q.name : '???' })); b.setAttribute('aria-label', q.name); return b; })); show('p-album');
};
$('al-ok').onclick = () => { show('p-imp'); paintSettings(); };

// ---------- impostazioni
let setOpen = false;
let scheda = 'comandi';
function paintSchede() { for (const b of $('schede').children) b.setAttribute('aria-pressed', b.dataset.s === scheda); for (const e of $('f-imp').querySelectorAll('[data-in]')) e.hidden = e.dataset.in !== scheda; }
for (const b of $('schede').children) b.onclick = () => { scheda = b.dataset.s; paintSchede(); paintSettings(); };
function openSettings() {
  tilt=0;zero=null;reset(); sendInput(); setOpen = true;
  $('i-sens').value = cfg.sens; $('i-size').value = cfg.size; $('i-dist').value = cfg.dist; $('i-vibe').checked = cfg.vibe; paintVoice(); $('i-come').textContent = ''; $('i-suoni').checked = cfg.suoni;
  $('l-vibe').hidden = !navigator.vibrate; show('p-imp'); paintSchede(); paintSettings();
}
function closeSettings() { zero=null;tilt=0;setOpen = false; show('comandi'); resizePad(); }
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
$('i-suoni').onchange = (e) => { unlockSound(); setCfg({ suoni: e.target.checked }); beep('triangle', 660, 990, 0.12, 0.25); };
$('i-reset').onclick = () => { cfg = cleanCfg(null); store.set('comandi', JSON.stringify(cfg)); openSettings(); };
$('f-imp').onsubmit = (e) => { e.preventDefault(); closeSettings(); };
$('b-imp').onclick = openSettings; $('b-pausa').onclick = () => net.send({ t: 'pausa', v: true });

// ---------- avvio
function entra(c) { $('codice').blur(); if (cleanCode(location.hash.slice(1)) === c) connect(c); else location.hash = c; }
$('codice').addEventListener('input', () => { if ($('codice').hasAttribute('aria-invalid')) { $('codice').removeAttribute('aria-invalid'); $('in-nota').textContent = ''; } const c = $('codice').value = cleanCode($('codice').value); if (/^[A-Z]{5}$/.test(c)) entra(c); }); // le stanze hanno cinque lettere: alla quinta si entra
$('f-codice').onsubmit = (e) => { e.preventDefault(); const c = cleanCode($('codice').value); if (c.length >= 4) entra(c); else { $('codice').setAttribute('aria-invalid','true'); $('in-nota').textContent = 'Il codice ha cinque lettere: lo trovi sotto il QR.'; $('codice').focus(); } };
/** Torna alla pagina per entrare, senza più nessuna partita. */
function lascia(nota = '') { resetVoice(); net?.stop(); net = null; boot.done = true; joined = watching = false; st = null; setOpen = false; history.replaceState(null, '', location.pathname); $('codice').value = ''; $('in-nota').textContent = nota || 'Apri il gioco su un computer o una TV, poi entra da qui.'; boot(); }
$('v-b').onclick = () => lascia();
$('i-esci').onclick = () => { net?.send({ t: 'esci' }); store.set('ultimo', ''); setTimeout(lascia, 150); };

// ---------- inquadrare il QR da qui
let chiudi = null, detto = false; // detto: c'è già un avviso sullo schermo
function trovato(testo) { const r = leggiQR(testo); if (!r) { detto = true; $('sc-nota').textContent = 'Questo QR non è di una partita di Stecchiti!'; return false; } buzz(60); show('p-codice'); if (r.url) location.href = r.url; else entra(r.code); return true; }
function basta() { chiudi?.(); chiudi = null; }
$('b-inquadra').onclick = async () => {
  if (!haFotocamera()) { $('in-foto').hidden = false; $('i-foto').click(); return; }
  $('codice').blur(); $('sc-nota').textContent = 'Apro la fotocamera…'; show('p-scan'); detto = false; let via = false; $('sc-no').onclick = () => { via = true; basta(); show('p-codice'); };
  try { const f = await inquadra($('scan'), (t) => !via && trovato(t)); if (via) return f(); chiudi = f; if (!detto) $('sc-nota').textContent = 'Inquadra il QR sullo schermo grande'; }
  catch { show('p-codice'); $('in-foto').hidden = false; $('in-nota').textContent = 'Non posso usare la fotocamera: controlla i permessi, oppure fai una foto o scrivi il codice.'; }
};
$('i-foto').onchange = async () => { const f = $('i-foto').files[0]; $('i-foto').value = ''; if (!f) return; $('in-nota').textContent = 'Leggo la foto…'; let t = null; try { t = await daFoto(f); } catch { /* foto illeggibile */ } if (!t) $('in-nota').textContent = 'Nella foto non vedo un QR: avvicinati, oppure scrivi il codice.'; else if (!trovato(t)) $('in-nota').textContent = 'Questo QR non è di una partita di Stecchiti!'; };
document.addEventListener('visibilitychange', () => { if (document.hidden && chiudi) { basta(); show('p-codice'); } });
addEventListener('hashchange', boot);
function boot() { if (location.hash.startsWith('#eroe=')) return eroeArrivato(); const c = cleanCode(location.hash.slice(1)); if (c.length >= 4) return connect(c);
  // Aperto dall'icona: riprova l'ultima partita, se è di poco fa.
  let u = null; try { u = JSON.parse(store.get('ultimo')); } catch { /* mai entrato */ } const code = cleanCode(u?.c);
  if (code.length >= 4 && Date.now() - u.t < 4 * 3600e3 && !boot.done) { boot.done = automatico = true; return connect(code); }
  veil(''); basta(); show('p-codice'); }
boot(); avvia(() => !linked);
