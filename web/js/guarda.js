// Schermo lontano: riceve in diretta l'arena da chi ospita. Si gioca comunque con il proprio telefono.
import { createPad, cleanCode } from './net.js';
import { INKS } from './looks.js';
import { segnoSVG } from './stickman.js';
import { tr, watchPage } from './lingua.js';
import { avvia } from './aggiorna.js';
import qrcode from '../vendor/qrcode.mjs';

const $ = (id) => document.getElementById(id), film = $('film'); watchPage();
let net = null, detto = 0, qr = '';
const make = (tag, o) => Object.assign(document.createElement(tag), o);

function connect(code) {
  net?.stop(); entra('Mi collego…', '', false); $('g-codice').textContent = code;
  net = createPad(code, {
    onState(s) {
      if (s === 'dentro') entra('Sto entrando…', 'Il video arriva tra un attimo.', false);
      else { film.srcObject = null; for (const id of ['g-lobby', 'g-finale', 'g-pausa']) $(id).hidden = true; }
      if (s === 'collego') entra('Mi collego…', '', false);
      if (s === 'assente') entra('Partita non trovata', `Il codice ${code} non risponde. Controlla che il gioco sia aperto sullo schermo grande. Riprovo da solo.`, true);
      if (s === 'errore') entra('Non riesco a collegarmi', 'Forse una delle due reti blocca il collegamento diretto. Riprovo da solo.', true);
      if (s === 'locale') entra('Qui non si può', 'Gli schermi lontani funzionano solo con il sito online.', false);
    },
    onStream(s) { film.srcObject = s; film.play().catch(() => {}); $('g-entra').hidden = true; },
    onMsg(m) { if (m.t === 'pieno') { net.stop(); entra('Tutto occupato', 'Ci sono già tre schermi lontani collegati.', true); } if (m.t === 'schermo') paint(m); if (m.t === 'detto') say(m.v); },
  });
}
function entra(t, p, form) { $('g-entra').hidden = false; $('g-et').textContent = t; $('g-ep').textContent = p; $('g-form').hidden = !form; }
function say(v) { $('detto').textContent = String(v).slice(0, 120); $('detto').hidden = false; clearTimeout(detto); detto = setTimeout(() => { $('detto').hidden = true; }, 2600); }

function paint(m) {
  document.body.classList.toggle('lotta', m.fase !== 'lobby' && m.fase !== 'final');
  $('g-lobby').hidden = m.fase !== 'lobby'; $('g-finale').hidden = m.fase !== 'final' || !m.fin; $('g-pausa').hidden = m.pausa === null; $('g-chi').textContent = m.pausa ? `L’ha chiesta ${m.pausa}` : '';
  $('g-gioco').textContent = m.gioco; $('g-nota').textContent = m.nota; $('g-quanti').textContent = `${m.posti.length} di ${m.max}`; $('g-dove').textContent = tr(`Oppure scrivi il codice su\n${String(m.url).replace(/^https?:\/\//, '').replace(/\/(pad\.html)?#.*/, '')}`);
  $('g-posti').replaceChildren(...m.posti.map((p) => { const li = make('li'), n = make('span', { className: 'nome' }); li.style.setProperty('--c', (INKS[p.i] || INKS[0]).ink); n.append(segnoSVG(p.i), String(p.n)); li.append(n, make('span', { className: 'stato', textContent: p.s })); return li; }));
  if (m.fin) { $('g-finale').style.setProperty('--c', /^#[0-9a-f]{6}$/i.test(m.fin.c) ? m.fin.c : '#1d3fc4'); $('g-t').textContent = m.fin.t; $('g-s').textContent = m.fin.s; $('g-r').replaceChildren(...m.fin.g.map((p) => { const tr = make('tr'), b = make('b', { className: 'nome' }), td = make('td'); b.style.color = (INKS[p.i] || INKS[0]).ink; b.append(segnoSVG(p.i), String(p.n)); td.append(b, make('span', { textContent: p.k })); tr.append(make('td', { className: 'voto', textContent: p.v }), td); return tr; })); $('g-finale').classList.toggle('tanti', m.fin.g.length > 5); }
  if (m.url !== qr) { qr = m.url; const q = qrcode(0, 'M'); q.addData(m.url); q.make(); const n = q.getModuleCount(), k = 12, cv = $('g-qr'), x = cv.getContext('2d'); cv.width = cv.height = (n + 6) * k; x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#10131c'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 3) * k, (i + 3) * k, k, k); }
}

$('g-suono').onclick = () => { film.muted = !film.muted; film.play().catch(() => {}); $('g-suono').textContent = film.muted ? 'Accendi l’audio' : 'Spegni l’audio'; };
$('g-full').hidden = !document.fullscreenEnabled; $('g-full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); };
$('g-cod').oninput = () => { $('g-cod').value = cleanCode($('g-cod').value); };
$('g-form').onsubmit = (e) => { e.preventDefault(); const c = cleanCode($('g-cod').value); if (c.length >= 4) location.hash = c; };
let mouseT; addEventListener('pointermove', () => { document.body.classList.add('mouse'); clearTimeout(mouseT); mouseT = setTimeout(() => document.body.classList.remove('mouse'), 2000); });
function boot() { const c = cleanCode(location.hash.slice(1)); if (c.length >= 4) connect(c); else entra('Guarda da lontano', 'Scrivi il codice che vede chi ospita la partita.', true); }
addEventListener('hashchange', boot); boot();
avvia(() => !film.srcObject);
window.__guarda = { film };
