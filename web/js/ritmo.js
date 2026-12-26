// Tiene fluido il gioco sui computer lenti: se i fotogrammi tardano abbassa la qualità un gradino alla volta,
// e torna indietro se non è servito a niente (per esempio su uno schermo che va a 30 di suo).
export const GRADINI = [{ q: 1, lite: false }, { q: 0.8, lite: false }, { q: 0.8, lite: true }, { q: 0.6, lite: true }];
const LENTO = 21, ATTESA = 2500; // millisecondi
export class Ritmo {
  constructor() { this.k = 0; this.media = 16; this.t = 0; this.prima = 0; this.fermo = false; }
  get g() { return GRADINI[this.k]; }
  /** `dt`: millisecondi dall'ultimo fotogramma. Ritorna true se la qualità è cambiata. */
  passo(dt) {
    if (dt > 250) return false; // scheda in secondo piano o pagina bloccata: non conta
    this.media += (dt - this.media) * 0.03; this.t += dt; if (this.fermo || this.t < ATTESA) return false; this.t = 0;
    if (this.prima) { const meglio = this.media < this.prima * 0.88; this.prima = 0; if (!meglio) { this.k--; this.fermo = true; return true; } }
    if (this.media <= LENTO || this.k >= GRADINI.length - 1) return false; this.prima = this.media; this.k++; return true;
  }
}
