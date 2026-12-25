// L'anno scolastico: due anni di dieci mesi, tutte sfide da affrontare insieme.
import { EASY, ARENAS, HARD, KING, AULA } from './arenas.js';

// ondate: [quanti, vita, grandezza]. Il numero cresce con i giocatori.
export const ANNO = [
  { mese: 'Settembre', titolo: 'Primo giorno', nota: 'I bulli bloccano il corridoio: stendeteli tutti', tipo: 'ondate', arena: EASY[0], ondate: [[2, 50], [3, 55]] },
  { mese: 'Ottobre', titolo: 'Chi comanda in aula', nota: 'Tenete la cattedra prima che lo facciano loro', tipo: 'cattedra', arena: KING.facile[0], nemici: 2, hp: 75, goal: 18 },
  { mese: 'Novembre', titolo: 'Palestra', nota: 'Il Prof di ginnastica carica come un toro: schiantatelo sul muro', tipo: 'boss', prof: 'ginna' },
  { mese: 'Dicembre', titolo: 'Buio alle quattro', nota: 'È già notte, e i bulli sono ancora qui', tipo: 'ondate', arena: EASY[3], mut: ['buio'], ondate: [[2, 60], [3, 65]] },
  { mese: 'Gennaio', titolo: 'Laboratorio', nota: 'La Prof di scienze lancia provette: non pestate l’acido', tipo: 'boss', prof: 'scienze' },
  { mese: 'Febbraio', titolo: 'Carnevale', nota: 'Maschere grandi, bulli più grandi ancora', tipo: 'ondate', arena: EASY[5], ondate: [[1, 170, 1.5], [2, 150, 1.5]] },
  { mese: 'Marzo', titolo: 'Gita in montagna', nota: 'Piovono matite: resistete finché arriva il pullman', tipo: 'resisti', secs: 45, arena: { ...HARD[1], hint: undefined, rain: { every: 0.95 } }, nemici: 1, hp: 60 },
  { mese: 'Aprile', titolo: 'Compito in classe', nota: 'Il Professore di matematica, quello del righello', tipo: 'boss', prof: 'mate' },
  { mese: 'Maggio', titolo: 'Interrogazioni', nota: 'Tre ondate di bulli, e hanno bevuto troppo caffè', tipo: 'ondate', arena: ARENAS[3], mut: ['caffe'], ondate: [[2, 65], [3, 70], [4, 70]] },
  { mese: 'Giugno', titolo: 'Esami', nota: 'La Preside in persona. Dopo di lei, solo vacanze', tipo: 'boss', prof: 'preside' },
  // --- secondo anno
  { mese: 'Settembre', titolo: 'Il ritorno', nota: 'I bulli hanno passato l’estate al bar: tre ondate piene di caffè', tipo: 'ondate', arena: EASY[2], mut: ['caffe'], ondate: [[2, 65], [3, 70], [3, 80]] },
  { mese: 'Ottobre', titolo: 'Lo zaino sparito', nota: 'Vi hanno preso lo zaino: portatene a casa tre dei loro', tipo: 'zaino', arena: EASY[0], nemici: 2, hp: 75, goal: 3 },
  { mese: 'Novembre', titolo: 'Fuga dal bidello', nota: 'Ha appena lavato per terra, e non vuole sentire ragioni', tipo: 'resisti', secs: 45, bidello: 3.2, arena: EASY[0], nemici: 1, hp: 60 },
  { mese: 'Dicembre', titolo: 'Palestra sulla luna', nota: 'Il Prof di ginnastica, ma senza gravità', tipo: 'boss', prof: 'ginna', mut: ['luna'] },
  { mese: 'Gennaio', titolo: 'Settimana bianca', nota: 'Tenete la cattedra ghiacciata senza scivolare', tipo: 'cattedra', arena: KING.facile[1], mut: ['bagnato'], nemici: 2, hp: 80, goal: 20 },
  { mese: 'Febbraio', titolo: 'Supplenza doppia', nota: 'Matematica e scienze nella stessa ora: due professori insieme', tipo: 'boss', prof: 'mate', prof2: 'scienze', hpK: 0.42 },
  { mese: 'Marzo', titolo: 'Blackout', nota: 'Senza luce e con le matite che cadono: resistete', tipo: 'resisti', secs: 45, mut: ['buio'], arena: { ...EASY[4], hint: undefined, rain: { every: 1.3 } }, nemici: 2, hp: 55 },
  { mese: 'Aprile', titolo: 'Pesce d’aprile', nota: 'Vi hanno rimpiccioliti: i bulli sembrano palazzi', tipo: 'ondate', arena: EASY[1], mut: ['minuscoli'], ondate: [[1, 130, 2.3], [2, 120, 2.3]] },
  { mese: 'Maggio', titolo: 'Gita al laboratorio', nota: 'Ginnastica e scienze si sono alleati', tipo: 'boss', prof: 'ginna', prof2: 'scienze', hpK: 0.42 },
  { mese: 'Giugno', titolo: 'Maturità', nota: 'La Preside e il Professore di matematica. Dopo, è finita davvero', tipo: 'boss', prof: 'preside', prof2: 'mate', hpK: 0.45 },
];
export const MESI = 10; // per anno
export const arenaOf = (m) => m.arena || AULA;
export const waveSize = (n, players) => Math.min(7, Math.max(1, Math.round(n * (0.45 + 0.2 * players))));

/** Dopo due sconfitte di fila sullo stesso mese si può chiedere un aiuto: più vite, ma il voto si ferma a 8. */
export const AIUTO_DOPO = 2, AIUTO_VOTO = 8;
export const viteAiuto = (n) => Math.max(2, Math.ceil(n * 0.75));

/** Voto della classe: dipende da quante vite sono rimaste. */
export const votoAnno = (left, start) => Math.min(10, Math.round((6 + 4 * (start ? left / start : 1)) * 2) / 2);

export function cleanAnno(v) {
  let a = null; try { a = JSON.parse(v); } catch { /* si comincia da settembre */ }
  const persi = ANNO.map((_, i) => { const n = Number(a?.persi?.[i]); return n > 0 && n < 1000 ? Math.floor(n) : 0; }), voti = ANNO.map((_, i) => { const n = Number(a?.voti?.[i]); return n >= 6 && n <= 10 ? n : 0; });
  let n = 0; while (n < ANNO.length && voti[n]) n++;
  return { voti: voti.map((x, i) => (i < n ? x : 0)), persi };
}
/** Mese più avanti che si può giocare. */
export const reached = (a) => Math.min(ANNO.length - 1, a.voti.findIndex((v) => !v) < 0 ? ANNO.length - 1 : a.voti.findIndex((v) => !v));
