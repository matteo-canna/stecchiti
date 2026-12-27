# Stecchiti!

Picchiaduro per 1-8 giocatori con omini scarabocchiati su un quaderno. Lo schermo grande è l'arena, ogni telefono è un controller: si entra inquadrando il codice QR.

**Gioca subito:** https://matteo-canna.github.io/stecchiti/ (aprilo sullo schermo grande, poi inquadra il QR con i telefoni)

## Giocare in casa, senza internet (Mac, Windows, Linux)

Serve [Node.js](https://nodejs.org) 18 o più recente. Dalla cartella del gioco:

    npm ci
    npm start

Apri http://localhost:3000 sullo schermo grande. Computer e telefoni devono stare **sulla stessa rete Wi-Fi**; se il Mac chiede di accettare connessioni in entrata, rispondi "Consenti". Le reti "ospiti" spesso bloccano i dispositivi tra loro.

## Entrare in una partita

- **Con la fotocamera del telefono**: inquadra il QR sullo schermo grande e sei dentro. La prima volta crei il tuo omino, dalle volte dopo entri subito.
- **Dal sito**: apri https://matteo-canna.github.io/stecchiti/ sul telefono. Da lì puoi inquadrare il QR con un pulsante, oppure scrivere le cinque lettere del codice della stanza, che stanno sotto il QR. Se la fotocamera non si può usare (per esempio con il server di casa, che non è in https) basta fare una foto al QR.
- «Esci dalla partita» è nelle impostazioni del telefono, scheda «Altro». «Usa questo dispositivo come schermo grande» apre il gioco sul telefono stesso.

## Comandi

| Telefono | Tastiera | Cosa fa |
|---|---|---|
| Levetta | WASD o frecce | Muovi e mira; giù per scendere da un righello |
| Salta | Spazio | Salto, doppio salto, salto dal muro |
| Colpisci | F | Pugno, pugno, calcio; in aria calcio volante; con un'arma la usa |
| Para | G | Ferma i colpi davanti; al momento giusto stordisce o rimanda i proiettili |
| Lancia | H | Scaglia l'arma; vicino a un'altra arma la scambia |
| Due colpetti di levetta dalla stessa parte | Due volte A o D | Schivata: uno scatto in cui non ti colpisce niente |
| Tieni premuto Colpisci, poi lascia | F tenuto | Colpo caricato (mani nude, spada, mazza): più forte e sfonda la guardia |
| Mossa | J | La mossa speciale scelta sul telefono, poi si ricarica |
| Faccina, poi Balla, Ridi, Saluta o Dormi | 1, 2, 3, 4 | Provocazione: si interrompe appena ti muovi o ti colpiscono |
| Pausa | P o Esc | Ferma la partita per tutti; chiunque può riprenderla |

Le armi si raccolgono passandoci sopra. Se il round va per le lunghe suona la campanella e sale l'inchiostro rosso. Tra un round e l'altro si rivedono solo i colpi più belli, e sempre quello che decide la partita.

Dal pulsante in alto a destra sul telefono si aprono le **impostazioni**, in tre schede: Comandi (levetta a sinistra o a destra, sensibilità, grandezza e distanza dei pulsanti), Suoni (suoni, vibrazione, il tuo urlo) e Altro. Da lì si aprono anche **i tuoi record** e si può mettere **l'icona sulla schermata Home** (su iPhone è l'unico modo per giocare a tutto schermo). Toccando il proprio nome in alto, lo schermo grande mostra dov'è il tuo omino. Le tre tacche accanto dicono quanto è veloce il collegamento. Restano salvate su quel telefono.

## Prima della partita

Mentre si aspetta ci si può già picchiare: ognuno ha la vita sopra il nome e, a ogni colpo, quanto ha perso. In partita la vita sta solo in alto.

## Che si gioca

**Gioca subito** sceglie tutto da solo e insegna una cosa nuova a ogni round. Altrimenti si sceglie come stare insieme (tutti contro tutti, a squadre, tutti insieme) e poi il gioco:

- **Botte**: vince il round chi resta in piedi.
- **Re della cattedra**: conta il tempo passato da soli sopra la cattedra; chi viene steso ritorna. Se lassù ci sono più squadre, comanda chi c'è da più tempo ma i secondi vanno a metà. Ogni tanto la cattedra si sposta. Dopo un minuto il tempo vale doppio, dopo quasi due il triplo.
- **Contagio** (da 3 giocatori): uno comincia malato, a turno. Chi viene steso si ammala, torna in gioco dall'altra parte e può usare solo le mani. Fa punto l'ultimo sano; dopo un minuto, tutti quelli ancora sani.
- **Caccia all'eroe** (da 3 giocatori): a turno uno è un supereroe per tutto il round, con più vita quanti più sono gli altri, che devono stenderlo insieme; in sette o otto gli eroi sono due. Se resiste 60 secondi o li stende tutti vince lui, e vale due punti. Chi ha inventato un supereroe fa il suo.
- **Corsa a ostacoli**: quattro piani di compassi, matite e banchi che si ribaltano. Vince il round chi arriva primo alla campanella; chi viene steso riparte dal suo piano.
- **Ruba lo zaino**: due squadre; si prende lo zaino degli altri e lo si porta dalla propria parte. Se chi ce l'ha viene steso, lo zaino resta a terra per qualche secondo.
- **Scorta la gemma**: due squadre e una gemma in mezzo, da portare alla base del proprio colore. Chi la tiene va piano e non può sparare; con Lancia la lascia a terra, così un compagno la riprende.
- **Palla avvelenata**: due squadre divise da una linea. Colpisci tira la palla; chi viene colpito esce. Chi la para al momento giusto la prende al volo: esce chi ha tirato e rientra un compagno. Dopo 32 secondi la linea sparisce.
- **L'anno scolastico**: due anni da dieci mesi, tutte sfide da affrontare insieme: ondate di bulli, cattedre da tenere, zaini da riprendere, fughe dal bidello e professori, nel secondo anno anche due alla volta. Superato un mese si apre il successivo; voti e progressi restano in quel browser. Dopo due bocciature di fila sullo stesso mese si può riprovare con un aiuto: più vite, ma il voto si ferma a 8.
- **I professori**: i quattro dell'anno scolastico (matematica, ginnastica, scienze, Preside) e il Supplente, che a metà vita rompe una gemma e si trasforma in un supereroe, da sfidare quando si vuole. Ogni attacco si annuncia; una parata perfetta sul righello, o sulla carica di quello di ginnastica, li stordisce. Chi viene steso torna finché ci sono vite. Con «Lo guida uno di voi» il professore lo fa un giocatore, a turno: levetta per muoversi e quattro mosse sui quattro pulsanti, ognuna con la sua ricarica. Dal telefono si può **creare un professore**: faccia, nome, colore e quattro mosse. Resta nel browser dello schermo grande e con «Condividi» diventa un link.
- **Sfida del giorno**: ricavata dalla data, quindi uguale per tutti: tipo di sfida, arena, mutatori e professore. Alla fine c'è un punteggio e un risultato da copiare o mandare.

Si gioca fino in otto (dalle regole si possono limitare i posti a 4 o 6): sopra i quattro le arene si allargano da sole. I bot hanno un carattere: c'è chi attacca sempre, chi scappa, chi arraffa le armi e chi para.

## Armi

Spada, mazza, tridente, martellone (batte anche per terra), motosega, pistola, fucile a pompa, mitra, balestra (inchioda per un attimo), laser (rimbalza), lanciafiamme, boomerang (se manca torna in mano), bazooka, bombe, mine.

**Da lontano**: revolver, fucile di precisione (pochi colpi, molto forti), lanciagranate, fucile elettrico (la scossa salta ai vicini), stelle ninja, raggio congelante (se insisti, chi è colpito si blocca) e missili a ricerca.

Per terra arrivano soprattutto armi da lontano: ne cade sempre una almeno ogni due, e la stessa arma non torna subito. Gli oggetti pazzi sono rari.

**Armi disegnate**: quando si crea l'omino, «Disegna un'arma». Quella che disegni cade nell'arena insieme alle altre, e può prenderla chiunque. La forma decide come colpisce: lunga arriva lontano, con tanto inchiostro fa più male ma è lenta. Nella sfida del giorno non ci sono.

## Furia

Ogni giocatore ha una barra che si riempie con il danno che fa (servono 140 punti) e resta carica da un round all'altro. Quando è piena, il primo colpo **a mani nude** che va a segno toglie il 90% della vita e la svuota. Dal momento in cui è piena ci sono **cinque secondi** per usarla: poi svanisce e si ricomincia da zero. Con un'arma in mano non scatta: prima va lanciata. Chi para si salva, ma resta con la guardia rotta.

**Linea di mira**: un tratteggio mostra dove andrà il colpo di chi gioca. **Ripari**: banchi rovesciati e pile di libri fermano i colpi finché reggono; chi ci sta attaccato ci spara sopra. **Porte**: in alcune arene più larghe, fatte per sparare, si entra da una e si esce dall'altra, e ci passano anche i proiettili.

**Armi e gemme**: dalle regole si sceglie quali armi cadono, quante, quanto dura un supereroe e quanto tempo c'è per rompere una gemma.

**Sedie, cestini e palloni** stanno per terra: vicino a uno si preme Lancia per prenderlo, poi Colpisci o Lancia per tirarlo. Le sedie fanno male, i cestini stordiscono, i palloni rimbalzano.

**Duello finale**: in Botte, quando in due (o le due squadre) sono a un punto dalla vittoria, si gioca in un'arena speciale con musica più veloce, senza gemme, imprevisti e mutatori.

**Regole pronte**: «Classica», «Solo armi», «Caos», «Tranquilla» e, con «Salva queste», la vostra. Cambiano solo come si combatte. Le cose nuove si spiegano da sole sullo schermo, le prime due volte che capitano.

## Gemme e supereroi

In Botte ogni tanto compare una **gemma**, una per volta. Ha una sua vita e sopra c'è scritto quale eroe contiene: chi dà l'ultimo colpo si trasforma in quell'eroe per **10 secondi**; a squadre si trasforma uno a caso dei suoi. Ci sono **15 secondi** per romperla: poi sparisce e non va a nessuno.

Gli eroi sono dieci: Cosmo, Temporale, Montagna, Chef Padella, Polpo, Cactus, Drago, Mago Cilindro, Lepre Turbo e Corsara. Ognuno ha vita, colpi e due abilità sue, sui pulsanti Mossa e Lancia; Cosmo e Drago volano tenendo premuto Salta. Si spengono dalle regole, «Gemme e supereroi». Nomi e numeri stanno in `web/js/eroi.js`, le abilità in `web/js/poteri.js`, i costumi in `web/js/eroidraw.js`.

Chi si trasforma tiene la vita che aveva, con un piccolo aiuto. Ogni tanto la gemma è **maledetta**, scura: chi la rompe colpisce più forte e corre di più, ma perde vita finché non passa. Chi stende un supereroe ha subito la Furia piena.

**Provarli e inventarli**: prima della partita, dal telefono, «Prova un supereroe». Con «Crea il tuo» si disegna la testa e si scelgono nome, colore, arma e due abilità: resta sul telefono, si manda agli amici con un link e in partita esce dalle gemme insieme agli altri (`web/js/tuoi.js`).

## Oggetti pazzi

Cadono insieme alle armi, su macchia rosa: **gomma** (cancella righelli e matite per qualche secondo), **colla** (chi ci passa resta appiccicato), **calamita** (strappa le armi agli avversari e le attira), **caffè** (corri e picchi più in fretta).

## Vestiti e urlo

Oltre ai cappelli ci sono i **vestiti** (scheda «Addosso»), da sbloccare allo stesso modo.

In Impostazioni → Suoni puoi registrare e condividere **il tuo urlo**. Dura un secondo e si sente quando stendi qualcuno, anche sugli schermi collegati da lontano. La registrazione rimane sul telefono. Per riusarla in un’altra partita attiva «Condividi l’urlo per questa partita». Puoi disattivarla in qualsiasi momento o cancellarla dal telefono. Per il microfono serve HTTPS o localhost.

## Talenti, fantasmi, imprevisti

- **Talento**: si sceglie sul telefono quando si crea l'omino. Molla (triplo salto), Roccia (più vita), Testa calda (Furia più veloce), Anguilla (schivate più spesso e più lunghe), Mani lunghe (armi con molti più colpi).
- **Mossa speciale**: una a testa. Gancio (ti porta su e lancia in aria), Scivolata (passa sotto ai colpi e fa lo sgambetto), Capriola (attraversa tutti e ruba un'arma), Piroetta (colpisce intorno e rimanda i proiettili), Schianto (fa tremare il pavimento). Si ricarica in 4,5-6 secondi.
- **Fantasmi**: nelle Botte chi viene steso vola per l'arena e con Colpisci fa BUU: spinge un po', ma non toglie vita.
- **Imprevisti**: a metà round salta la luce, scatta l'antincendio, passa il bidello col mocio, arriva la merenda o una verifica.

Si spengono dalle regole, voce «Extra».

## Pubblico

Chi trova la classe piena, o preme «Guardo e basta», entra nel pubblico: ogni pochi secondi vota dal telefono che cosa far cadere tra tre proposte (un'arma, un oggetto pazzo, una merenda che ridà 30 di vita o tre matite dal cielo). Vota anche chi è già stato steso, fino alla fine del round.

## Torneo e classifica

La **classifica** resta salvata in quel browser: un punto per ogni avversario che ti finisce dietro, due in più a chi vince la partita. Dalle regole si può scegliere un **torneo** di 3 o 5 partite, con una classifica a parte. I bot contano nei tornei ma non nella classifica generale.

«Copia il riepilogo», nella classifica, copia i numeri delle ultime partite (durata dei round, armi, KO, ritardo dei telefoni; nessun nome): servono a regolare il gioco.

## Salvataggi e creazioni

Chi entra a partita iniziata può partecipare al pubblico. I giocatori già presenti possono rientrare dopo una disconnessione. Alla finale, la pagella e la foto conservano partecipanti, voti e vincitori fino alla rivincita o al ritorno in classe.

Per eliminare un’arena, un professore o una squadra, oppure azzerare una classifica, premi due volte lo stesso pulsante entro tre secondi. Cambiando selezione la conferma riparte.

Quando importi un professore con un nome già usato o hai raggiunto il limite di otto, lo schermo mostra un’anteprima. Puoi salvare una copia se c’è spazio, scegliere chi sostituire o annullare. I vecchi codici restano leggibili. Per i tratti di oltre 254 punti serve la versione aggiornata anche su chi riceve il link.

## Campionato

«Altro», «Campionato»: squadre con nome e stemma che restano salvate da una serata all'altra. Ogni telefono sceglie la sua e può cambiarla toccando il pulsante con il nome della squadra prima di dare il pronto. Quando giocano almeno due squadre, chi vince la partita prende 3 punti e la seconda 1; le partite tutti insieme non contano. Se le squadre presenti sono due, nei giochi a squadre stanno una contro l'altra.

## Album di figurine

Venti imprese strane, dal vincere quasi senza vita al farsi stendere mentre si dorme. Le riconosce lo schermo grande e restano sul telefono: Impostazioni, Altro, Album di figurine.

## Mutatori

Bassa gravità, omini giganti, omini minuscoli, tutto al buio, pavimento bagnato, caffè per tutti, solo mani nude, pugni a molla, solo cecchini, solo esplosivi, un colpo solo. «A sorpresa» ne pesca uno diverso a ogni round; «Scelgo io» usa sempre quelli scelti, anche più di uno insieme.

## Cappelli da sbloccare

Tredici cappelli si sbloccano giocando (corse, contagi, danni con le armi disegnate, partite, KO, schivate, parate, provocazioni, Furia, danni, voto, torneo vinto, Professore battuto). I progressi restano sul telefono; toccando un cappello col lucchetto si legge che cosa manca.

## Da case diverse

Sul sito online, «Altro», «Giocate da case diverse» copia un link (`guarda.html#CODICE`). Chi lo apre sul suo computer vede e sente l'arena in diretta, e gioca inquadrando il codice con il suo telefono. Fino a tre schermi lontani. L'immagine viaggia come video da un computer all'altro, quindi arriva con un attimo di ritardo e dipende dalla velocità di invio di chi ospita; se una delle due reti blocca i collegamenti diretti, non funziona.

## Classifica mondiale

La classifica della sfida del giorno è facoltativa. Rimane nascosta finché mancano l’indirizzo o la configurazione dell’app.

1. Registra un’app web nel progetto Firebase e abilita [l’accesso anonimo](https://firebase.google.com/docs/auth/web/anonymous-auth).
2. Crea un Realtime Database in modalità bloccata. Prova e pubblica le [regole per proprietario](https://firebase.google.com/docs/database/security/rules-conditions) di `mondo/regole.json` prima di attivare i pulsanti.
3. In `web/js/config.js` imposta `MONDO` con l’URL HTTPS del database e `MONDO_APP` con i valori pubblici `apiKey`, `appId` e `projectId` dell’app. Tieni le credenziali amministrative fuori dal sito. Rigenera `web/sw.js`.

Solo al primo invio si carica l’SDK di autenticazione. Il record è associato all’utente anonimo del browser. Il server accetta miglioramenti del proprio record e verifica giorno, ora, intervalli e campi. I valori sono numerici e il nome della squadra proviene da due elenchi. Il punteggio resta calcolato sul dispositivo, quindi il server non può verificare ogni azione di gioco. Cancellare i dati del browser fa perdere l’identità anonima.

### Prova locale delle regole

Usa Node 22, Java e [Realtime Database Emulator](https://firebase.google.com/docs/rules/unit-tests). Con l’emulatore avviato su `127.0.0.1:19007` esegui `npm ci --prefix mondo` e `npm test --prefix mondo`. Il test azzera soltanto lo spazio locale `demo-stecchiti`. Gli avvisi `permission_denied` sono previsti per i tentativi da rifiutare. Per ripetere la verifica con il JAR ufficiale già scaricato, avvialo in un altro terminale con `java -jar firebase-database-emulator-v4.11.2.jar --host 127.0.0.1 --port 19007`.

## Lingua, telecamera e leggibilità

Ogni inchiostro ha un segno (cerchio, triangolo, stella…) accanto al nome, così ci si riconosce anche senza distinguere i colori. Dalle opzioni si possono avere le **scritte grandi**, per la TV lontana.

Il gioco parla italiano o inglese: sceglie da solo in base al browser, e si cambia dalle opzioni (schermo) o dalle impostazioni (telefono). La lingua cambia senza ricaricare la stanza. La telecamera si stringe quando chi lotta è vicino; si spegne dalle opzioni. Sui computer lenti il gioco abbassa da solo la risoluzione e ferma la telecamera, per restare fluido.

## Aprire più in fretta

Sul sito il gioco resta salvato sul dispositivo (`web/sw.js`), quindi si apre subito anche con una rete lenta. Una versione nuova si scarica in sottofondo e si usa dalla volta dopo. Per collegare i telefoni dal sito serve comunque internet. `web/sw.js` si rigenera con `node strumenti/sw.mjs` a ogni modifica in `web/`; se manca, `npm test` lo dice.

## Se qualcosa va storto

- Se la scheda del gioco viene nascosta, la partita va in pausa da sola. Finché si gioca lo schermo non si spegne.
- Dal secondo round delle partite competitive, lo schermo salva composizione, squadre e punti per 15 minuti. Dopo una ricarica «Riprendi la partita» ricrea tastiera e bot quando tutti i telefoni originali sono rientrati e ci sono abbastanza posti. Si riparte dall’inizio del round. Le partite guidate e quelle tutti insieme sono escluse.
- Un errore del programma non ferma il gioco: viene annotato, senza nomi, in «Copia il riepilogo».
- I comandi del telefono viaggiano su due canali: uno veloce, che non si blocca se il Wi-Fi perde un colpo, e uno sicuro. Vale il primo che arriva. Se il telefono è un po' in ritardo, i tempi di salto, parata e schivata si allargano di poco.

## Telecronaca e foto ricordo

La telecronaca usa la voce italiana del browser, se c'è, e una scritta in basso; si spegne dalle opzioni. A fine partita «Foto ricordo», sullo schermo e sui telefoni, trasforma la pagella e i tre premi scherzosi in un'immagine da salvare o condividere. «Video del KO» rigira il colpo più bello della partita in un video di circa cinque secondi. Il formato dipende dal browser dello schermo grande: MP4 se lo sa creare, altrimenti WebM, che alcuni iPhone non aprono.

## Prima di iniziare

- **Regole**: punti per vincere, Penne contro Matite (squadre, senza fuoco amico), oggetti pazzi, replay, torneo, mutatori.
- **Disegna un'arena**: blocchi, righelli, matite, compassi, banchi che si ribaltano, ventilatori, cancellino, ripari, porte, cattedra (così vale anche per il Re della cattedra) e partenze; si salva da sola in quel browser e compare come modalità «Le mie». Con **Condividi** diventa un link, un codice o un QR: il disegno è tutto lì dentro, quindi si apre su qualsiasi computer.
- **Disegna la faccia**: sul telefono, col dito, quando crei l'omino.

## Modalità

| | Arene | Campanella |
|---|---|---|
| Facile | Chiuse da muri e soffitto: non si cade fuori. Ventilatori e banchi che si ribaltano. Bot tranquilli | 70 secondi |
| Normale | Con il vuoto, le matite appuntite, l'inchiostro, i banchi che si ribaltano e il cancellino che passa | 50 secondi |
| Difficile | Righelli che si spezzano, compassi che girano, matite dal cielo, marea d'inchiostro. Bot svegli | 38 secondi |

## Online, senza server

`web/` è un sito statico: pubblicato in HTTPS, telefoni e schermo si collegano direttamente via WebRTC. Il servizio pubblico PeerJS serve solo a farli incontrare. Con molti giocatori conviene un server proprio: `server.js` serve il gioco e smista i messaggi, senza passare da PeerJS. Ci sono già `Dockerfile` e `render.yaml` per metterlo online; funziona anche dietro HTTPS. In questo modo i comandi passano dal server, quindi va scelto vicino a chi gioca.

Su GitHub Pages il gioco usa direttamente WebRTC. Per un altro sito statico si può indicare `<meta name="stecchiti-net" content="p2p">` nelle pagine. In assenza di indicazioni, la rilevazione del server di rete locale rimane automatica.

## Verifiche prima della pubblicazione

Il workflow di Pages esegue questi comandi su Node 22 prima di pubblicare il contenuto di `web/`.

    npm ci
    npm test
    npx playwright install --with-deps chromium webkit
    npm run e2e
    npm run e2e:webkit
    npm run scenari

Le prove in browser aprono server temporanei e profili isolati. La suite Chromium comprende rete locale, WebRTC, controller, audio, video, salvataggi e regressioni. WebKit ripete i percorsi a rischio. Le simulazioni ripetono i 94 scenari del report, le due nuove modalità e dieci partite aggiuntive di Ruba lo zaino con otto bot. Il controllo separato della classifica mondiale richiede l’emulatore locale.

## Com'è fatto

- `web/js/sim.js` regole e fisica, senza grafica; `arenas.js` arene; `match.js` round e punteggi; `bot.js` bot; `boss.js` i professori; `anno.js` l'anno scolastico; `diario.js` riepilogo tecnico; `giorno.js` sfida del giorno; `voce.js` urlo; `armi.js` armi disegnate; `video.js`, `spedizione.js` video del KO; `mondiale.js`, `config.js` classifica mondiale; `professori.js` professori inventati; `album.js` figurine; `campionato.js` campionato; `aggiorna.js` copia salvata sul dispositivo; `ritmo.js` qualità sui computer lenti; `comandi.js` comandi sui due canali; `lingua.js`, `inglese.js` traduzione; `commento.js` frasi della telecronaca; `foto.js` foto ricordo; `replay.js` replay; `pagella.js` voti e titoli; `custom.js` arene disegnate e codici per condividerle; `torneo.js` classifica e tornei; `carriera.js` cappelli da sbloccare
- `web/js/render.js`, `stickman.js`, `audio.js`, `music.js` disegno, suoni e musica; `editor.js` editor di arene
- `web/js/main.js` schermo grande, `sessione.js` ingressi, risultati e ripresa, `dialoghi.js` focus e conferme; `guarda.js` schermo lontano; `scansiona.js` lettura del QR; `pad.js` telefono; `padlayout.js` disposizione dei comandi; `net.js` collegamento (WebSocket o WebRTC)
- `server.js` server locale, riutilizzabile così com'è dentro l'app Mac

Test: `npm test` (regole), `node test/bilancia.mjs armi|mutatori|arene|prof|anno|cattedra|zaino|caratteri [partite] [seme]` (misura l'equilibrio con i bot), `node test/armi.mjs` (quanto vale ogni arma), `node test/caos.mjs [seme] [secondi]` (partite impazzite, per trovare errori), `node test/suoni.cjs` (quanto è forte ogni suono; le correzioni stanno in `audio.js`), `npm run e2e` (browser veri, richiede Playwright). Un testo nuovo va aggiunto anche in `inglese.js`: `npm test` si lamenta se manca il nome di un'arma, di un'arena o di una sfida.

## Festa

Dalla schermata principale scegli **Festa**, una prima prova e 10, 20 o 40 minuti di gioco attivo. I tempi di voto, pausa e replay si aggiungono alla durata. Ogni telefono può usare una carta per prova e votare la successiva entro 12 secondi. Anche lo schermo ha un voto. I bot riempiono la stanza fino a tre giocatori. Puoi attivare la difficoltà adattiva.

Una vittoria vale tre punti, sei nell’ultima prova. Chi recupera da almeno sei punti di svantaggio ottiene un punto extra per la vittoria. Una missione riuscita vale un punto. La Festa ha una classifica separata. Il pulsante Fine festa chiude la sessione dopo la prova in corso.

Le prove ambientali usano le dieci arene scolastiche dedicate. Per Disegna e combatti prepara prima l’arma sul telefono. Ruoli e quiz si leggono sul telefono. In Impostazioni puoi provare l’inclinazione sui dispositivi compatibili. Da I tuoi record puoi esportare la carriera. A fine partita Video 9:16 registra il KO in verticale quando il browser supporta la registrazione.

Prove riproducibili con `node --test test/festa.test.js` e `node test/festa.cjs lan`.

Nel profilo, tre partite al giorno danno 50 XP e 15 KO a settimana ne danno 150. La settimana riparte il lunedì. Salendo di livello cambiano il titolo e gli effetti cosmetici. La posizione sul telefono durante la Festa va da sinistra a destra, il numero accanto mostra i compagni rimasti in piedi.

In Ruba lo zaino e Scorta la gemma, dopo 90 secondi vince la squadra in vantaggio. In parità si continua fino al punto decisivo. Dal secondo 120 conta anche il danno totale come spareggio.

Video 9:16 monta fino a tre KO in un solo filmato. Prova il flusso con `node test/montaggio.cjs lan`. Il test `node --test test/matrice.test.js` misura il tempo della simulazione e controlla che i valori fisici restino finiti combinando armi, eroi, mutatori e ritardi diversi.

## Arene scolastiche

Premi **Arene** nella barra della schermata iniziale per scegliere una delle dieci mappe di Botte. **Rotazione normale** ripristina la selezione automatica. Il duello finale conserva la sua arena. La partita sospesa ricorda la mappa scelta.

- Nell’Aula magna puoi distruggere i banchi. In Biblioteca cadono libri.
- In Palestra il tappeto centrale fa rimbalzare. In Mensa si scivola e arrivano merende.
- In Laboratorio il conto alla rovescia indica dove avverrà la prossima esplosione. Nel Bagno sale l’acqua.
- Sul tetto soffiano raffiche alternate. Le frecce sullo Scuolabus preannunciano la frenata.
- Nel Corridoio salta per evitare gli studenti. Sul Quaderno resta a destra della gomma.

In Scorta la gemma il possesso ha la precedenza sugli altri suggerimenti. Le partenze e i rientri evitano il punto di raccolta della gemma. I test in `test/scuola.test.js` coprono il passaggio al compagno, le dieci arene con 2 e 8 bot e le traduzioni. Il test `node test/arene.cjs lan` verifica il selettore nel browser.
