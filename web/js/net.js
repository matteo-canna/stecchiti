// Collegamento schermo <-> telefoni, con due strade equivalenti:
//  - "lan": il server locale (server.js) smista via WebSocket;
//  - "p2p": pagina statica online, WebRTC diretto (PeerJS serve solo a presentarsi).
// "off" è la modalità senza telefoni (anteprime).
const LETTERS = 'BCDFGHJKLMNPQRTVWXZ';
const PREFIX = 'stecchiti-v1-';
export const DEAD_AFTER = 4500; // ms senza notizie: scollegato

const rnd = (n) => { const a = new Uint32Array(n); crypto.getRandomValues(a); return [...a]; };
export const newCode = () => rnd(5).map((v) => LETTERS[v % LETTERS.length]).join('');
export const newId = () => rnd(3).map((v) => v.toString(36)).join('');
// Ricaricando lo schermo la stanza resta la stessa, così nessuno deve inquadrare di nuovo il codice.
function savedRoom() {
  try { const r = JSON.parse(sessionStorage.getItem('stecchiti.stanza')); if (r && /^[A-Z]{5}$/.test(r.code) && r.key) return { ...r, old: true }; } catch { /* prima volta */ }
  return { code: newCode(), key: newId(), old: false };
}
const saveRoom = (r) => { try { sessionStorage.setItem('stecchiti.stanza', JSON.stringify({ code: r.code, key: r.key })); } catch { /* fa niente */ } };
const peerOptions = () => ({ debug: 0, ...(window.STECCHITI_PEER || {}) }); // per usare un proprio server PeerJS
export const cleanCode = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

// Canale veloce per i comandi: può perdere pezzi ma non aspetta mai, così un disturbo del Wi-Fi non blocca tutto. Il canale sicuro resta e fa da riserva.
function veloce(dc, onText) { try { const ch = dc.peerConnection.createDataChannel('comandi', { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 }); if (onText) ch.onmessage = (e) => { if (typeof e.data === 'string') onText(e.data); }; return ch; } catch { return null; } }

let peerLib;
function loadPeer() {
  peerLib ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'vendor/peerjs.min.js'; s.onload = () => (window.Peer ? ok(window.Peer) : no(new Error('peerjs'))); s.onerror = () => no(new Error('peerjs'));
    document.head.append(s);
  }).catch((e) => { peerLib = null; throw e; });
  return peerLib;
}

async function serverInfo() {
  try {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 2500);
    const r = await fetch('api/info', { signal: c.signal, cache: 'no-store' });
    clearTimeout(t);
    const j = r.ok ? await r.json() : null;
    return j?.app === 'stecchiti' ? j : null;
  } catch { return null; }
}
export async function detectMode() {
  if (document.querySelector('meta[name="stecchiti-net"][content="off"]')) return { mode: 'off' };
  const statico = window.STECCHITI_PEER || location.hostname.endsWith('.github.io') ||
    document.querySelector('meta[name="stecchiti-net"][content="p2p"]');
  const info = statico ? null : await serverInfo();
  if (info) return { mode: 'lan', info };
  return { mode: typeof RTCPeerConnection === 'undefined' ? 'off' : 'p2p' };
}
const wsURL = (q) => { const u = new URL('ws', location.href); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; u.search = new URLSearchParams(q); return u; };

/** Lato schermo. cb: onOpen(id), onMsg(id, msg), onClose(id), onStatus('ok'|'cerco'|'errore') */
export async function createHost(cb) {
  const { mode, info } = await detectMode();
  const room = savedRoom(); let code = room.code; saveRoom(room);
  const base = () => {
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    const u = new URL('pad.html', local && info?.lan ? info.lan + '/' : location.href);
    u.search = ''; u.hash = code; return u.href;
  };
  if (mode === 'off') return { mode, code: null, url: null, send() {}, close() {}, call() {} };

  if (mode === 'lan') {
    const key = room.key; let ws, wait = 400, known = new Set();
    const open = () => {
      ws = new WebSocket(wsURL({ role: 'host', room: code, key }));
      ws.onopen = () => { wait = 400; cb.onStatus('ok'); };
      ws.onmessage = (ev) => {
        const m = JSON.parse(ev.data);
        if (m.e === 'open') { known.add(m.c); cb.onOpen(m.c); } else if (m.e === 'close') { known.delete(m.c); cb.onClose(m.c); } else cb.onMsg(m.c, m.d);
      };
      ws.onclose = (ev) => { if (ev.code === 4002) return cb.onStatus('altrove'); for (const c of known) cb.onClose(c); known.clear(); cb.onStatus('cerco'); setTimeout(open, wait); wait = Math.min(5000, wait * 1.7); };
    };
    open();
    const tx = (o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
    return { mode, code, url: base(), send: (c, d) => tx({ c, d }), close: (c) => tx({ c, e: 'close' }), call() {} };
  }

  const Peer = await loadPeer(), conns = new Map(); let peer, n = 1;
  await new Promise((ok) => {
    let started = false, again = room.old ? 5 : 0;
    const open = () => {
      peer = new Peer(PREFIX + code, peerOptions());
      peer.on('open', () => { cb.onStatus('ok'); if (!started) { started = true; ok(); } });
      peer.on('connection', (dc) => {
        const id = n++;
        const testo = (d) => { if (d.length > 8192) return; let m; try { m = JSON.parse(d); } catch { return; } cb.onMsg(id, m); };
        dc.on('open', () => { conns.set(id, dc); if (dc.metadata?.r !== 'guarda') veloce(dc, (d) => { if (conns.has(id)) testo(d); }); cb.onOpen(id, { guarda: dc.metadata?.r === 'guarda' }); });
        dc.on('data', (d) => { if (typeof d === 'string') testo(d); else cb.onMsg(id, d); });
        const bye = () => { if (conns.delete(id)) cb.onClose(id); };
        dc.on('close', bye); dc.on('error', bye);
      });
      // Se cade solo il servizio di presentazione, chi è già dentro continua a giocare.
      peer.on('disconnected', () => { if (!peer.destroyed) { cb.onStatus('cerco'); setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); } });
      peer.on('error', (e) => {
        if (e.type === 'unavailable-id' && !started) { peer.destroy(); if (again-- > 0) setTimeout(open, 1200); else { code = room.code = newCode(); saveRoom(room); open(); } return; }
        if (['network', 'server-error', 'socket-error', 'socket-closed', 'browser-incompatible'].includes(e.type)) {
          cb.onStatus('errore');
          if (!started) { peer.destroy(); setTimeout(open, 4000); }
        }
      });
    };
    open();
  });
  return { mode, code, url: base(), send: (c, d) => { const dc = conns.get(c); if (dc?.open) dc.send(JSON.stringify(d)); }, close: (c) => conns.get(c)?.close(),
    /** Manda a uno schermo lontano quello che si vede e si sente. */
    call(c, stream, tune) { const dc = conns.get(c); if (!dc) return; const mc = peer.call(dc.peer, stream); if (!mc) return; dc.on('close', () => mc.close()); const pc = mc.peerConnection; pc?.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'connected') tune?.(pc); }); } };
}

/** Lato telefono: si ricollega da solo. onState: 'collego' | 'dentro' | 'assente' | 'errore'. Con cb.onStream è uno schermo lontano, che riceve anche il video. */
export function createPad(code, cb) {
  let link = null, alive = 0, stop = false, wait = 500, timer, tries = 0, peer = null, mode = null, gen = 0;
  const up = (send, close, fast = null) => { link = { send, close, fast }; rtt = null; alive = performance.now(); wait = 500; tries = 0; cb.onState('dentro'); };
  const down = (why) => {
    link = null; if (stop) return;
    tries++; cb.onState(why === 'assente' ? 'assente' : tries > 3 ? 'errore' : 'collego');
    clearTimeout(timer); timer = setTimeout(open, wait); wait = Math.min(4000, wait * 1.6);
  };
  let rtt = null;
  const got = (raw) => { alive = performance.now(); let m = raw; if (typeof raw === 'string') { try { m = JSON.parse(raw); } catch { return; } } if (m?.t === 'pong') { if (Number.isFinite(m.n)) { const v = alive - m.n; rtt = rtt === null ? v : rtt * 0.6 + v * 0.4; cb.onRtt?.(Math.round(rtt)); } } else if (m) cb.onMsg(m); };

  async function open() {
    const my = ++gen; let ended = false;
    const end = (why) => { if (ended || my !== gen) return; ended = true; down(why); };
    if (!mode) mode = (await detectMode()).mode;
    if (stop || my !== gen) return;
    if (cb.onStream && mode !== 'p2p') return cb.onState('locale');
    if (mode === 'lan') {
      const ws = new WebSocket(wsURL({ role: 'pad', room: code }));
      ws.onopen = () => { if (my === gen) up((d) => { if (ws.readyState === 1) ws.send(JSON.stringify(d)); }, () => ws.close()); };
      ws.onmessage = (e) => { if (my === gen) got(e.data); };
      ws.onclose = (e) => end(e.code === 4004 ? 'assente' : 'giù');
    } else {
      let Peer; try { Peer = await loadPeer(); } catch { mode = null; return end('giù'); }
      if (stop || my !== gen) return;
      peer?.destroy();
      const p = (peer = new Peer(peerOptions()));
      const t = setTimeout(() => end('giù'), 12000);
      p.on('open', () => {
        if (my !== gen) return;
        const dc = p.connect(PREFIX + code, { reliable: true, serialization: 'raw', ...(cb.onStream && { metadata: { r: 'guarda' } }) });
        dc.on('open', () => { clearTimeout(t); if (my !== gen) return; const ch = cb.onStream ? null : veloce(dc); up((d) => { if (dc.open) dc.send(JSON.stringify(d)); }, () => dc.close(), (d) => { if (ch?.readyState === 'open' && ch.bufferedAmount < 4000) ch.send(JSON.stringify(d)); }); });
        dc.on('data', (d) => { if (my === gen) got(d); });
        dc.on('close', () => end('giù')); dc.on('error', () => end('giù'));
      });
      p.on('call', (mc) => { if (my !== gen || !cb.onStream) return mc.close(); mc.answer(); mc.on('stream', (s) => { if (my === gen) cb.onStream(s); }); });
      p.on('error', (e) => { clearTimeout(t); if (e.type !== 'disconnected') end(e.type === 'peer-unavailable' ? 'assente' : 'giù'); });
    }
  }
  const beat = setInterval(() => {
    if (!link) return;
    link.send({ t: 'ping', n: Math.round(performance.now() * 10) / 10, r: rtt === null ? null : Math.round(rtt) });
    if (performance.now() - alive > DEAD_AFTER) { const l = link; gen++; link = null; l.close(); down('giù'); }
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !link && !stop) { clearTimeout(timer); wait = 500; open(); } });
  cb.onState('collego'); open();
  return { send: (d) => link?.send(d), /** Comandi: su tutti e due i canali, vale il primo che arriva. */ svelto(d) { if (!link) return; try { link.fast?.(d); } catch { /* resta quello sicuro */ } link.send(d); }, get up() { return !!link; }, stop() { stop = true; gen++; clearInterval(beat); clearTimeout(timer); link?.close(); peer?.destroy(); } };
}

export function codicePartita(form, campo, errore, collega) {
  const reset = () => { campo.value = cleanCode(campo.value); campo.removeAttribute('aria-invalid'); errore.textContent = ''; };
  campo.oninput = reset;
  form.onsubmit = (e) => {
    e.preventDefault(); reset();
    if (campo.value.length >= 4) return collega(campo.value);
    errore.textContent = 'Scrivi da 4 a 8 caratteri, per esempio BCDFG.';
    campo.setAttribute('aria-invalid', 'true'); campo.focus();
  };
}
