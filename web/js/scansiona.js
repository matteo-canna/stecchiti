// Legge il QR della partita con la fotocamera del telefono. Dove il browser non sa leggere i QR da solo (iPhone) usa jsQR.
import { cleanCode } from './net.js';

export const CODICE = /^[A-Z0-9]{4,8}$/;
const CASA = /^(localhost|127(\.\d{1,3}){3}|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}|[\w-]+\.local)$/;
/** Che cosa c'è scritto nel QR: { code } se è una partita di questo sito, { url } se è una partita su un computer di casa, null se non c'entra. */
export function leggiQR(testo, qui = location.href) {
  const t = String(testo ?? '').trim(); if (/^[A-Z]{5}$/i.test(t)) return { code: t.toUpperCase() };
  let u; try { u = new URL(t); } catch { return null; } const code = cleanCode(u.hash.slice(1)), io = new URL(qui);
  if (!/^#[A-Za-z0-9]{4,8}$/.test(u.hash) || !CODICE.test(code) || !/\/(pad|guarda)\.html$/.test(u.pathname)) return null;
  if (u.origin === io.origin) return { code };
  return ['http:', 'https:'].includes(u.protocol) && CASA.test(u.hostname) ? { url: `${u.origin}${u.pathname.replace('guarda.html', 'pad.html')}#${code}` } : null;
}

let lettore = null;
/** Prepara chi legge: una funzione che da un canvas ritorna il testo, o null. */
function prepara() {
  lettore ||= (async () => {
    try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) { const d = new BarcodeDetector({ formats: ['qr_code'] }); return async (cv) => (await d.detect(cv))[0]?.rawValue ?? null; } } catch { /* si usa jsQR */ }
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jsqr.min.js'; s.onload = ok; s.onerror = () => { lettore = null; no(new Error('jsqr')); }; document.head.append(s); });
    return async (cv) => { const c = cv.getContext('2d', { willReadFrequently: true }), d = c.getImageData(0, 0, cv.width, cv.height); return window.jsQR(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' })?.data ?? null; };
  })();
  return lettore;
}
const copia = (cv, src, w, h, max) => { const k = Math.min(1, max / Math.max(w, h)); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k)); cv.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0, cv.width, cv.height); };

export const haFotocamera = () => !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia);
/** Apre la fotocamera nel <video> e chiama `trovato(testo)` a ogni QR letto, finché non ritorna true. Ritorna la funzione che chiude tutto. */
export async function inquadra(video, trovato) {
  const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); let vivo = true;
  const chiudi = () => { vivo = false; for (const t of st.getTracks()) t.stop(); video.srcObject = null; };
  try { video.srcObject = st; await video.play(); const leggi = await prepara(), cv = document.createElement('canvas');
    (async () => { while (vivo) { if (video.videoWidth) { copia(cv, video, video.videoWidth, video.videoHeight, 800); let t = null; try { t = await leggi(cv); } catch { /* fotogramma illeggibile */ } if (t && vivo && trovato(t)) return chiudi(); } await new Promise((ok) => setTimeout(ok, 120)); } })();
  } catch (e) { chiudi(); throw e; }
  return chiudi;
}
/** Legge il QR da una foto. */
export async function daFoto(file) { const leggi = await prepara(), url = URL.createObjectURL(file), img = new Image(); try { img.src = url; await img.decode(); const cv = document.createElement('canvas'); for (const max of [1000, 1800, 500]) { copia(cv, img, img.naturalWidth, img.naturalHeight, max); const t = await leggi(cv); if (t) return t; } return null; } finally { URL.revokeObjectURL(url); } }
