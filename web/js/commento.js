// Telecronaca: sceglie che cosa dire. Puro testo: la voce e la scritta le mette main.js.
import { WEAPONS } from './sim.js';

const ARMI = { spada: 'la spada', mazza: 'la mazza', tridente: 'il tridente', martello: 'il martellone', motosega: 'la motosega', balestra: 'la balestra', laser: 'il laser', lanciafiamme: 'il lanciafiamme', boomerang: 'il boomerang', mine: 'una mina', pistola: 'la pistola', pompa: 'il fucile a pompa', mitra: 'il mitra', bazooka: 'il bazooka', bombe: 'le bombe', gomma: 'la gomma', colla: 'la colla' };
const L = {
  via: ['Si comincia! Fuori i pugni!', 'Silenzio in aula… e invece no, botte!', 'Tutti in piedi, per ora!', 'Via! Che nessuno copi!', 'Suona la campanella, volano gli schiaffi!'],
  viaCattedra: ['La cattedra è libera. Chi se la prende?', 'Chi sale lassù comanda. Via!'],
  viaProf: ['Entra il Professore, e non ha l’aria contenta!', 'Attenti, oggi interroga lui!'],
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
  profSteso: ['Il Professore è a terra! Promossi tutti!', 'Incredibile, hanno battuto il Professore!'],
  profVince: ['Bocciati! Ci vediamo a settembre!', 'Il Professore vince. Tutti a casa a studiare!'],
  rabbia: ['Il Professore si è arrabbiato sul serio!', 'Oh oh, adesso sono guai!'],
  nota: ['Nota sul registro in arrivo!', 'Vola il registro, levatevi!'],
  regalo: ['Un regalo dal pubblico!', 'Il pubblico ha deciso, eccolo che cade!'],
  dormi: ['{a} si addormenta in piena lotta!', '{a} fa un pisolino. Che coraggio!'],
};
export const LINES = L;

export class Commento {
  constructor(rng = Math.random) { this.rng = rng; this.last = {}; this.reset(); }
  reset() { this.arma = new Map(); this.ko = new Map(); }
  /** Frase per una chiave, evitando di ripetere l'ultima detta. */
  pick(k, v = {}) {
    const a = L[k]; let i = Math.floor(this.rng() * a.length); if (a.length > 1 && i === this.last[k]) i = (i + 1) % a.length; this.last[k] = i;
    return a[i].replace(/\{(\w)\}/g, (_, x) => v[x] ?? '');
  }
  line(k, pri, v) { return { text: this.pick(k, v), pri }; }

  /** Ritorna { text, pri } (3: si dice comunque) oppure null. */
  on(e, match) {
    const nome = (s) => match.get(s)?.name ?? '', now = match.sim.time;
    if (e.type === 'go') { this.reset(); return this.line(match.coop ? 'viaProf' : match.gioco === 'cattedra' ? 'viaCattedra' : 'via', 2); }
    if (['shoot', 'swing'].includes(e.type)) this.arma.set(e.slot, e.weapon);
    if (match.phase !== 'fight') return null;
    switch (e.type) {
      case 'ko': {
        if (match.prof && e.slot === match.prof.slot) return null; // lo dice la fine della partita
        const b = nome(e.slot), a = e.by !== null ? nome(e.by) : '';
        if (!a) return this.line(e.cause === 'vuoto' ? 'solo' : 'sfortuna', 2, { b });
        const t = this.ko.get(e.by) ?? -9; this.ko.set(e.by, now);
        if (now - t < 2.5) return this.line('doppio', 3, { a });
        if (e.cause === 'vuoto') return this.line('vuoto', 2, { a, b });
        const w = this.arma.get(e.by); return w && ARMI[w] ? this.line('arma', 2, { a, b, w: ARMI[w] }) : this.line('mani', 2, { a, b });
      }
      case 'furyfull': return this.line('furiaPiena', 1, { a: nome(e.slot) });
      case 'fury': return e.res === 'colpito' ? this.line('furia', 3, { a: nome(e.slot), b: nome(e.on) }) : null;
      case 'parry': return this.rng() < 0.4 ? this.line('parata', 0, { a: nome(e.slot) }) : null;
      case 'sudden': return this.line('campanella', 3);
      case 'king': return this.line('re', 1, { a: nome(e.slot) });
      case 'gift': return this.line('regalo', 1);
      case 'prof': return e.k === 'rabbia' ? this.line('rabbia', 3) : e.k === 'nota' && this.rng() < 0.5 ? this.line('nota', 1) : null;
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
    if (p.team !== null) return over ? this.line('squadra', 3, { a: teams[p.team].name }) : this.line('round', 2, { a: 'le ' + teams[p.team].name });
    return this.line(over ? 'vince' : 'round', 3, { a: p.name });
  }
}
export const armiDette = Object.keys(WEAPONS).filter((k) => !WEAPONS[k].boss).every((k) => ARMI[k]);
