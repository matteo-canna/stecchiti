// Aspetto dei giocatori: inchiostri e cappelli.
export const INKS = [
  { id: 'blu', name: 'Blu', ink: '#1d3fc4', chalk: '#8fb2ff' },
  { id: 'rosso', name: 'Rosso', ink: '#d3202f', chalk: '#ff8f8a' },
  { id: 'verde', name: 'Verde', ink: '#0c7f45', chalk: '#7fe3a6' },
  { id: 'nero', name: 'Nero', ink: '#1b1b22', chalk: '#ffffff' },
  { id: 'viola', name: 'Viola', ink: '#7d2bb5', chalk: '#d9a2ff' },
  { id: 'arancio', name: 'Arancio', ink: '#d96200', chalk: '#ffc06b' },
];
export const HATS = [
  { id: 'nessuno', name: 'Niente' }, { id: 'cilindro', name: 'Cilindro' }, { id: 'corona', name: 'Corona' },
  { id: 'fascia', name: 'Fascia' }, { id: 'corna', name: 'Corna' }, { id: 'berretto', name: 'Berretto' },
  { id: 'cresta', name: 'Cresta' }, { id: 'fiocco', name: 'Fiocco' },
];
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

export const BOT_NAMES = ['Bidello', 'Supplente', 'Ripetente', 'Secchione'];

export function cleanName(v) {
  const s = String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  return Array.from(s).slice(0, 12).join('');
}
export const cleanIndex = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);
