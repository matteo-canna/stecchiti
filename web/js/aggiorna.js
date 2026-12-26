// Tiene il gioco salvato sul dispositivo (sw.js) e passa alla versione nuova solo quando nessuno sta giocando.
export async function avvia(libero) {
  if (!('serviceWorker' in navigator) || (location.protocol !== 'https:' && !window.STECCHITI_SW)) return;
  try {
    const had = !!navigator.serviceWorker.controller, reg = await navigator.serviceWorker.register('sw.js'); let done = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done && libero()) { done = true; location.reload(); } });
    setInterval(() => { if (reg.waiting && libero()) reg.waiting.postMessage('vai'); }, 3000);
  } catch { /* si gioca lo stesso, scaricando ogni volta */ }
}
