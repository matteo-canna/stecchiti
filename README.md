# Stecchiti!

Picchiaduro per 2-4 giocatori con omini scarabocchiati su un quaderno. Lo schermo grande è l'arena, ogni telefono è un controller: si entra inquadrando il codice QR.

**Gioca subito:** https://matteo-canna.github.io/stecchiti/ (aprilo sullo schermo grande, poi inquadra il QR con i telefoni)

## Giocare in casa, senza internet (Mac, Windows, Linux)

Serve [Node.js](https://nodejs.org) 18 o più recente. Dalla cartella del gioco:

    npm install
    npm start

Apri http://localhost:3000 sullo schermo grande. Computer e telefoni devono stare **sulla stessa rete Wi-Fi**; se il Mac chiede di accettare connessioni in entrata, rispondi "Consenti". Le reti "ospiti" spesso bloccano i dispositivi tra loro.

## Comandi

| Telefono | Tastiera | Cosa fa |
|---|---|---|
| Levetta | WASD o frecce | Muovi e mira; giù per scendere da un righello |
| Salta | Spazio | Salto, doppio salto, salto dal muro |
| Colpisci | F | Pugno, pugno, calcio; in aria calcio volante; con un'arma la usa |
| Para | G | Ferma i colpi davanti; al momento giusto stordisce o rimanda i proiettili |
| Lancia | H | Scaglia l'arma; vicino a un'altra arma la scambia |

Le armi si raccolgono passandoci sopra. Se il round va per le lunghe suona la campanella e sale l'inchiostro rosso.

Dal pulsante in alto a destra sul telefono si aprono le **impostazioni**: levetta a sinistra o a destra, sensibilità, grandezza e distanza dei pulsanti, vibrazione. Restano salvate su quel telefono.

## Modalità

| | Arene | Campanella |
|---|---|---|
| Facile | Chiuse da muri e soffitto: non si cade fuori. Bot tranquilli | 70 secondi |
| Normale | Con il vuoto, le matite appuntite e l'inchiostro | 50 secondi |
| Difficile | Righelli che si spezzano, compassi che girano, matite dal cielo, marea d'inchiostro. Bot svegli | 38 secondi |

## Online, senza server

`web/` è un sito statico: pubblicato in HTTPS, telefoni e schermo si collegano direttamente via WebRTC. Il servizio pubblico PeerJS serve solo a farli incontrare. A ogni push su `main` il workflow `pages.yml` esegue i test e aggiorna il sito.

## Com'è fatto

- `web/js/sim.js` regole e fisica, senza grafica; `arenas.js` arene; `match.js` round e punteggi; `bot.js` bot
- `web/js/render.js`, `stickman.js`, `audio.js` disegno e suoni
- `web/js/main.js` schermo grande; `pad.js` telefono; `padlayout.js` disposizione dei comandi; `net.js` collegamento (WebSocket o WebRTC)
- `server.js` server locale, riutilizzabile così com'è dentro l'app Mac

Test: `npm test` (regole), `npm run e2e` (browser veri, richiede Playwright).
