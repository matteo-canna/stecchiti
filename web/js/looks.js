// Aspetto dei giocatori: inchiostri e cappelli.
export const INKS = [
  { id: 'blu', name: 'Blu', ink: '#1d3fc4', chalk: '#8fb2ff' },
  { id: 'rosso', name: 'Rosso', ink: '#d3202f', chalk: '#ff8f8a' },
  { id: 'verde', name: 'Verde', ink: '#0c7f45', chalk: '#7fe3a6' },
  { id: 'nero', name: 'Nero', ink: '#1b1b22', chalk: '#ffffff' },
  { id: 'viola', name: 'Viola', ink: '#7d2bb5', chalk: '#d9a2ff' },
  { id: 'arancio', name: 'Arancio', ink: '#d96200', chalk: '#ffc06b' },
  { id: 'rosa', name: 'Rosa', ink: '#cf2f8f', chalk: '#ff9fd8' },
  { id: 'turchese', name: 'Turchese', ink: '#00808c', chalk: '#7feaf2' },
];
export const HATS = [
  { id: 'nessuno', name: 'Niente' }, { id: 'cilindro', name: 'Cilindro' }, { id: 'corona', name: 'Corona' },
  { id: 'fascia', name: 'Fascia' }, { id: 'corna', name: 'Corna' }, { id: 'berretto', name: 'Berretto' },
  { id: 'cresta', name: 'Cresta' }, { id: 'fiocco', name: 'Fiocco' },
  // Da sbloccare giocando: `k` è la voce della carriera (carriera.js), `n` quanto ne serve.
  { id: 'coniglio', name: 'Coniglio', k: 'partite', n: 2, how: 'gioca 2 partite' },
  { id: 'pirata', name: 'Pirata', k: 'ko', n: 10, how: 'stendi 10 avversari' },
  { id: 'elica', name: 'Elica', k: 'schivate', n: 30, how: 'fai 30 schivate' },
  { id: 'cuffie', name: 'Cuffie', k: 'parate', n: 8, how: 'fai 8 parate perfette' },
  { id: 'pagliaccio', name: 'Pagliaccio', k: 'versi', n: 15, how: 'provoca 15 volte mentre si lotta' },
  { id: 'mago', name: 'Mago', k: 'furia', n: 3, how: 'metti a segno 3 colpi della Furia' },
  { id: 'vichingo', name: 'Vichingo', k: 'danni', n: 1500, how: 'fai 1500 danni' },
  { id: 'tocco', name: 'Laurea', k: 'bei', n: 1, how: 'prendi almeno 9 in pagella' },
  { id: 'alloro', name: 'Alloro', k: 'tornei', n: 1, how: 'vinci un torneo' },
  { id: 'occhiali', name: 'Occhiali', k: 'prof', n: 1, how: 'batti il Professore' },
];
// Cose da indossare, disegnate addosso all'omino.
export const VESTI = [
  { id: 'niente', name: 'Niente' }, { id: 'sciarpa', name: 'Sciarpa' }, { id: 'cravatta', name: 'Cravatta' },
  { id: 'scarpe', name: 'Scarpe rosse', k: 'partite', n: 4, how: 'gioca 4 partite' },
  { id: 'guantoni', name: 'Guantoni', k: 'mani', n: 600, how: 'fai 600 danni a mani nude' },
  { id: 'cartella', name: 'Cartella', k: 'zaini', n: 4, how: 'porta a casa 4 zaini' },
  { id: 'mantello', name: 'Mantello', k: 'vinte', n: 5, how: 'vinci 5 partite' },
  { id: 'medaglia', name: 'Medaglia', k: 'mesi', n: 5, how: 'supera 5 mesi di scuola' },
  { id: 'ali', name: 'Ali', k: 'prof', n: 5, how: 'batti 5 professori' },
];
export const FREE_HATS = HATS.filter((h) => !h.k).length;
// Provocazioni: solo scena, ma mentre le fai sei scoperto.
export const EMOTES = [{ id: 'balla', name: 'Balla' }, { id: 'ridi', name: 'Ridi' }, { id: 'saluta', name: 'Saluta' }, { id: 'dormi', name: 'Dormi' }];
// Talento scelto sul telefono: uno solo, sempre attivo.
export const TALENTI = [
  { id: 'molla', name: 'Molla', note: 'Fa il triplo salto' },
  { id: 'roccia', name: 'Roccia', note: 'Ha il 30% di vita in più' },
  { id: 'testa', name: 'Testa calda', note: 'Carica la Furia molto prima' },
  { id: 'anguilla', name: 'Anguilla', note: 'Schiva due volte più spesso' },
  { id: 'mani', name: 'Mani lunghe', note: 'Le armi raccolte hanno metà colpi in più' },
];
export const cleanTal = (v) => (TALENTI.some((t) => t.id === v) ? v : TALENTI[0].id);
export const TEAMS = [{ name: 'Penne', color: '#0a93d6' }, { name: 'Matite', color: '#f08a00' }];

// Le mosse da provare mentre si aspettano gli altri.
export const LESSONS = [
  { id: 'muovi', text: 'Muoviti con la levetta' },
  { id: 'salto', text: 'Premi Salta due volte: doppio salto' },
  { id: 'colpo', text: 'Premi Colpisci' },
  { id: 'carica', text: 'Tieni premuto Colpisci, poi lascia: colpo caricato' },
  { id: 'para', text: 'Tieni premuto Para' },
  { id: 'schivata', text: 'Due colpetti di levetta dalla stessa parte: schivata' },
  { id: 'lancio', text: 'Raccogli un’arma e premi Lancia' },
];

// Disegno fatto a mano sulla testa. Tratti: [colore, x, y, x, y, ...] su un foglio 0-120
// che copre la testa (centro 60,80; raggio 28). Il colore 0 è l'inchiostro del giocatore.
export const ART = { size: 120, cx: 60, cy: 80, r: 28, colors: [null, '#1b1b22', '#ffffff', '#e0263a', '#ffd42e', '#19a463', '#ff7bb0', '#3b7bff'], maxStrokes: 40, maxPoints: 300 };
export function cleanArt(a) {
  if (!a || typeof a !== 'object' || !Array.isArray(a.s)) return null;
  const s = []; let left = ART.maxPoints;
  for (const t of a.s.slice(0, ART.maxStrokes)) {
    if (!Array.isArray(t) || t.length < 3 || left <= 0) continue;
    const pts = t.slice(1, 1 + left * 2).map((v) => (Number.isFinite(v) ? Math.max(0, Math.min(ART.size, Math.round(v))) : 0));
    if (pts.length % 2) pts.pop();
    left -= pts.length / 2;
    s.push([cleanIndex(t[0], ART.colors.length), ...pts]);
  }
  return s.length ? { eyes: a.eyes !== false, s } : null;
}

// Ogni bot ha il suo carattere (bot.js).
export const BOTS = [
  { name: 'Bidello', char: 'attacca', tal: 'testa' }, { name: 'Supplente', char: 'scappa', tal: 'anguilla' }, { name: 'Ripetente', char: 'ruba', tal: 'roccia' }, { name: 'Secchione', char: 'para', tal: 'mani' },
  { name: 'Capoclasse', char: 'attacca', tal: 'roccia' }, { name: 'Fifone', char: 'scappa', tal: 'molla' }, { name: 'Copione', char: 'ruba', tal: 'anguilla' }, { name: 'Usciere', char: 'para', tal: 'testa' },
];

export function cleanName(v) {
  const s = String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  return Array.from(s).slice(0, 12).join('');
}
export const cleanIndex = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);
