import { annullaConferma, conferma } from './dialoghi.js';
// Editor di arene sullo schermo grande: si disegna con mouse, trackpad o dito. Salva da solo.
import { W, H } from './arenas.js';
import { Sim } from './sim.js';
import { INKS } from './looks.js';
import { pose, drawPose } from './stickman.js';
import { blank, buildArena, cleanDraft, support, encodeArena, decodeArena, THEME_NAMES, LIMITS, GRID } from './custom.js';

const MAX_ARENAS = 20;
const TOOLS = [
  { id: 'sposta', name: 'Sposta', tip: 'Trascina un pezzo o un omino di partenza. Dall’angolo in basso a destra lo allarghi.' },
  { id: 'blocco', name: 'Blocco', tip: 'Trascina per disegnare un blocco pieno.' },
  { id: 'fisso', name: 'Righello', tip: 'Trascina per disegnare un righello: ci si passa attraverso da sotto.' },
  { id: 'crepato', name: 'Crepato', tip: 'Si spezza sotto i piedi e poi ritorna.' },
  { id: 'mobile', name: 'Matita', tip: 'Va avanti e indietro.' },
  { id: 'punte', name: 'Punte', tip: 'Pungono chi ci cade sopra. Appoggiale su un blocco.' },
  { id: 'compasso', name: 'Compasso', tip: 'Tocca dove vuoi un compasso che gira.' },
  { id: 'banco', name: 'Banco', tip: 'Ogni tanto trema e si ribalta.' },
  { id: 'ventilatore', name: 'Ventilatore', tip: 'Trascina dove vuoi l’aria: in verticale soffia in alto, in orizzontale verso dove trascini.' },
  { id: 'cancellino', name: 'Cancellino', tip: 'Tocca all’altezza del pavimento: ogni tanto passa e spazza via tutto.' },
  { id: 'cattedra', name: 'Cattedra', tip: 'Con una cattedra l’arena vale anche per «Re della cattedra». Ce ne sta una sola.' },
  { id: 'riparo', name: 'Riparo', tip: 'Tocca un pavimento: ci mette un banco o una pila di libri, a turno.' },
  { id: 'porta', name: 'Porta', tip: 'Tocca due punti: si entra da una porta e si esce dall’altra.' },
  { id: 'cancella', name: 'Cancella', tip: 'Tocca un pezzo per toglierlo.' },
];
const snap = (v) => Math.round(v / GRID) * GRID;

export class Editor {
  constructor({ renderer, canvas, root, onChange, onPlay, onClose, onShare }) {
    Object.assign(this, { renderer, canvas, root, onChange, onPlay, onClose, onShare, open: false, tool: 'sposta', undo: [], drag: null });
    try { this.list = JSON.parse(localStorage.getItem('stecchiti.arene')) || []; } catch { this.list = []; }
    if (!Array.isArray(this.list)) this.list = [];
    this.list = this.list.slice(0, MAX_ARENAS).map(cleanDraft);
    this.i = 0;
    const $ = (id) => (this[id] = root.querySelector('#ed-' + id));
    for (const id of ['nome', 'lista', 'nuova', 'elimina', 'gioca', 'fatto', 'strumenti', 'tema', 'chiusa', 'ink', 'annulla', 'nota', 'condividi']) $(id);
    this.strumenti.append(...TOOLS.map((t) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: t.name }); b.dataset.tool = t.id; b.onclick = () => { this.tool = t.id; this.paint(); }; return b; }));
    this.tema.append(...Object.entries(THEME_NAMES).map(([value, textContent]) => Object.assign(document.createElement('option'), { value, textContent })));
    this.nome.oninput = () => { this.d.name = this.nome.value; this.commit(); };
    this.tema.onchange = () => this.change((d) => { d.theme = this.tema.value; });
    this.chiusa.onchange = () => this.change((d) => { d.closed = this.chiusa.checked; });
    this.ink.onchange = () => this.change((d) => { d.ink = this.ink.checked; });
    this.lista.onchange = () => this.load(Number(this.lista.value));
    this.nuova.onclick = () => { if (this.list.length < MAX_ARENAS) { this.list.push({ ...blank(), name: `Arena ${this.list.length + 1}` }); this.save(); this.load(this.list.length - 1); } };
    this.elimina.onclick = () => {
      if (!conferma(this.elimina, this.d, 'Sicuro?', () => this.paint())) {
        this.nota.textContent = 'Eliminare «' + this.d.name + '»?';
        return;
      }
      this.list.splice(this.i, 1); this.save(); this.load(Math.max(0, this.i - 1));
    };
    this.annulla.onclick = () => { const p = this.undo.pop(); if (p) { this.d = this.list[this.i] = JSON.parse(p); this.save(); this.rebuild(); this.paint(); } };
    this.gioca.onclick = () => { if (!buildArena(this.d)) return; this.commit(); this.onPlay(this.d); };
    this.condividi.onclick = () => { this.commit(); this.onShare(this.d); };
    this.fatto.onclick = () => { this.hide(); this.onClose(); };
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => this.up());
  }

  show() { this.open = true; this.root.hidden = false; this.load(Math.min(this.i, Math.max(0, this.list.length - 1))); }
  hide() { annullaConferma(); this.open = false; this.root.hidden = true; this.drag = null; }
  arenas() { return this.list.map((d) => buildArena(d)).filter(Boolean); }
  indexOf(d) { return this.list.slice(0, this.list.indexOf(d)).filter((x) => buildArena(x)).length; }

  load(i) {
    annullaConferma();
    this.i = i; this.d = this.list[i] || { ...blank(), name: 'Arena 1' }; this.undo = [];
    this.nome.value = this.d.name; this.rebuild(); this.paint(); this.paintList();
  }
  /** Aggiunge un'arena ricevuta: ritorna { d, neu } oppure un messaggio d'errore. */
  add(text) {
    const d = decodeArena(text);
    if (!d) return 'Codice non valido: controlla di averlo copiato tutto.';
    if (!buildArena(d)) return 'In quest’arena non c’è nemmeno un appoggio.';
    const code = encodeArena(d), old = this.list.find((q) => encodeArena(q) === code);
    if (old) return { d: old, neu: false };
    if (this.list.length >= MAX_ARENAS) return `Hai già ${MAX_ARENAS} arene: eliminane una per fare posto.`;
    this.list.push(d); this.i = this.list.length - 1; this.save();
    if (this.open) this.load(this.i);
    return { d, neu: true };
  }

  commit() { annullaConferma(); if (!this.list.includes(this.d)) { this.list[this.i] = this.d; } this.save(); this.paintList(); }
  save() { try { localStorage.setItem('stecchiti.arene', JSON.stringify(this.list)); } catch { /* resta solo per ora */ } this.onChange(); }
  change(fn) { this.undo.push(JSON.stringify(this.d)); if (this.undo.length > 60) this.undo.shift(); fn(this.d); this.clean(); this.commit(); this.rebuild(); this.paint(); }
  clean() { const name = this.d.name; Object.assign(this.d, cleanDraft(this.d), { name }); }
  rebuild() {
    const sim = new Sim(buildArena(this.d) || buildArena({ ...this.d, closed: true }) || buildArena(blank()), {});
    this.fake = { sim, phase: 'lobby', players: [], get: () => null, view: null, replay: null, paused: null, wait: 0 };
  }

  paintList() {
    this.lista.replaceChildren(...this.list.map((d, i) => Object.assign(document.createElement('option'), { value: i, textContent: cleanDraft(d).name })));
    this.lista.value = this.i; this.lista.hidden = this.list.length < 2; this.elimina.hidden = !this.list.length; this.nuova.disabled = this.list.length >= MAX_ARENAS;
  }
  paint() {
    for (const b of this.strumenti.children) b.setAttribute('aria-pressed', b.dataset.tool === this.tool);
    this.tema.value = this.d.theme; this.chiusa.checked = this.d.closed; this.ink.checked = this.d.ink; this.annulla.disabled = !this.undo.length;
    const ok = !!buildArena(this.d); this.gioca.disabled = !ok;
    this.nota.textContent = ok ? this.full ? 'Hai raggiunto il massimo per questo tipo di pezzo.' : TOOLS.find((t) => t.id === this.tool).tip : 'Serve almeno un appoggio sicuro: disegna un blocco o un righello.';
    this.full = false;
  }

  at(e) { const r = this.canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; }
  obj(h) { return h.i === undefined ? this.d[h.type] : this.d[h.type][h.i]; }
  hit(x, y) {
    const d = this.d, i = d.spawns.findIndex(([a, b]) => Math.abs(a - x) < 24 && y > b - 100 && y < b + 10);
    if (i >= 0) return { type: 'spawns', i };
    const c = d.spinners.findIndex((s) => Math.hypot(s.x - x, s.y - y) < 40); if (c >= 0) return { type: 'spinners', i: c };
    const r = d.ripari.findIndex((q) => x > q.x - 8 && x < q.x + (q.k === 'banco' ? 84 : 54) + 8 && y > q.y - 92 && y < q.y + 6); if (r >= 0) return { type: 'ripari', i: r };
    const o = d.porte.findIndex(([a, b]) => Math.abs(a - x) < 32 && y > b - 116 && y < b + 6); if (o >= 0) return { type: 'porte', i: o };
    const box = (k, up, dn) => { for (let n = d[k].length - 1; n >= 0; n--) { const s = d[k][n]; if (x > s.x - 8 && x < s.x + s.w + 12 && y > s.y - up && y < s.y + (dn ?? s.h) + 10) return n; } return -1; };
    for (const [k, up, dn] of [['plats', 10, 20], ['spikes', 54, 0], ['solids', 4]]) { const n = box(k, up, dn); if (n >= 0) return { type: k, i: n }; }
    const D = d.desk; if (D && x > D.x - 8 && x < D.x + D.w + 12 && y > D.y - 4 && y < D.y + D.h + 10) return { type: 'desk' };
    if (d.wiper && x < 150 && y > d.wiper.y - 125 && y < d.wiper.y + 10) return { type: 'wiper' };
    const f = box('fans', 0); return f >= 0 ? { type: 'fans', i: f } : null;
  }

  down(e) {
    if (!this.open || this.drag) return;
    e.preventDefault(); document.activeElement?.blur?.(); try { this.canvas.setPointerCapture(e.pointerId); } catch { /* */ }
    const [x, y] = this.at(e), h = this.hit(x, y);
    if (this.tool === 'cancella') { if (h && h.type !== 'spawns') this.change((d) => { if (h.i === undefined) d[h.type] = null; else d[h.type].splice(h.i, 1); }); return; }
    if (this.tool === 'sposta') {
      if (!h) return;
      const o = this.obj(h), p = Array.isArray(o) ? { x: o[0], y: o[1] } : o;
      this.undo.push(JSON.stringify(this.d));
      this.drag = { h, o, dx: x - p.x, dy: y - p.y, size: !!o.w && x > o.x + o.w - 22 && (!['solids', 'desk', 'fans'].includes(h.type) || y > o.y + o.h - 30) };
      return;
    }
    if (this.tool === 'cancellino') { this.change((d) => { d.wiper = { y: snap(y) }; }); return; }
    if (this.tool === 'riparo') { if (this.d.ripari.length >= LIMITS.ripari) { this.full = true; this.paint(); return; } const k = this.d.ripari.length % 2 ? 'banco' : 'libri', g = support(this.d, x, y); if (g === null) { this.paint(); return; } this.change((d) => d.ripari.push({ x: snap(x - 30), y: g, k })); return; }
    if (this.tool === 'porta') { const g = support(this.d, x, y); if (g === null) { this.paint(); return; } this.change((d) => { if (d.porte.length > 1) d.porte.shift(); d.porte.push([snap(x), g]); }); return; }
    const kind = { blocco: 'solids', punte: 'spikes', compasso: 'spinners', ventilatore: 'fans', cattedra: 'desk' }[this.tool] || 'plats';
    if (kind !== 'desk' && this.d[kind].length >= LIMITS[kind]) { this.full = true; this.paint(); return; }
    if (kind === 'spinners') { this.change((d) => d.spinners.push({ x, y })); return; }
    this.drag = { make: kind, x0: snap(x), y0: snap(y), x: snap(x), y: snap(y) };
  }
  move(e) {
    if (!this.open || !this.drag) return;
    const g = this.drag, [x, y] = this.at(e);
    if (g.make) { g.x = snap(x); g.y = snap(y); return; }
    if (Array.isArray(g.o)) { g.o[0] = snap(x - g.dx); g.o[1] = snap(y - g.dy); return; }
    if (g.h.type === 'wiper') { g.o.y = snap(y - g.dy); return; }
    if (g.size) { g.o.w = Math.max(40, snap(x - g.o.x)); if (['solids', 'desk', 'fans'].includes(g.h.type)) g.o.h = Math.max(40, snap(y - g.o.y)); } else { g.o.x = snap(x - g.dx); g.o.y = snap(y - g.dy); }
    this.rebuild();
  }
  up() {
    const g = this.drag; this.drag = null; if (!g || !this.open) return;
    if (!g.make) {
      if (g.h.type === 'spawns') { const y = support(this.d, g.o[0], g.o[1]); if (y !== null) g.o[1] = y; }
      if (g.h.type === 'porte') { const y = support(this.d, g.o[0], g.o[1]); if (y !== null) g.o[1] = y; } if (g.h.type === 'ripari') { const y = support(this.d, g.o.x + 30, g.o.y); if (y !== null) g.o.y = y; }
      this.clean(); this.commit(); this.rebuild(); this.paint(); return;
    }
    const r = this.rect(g); this.change((d) => { if (g.make === 'desk') d.desk = r; else d[g.make].push(r); });
  }
  rect(g) {
    if (g.make === 'fans') { const up = Math.abs(g.y - g.y0) >= Math.abs(g.x - g.x0); return { x: Math.min(g.x0, g.x) - (up && Math.abs(g.x - g.x0) < 80 ? 100 : 0), y: Math.min(g.y0, g.y) - (!up && Math.abs(g.y - g.y0) < 80 ? 90 : 0), w: Math.max(up ? 200 : 80, Math.abs(g.x - g.x0)), h: Math.max(up ? 80 : 180, Math.abs(g.y - g.y0)), dir: up ? 'su' : g.x < g.x0 ? 'sx' : 'dx' }; }
    if (g.make === 'desk') return { x: Math.min(g.x0, g.x), y: Math.min(g.y0, g.y), w: Math.max(Math.abs(g.x - g.x0), 280), h: Math.max(Math.abs(g.y - g.y0), 100) };
    const small = Math.abs(g.x - g.x0) < 40, x = Math.min(g.x0, g.x), w = small ? (g.make === 'solids' ? 200 : 180) : Math.abs(g.x - g.x0), y = g.make === 'solids' ? Math.min(g.y0, g.y) : g.y0;
    return { x, y, w, ...(g.make === 'solids' && { h: Math.max(40, Math.abs(g.y - g.y0) || 60) }), ...(g.make === 'plats' && { kind: this.tool }) };
  }

  draw(dt) {
    this.renderer.draw(this.fake, dt, 1);
    const c = this.renderer.ctx, r = this.renderer, th = r.th;
    this.d.spawns.forEach(([x, y], i) => {
      const ok = support(this.d, x, y) !== null, f = { x, y, vx: 0, vy: 0, facing: x < W / 2 ? 1 : -1, onGround: ok, runPhase: 0, aimX: 1, aimY: 0, atk: null, stun: 0, broken: 0, slot: i }, col = th.chalk ? INKS[i].chalk : INKS[i].ink;
      c.globalAlpha = ok ? 0.75 : 0.35; drawPose(c, pose(f, r.time), { color: col, paper: th.paper, hat: 0, facing: f.facing, seed: i }); c.globalAlpha = 1;
      r.label(c, ok ? `Partenza ${i + 1}` : 'Nel vuoto: la sposto io', x, y - 106, col);
    });
    if (this.d.porte.length === 1) { const [x, y] = this.d.porte[0]; r.paintPorta(c, [x, y], 0); r.label(c, 'Manca l’altra porta', x, y - 130, '#7d2bb5'); }
    if (this.d.wiper) { const y = this.d.wiper.y; c.globalAlpha = 0.6; c.fillStyle = '#c98a4b'; c.strokeStyle = th.line; c.lineWidth = 3; c.beginPath(); c.roundRect(40, y - 120, 90, 66, 8); c.fill(); c.stroke(); c.fillStyle = '#5a6475'; c.beginPath(); c.roundRect(35, y - 60, 100, 60, 5); c.fill(); c.stroke(); c.setLineDash([16, 12]); c.beginPath(); c.moveTo(150, y - 60); c.lineTo(W - 60, y - 60); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    for (const f of this.d.fans) { c.strokeStyle = '#5aa9e6'; c.lineWidth = 2; c.setLineDash([8, 8]); c.strokeRect(f.x, f.y, f.w, f.h); c.setLineDash([]); }
    const g = this.drag;
    c.strokeStyle = th.red; c.lineWidth = 3; c.setLineDash([10, 8]);
    if (g?.make) { const q = this.rect(g); c.strokeRect(q.x, q.y - (g.make === 'spikes' ? 50 : 0), q.w, g.make === 'spikes' ? 50 : q.h || 20); }
    c.setLineDash([]);
    if (this.tool === 'sposta') { c.fillStyle = th.red; for (const s of [...this.d.solids, ...this.d.plats, ...this.d.spikes, ...this.d.fans, ...(this.d.desk ? [this.d.desk] : [])]) { c.beginPath(); c.arc(s.x + s.w - 4, s.y + (s.h ?? 20) - 4 - (this.d.spikes.includes(s) ? 20 : 0), 7, 0, 7); c.fill(); } }
  }
}
