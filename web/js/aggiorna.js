// Tiene il gioco salvato sul dispositivo (sw.js) e passa alla versione nuova solo quando nessuno sta giocando.
export async function avvia(libero, avviso = null) {
  if (!('serviceWorker' in navigator) || (location.protocol !== 'https:' && !window.STECCHITI_SW)) return;
  try {
    const had = !!navigator.serviceWorker.controller, reg = await navigator.serviceWorker.register('sw.js'); let done = false, voluto = false; const usa = () => { voluto = true; reg.waiting?.postMessage('vai'); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done && (voluto || libero())) { done = true; location.reload(); } });
    setInterval(() => { if (reg.waiting && libero()) reg.waiting.postMessage('vai'); else avviso?.(reg.waiting && had ? usa : null); }, 3000);
    setInterval(() => reg.update().catch(() => {}), 10 * 60 * 1000);
  } catch { /* si gioca lo stesso, scaricando ogni volta */ }
}
