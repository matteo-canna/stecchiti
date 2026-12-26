// Foto ricordo: la pagella finale diventa un'immagine da salvare o mandare. Uguale su schermo e telefoni.
import { INKS, cleanArt } from './looks.js';
import { pose, drawPose } from './stickman.js';
import { tr } from './lingua.js';

const D = '"Londrina Solid", Impact, sans-serif', M = '"Patrick Hand", "Comic Sans MS", cursive';
const txt = (v, n) => String(v ?? '').slice(0, n);

/** d: { t: titolo, c: colore, s: riga sotto, g: [{ n nome, i inchiostro, h cappello, a disegno, u vestito, v voto, k titolo buffo, w vincitore }] } */
export function drawFoto(cv, d) {
  const W = (cv.width = 1080), H = (cv.height = 1350), c = cv.getContext('2d'), g = (Array.isArray(d.g) ? d.g : []).slice(0, 8);
  c.fillStyle = '#fbfdff'; c.fillRect(0, 0, W, H); c.strokeStyle = '#cfe0f5'; c.lineWidth = 2; c.beginPath();
  for (let x = 0; x <= W; x += 45) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 0; y <= H; y += 45) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
  c.strokeStyle = '#f3a3ac'; c.lineWidth = 3; c.beginPath(); c.moveTo(70, 0); c.lineTo(70, H); c.stroke();
  const fit = (s, x, y, size, font, w, color, stroke = 0) => { c.font = `${font === D ? 900 : 400} ${size}px ${font}`; const k = Math.min(1, w / c.measureText(s).width); c.font = `${font === D ? 900 : 400} ${size * k}px ${font}`; c.lineJoin = 'round'; if (stroke) { c.lineWidth = stroke; c.strokeStyle = '#fbfdff'; c.strokeText(s, x, y); } c.fillStyle = color; c.fillText(s, x, y); };
  c.textAlign = 'center'; fit('Stecchiti!', W / 2, 118, 104, D, 900, '#1d3fc4', 14); fit(txt(d.t, 60), W / 2, 228, 92, D, 980, /^#[0-9a-f]{6}$/i.test(d.c) ? d.c : '#d3202f', 14); fit(txt(d.s, 60), W / 2, 282, 36, M, 960, '#222736', 10);
  const per = g.length <= 3 ? g.length || 1 : g.length === 4 ? 2 : g.length <= 6 ? 3 : 4, rows = Math.ceil(g.length / per) || 1, cw = 980 / per, ch = (Array.isArray(d.p) && d.p.length ? 900 : 960) / rows, k = Math.min(rows === 1 ? 4.6 : 3, (ch - 170) / 110, cw / 80);
  g.forEach((p, i) => {
    const r = Math.floor(i / per), inRow = Math.min(per, g.length - r * per), x = W / 2 + ((i % per) - (inRow - 1) / 2) * cw, y = 320 + r * ch + (ch - 130) - (rows === 1 ? 110 : 10), ink = (INKS[p.i] || INKS[0]).ink;
    c.strokeStyle = '#222736'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - cw * 0.42, y + 3); c.lineTo(x + cw * 0.42, y + 1); c.stroke();
    const f = { x: 0, y: 0, vx: 0, vy: 0, facing: i % 2 ? -1 : 1, onGround: true, runPhase: 0, aimX: 1, aimY: 0, atk: null, stun: 0, broken: 0, slot: i, cheer: !!p.w };
    c.save(); c.translate(x, y); c.scale(k, k); drawPose(c, pose(f, 0.4 + i), { color: ink, paper: '#fbfdff', hat: Number(p.h) || 0, art: cleanArt(p.a), veste: Number(p.u) || 0, facing: f.facing, seed: i * 7 }); c.restore();
    fit(txt(p.n, 12), x, y + 58, 54, D, cw - 24, ink, 10); fit(txt(tr(txt(p.k, 40)), 40), x, y + 98, 32, M, cw - 14, '#222736', 8);
    if (p.v) { c.save(); c.translate(x + Math.min(cw * 0.34, 30 * k), y - 88 * k); c.rotate(-0.12); c.strokeStyle = '#d3202f'; c.lineWidth = 6; c.fillStyle = '#fbfdff'; c.beginPath(); c.ellipse(0, 0, 50, 42, 0.2, 0, 7); c.fill(); c.stroke(); fit(txt(p.v, 4), 0, 20, 58, D, 80, '#d3202f'); c.restore(); }
  });
  (Array.isArray(d.p) ? d.p : []).slice(0, 3).forEach((q, i, l) => { const w = 980 / l.length, x = W / 2 + (i - (l.length - 1) / 2) * w; fit(tr(txt(q.t, 40)), x, H - 98, 30, M, w - 20, '#d3202f', 8); fit(txt(q.n, 12), x, H - 66, 32, D, w - 20, '#222736', 8); });
  fit('matteo-canna.github.io/stecchiti', W / 2, H - 28, 30, M, 900, '#6b7690', 8);
  return cv;
}

/** Mostra il video del KO, con i pulsanti per condividerlo o salvarlo. */
export function showVideo(root, blob, name) {
  const url = URL.createObjectURL(blob), v = Object.assign(document.createElement('video'), { src: url, controls: true, autoplay: true, loop: true, muted: true, playsInline: true }); v.setAttribute('playsinline', '');
  v.onerror = () => { v.replaceWith(Object.assign(document.createElement('p'), { textContent: 'Questo telefono non apre il video. Salvalo dallo schermo grande.' })); };
  file(root, v, blob, url, name);
}
/** Mostra la foto dentro `root`, con i pulsanti per condividerla o salvarla. */
export async function showFoto(root, d) {
  await document.fonts?.ready;
  const blob = await new Promise((ok) => drawFoto(document.createElement('canvas'), d).toBlob(ok, 'image/png')), url = URL.createObjectURL(blob);
  file(root, Object.assign(document.createElement('img'), { src: url, alt: `Foto ricordo: ${txt(d.t, 60)}` }), blob, url, 'stecchiti.png');
}
function file(root, el, blob, url, name) {
  const file = new File([blob], name, { type: blob.type }), make = (t, cl, f) => Object.assign(document.createElement('button'), { type: 'button', className: cl, textContent: t, onclick: f });
  const row = Object.assign(document.createElement('div'), { className: 'riga' });
  const save = () => { const a = Object.assign(document.createElement('a'), { href: url, download: name }); document.body.append(a); a.click(); a.remove(); };
  let can = false; try { can = !!navigator.canShare?.({ files: [file] }); } catch { /* non si può */ }
  if (can) row.append(make('Condividi', 'btn forte', () => navigator.share({ files: [file] }).catch(() => {})));
  row.append(make('Salva', can ? 'btn' : 'btn forte', save), make('Chiudi', 'btn', () => { root.hidden = true; root.replaceChildren(); URL.revokeObjectURL(url); }));
  root.replaceChildren(el, row); root.hidden = false;
}
