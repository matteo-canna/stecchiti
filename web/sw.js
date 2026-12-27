// Generato da strumenti/sw.mjs: non modificare a mano.
// Il gioco si apre dalla copia salvata sul dispositivo; una versione nuova si scarica tutta insieme e si usa dalla volta dopo.
const V = 'stecchiti-c6f8e0f159fd';
const FILES = ["controller.webmanifest","fonts/londrina-solid-latin-400-normal.woff2","fonts/londrina-solid-latin-900-normal.woff2","fonts/patrick-hand-latin-400-normal.woff2","guarda.html","icone/180.png","icone/192.png","icone/512.png","index.html","js/aggiorna.js","js/album.js","js/ambiente.js","js/anno.js","js/arenas.js","js/armi.js","js/audio.js","js/boss.js","js/bot.js","js/campionato.js","js/carriera.js","js/comandi.js","js/commento.js","js/config.js","js/custom.js","js/dialoghi.js","js/diario.js","js/editor.js","js/eroi.js","js/eroidraw.js","js/festa-ui.js","js/festa.js","js/foto.js","js/giorno.js","js/guarda.js","js/inglese.js","js/lingua.js","js/looks.js","js/main.js","js/match.js","js/mondiale.js","js/music.js","js/net.js","js/pad.js","js/padlayout.js","js/pagella.js","js/poteri.js","js/professori.js","js/profilo.js","js/render.js","js/replay.js","js/ritmo.js","js/scansiona.js","js/scuola.js","js/sessione.js","js/sim.js","js/spedizione.js","js/stickman.js","js/torneo.js","js/tuoi.js","js/video.js","js/voce.js","js/volo.svg","pad.html","quaderno.css","schermo.webmanifest","style.css","vendor/peerjs.min.js","vendor/qrcode.mjs"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('stecchiti-') && k !== V).map((k) => caches.delete(k))))));
self.addEventListener('message', (e) => { if (e.data === 'vai') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), base = new URL('./', self.location.href); if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const f = u.pathname.slice(base.pathname.length) || 'index.html'; if (!FILES.includes(f)) return;
  e.respondWith(caches.open(V).then((c) => c.match(new URL(f, base).href)).then((r) => r || fetch(e.request)));
});
