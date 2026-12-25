// Le arene. Mondo di 1600x900 unità; y cresce verso il basso.
// solids: blocchi pieni. plats: piattaforme sottili, si attraversano dal basso
// (con `move` oscillano, con `crumble` si spezzano). spikes: matite appuntite.
// inkY: livello dell'inchiostro rosso (con `tide` va su e giù). spinners: compassi che girano.
// rain: matite che cadono dall'alto, precedute da un avviso.
export const W = 1600;
export const H = 900;

export const QR_BLOCK = { x: 640, y: 262, w: 320, h: 320 };

export const LOBBY = {
  name: 'Ricreazione', theme: 'quadretti', lobby: true,
  solids: [
    { x: -200, y: 760, w: 2000, h: 400 },
    { x: -60, y: -400, w: 60, h: 1200 }, { x: 1600, y: -400, w: 60, h: 1200 },
    { ...QR_BLOCK, qr: true },
  ],
  plats: [{ x: 420, y: 600, w: 170 }, { x: 1010, y: 600, w: 170 }],
  spikes: [], inkY: null,
  spawns: [[250, 700], [1350, 700], [520, 700], [1080, 700]],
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
];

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
];

export const MODES = {
  facile: { name: 'Facile', note: 'Arene chiuse: non si cade fuori', arenas: EASY, suddenAt: 70, skill: 0.35 },
  normale: { name: 'Normale', note: 'Occhio al vuoto', arenas: ARENAS, suddenAt: 50, skill: 0.6 },
  difficile: { name: 'Difficile', note: 'Compassi, matite dal cielo, righelli che si spezzano', arenas: HARD, suddenAt: 38, skill: 0.85 },
};
