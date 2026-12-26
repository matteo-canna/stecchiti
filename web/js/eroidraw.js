// Costumi dei supereroi di Stecchiti, disegnati a scarabocchio sopra all'omino: testa, schiena, vestito e gemme.
import { EROI, GEMME } from './eroi.js';
const TAU = Math.PI * 2, NERO = '#222736', ORO = '#ffd42e';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pen = (c) => (pts, fill, close = true) => { c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); if (close) c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } c.stroke(); };
const tondo = (c, x, y, r, fill, line = true) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); if (line) c.stroke(); };

/** Testa: spazio della testa (cerchio di raggio 14,2 al centro), già girato verso dove guarda. */
export function maschera(c, id, F) {
  c.save(); c.scale(F, 1); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = NERO; c.lineWidth = 2; const poly = pen(c), occhi = (x0 = 1, x1 = 9, y = 0, r = 1.9) => { tondo(c, x0, y, r, NERO, false); tondo(c, x1, y, r, NERO, false); };
  if (id === 'cosmo') { poly([[-9, -15], [-14, -29]], null, false); tondo(c, -14, -30, 3.4, '#12b5a0'); tondo(c, 0, -1, 18, '#f4f6fb'); c.beginPath(); c.ellipse(4, -1, 12, 11, 0, 0, TAU); c.fillStyle = '#bfeee8'; c.fill(); c.stroke(); occhi(1, 9, 0); poly([[2, 5], [5, 7], [8, 5]], null, false); poly([[-11, 13], [11, 13], [9, 18], [-9, 18]], '#ff9340'); }
  if (id === 'temporale') { for (const [x, y, r] of [[-13, 1, 9], [13, 1, 9], [-7, -11, 11], [8, -11, 10], [0, 3, 14]]) tondo(c, x, y, r, '#dfe5f2'); for (const [x, y, r] of [[-12, 1, 8], [12, 1, 8], [-7, -10, 9.6], [8, -10, 8.8], [0, 2, 13]]) tondo(c, x, y, r, '#dfe5f2', false); occhi(0, 9, 0); poly([[-4, -5], [3, -3]], null, false); poly([[13, -5], [7, -3]], null, false); poly([[1, 8], [5, 6], [9, 8]], null, false); }
  if (id === 'montagna') { poly([[-20, 15], [-13, -8], [-7, -3], [1, -28], [8, -12], [12, -14], [20, 15]], '#a58670'); poly([[1, -28], [8, -12], [4, -15], [1, -10], [-2, -15], [-5, -11]], '#ffffff'); poly([[1, -28], [1, -41], [12, -37], [1, -33]], '#ff4f8b'); occhi(1, 10, 1, 2.2); c.lineWidth = 2.8; poly([[0, 9], [11, 9]], null, false); }
  if (id === 'chef') { tondo(c, 0, 1, 14.2, '#ffe9d2'); for (const [x, y, r] of [[-10, -21, 8], [10, -21, 8], [0, -26, 9.5]]) tondo(c, x, y, r, '#ffffff'); poly([[-12, -7], [-12, -20], [12, -20], [13, -7]], '#ffffff'); occhi(1, 9, -1); poly([[5, 6], [-4, 3], [-7, 7], [-1, 9], [5, 8], [11, 9], [17, 7], [14, 3]], '#8a4a22'); }
  if (id === 'polpo') { c.beginPath(); c.moveTo(-15, 9); c.bezierCurveTo(-26, -34, 26, -34, 15, 9); c.closePath(); c.fillStyle = '#d877dd'; c.fill(); c.stroke(); for (const x of [-12, -4, 4, 12]) tondo(c, x, 11, 4.6, '#d877dd'); for (const [x, y] of [[-9, -11], [-11, -4], [-3, -17]]) tondo(c, x, y, 2, '#f7c9f9', false); tondo(c, 0, -3, 4.6, '#ffffff'); tondo(c, 10, -3, 4.6, '#ffffff'); occhi(1.4, 11, -3, 2); tondo(c, 5.5, 5, 2, NERO, false); }
  if (id === 'cactus') { c.beginPath(); c.roundRect(-13, -21, 26, 37, 13); c.fillStyle = '#6cc985'; c.fill(); c.stroke(); poly([[-13, -4], [-21, -6], [-21, -14]], null, false); c.lineWidth = 1.5; for (const [x, y] of [[-8, -12], [-8, 8], [0, -15], [8, 11], [-3, 13]]) { c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x + 2, y); c.moveTo(x, y - 2); c.lineTo(x, y + 2); c.stroke(); } c.lineWidth = 2; for (let i = 0; i < 5; i++) tondo(c, -2 + Math.cos(i * 1.257) * 5, -23 + Math.sin(i * 1.257) * 5, 3.6, '#ff8fb8'); tondo(c, -2, -23, 3, ORO); occhi(0, 9, -2); poly([[1, 5], [9, 5]], null, false); }
  if (id === 'drago') { for (const x of [-9, -1]) poly([[x - 3, -9], [x - 9, -27], [x + 5, -13]], '#fff0c9'); tondo(c, -1, 0, 14.4, '#3cc2b6'); poly([[3, -6], [22, -3], [25, 4], [21, 10], [4, 11]], '#3cc2b6'); poly([[7, 10], [10, 14], [12, 10]], '#ffffff'); poly([[15, 10], [18, 14], [20, 10]], '#ffffff'); tondo(c, 21, 0, 1.3, NERO, false); tondo(c, 2, -5, 4.2, ORO); c.fillStyle = NERO; c.fillRect(2, -8.4, 2, 6.8); for (const y of [-6, 2, 10]) poly([[-14, y - 4], [-22, y], [-13, y + 3]], '#ff9340'); }
  if (id === 'mago') { tondo(c, 0, 1, 14.2, '#ffe9d2'); poly([[-22, -9], [22, -9], [20, -5], [-20, -5]], '#4a2170'); poly([[-12, -9], [-15, -38], [13, -40], [12, -9]], '#4a2170'); poly([[-12.6, -15], [12, -15], [12, -9], [-12, -9]], '#ff4f8b'); occhi(1, 9, 0); poly([[5, 6], [-3, 7], [-8, 2]], null, false); poly([[5, 6], [12, 7], [18, 2]], null, false); poly([[3, 12], [5, 19], [8, 12]], NERO); }
  if (id === 'lepre') { for (const [x, l] of [[-7, -40], [3, -43]]) { c.save(); c.translate(x, -9); c.rotate(-0.42); c.beginPath(); c.ellipse(0, l / 2 + 4, 5.4, -l / 2 - 1, 0, 0, TAU); c.fillStyle = '#fff3f8'; c.fill(); c.stroke(); c.beginPath(); c.ellipse(0, l / 2 + 5, 2.2, -l / 2 - 8, 0, 0, TAU); c.fillStyle = '#ff9cc4'; c.fill(); c.restore(); } tondo(c, 0, 0, 14.4, '#fff3f8'); c.fillStyle = '#12b5a0'; c.fillRect(-14, -9, 28, 5); c.strokeRect(-14, -9, 28, 5); occhi(1, 10, 1); tondo(c, 13, 5, 2.4, '#ff4f8b', false); poly([[7, 9], [7, 14], [12, 14], [12, 9]], '#ffffff'); }
  if (id === 'corsara') { for (const [x, y] of [[-14, 6], [-17, 14], [-15, 22]]) tondo(c, x, y, 5, '#b8502a'); tondo(c, 0, 1, 14.2, '#e9b98f'); poly([[-25, -6], [-15, -19], [0, -25], [16, -19], [25, -7], [10, -10], [-8, -10]], '#1f5f7a'); tondo(c, 0, -16, 4, ORO); poly([[-22, -8], [-34, -20], [-27, -24], [-15, -14]], '#ff9340'); tondo(c, 0, 1, 1.9, NERO, false); poly([[5, -3], [13, -3], [12, 4], [6, 4]], NERO); poly([[5, -2], [-13, -6]], null, false); poly([[1, 8], [6, 10], [11, 7]], null, false); }
  c.restore();
}
/** Dietro al corpo: ali, zaini, giacche e tentacoli. */
export function dietro(c, P, id, F, seed) {
  const [nx, ny] = P.neck, [hx, hy] = P.hip, wav = Math.sin(seed * 2.1) * 5; c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = NERO; c.lineWidth = 2.2; const poly = pen(c);
  if (id === 'drago') { poly([[nx, ny + 4], [nx - F * 18, ny - 26 + wav], [nx - F * 48, ny - 20 + wav * 2], [nx - F * 37, ny - 4 + wav], [nx - F * 34, ny + 13 + wav], [nx - F * 19, ny + 9], [nx - F * 5, ny + 20]], '#ff9340'); poly([[hx, hy - 4], [hx - F * 21, hy + 10], [hx - F * 37, hy - 2 + wav], [hx - F * 23, hy + 16], [hx, hy + 6]], '#3cc2b6'); }
  if (id === 'cosmo') { const x = nx - F * 14, y = ny + 3; c.fillStyle = '#ff9340'; c.beginPath(); c.roundRect(x - 9, y, 18, 27, 6); c.fill(); c.stroke(); poly([[x - 5, y + 27], [x, y + 39 + wav], [x + 5, y + 27]], ORO); }
  if (id === 'mago') poly([[nx + F * 3, ny + 3], [nx - F * 11, ny + 6], [hx - F * 14, hy + 4], [hx - F * 20 + wav, hy + 27], [hx - F * 10, hy + 18], [hx - F * 4 + wav * 0.5, hy + 27], [hx + F * 2, hy]], '#6a2fa0');
  if (id === 'polpo') { c.lineWidth = 7; c.strokeStyle = '#d877dd'; for (const q of [-1, 0, 1]) { c.beginPath(); c.moveTo(hx, hy - 10); c.quadraticCurveTo(hx - F * 26, hy - 12 + q * 15, hx - F * 33 + wav, hy - 22 + q * 20 + wav * q); c.stroke(); } }
  c.restore();
}
/** Davanti: vestito, cinture, guanti e scarpe. */
export function davanti(c, P, id) {
  const [nx, ny] = P.neck, [hx, hy] = P.hip, x = nx + (hx - nx) * 0.4, y = ny + (hy - ny) * 0.4; c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = NERO; c.lineWidth = 1.6; const poly = pen(c), at = (l, f) => poly(l.map(([a, b]) => [x + a, y + b]), f);
  const mani = (col, r = 5.4) => { for (const e of [P.e2, P.e1]) tondo(c, e[2], e[3], r, col); }, piedi = (col) => { for (const k of [P.k2, P.k1]) { c.beginPath(); c.ellipse(k[2] + 3, k[3] - 2, 7.6, 4.2, 0, 0, TAU); c.fillStyle = col; c.fill(); c.stroke(); } }, cinta = (col) => poly([[hx - 8, hy - 7], [hx + 8, hy - 7], [hx + 8, hy - 2], [hx - 8, hy - 2]], col);
  if (id === 'cosmo') { at([[-7, -4], [7, -4], [7, 6], [-7, 6]], '#f4f6fb'); tondo(c, x - 3, y + 1, 2, '#ff4f8b', false); tondo(c, x + 3, y + 1, 2, '#12b5a0', false); mani('#f4f6fb'); piedi('#f4f6fb'); }
  if (id === 'temporale') { for (const [a, b] of [[-7, 2], [0, 7], [7, 1]]) at([[a, b - 6], [a + 3, b], [a - 3, b]], '#7fb6ff'); piedi(ORO); }
  if (id === 'montagna') { at([[-12, -9], [11, -11], [14, 4], [3, 13], [-12, 8]], '#a58670'); mani('#a58670', 8); piedi('#7cc500'); }
  if (id === 'chef') { poly([[nx - 6, ny + 5], [nx + 6, ny + 5], [hx + 10, hy + 9], [hx - 10, hy + 9]], '#ffffff'); at([[-4, 6], [4, 6], [4, 13], [-4, 13]], '#ff9340'); mani('#ffffff', 5); }
  if (id === 'polpo') { mani('#d877dd', 5.6); piedi('#d877dd'); }
  if (id === 'cactus') { c.lineWidth = 2; for (const b of [-6, 1, 8]) for (const q of [-1, 1]) poly([[x + q * 3, y + b], [x + q * 9, y + b - 2]], null, false); poly([[hx - 9, hy - 2], [hx + 9, hy - 2], [hx + 7, hy + 10], [hx - 7, hy + 10]], '#d9703a'); }
  if (id === 'drago') { c.beginPath(); c.ellipse(x, y + 3, 7, 13, 0, 0, TAU); c.fillStyle = '#fff0c9'; c.fill(); c.stroke(); mani('#3cc2b6'); piedi('#3cc2b6'); }
  if (id === 'mago') { poly([[nx, ny + 5], [nx - 8, ny + 1], [nx - 8, ny + 10]], '#ff4f8b'); poly([[nx, ny + 5], [nx + 8, ny + 1], [nx + 8, ny + 10]], '#ff4f8b'); mani('#ffffff', 5); }
  if (id === 'lepre') { at([[-8, -6], [8, -6], [7, 9], [-7, 9]], '#12b5a0'); c.fillStyle = '#ffffff'; c.fillRect(x - 7, y, 14, 3); piedi('#ff4f8b'); }
  if (id === 'corsara') { c.lineWidth = 2.4; for (const b of [-6, 0, 6]) poly([[x - 7, y + b], [x + 7, y + b]], null, false); c.lineWidth = 1.6; cinta('#ff9340'); piedi('#8a4a22'); }
  c.restore();
}
export function stella(c, x, y, r, fill, n = 5, k = 0.42, rot = 0) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * k : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = fill; c.fill(); c.stroke(); }
export function drawPadella(c, x, y, r) { c.save(); c.translate(x, y); c.strokeStyle = NERO; c.lineWidth = 2; c.fillStyle = '#8a4a22'; c.beginPath(); c.roundRect(-r - 22, -4, 26, 8, 3); c.fill(); c.stroke(); tondo(c, 0, 0, r, '#4b5162'); tondo(c, 0, 0, r * 0.76, '#697186', false); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(1, 1, r * 0.5, r * 0.4, 0.4, 0, TAU); c.fill(); tondo(c, 2, 0, r * 0.2, ORO, false); c.restore(); }
export function drawCarta(c, x, y, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); c.lineWidth = 2; c.strokeStyle = NERO; c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-8, -11, 16, 22, 3); c.fill(); c.stroke(); c.fillStyle = '#ff4f8b'; c.beginPath(); c.moveTo(0, -6); c.lineTo(5, 0); c.lineTo(0, 6); c.lineTo(-5, 0); c.closePath(); c.fill(); c.restore(); }

/** La gemma sospesa a mezz'aria, che si crepa man mano; sotto c'è il nome dell'eroe. */
export function drawGemma(c, G, time, calm, line, paper, nome) {
  const k = GEMME[G.k], p = G.hp / G.hpMax, s = calm ? 1 : 1 + Math.sin(time * 4) * 0.04, r = G.r * s; c.save(); c.translate(G.x, G.y); c.lineJoin = 'round';
  for (const [q, a] of [[2.3, 0.12], [1.7, 0.2]]) { c.globalAlpha = a; c.fillStyle = k.color; c.beginPath(); c.arc(0, 0, r * q, 0, TAU); c.fill(); } c.globalAlpha = 1;
  if (!calm) { c.strokeStyle = k.color; c.lineWidth = 3; c.globalAlpha = 0.6; c.beginPath(); for (let i = 0; i < 8; i++) { const a = time * 0.8 + (i * TAU) / 8; c.moveTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35); c.lineTo(Math.cos(a) * r * 1.75, Math.sin(a) * r * 1.75); } c.stroke(); c.globalAlpha = 1; }
  const v = [[0, -1.1], [0.72, -0.55], [0.72, 0.45], [0, 1.1], [-0.72, 0.45], [-0.72, -0.55]].map(([a, b]) => [a * r, b * r]), poly = pen(c); c.strokeStyle = line; c.lineWidth = 3.4; poly(v, G.flash > time ? '#ffffff' : k.color); c.globalAlpha = 0.45; c.lineWidth = 1.4; poly([[0, -r * 0.55], [r * 0.4, -r * 0.2], [r * 0.4, r * 0.25], [0, r * 0.55], [-r * 0.4, r * 0.25], [-r * 0.4, -r * 0.2]], '#ffffff'); c.globalAlpha = 1;
  c.lineWidth = 2; const crepe = [[[0, -r], [5, -8], [-3, 2]], [[r * 0.7, -6], [8, 2], [12, 12]], [[-r * 0.7, 8], [-10, 4], [-14, -9]], [[2, r], [-4, 14], [6, 6]]]; for (let i = 0; i < 4; i++) if (p < 0.85 - i * 0.2) poly(crepe[i], null, false);
  const w = 92, y = -r * 1.1 - 26; c.fillStyle = paper; c.fillRect(-w / 2, y, w, 11); c.fillStyle = k.color; c.fillRect(-w / 2, y, w * Math.max(0, p), 11); c.strokeStyle = line; c.lineWidth = 2.4; c.strokeRect(-w / 2, y, w, 11);
  c.font = '900 25px "Londrina Solid", Impact, sans-serif'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = paper; c.nomi = true; c.strokeText(nome, 0, y - 9); c.fillStyle = k.color; c.fillText(nome, 0, y - 9); c.nomi = false; c.restore();
}
export const coloreEroe = (id, chalk) => EROI[id][chalk ? 'chalk' : 'ink'];
