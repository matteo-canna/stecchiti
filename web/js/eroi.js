// Gemme e supereroi di Stecchiti: nomi, colori, vita, armi e abilità.
// m: abilità del pulsante Mossa, l: abilità del pulsante Lancia, come [nome, secondi di ricarica]. bm, bl: da che distanza le usano i bot.
export const EROE_T = 10; // secondi da supereroe
export const GEMMA_T = 15; // secondi per rompere una gemma, poi sparisce
export const GEMME = [
  { id: 'menta', color: '#12b5a0' }, { id: 'fragola', color: '#ff4f8b' }, { id: 'lime', color: '#7cc500' }, { id: 'mirtillo', color: '#5a55e0' }, { id: 'albicocca', color: '#ff9340' },
];
export const EROI = {
  cosmo: { name: 'Cosmo', ink: '#d9660a', chalk: '#ffb67a', hp: 125, volo: true, arma: 'solare', m: ['Cometa', 8], l: ['Sonde', 7], bm: [60, 800], bl: [150, 900], note: 'Astronauta: vola e spara raggi di sole' },
  temporale: { name: 'Temporale', ink: '#5b6b8c', chalk: '#c3cfea', hp: 122, arma: 'ombrello', m: ['Fulmini', 8], l: ['Ombrellata', 3], bm: [0, 850], bl: [140, 700], note: 'Testa tra le nuvole, e ombrello pesante' },
  montagna: { name: 'Montagna', ink: '#7a5c46', chalk: '#e0bfa4', hp: 155, K: 1.35, pugni: 1.45, saldo: 0.5, m: ['Frana', 6], l: ['Valanga', 5], bm: [0, 260], bl: [40, 280], note: 'Grande, grossa e difficile da spostare' },
  chef: { name: 'Chef Padella', ink: '#b5532a', chalk: '#ffb997', hp: 135, arma: 'padella', m: ['Al volo', 5], l: ['Padellata', 2.5], bm: [80, 380], bl: [120, 750], note: 'La padella rimanda indietro tutti i proiettili' },
  polpo: { name: 'Polpo', ink: '#a13fa8', chalk: '#ecb0f0', hp: 125, salti: 2, corsa: 1.15, arma: 'neropolpo', m: ['Tentacolo', 1.6], l: ['Acchiappa', 5], bm: [350, 1200], bl: [120, 620], note: 'Si dondola con i tentacoli e appiccica tutti' },
  cactus: { name: 'Cactus', ink: '#2f8a4c', chalk: '#93e0ab', hp: 110, cura: 5, corsa: 1.1, arma: 'pungiglioni', m: ['Affondo', 3.5], l: ['Fioritura', 11], bm: [90, 340], bl: [0, 260], note: 'Punge, e ricresce da solo' },
  drago: { name: 'Drago', ink: '#0f8f86', chalk: '#8ae6de', hp: 130, volo: true, pugni: 1.2, m: ['Fiammata', 7], l: ['Ruggito', 6], bm: [60, 800], bl: [40, 340], note: 'Vola, sputa fuoco e ruggisce' },
  mago: { name: 'Mago Cilindro', ink: '#6a2fa0', chalk: '#d3adf5', hp: 130, salti: 1, arma: 'carte', m: ['Foulard', 1.8], l: ['Sparizione', 7], bm: [380, 1200], bl: [0, 170], note: 'Carte da lancio, foulard e fumo' },
  lepre: { name: 'Lepre Turbo', ink: '#c2417c', chalk: '#ffb0d2', hp: 132, corsa: 1.75, svelto: 1.5, pugni: 1.45, m: ['Scatto', 3], l: ['Mulinello', 7], bm: [120, 520], bl: [0, 140], note: 'Non la vedi nemmeno arrivare' },
  corsara: { name: 'Corsara', ink: '#1f5f7a', chalk: '#9ed8ef', hp: 130, salti: 1, arma: 'sciabola', m: ['Giravolta', 7], l: ['Arpione', 5], bm: [0, 170], bl: [130, 560], note: 'Sciabola, arpione e nessuna paura' },
};
export const EROI_IDS = Object.keys(EROI);
/** Anche per gli eroi disegnati da chi intanto se n'è andato. */
export const eroeDi = (id) => EROI[id] || { name: 'Eroe', ink: '#5b6b8c', chalk: '#c3cfea', hp: 125, m: ['Mossa', 5], l: ['Lancia', 5], bm: [0, 0], bl: [0, 0] };
/** Le armi che ogni eroe ha sempre con sé: non finiscono, non si lanciano e non si rubano. */
export const ARMI_EROI = {
  solare: { name: 'Raggi di sole', gun: { rate: 0.3, speed: 1700, dmg: 10, n: 1, spread: 0.01, kb: 260, recoil: 20, kind: 'solare' } },
  ombrello: { name: 'Ombrello', melee: { dmg: 19, reach: 62, r: 38, kb: 900, start: 0.13, active: 0.1, rec: 0.25 } },
  padella: { name: 'Padella', melee: { dmg: 15, reach: 48, r: 34, kb: 620, start: 0.06, active: 0.1, rec: 0.14, pose: 'affondo' } },
  neropolpo: { name: 'Nero di polpo', gun: { rate: 0.36, speed: 1350, dmg: 11, n: 1, spread: 0.01, kb: 120, recoil: 0, kind: 'nero' } },
  pungiglioni: { name: 'Spine', melee: { dmg: 12, reach: 50, r: 34, kb: 260, start: 0.04, active: 0.08, rec: 0.08 } },
  carte: { name: 'Carte da lancio', gun: { rate: 0.4, speed: 1300, dmg: 14, n: 1, spread: 0.01, kb: 260, recoil: 0, kind: 'carta' } },
  sciabola: { name: 'Sciabola', melee: { dmg: 20, reach: 78, r: 34, kb: 480, start: 0.07, active: 0.09, rec: 0.18 } },
};
