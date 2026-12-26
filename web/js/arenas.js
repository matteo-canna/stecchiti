// Le arene. Mondo di 1600x900 unità; y cresce verso il basso.
// solids: blocchi pieni. plats: piattaforme sottili, si attraversano dal basso
// (con `move` oscillano, con `crumble` si spezzano). spikes: matite appuntite.
// Arene vive: plats con `flip` sono banchi che si ribaltano, `fans` ventilatori, `wiper` il cancellino che passa.
// inkY: livello dell'inchiostro rosso (con `tide` va su e giù). spinners: compassi che girano.
// rain: matite che cadono dall'alto, precedute da un avviso.
export const W = 1600;
export const H = 900;

export const QR_BLOCK = { x: 640, y: 262, w: 320, h: 320 };

export const LOBBY = {
  name: 'Ricreazione', theme: 'quadretti', lobby: true,
  solids: [
    { x: -200, y: 796, w: 2000, h: 400 },
    { x: -60, y: -400, w: 60, h: 1200 }, { x: 1600, y: -400, w: 60, h: 1200 },
    { ...QR_BLOCK, qr: true },
  ],
  plats: [{ x: 420, y: 671, w: 170 }, { x: 1010, y: 671, w: 170 }],
  spikes: [], inkY: null,
  spawns: [[250, 736], [1350, 736], [520, 736], [1080, 736], [120, 736], [1480, 736], [390, 736], [1210, 736]],
};

// Modalità normale.
export const ARENAS = [
  {
    name: 'Quaderno a quadretti', theme: 'quadretti',
    solids: [{ x: 220, y: 710, w: 1160, h: 260 }],
    plats: [{ x: 330, y: 560, w: 240 }, { x: 1030, y: 560, w: 240 }, { x: 650, y: 420, w: 300 }],
    spikes: [], inkY: null,
    spawns: [[330, 700], [1270, 700], [620, 700], [980, 700]],
  },
  {
    name: 'Lavagna', theme: 'lavagna',
    solids: [{ x: 110, y: 720, w: 480, h: 260 }, { x: 1010, y: 720, w: 480, h: 260 }],
    plats: [
      { x: 715, y: 660, w: 170, move: { dx: 90, dy: 0, period: 5 } },
      { x: 210, y: 560, w: 220 }, { x: 1170, y: 560, w: 220 }, { x: 670, y: 430, w: 260 },
    ],
    spikes: [], inkY: null,
    spawns: [[220, 710], [1380, 710], [500, 710], [1100, 710]],
  },
  {
    name: 'Inchiostro rovesciato', theme: 'righe',
    solids: [{ x: 150, y: 650, w: 290, h: 44 }, { x: 1160, y: 650, w: 290, h: 44 }, { x: 600, y: 730, w: 400, h: 44 }],
    plats: [{ x: 420, y: 520, w: 220 }, { x: 960, y: 520, w: 220 }, { x: 690, y: 380, w: 220 }],
    spikes: [], inkY: 840,
    spawns: [[220, 640], [1380, 640], [660, 720], [940, 720]],
  },
  {
    name: 'Carta millimetrata', theme: 'millimetrata',
    solids: [
      { x: -100, y: 790, w: 1800, h: 200 },
      { x: -100, y: -500, w: 150, h: 1400 }, { x: 1550, y: -500, w: 150, h: 1400 },
      { x: 640, y: 690, w: 50, h: 100 }, { x: 910, y: 690, w: 50, h: 100 },
    ],
    plats: [
      { x: 290, y: 640, w: 230 }, { x: 1080, y: 640, w: 230 }, { x: 640, y: 520, w: 320 },
      { x: 200, y: 400, w: 220 }, { x: 1180, y: 400, w: 220 },
    ],
    spikes: [{ x: 690, y: 790, w: 220 }], inkY: null,
    spawns: [[160, 780], [1440, 780], [420, 780], [1180, 780]],
  },
  {
    name: 'Foglio protocollo', theme: 'protocollo',
    solids: [
      { x: 640, y: 590, w: 320, h: 380 }, { x: 120, y: 750, w: 300, h: 230 }, { x: 1180, y: 750, w: 300, h: 230 },
    ],
    plats: [
      { x: 462, y: 620, w: 140, move: { dx: 0, dy: 110, period: 4.5 } },
      { x: 998, y: 620, w: 140, move: { dx: 0, dy: -110, period: 4.5 } },
      { x: 690, y: 430, w: 220 }, { x: 170, y: 470, w: 200 }, { x: 1230, y: 470, w: 200 },
    ],
    spikes: [], inkY: null,
    spawns: [[190, 740], [1410, 740], [700, 580], [900, 580]],
  },
  {
    name: 'Banchi ballerini', theme: 'righe', hint: 'I banchi tremano, poi si ribaltano',
    solids: [{ x: 120, y: 740, w: 260, h: 240 }, { x: 1220, y: 740, w: 260, h: 240 }, { x: 690, y: 780, w: 220, h: 200 }],
    plats: [{ x: 430, y: 680, w: 200, flip: { every: 7, at: 3 } }, { x: 970, y: 680, w: 200, flip: { every: 7, at: 6 } }, { x: 690, y: 580, w: 220, flip: { every: 9, at: 8 } }, { x: 240, y: 560, w: 200 }, { x: 1160, y: 560, w: 200 }, { x: 680, y: 420, w: 240 }],
    spikes: [], inkY: null, spawns: [[200, 730], [1400, 730], [310, 730], [1290, 730]],
  },
  {
    name: 'Lavagna da pulire', theme: 'lavagna', hint: 'Quando passa il cancellino, salta o levati',
    solids: [{ x: 150, y: 740, w: 1300, h: 240 }],
    plats: [{ x: 260, y: 560, w: 230 }, { x: 1110, y: 560, w: 230 }, { x: 640, y: 470, w: 320 }],
    spikes: [], inkY: null, wiper: { y: 740, h: 120, w: 90, every: 10, speed: 640 }, spawns: [[250, 730], [1350, 730], [600, 730], [1000, 730]],
  },
];

// Modalità facile: pavimento intero e muri altissimi, da qui non si cade fuori.
export const CLOSED = { x0: 36, x1: 1564, top: 0 }; // pareti e soffitto invalicabili
const box = (y) => [{ x: -200, y, w: 2000, h: 400 }, { x: -200, y: -6000, w: 236, h: 7000 }, { x: 1564, y: -6000, w: 236, h: 7000 }];
export const EASY = [
  {
    name: 'Quaderno nuovo', theme: 'quadretti', solids: box(770),
    plats: [{ x: 250, y: 620, w: 280 }, { x: 1070, y: 620, w: 280 }, { x: 620, y: 470, w: 360 }],
    spikes: [], inkY: null, closed: CLOSED, spawns: [[200, 760], [1400, 760], [560, 760], [1040, 760]],
  },
  {
    name: 'Lavagna pulita', theme: 'lavagna', solids: box(770),
    plats: [{ x: 715, y: 610, w: 180, move: { dx: 190, dy: 0, period: 7 } }, { x: 160, y: 580, w: 260 }, { x: 1180, y: 580, w: 260 }, { x: 640, y: 430, w: 320 }],
    spikes: [], inkY: null, closed: CLOSED, spawns: [[200, 760], [1400, 760], [560, 760], [1040, 760]],
  },
  {
    name: 'Righe larghe', theme: 'righe', solids: [...box(780), { x: 36, y: 670, w: 280, h: 110 }, { x: 1284, y: 670, w: 280, h: 110 }],
    plats: [{ x: 430, y: 610, w: 240 }, { x: 930, y: 610, w: 240 }, { x: 670, y: 460, w: 260 }],
    spikes: [], inkY: null, closed: CLOSED, spawns: [[170, 660], [1430, 660], [560, 770], [1040, 770]],
  },
  {
    name: 'Carta millimetrata', theme: 'millimetrata', solids: [...box(780), { x: 640, y: 690, w: 320, h: 90 }],
    plats: [{ x: 250, y: 630, w: 240 }, { x: 1110, y: 630, w: 240 }, { x: 640, y: 530, w: 320 }, { x: 200, y: 460, w: 220 }, { x: 1180, y: 460, w: 220 }],
    spikes: [], inkY: null, closed: CLOSED, spawns: [[160, 770], [1440, 770], [500, 770], [1100, 770]],
  },
  {
    name: 'Foglio protocollo', theme: 'protocollo', solids: [...box(780), { x: 560, y: 690, w: 480, h: 90 }, { x: 680, y: 600, w: 240, h: 90 }],
    plats: [{ x: 210, y: 610, w: 230 }, { x: 1160, y: 610, w: 230 }, { x: 690, y: 430, w: 220 }],
    spikes: [], inkY: null, closed: CLOSED, spawns: [[160, 770], [1440, 770], [620, 680], [980, 680]],
  },
  {
    name: 'Ventilatore acceso', theme: 'quadretti', hint: 'Il ventilatore ti spinge in alto', solids: [...box(780)],
    plats: [{ x: 180, y: 590, w: 260 }, { x: 1160, y: 590, w: 260 }, { x: 380, y: 400, w: 220 }, { x: 1000, y: 400, w: 220 }],
    fans: [{ x: 690, y: 330, w: 220, h: 450, up: 1, on: 5, off: 2.5 }],
    spikes: [], inkY: null, closed: CLOSED, spawns: [[160, 770], [1440, 770], [500, 770], [1100, 770]],
  },
  {
    name: 'Banchi ballerini', theme: 'righe', hint: 'I banchi tremano, poi si ribaltano', solids: [...box(780)],
    plats: [{ x: 200, y: 630, w: 230, flip: { every: 8, at: 4 } }, { x: 1170, y: 630, w: 230, flip: { every: 8, at: 8 } }, { x: 660, y: 620, w: 280, flip: { every: 10, at: 6 } }, { x: 430, y: 470, w: 230 }, { x: 940, y: 470, w: 230 }],
    spikes: [], inkY: null, closed: CLOSED, spawns: [[160, 770], [1440, 770], [560, 770], [1040, 770]],
  },
];

// Il Professore: un'aula chiusa, con i banchi per salirgli più in alto della testa.
export const AULA = {
  name: 'Aula 13', theme: 'lavagna', hint: 'Tutti contro il Professore: chi viene steso torna finché ci sono vite', solids: box(790),
  plats: [{ x: 150, y: 640, w: 240 }, { x: 1210, y: 640, w: 240 }, { x: 460, y: 500, w: 230 }, { x: 910, y: 500, w: 230 }],
  spikes: [], inkY: null, closed: CLOSED, prof: [1250, 780], spawns: [[160, 780], [300, 780], [440, 780], [580, 780]],
};

// Re della cattedra: conta il tempo passato, da soli, sopra la cattedra (`desk`).
export const KING = {
  facile: [
    { name: 'La cattedra', theme: 'quadretti', solids: [...box(780), { x: 640, y: 660, w: 320, h: 120, desk: true, spots: [640, 240, 1040] }], plats: [{ x: 230, y: 620, w: 260 }, { x: 1110, y: 620, w: 260 }, { x: 440, y: 470, w: 200 }, { x: 960, y: 470, w: 200 }], spikes: [], inkY: null, closed: CLOSED, spawns: [[160, 770], [1440, 770], [340, 770], [1260, 770]] },
    { name: 'Cattedra ventilata', theme: 'millimetrata', hint: 'Il ventilatore soffia verso la cattedra', solids: [...box(780), { x: 640, y: 560, w: 320, h: 220, desk: true, spots: [640, 400, 880] }], plats: [{ x: 440, y: 640, w: 150 }, { x: 1010, y: 640, w: 150 }], fans: [{ x: 60, y: 480, w: 300, h: 300, up: 1, on: 4, off: 2 }, { x: 1240, y: 480, w: 300, h: 300, up: 1, on: 4, off: 2 }], spikes: [], inkY: null, closed: CLOSED, spawns: [[420, 770], [1180, 770], [500, 770], [1100, 770]] },
  ],
  normale: [
    { name: 'Cattedra sul vuoto', theme: 'protocollo', solids: [{ x: 640, y: 640, w: 320, h: 330, desk: true, spots: [640, 480, 800] }, { x: 110, y: 740, w: 320, h: 240 }, { x: 1170, y: 740, w: 320, h: 240 }], plats: [{ x: 460, y: 700, w: 150 }, { x: 990, y: 700, w: 150 }, { x: 230, y: 570, w: 220 }, { x: 1150, y: 570, w: 220 }, { x: 460, y: 440, w: 170 }, { x: 970, y: 440, w: 170 }], spikes: [], inkY: null, spawns: [[180, 730], [1420, 730], [350, 730], [1250, 730]] },
    { name: 'Lavagna da pulire', theme: 'lavagna', hint: 'Il cancellino passa anche sulla cattedra', solids: [{ x: 160, y: 760, w: 1280, h: 220 }, { x: 650, y: 650, w: 300, h: 110, desk: true, spots: [650, 250, 1050] }], plats: [{ x: 230, y: 600, w: 240 }, { x: 1130, y: 600, w: 240 }], wiper: { y: 650, h: 110, w: 90, every: 11, speed: 620 }, spikes: [], inkY: null, spawns: [[240, 750], [1360, 750], [420, 750], [1180, 750]] },
  ],
  difficile: [
    { name: 'Cattedra col compasso', theme: 'righe', hint: 'Il compasso passa sopra la cattedra', solids: [{ x: 630, y: 660, w: 340, h: 310, desk: true, spots: [630, 480, 780] }, { x: 120, y: 740, w: 260, h: 240 }, { x: 1220, y: 740, w: 260, h: 240 }], plats: [{ x: 430, y: 700, w: 150, crumble: true }, { x: 1020, y: 700, w: 150, crumble: true }, { x: 200, y: 560, w: 200 }, { x: 1200, y: 560, w: 200 }], spinners: [{ x: 800, y: 480, len: 140, speed: 2 }], spikes: [], inkY: null, spawns: [[170, 730], [1430, 730], [310, 730], [1290, 730]] },
    { name: 'Isola tra gli inchiostri', theme: 'millimetrata', hint: 'I banchi si ribaltano sull’inchiostro', solids: [{ x: 650, y: 640, w: 300, h: 60, desk: true, spots: [650, 420, 880] }, { x: 130, y: 680, w: 230, h: 44 }, { x: 1240, y: 680, w: 230, h: 44 }], plats: [{ x: 400, y: 660, w: 200, flip: { every: 7, at: 4 } }, { x: 1000, y: 660, w: 200, flip: { every: 7, at: 7 } }, { x: 240, y: 520, w: 180 }, { x: 1180, y: 520, w: 180 }], rain: { every: 3 }, spikes: [], inkY: 840, spawns: [[180, 670], [1420, 670], [310, 670], [1290, 670]] },
  ],
};

// Palla avvelenata: due metà uguali divise dalla linea, sempre chiuse ai lati.
const PALESTRA = (y, more = {}) => ({ solids: [{ x: -100, y, w: 1800, h: 300 }, { x: -100, y: -500, w: 140, h: 1500 }, { x: 1560, y: -500, w: 140, h: 1500 }], plats: [], spikes: [], inkY: null, spawns: [[150, y - 10], [1450, y - 10], [270, y - 10], [1330, y - 10], [390, y - 10], [1210, y - 10], [510, y - 10], [1090, y - 10]], ...more });
export const PALLA = {
  facile: [
    { name: 'Palestra vuota', theme: 'righe', hint: 'Colpisci tira la palla, Para la prende al volo', ...PALESTRA(770) },
    { name: 'Cortile', theme: 'quadretti', hint: 'Colpisci tira la palla, Para la prende al volo', ...PALESTRA(780, { plats: [{ x: 190, y: 620, w: 200 }, { x: 1210, y: 620, w: 200 }] }) },
  ],
  normale: [
    { name: 'Spalliere', theme: 'righe', hint: 'Colpisci tira la palla, Para la prende al volo', ...PALESTRA(780, { plats: [{ x: 90, y: 630, w: 190 }, { x: 1320, y: 630, w: 190 }, { x: 380, y: 500, w: 200 }, { x: 1020, y: 500, w: 200 }] }) },
    { name: 'Materassi e tappetoni', theme: 'millimetrata', hint: 'Dietro ai blocchi sei al riparo', ...PALESTRA(780, { solids: [{ x: -100, y: 780, w: 1800, h: 300 }, { x: -100, y: -500, w: 140, h: 1500 }, { x: 1560, y: -500, w: 140, h: 1500 }, { x: 430, y: 690, w: 60, h: 90 }, { x: 1110, y: 690, w: 60, h: 90 }], plats: [{ x: 160, y: 590, w: 190 }, { x: 1250, y: 590, w: 190 }], spawns: [[120, 770], [1480, 770], [210, 770], [1390, 770], [300, 770], [1300, 770], [380, 770], [1220, 770]] }) },
  ],
  difficile: [
    { name: 'Palestra col ventilatore', theme: 'lavagna', hint: 'Il ventilatore spinge verso la linea', ...PALESTRA(780, { plats: [{ x: 180, y: 600, w: 200, flip: { every: 6, at: 4 } }, { x: 1220, y: 600, w: 200, flip: { every: 6, at: 4 } }], fans: [{ x: 60, y: 600, w: 640, h: 180, up: 0, dir: 1, on: 2.2, off: 4.5 }, { x: 900, y: 600, w: 640, h: 180, up: 0, dir: -1, on: 2.2, off: 4.5 }] }) },
    { name: 'Ora di pulizie', theme: 'protocollo', hint: 'Occhio alla palla, e anche al cancellino', ...PALESTRA(780, { plats: [{ x: 150, y: 610, w: 180 }, { x: 1270, y: 610, w: 180 }, { x: 420, y: 520, w: 170, crumble: true }, { x: 1010, y: 520, w: 170, crumble: true }], wiper: { y: 780, h: 110, w: 90, every: 11, speed: 720 } }) },
  ],
};

// Corsa a ostacoli: quattro piani uno sopra l'altro, collegati da un varco una volta a destra e una a sinistra. In cima c'è la campanella.
const PIANI = [830, 640, 450, 260], MURI = [{ x: -100, y: -600, w: 140, h: 1700 }, { x: 1560, y: -600, w: 140, h: 1700 }];
/** ostacoli[piano]: ['punte', x, w] | ['crepa'|'banco', x, w] | ['compasso', x, verso] | ['aria', x, w, verso] | ['blocco', x, h] */
function percorso(name, theme, hint, ostacoli, more = {}) {
  const solids = [...MURI], plats = [], spikes = [], spinners = [], fans = [], piani = [];
  PIANI.forEach((y, k) => {
    const destra = k % 2 === 0, O = ostacoli[k] || [], buchi = O.filter((o) => ['crepa', 'banco'].includes(o[0])).sort((a, b) => a[1] - b[1]); // da che parte si sale
    let x = k && !destra ? 40 : k ? 250 : 40; const fine = k && !destra ? 1350 : 1560;
    for (const [t, bx, bw] of buchi) { solids.push({ x, y, w: bx - x, h: k ? 28 : 300 }); plats.push({ x: bx, y, w: bw, ...(t === 'crepa' ? { crumble: true } : { flip: { every: 4.5, at: 2 + (bx % 5) * 0.5 } }) }); x = bx + bw; }
    solids.push({ x, y, w: fine - x, h: k ? 28 : 300 });
    if (k < 3) plats.push({ x: destra ? 1385 : 65, y: y - 92, w: 150 });
    for (const [t, ox, a, b] of O) {
      if (t === 'punte') spikes.push({ x: ox, y, w: a }); if (t === 'compasso') spinners.push({ x: ox, y: y - 96, len: 62, speed: a * 2.3 });
      if (t === 'aria') fans.push({ x: ox, y: y - 150, w: a, h: 150, up: 0, dir: b, on: 1.8, off: 1.8 }); if (t === 'blocco') solids.push({ x: ox, y: y - a, w: 44, h: a });
    }
    piani.push({ y, varco: k === 3 ? 130 : destra ? 1455 : 145, da: k === 0 ? 130 : destra ? 170 : 1430 });
  });
  piani[1].da = 1310; piani[2].da = 290; piani[3].da = 1310;
  return { name, theme, hint, solids, plats, spikes, spinners, ...(fans.length && { fans }), inkY: null, closed: { x0: 40, x1: 1560, top: 60 }, piani, meta: { x: 130, y: 260 }, spawns: Array.from({ length: 8 }, (_, i) => [90 + i * 44, 824]), ...more };
}
export const CORSA = {
  facile: [
    percorso('Scale della scuola', 'quadretti', 'Su fino alla campanella: chi cade riparte dal suo piano', [[['blocco', 620, 44], ['blocco', 1000, 58]], [['punte', 800, 90]], [['crepa', 700, 200]], [['blocco', 760, 50]]]),
    percorso('Corridoio lungo', 'righe', 'Su fino alla campanella: chi cade riparte dal suo piano', [[['punte', 700, 80]], [['blocco', 500, 50], ['blocco', 950, 50]], [['aria', 600, 400, -1]], [['crepa', 700, 220]]]),
  ],
  normale: [
    percorso('Ultima ora', 'protocollo', 'Occhio ai compassi: passa quando la punta è lontana', [[['blocco', 560, 50], ['punte', 860, 130]], [['compasso', 900, 1], ['crepa', 420, 200]], [['banco', 620, 200], ['punte', 1000, 90]], [['compasso', 800, -1]]]),
    percorso('Tutti all’uscita', 'millimetrata', 'I banchi si ribaltano: aspetta il momento giusto', [[['aria', 600, 420, -1], ['blocco', 1130, 58]], [['banco', 860, 210], ['punte', 420, 110]], [['compasso', 560, 1], ['compasso', 980, -1]], [['crepa', 620, 260], ['blocco', 1040, 50]]]),
  ],
  difficile: [
    percorso('Percorso di guerra', 'lavagna', 'Compassi, matite e banchi ballerini', [[['punte', 560, 150], ['compasso', 900, 1], ['punte', 1120, 90]], [['banco', 900, 190], ['banco', 520, 190]], [['aria', 420, 520, -1], ['punte', 700, 130], ['compasso', 1080, -1]], [['crepa', 880, 180], ['compasso', 640, 1], ['punte', 380, 90]]]),
    percorso('Campanella lontana', 'quadretti', 'Il bidello passa al primo piano: tienilo d’occhio', [[['blocco', 640, 58], ['punte', 684, 120], ['compasso', 1080, -1]], [['compasso', 1020, 1], ['crepa', 560, 240]], [['banco', 480, 180], ['banco', 860, 180], ['punte', 1120, 80]], [['aria', 420, 560, 1], ['compasso', 760, -1]]], { wiper: { y: 830, h: 110, w: 80, every: 9, speed: 640 } }),
  ],
};

// Modalità difficile: meno appoggi e ostacoli nuovi.
export const HARD = [
  {
    name: 'Quaderno strappato', theme: 'quadretti', hint: 'I righelli crepati si spezzano sotto i piedi',
    solids: [{ x: 180, y: 720, w: 260, h: 260 }, { x: 1160, y: 720, w: 260, h: 260 }],
    plats: [{ x: 480, y: 640, w: 170, crumble: true }, { x: 715, y: 700, w: 170, crumble: true }, { x: 950, y: 640, w: 170, crumble: true }, { x: 260, y: 540, w: 190, crumble: true }, { x: 1150, y: 540, w: 190, crumble: true }, { x: 680, y: 450, w: 240 }],
    spikes: [], inkY: null, spawns: [[240, 710], [1360, 710], [380, 710], [1220, 710]],
  },
  {
    name: 'Pioggia di matite', theme: 'lavagna', hint: 'Occhio al soffitto: dove lampeggia, cade una matita',
    solids: [{ x: 150, y: 730, w: 370, h: 260 }, { x: 1080, y: 730, w: 370, h: 260 }],
    plats: [{ x: 700, y: 680, w: 150, move: { dx: 150, dy: 0, period: 4.2 } }, { x: 230, y: 570, w: 190 }, { x: 1180, y: 570, w: 190 }, { x: 690, y: 480, w: 220 }],
    spikes: [], inkY: null, rain: { every: 1.7 }, spawns: [[220, 720], [1380, 720], [450, 720], [1150, 720]],
  },
  {
    name: 'Alta marea', theme: 'righe', hint: 'L’inchiostro sale e scende: resta in alto',
    solids: [{ x: 170, y: 640, w: 230, h: 44 }, { x: 1200, y: 640, w: 230, h: 44 }, { x: 650, y: 700, w: 300, h: 44 }],
    plats: [{ x: 440, y: 560, w: 180, crumble: true }, { x: 980, y: 560, w: 180, crumble: true }, { x: 690, y: 430, w: 220 }, { x: 210, y: 450, w: 170, crumble: true }, { x: 1220, y: 450, w: 170, crumble: true }],
    spikes: [], inkY: 760, tide: { amp: 80, period: 9 }, spawns: [[220, 630], [1380, 630], [700, 690], [900, 690]],
  },
  {
    name: 'Compassi impazziti', theme: 'millimetrata', hint: 'I compassi girano e pungono',
    solids: [
      { x: -100, y: 790, w: 1800, h: 200 }, { x: -100, y: -500, w: 150, h: 1400 }, { x: 1550, y: -500, w: 150, h: 1400 },
      { x: 590, y: 690, w: 50, h: 100 }, { x: 960, y: 690, w: 50, h: 100 },
    ],
    plats: [{ x: 230, y: 630, w: 220 }, { x: 1150, y: 630, w: 220 }, { x: 640, y: 560, w: 320 }, { x: 170, y: 420, w: 190 }, { x: 1240, y: 420, w: 190 }],
    spikes: [{ x: 640, y: 790, w: 320 }], spinners: [{ x: 540, y: 470, len: 130, speed: 1.9 }, { x: 1060, y: 470, len: 130, speed: -1.9 }],
    inkY: null, spawns: [[140, 780], [1460, 780], [420, 780], [1180, 780]],
  },
  {
    name: 'Verifica a sorpresa', theme: 'protocollo', hint: 'Compasso, matite e righelli crepati: buona fortuna',
    solids: [{ x: 660, y: 640, w: 280, h: 340 }, { x: 140, y: 750, w: 230, h: 230 }, { x: 1230, y: 750, w: 230, h: 230 }],
    plats: [
      { x: 445, y: 640, w: 140, move: { dx: 0, dy: 120, period: 3.6 } }, { x: 1015, y: 640, w: 140, move: { dx: 0, dy: -120, period: 3.6 } },
      { x: 180, y: 520, w: 180, crumble: true }, { x: 1240, y: 520, w: 180, crumble: true },
    ],
    spikes: [], spinners: [{ x: 800, y: 400, len: 145, speed: 2.1 }], rain: { every: 3 },
    inkY: null, spawns: [[200, 740], [1400, 740], [710, 630], [890, 630]],
  },
  {
    name: 'Tutto si muove', theme: 'quadretti', hint: 'Ventilatori, banchi che si ribaltano e cancellino',
    solids: [{ x: 250, y: 740, w: 420, h: 240 }, { x: 930, y: 740, w: 420, h: 240 }],
    plats: [{ x: 700, y: 700, w: 200, flip: { every: 6, at: 3 } }, { x: 330, y: 580, w: 200, flip: { every: 8, at: 7 } }, { x: 1070, y: 580, w: 200, flip: { every: 8, at: 4 } }, { x: 690, y: 440, w: 220 }],
    fans: [{ x: 250, y: 560, w: 420, h: 180, up: 0, dir: 1, on: 2.5, off: 5 }, { x: 930, y: 560, w: 420, h: 180, up: 0, dir: -1, on: 2.5, off: 5 }],
    wiper: { y: 740, h: 110, w: 90, every: 13, speed: 700 }, spikes: [], inkY: null, spawns: [[330, 730], [1270, 730], [560, 730], [1040, 730]],
  },
];

/** L'ultimo round, quando in due sono a un punto dalla vittoria. */
export const DUELLO = {
  name: 'Duello finale', theme: 'lavagna', solids: [{ x: 250, y: 700, w: 1100, h: 60 }, { x: 60, y: 560, w: 130, h: 44 }, { x: 1410, y: 560, w: 130, h: 44 }],
  plats: [{ x: 330, y: 550, w: 210 }, { x: 1060, y: 550, w: 210 }, { x: 660, y: 420, w: 280 }], spikes: [], inkY: null, ripari: [{ x: 773, y: 700, k: 'libri' }], spawns: [[330, 700], [1270, 700], [560, 700], [1040, 700]],
};
export const DUELLO_CHIUSO = { ...DUELLO, solids: [...box(740), { x: 36, y: 600, w: 150, h: 140 }, { x: 1414, y: 600, w: 150, h: 140 }], closed: CLOSED, ripari: [{ x: 773, y: 740, k: 'libri' }], spawns: [[330, 740], [1270, 740], [560, 740], [1040, 740]] };
/** Arene fatte per sparare: più larghe, con torri, passerelle e porte da un lato all'altro. */
const LARGO = 1.2;
export const TIRO = {
  facile: [enlarge({ name: 'Corridoio con le porte', theme: 'millimetrata', hint: 'Entra in una porta: esci dall’altra parte', closed: CLOSED, solids: [...box(780), { x: 500, y: 640, w: 60, h: 140 }, { x: 1040, y: 640, w: 60, h: 140 }], plats: [{ x: 160, y: 620, w: 230 }, { x: 1210, y: 620, w: 230 }, { x: 620, y: 540, w: 360 }, { x: 330, y: 400, w: 220 }, { x: 1050, y: 400, w: 220 }], spikes: [], inkY: null, porte: [[100, 780], [1500, 780]], spawns: [[260, 780], [1340, 780], [680, 780], [920, 780]] }, LARGO)],
  normale: [
    enlarge({ name: 'Torri di libri', theme: 'quadretti', hint: 'Dall’alto si mira meglio', solids: [{ x: 90, y: 520, w: 190, h: 480 }, { x: 1320, y: 520, w: 190, h: 480 }, { x: 380, y: 760, w: 840, h: 240 }], plats: [{ x: 300, y: 640, w: 170 }, { x: 1130, y: 640, w: 170 }, { x: 610, y: 600, w: 380 }, { x: 400, y: 450, w: 220 }, { x: 980, y: 450, w: 220 }], spikes: [], inkY: null, spawns: [[180, 520], [1420, 520], [560, 760], [1040, 760]] }, LARGO),
    enlarge({ name: 'Passerelle', theme: 'righe', hint: 'Entra in una porta: esci dall’altra parte', solids: [{ x: 60, y: 770, w: 620, h: 230 }, { x: 920, y: 770, w: 620, h: 230 }], plats: [{ x: 120, y: 610, w: 460 }, { x: 1020, y: 610, w: 460 }, { x: 460, y: 460, w: 680 }, { x: 140, y: 340, w: 280 }, { x: 1180, y: 340, w: 280 }], spikes: [], inkY: null, porte: [[190, 340], [1410, 340]], spawns: [[220, 770], [1380, 770], [560, 770], [1040, 770]] }, LARGO),
  ],
  difficile: [enlarge({ name: 'Due cortili', theme: 'lavagna', hint: 'In mezzo c’è il vuoto: usate le porte', solids: [{ x: 60, y: 700, w: 540, h: 300 }, { x: 1000, y: 700, w: 540, h: 300 }], plats: [{ x: 130, y: 540, w: 230 }, { x: 1240, y: 540, w: 230 }, { x: 700, y: 620, w: 200, move: { dx: 0, dy: 90, period: 5 } }, { x: 620, y: 400, w: 360 }, { x: 400, y: 470, w: 170, crumble: true }, { x: 1030, y: 470, w: 170, crumble: true }], spikes: [], inkY: null, porte: [[120, 700], [1480, 700]], spawns: [[260, 700], [1340, 700], [520, 700], [1080, 700]] }, LARGO)],
};
export const MODES = {
  facile: { name: 'Facile', note: 'Arene chiuse: non si cade fuori', arenas: [...EASY, ...TIRO.facile], suddenAt: 70, skill: 0.35 },
  normale: { name: 'Normale', note: 'Occhio al vuoto', arenas: [...ARENAS, ...TIRO.normale], suddenAt: 50, skill: 0.6 },
  difficile: { name: 'Difficile', note: 'Compassi, matite dal cielo, righelli che si spezzano', arenas: [...HARD, ...TIRO.difficile], suddenAt: 38, skill: 0.85 },
};

// Ruba lo zaino: arene simmetriche, gli zaini stanno sulle prime due partenze.
export const ZAINO = { facile: [EASY[0], EASY[2], EASY[3]], normale: [ARENAS[0], ARENAS[3], ARENAS[4]], difficile: [{ ...ARENAS[3], name: 'Pioggia sul foglio', hint: 'Dove lampeggia, cade una matita', rain: { every: 1.8 } }, { ...EASY[0], name: 'Corridoio in pulizia', hint: 'Il cancellino passa e fa perdere tutto', wiper: { y: 770, h: 120, w: 90, every: 9, speed: 680 } }, HARD[3]] };

export const fanOn = (f, time) => time % (f.on + f.off) < f.on;

/** Stessa arena, più grande: serve quando si gioca in più di quattro. */
export function enlarge(a, z) {
  const m = (v) => Math.round(v * z), big = (o) => { const q = { ...o }; for (const k of ['x', 'y', 'w', 'h', 'len']) if (q[k] !== undefined) q[k] = m(q[k]); if (q.spots) q.spots = q.spots.map(m); if (q.move) q.move = { ...q.move, dx: m(q.move.dx), dy: m(q.move.dy) }; return q; };
  const pt = ([x, y]) => [m(x), m(y)];
  return {
    ...a, size: z * (a.size || 1), solids: a.solids.map(big), plats: a.plats.map(big), spikes: a.spikes.map(big), spawns: a.spawns.map(pt), inkY: a.inkY === null ? null : m(a.inkY),
    ...(a.spinners && { spinners: a.spinners.map(big) }), ...(a.fans && { fans: a.fans.map(big) }), ...(a.wiper && { wiper: big(a.wiper) }), ...(a.prof && { prof: pt(a.prof) }),
    ...(a.porte && { porte: a.porte.map(pt) }), ...(a.ripari && { ripari: a.ripari.map((r) => ({ ...r, x: m(r.x), y: m(r.y) })) }), ...(a.tide && { tide: { ...a.tide, amp: m(a.tide.amp) } }), ...(a.closed && { closed: { x0: m(a.closed.x0), x1: m(a.closed.x1), top: m(a.closed.top) } }),
  };
}

/** Le partenze dell'arena più altre, le più lontane possibile, fino a otto. */
export function spawnsFor(a) {
  const out = a.spawns.map((p) => [...p]), z = a.size || 1, w = W * z, spots = [];
  const inside = (x, y) => a.solids.some((s) => x + 20 > s.x && x - 20 < s.x + s.w && y > s.y + 1 && y - 92 < s.y + s.h);
  for (const s of [...a.solids, ...a.plats.filter((p) => !p.move && !p.crumble && !p.flip)]) {
    if (s.desk) continue; // sulla cattedra ci si arriva, non ci si nasce
    if (a.inkY !== null && s.y > a.inkY - 40 - (a.tide?.amp || 0)) continue;
    for (let x = Math.max(50, s.x + 30); x <= Math.min(w - 50, s.x + s.w - 30); x += 30) if (s.y > 120 && !inside(x, s.y) && !a.spikes.some((q) => x > q.x - 30 && x < q.x + q.w + 30 && Math.abs(q.y - s.y) < 80) && !(a.spinners || []).some((q) => Math.hypot(q.x - x, q.y - s.y + 45) < q.len + 70) && !(a.fans || []).some((f) => f.up && x > f.x - 20 && x < f.x + f.w + 20 && s.y > f.y && s.y <= f.y + f.h + 5)) spots.push([x, s.y - 6]);
  }
  while (out.length < 8 && spots.length) {
    let best = null, bd = -1;
    for (const p of spots) { const d = Math.min(...out.map((o) => Math.hypot(o[0] - p[0], o[1] - p[1]))); if (d > bd) { bd = d; best = p; } }
    out.push(best);
  }
  return out;
}
