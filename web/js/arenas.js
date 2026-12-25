// Le arene. Mondo di 1600x900 unità; y cresce verso il basso.
// solids: blocchi pieni. plats: piattaforme sottili, si attraversano dal basso
// (con `move` oscillano). spikes: matite appuntite. inkY: livello dell'inchiostro rosso.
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
