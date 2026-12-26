// Telecronaca: sceglie che cosa dire. Puro testo: la voce e la scritta le mette main.js.
import { WEAPONS } from './sim.js';
import { TEAMS } from './looks.js';
import { eroeDi } from './eroi.js';
import { cerca } from './lingua.js';
import { LINES_EN, ARMI_EN } from './inglese.js';

const ARMI = { spada: 'la spada', mazza: 'la mazza', tridente: 'il tridente', martello: 'il martellone', motosega: 'la motosega', balestra: 'la balestra', laser: 'il laser', lanciafiamme: 'il lanciafiamme', boomerang: 'il boomerang', mine: 'una mina', pistola: 'la pistola', pompa: 'il fucile a pompa', mitra: 'il mitra', bazooka: 'il bazooka', bombe: 'le bombe', mia: 'l’arma fatta in casa', palla: 'il pallone', revolver: 'il revolver', cecchino: 'il fucile di precisione', granate: 'il lanciagranate', elettro: 'il fucile elettrico', stelle: 'le stelle ninja', gelo: 'il raggio congelante', ricerca: 'un missile a ricerca', sedia: 'una sedia', cestino: 'il cestino', basket: 'il pallone da basket', solare: 'i raggi di sole', ombrello: 'l’ombrello', padella: 'la padella', neropolpo: 'il nero di polpo', pungiglioni: 'le spine', carte: 'le carte', sciabola: 'la sciabola', gomma: 'la gomma', colla: 'la colla' };
const L = {
  viaScorta: ['La gemma è in mezzo: chi la porta a casa?', 'Scortate chi tiene la gemma!'], viaDuello: ['È il duello finale! Adesso si fa sul serio!', 'Tutto in un round: silenzio in aula!'], gemmaPresa: ['{a} ha la gemma! Tutti addosso!', '{a} scappa con la gemma!'],
  viaCaccia: ['Un supereroe contro tutti: prendetelo!', 'Comincia la caccia!'], gemmaMale: ['Gemma maledetta! Chi la rompe diventa fortissimo, ma si consuma!', 'Attenti a quella gemma scura!'], male: ['{a} ha preso la maledizione!', '{a} è fortissimo, ma dura poco!'], cacciatore: ['{a} ha steso il supereroe {b}!', 'Che colpo, {a}! E adesso ha la Furia piena!'],
  gemma: ['Una gemma! Chi la rompe diventa un supereroe!', 'Guardate là: una gemma!'], eroe: ['{a} è diventato {q}! Si salvi chi può!', 'Attenzione: {a} adesso è {q}!'], eroefine: ['{a} torna uno di noi.', 'Fine dei superpoteri per {a}!'], furiaPersa: ['Troppo tardi, {a}: la Furia è svanita!', '{a} ci ha pensato troppo!'],
  contagio: ['{b} è contagiato! Tutti alla larga!', '{b} è diventato verde!', '{a} lo attacca a {b}!'], viaContagio: ['Qualcuno ha la febbre. Non fatevi prendere!', 'Tenete le distanze, gira un virus!'], viaCorsa: ['Alla campanella! Senza spingere sulle scale!', 'Chi esce per primo? Di corsa!'], arrivo: ['{a} suona la campanella!', '{a} è fuori, ci vediamo domani!'],
  via: ['Si comincia! Fuori i pugni!', 'Silenzio in aula… e invece no, botte!', 'Tutti in piedi, per ora!', 'Via! Che nessuno copi!', 'Suona la campanella, volano gli schiaffi!'],
  viaCattedra: ['La cattedra è libera. Chi se la prende?', 'Chi sale lassù comanda. Via!'],
  viaProf: ['Attenti: entra {p}!', 'Tutti in piedi, arriva {p}!'],
  viaAnno: ['{m}: {t}. In bocca al lupo!', 'Registro aperto: {m}, {t}!'],
  viaZaino: ['Giù le mani dagli zaini! Anzi, no: su!', 'Chi porta a casa lo zaino degli altri?'],
  mani: ['{a} stende {b} a mani nude!', 'Che cartella di {a}! {b} è per terra!', '{b} ha preso un bel voto in faccia da {a}!', '{a} non ha bisogno di armi, chiedete a {b}!'],
  arma: ['{a} sistema {b} con {w}!', '{b} non ha visto arrivare {w} di {a}!', '{a}, {w}, e tanti saluti a {b}!'],
  vuoto: ['{a} accompagna {b} all’uscita!', '{b} vola fuori, e {a} saluta!', 'Finestra aperta, {b} esce. Grazie, {a}!'],
  solo: ['{b} è caduto da solo. Non commento.', '{b} ha fatto tutto da sé, complimenti!', 'Nessuno ha toccato {b}. Nessuno!', '{b} ha trovato il vuoto senza aiuto!'],
  sfortuna: ['{b} fuori, e la colpa è della scuola!', 'Povero banco, e povero {b}!', '{b} doveva guardare dove metteva i piedi!'],
  doppio: ['Doppietta di {a}!', '{a} non si ferma più!', 'Due in un colpo! {a} è scatenato!'],
  furiaPiena: ['{a} ha la Furia pronta, scappate!', 'Attenti a {a}, è furioso!'],
  furia: ['Sbadabum! {b} se lo ricorderà!', 'La Furia di {a}! {b} non l’ha presa bene!', 'Mamma mia, {a}! Povero {b}!'],
  parata: ['Che parata, {a}!', '{a} para, e ringrazia!', '{a} non passa nessuno!'],
  campanella: ['Suona la campanella! Sale l’inchiostro!', 'Tempo scaduto, tutti in alto!'],
  round: ['Punto per {a}!', '{a} si porta a casa il round!', 'Questo round è di {a}!'],
  nessuno: ['Tutti stecchiti! Nessun punto!', 'Pareggio: sono tutti per terra!'],
  vince: ['{a} vince! Domani tutti a complimentarsi!', 'È finita! {a} è il più forte della classe!', 'Vittoria di {a}! Agli altri un bel ripasso!'],
  squadra: ['Vincono le {a}!', 'Le {a} si prendono tutto!'],
  re: ['{a} sale in cattedra!', 'Adesso comanda {a}!', '{a} si siede al posto del Professore!'],
  profSteso: ['Ce l’hanno fatta! Promossi tutti!', 'Incredibile, che squadra!'],
  profVince: ['Bocciati! Si ripete!', 'Niente da fare. Tutti a casa a studiare!'],
  luce: ['È saltata la luce! Non spingete!', 'Buio pesto! Chi ha toccato l’interruttore?'],
  incendio: ['Antincendio! Occhio che si scivola!', 'Piove in aula, e nessuno ha l’ombrello!'],
  bidello: ['Fate largo, passa il bidello col mocio!', 'Ha appena lavato per terra, levatevi!'],
  merenda: ['Merenda per tutti!', 'Piovono panini, approfittatene!'],
  verifica: ['Verifica a sorpresa, guardate in alto!', 'Piovono matite!'],
  trasloco: ['La cattedra trasloca!', 'Ehi, la cattedra se ne va!'],
  buu: ['Il fantasma di {a} non si dà pace!', '{a} infesta la classe!'],
  zaino: ['{a} ha lo zaino, prendetelo!', '{a} scappa con lo zaino!'],
  segna: ['Zaino a casa! Punto per le {q}!', '{a} consegna lo zaino, che corsa!'],
  ondata: ['Ne arrivano altri!', 'Ancora bulli, tenete duro!'],
  rabbia: ['{p} fa sul serio adesso!', 'Oh oh, adesso sono guai!'],
  nota: ['Nota sul registro in arrivo!', 'Vola il registro, levatevi!'],
  regalo: ['Un regalo dal pubblico!', 'Il pubblico ha deciso, eccolo che cade!'],
  dormi: ['{a} si addormenta in piena lotta!', '{a} fa un pisolino. Che coraggio!'],
};
export const LINES = L;

export class Commento {
  constructor(rng = Math.random, lang = () => 'it') { this.rng = rng; this.lang = lang; this.last = {}; this.reset(); }
  get en() { return this.lang() === 'en'; }
  t(s) { return this.en && s ? cerca(s) ?? s : s; }
  reset() { this.arma = new Map(); this.ko = new Map(); }
  /** Frase per una chiave, evitando di ripetere l'ultima detta. */
  pick(k, v = {}) {
    const a = (this.en ? LINES_EN : L)[k]; let i = Math.floor(this.rng() * a.length); if (a.length > 1 && i === this.last[k]) i = (i + 1) % a.length; this.last[k] = i;
    return a[i].replace(/\{(\w)\}/g, (_, x) => v[x] ?? '');
  }
  line(k, pri, v) { return { text: this.pick(k, v), pri }; }

  /** Ritorna { text, pri } (3: si dice comunque) oppure null. */
  on(e, match) {
    const nome = (s) => match.get(s)?.name ?? '', now = match.sim.time;
    if (e.type === 'go') { this.reset(); const M = match.sfida, p = match.prof?.chi || this.t(match.prof?.name)?.replace(/^The /, 'the ').replace(/^(Il|La) /, (x) => x.toLowerCase()); return this.line(match.duello ? 'viaDuello' : match.gioco === 'scorta' ? 'viaScorta' : match.gioco === 'caccia' ? 'viaCaccia' : match.gioco === 'contagio' ? 'viaContagio' : match.gioco === 'corsa' ? 'viaCorsa' : M?.mese && !p ? 'viaAnno' : p ? 'viaProf' : match.gioco === 'zaino' ? 'viaZaino' : match.kingGame ? 'viaCattedra' : 'via', 2, { p, m: this.t(M?.mese), t: this.t(M?.titolo) }); }
    if (['shoot', 'swing'].includes(e.type)) this.arma.set(e.slot, e.weapon);
    if (match.phase !== 'fight') return null;
    switch (e.type) {
      case 'ko': {
        if (e.slot >= 99) return null; // dei nemici parla la fine della sfida
        if (match.gioco === 'contagio' && match.sim.fighters.find((f) => f.slot === e.slot)?.team === 1) return null; // ne parla il contagio
        const b = nome(e.slot), a = e.by !== null ? nome(e.by) : '';
        if (!a) return this.line(e.cause === 'vuoto' ? 'solo' : 'sfortuna', 2, { b });
        const t = this.ko.get(e.by) ?? -9; this.ko.set(e.by, now);
        if (now - t < 2.5) return this.line('doppio', 3, { a });
        if (e.cause === 'vuoto') return this.line('vuoto', 2, { a, b });
        const w = this.arma.get(e.by)?.replace(/^mia\d+$/, 'mia'); return w && ARMI[w] ? this.line('arma', 2, { a, b, w: (this.en ? ARMI_EN : ARMI)[w] }) : this.line('mani', 2, { a, b });
      }
      case 'gemma': return this.line(e.male ? 'gemmaMale' : 'gemma', 2);
      case 'male': return this.line('male', 3, { a: nome(e.slot) });
      case 'cacciatore': return this.line('cacciatore', 3, { a: nome(e.slot), b: nome(e.on) });
      case 'eroe': return e.nuovo && match.phase === 'fight' ? this.line('eroe', 3, { a: nome(e.slot), q: eroeDi(e.id).name }) : null;
      case 'eroefine': return this.line('eroefine', 1, { a: nome(e.slot) });
      case 'furyout': return this.rng() < 0.5 ? this.line('furiaPersa', 1, { a: nome(e.slot) }) : null;
      case 'furyfull': return this.line('furiaPiena', 1, { a: nome(e.slot) });
      case 'fury': return e.res === 'colpito' ? this.line('furia', 3, { a: nome(e.slot), b: nome(e.on) }) : null;
      case 'parry': return this.rng() < 0.4 ? this.line('parata', 0, { a: nome(e.slot) }) : null;
      case 'contagio': return e.by !== null ? this.line('contagio', 2, { a: nome(e.by), b: nome(e.slot) }) : null;
      case 'arrivo': return e.pos === 1 ? this.line('arrivo', 3, { a: nome(e.slot) }) : null;
      case 'sudden': return this.line('campanella', 3);
      case 'king': return this.line('re', 1, { a: nome(e.slot) });
      case 'evento': return this.line(e.k, 3);
      case 'trasloco': return this.line('trasloco', 2);
      case 'buu': return this.rng() < 0.4 ? this.line('buu', 0, { a: nome(e.slot) }) : null;
      case 'gemmapresa': return this.line('gemmaPresa', 1, { a: nome(e.slot) });
      case 'preso': return this.line('zaino', 1, { a: nome(e.slot) });
      case 'segna': return this.line('segna', 3, { a: nome(e.slot), q: this.t(TEAMS[e.team].name) });
      case 'ondata': return e.n > 1 ? this.line('ondata', 2) : null;
      case 'gift': return this.line('regalo', 1);
      case 'prof': return e.k === 'rabbia' ? this.line('rabbia', 3, { p: match.prof?.chi || this.t(match.get(e.slot)?.name) }) : e.k === 'nota' && this.rng() < 0.5 ? this.line('nota', 1) : null;
      case 'emote': return e.id === 'dormi' ? this.line('dormi', 1, { a: nome(e.slot) }) : null;
    }
    return null;
  }

  /** Fine di un round o della partita. `teams`: nomi delle squadre. */
  end(match, teams) {
    if (match.coop) return this.line(match.bossWon ? 'profSteso' : 'profVince', 3);
    const p = match.winner !== null ? match.get(match.winner) : null;
    if (!p) return this.line('nessuno', 2);
    const over = match.champion !== null && match.champion !== undefined;
    if (p.team !== null) return over ? this.line('squadra', 3, { a: this.t(teams[p.team].name) }) : this.line('round', 2, { a: (this.en ? 'the ' : 'le ') + this.t(teams[p.team].name) });
    return this.line(over ? 'vince' : 'round', 3, { a: p.name });
  }
}
export const armiDette = Object.keys(WEAPONS).filter((k) => !WEAPONS[k].boss || WEAPONS[k].eroe).every((k) => ARMI[k.replace(/^mia\d+$/, 'mia')]);
