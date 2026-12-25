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
export const BOT_NAMES = ['Bidello', 'Supplente', 'Ripetente', 'Secchione'];

export function cleanName(v) {
  const s = String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim();
  return Array.from(s).slice(0, 12).join('');
}
export const cleanIndex = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0);
