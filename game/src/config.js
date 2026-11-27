// game/src/config.js — tuning for Pip's Harvest Fair Dash: canvas, physics,
// the five fairground zones, the farmer, the hazards and the acorn tools.
export const CANVAS = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const PX_PER_METRE = 50;
export const FINISH_METRES = 1500;

export const TURKEY = {
  width: 56,
  height: 64,
  runSpeed: 265,
  jumpSpeed: 640,
  gravity: 1700,
  glideFall: 95,
  maxHearts: 3,
};

export const FARMER = {
  width: 64,
  height: 104,
  patrolSpeed: 120,
  chaseSpeed: 345,
  visionRange: 330,
  visionHalfAngle: 0.62,
  catchDistance: 46,
};

export const TOOLS = {
  scatter: { key: '1', name: 'Acorn Scatter', cost: 3, desc: 'Farmer pecks them' },
  burst: { key: '2', name: 'Feather Burst', cost: 2, desc: 'Dash + shield' },
  shell: { key: '3', name: 'Pumpkin Shell', cost: 5, desc: 'Disguise 6s' },
  haystack: { key: '4', name: 'Haystack Dive', cost: 1, desc: 'Hide till he passes' },
};

export const ZONE_LIST = [
  {
    id: 'patch',
    name: 'PUMPKIN PATCH',
    startMetres: 0,
    skyTop: '#7ec8f2',
    skyBottom: '#fde9b8',
    sun: '#fff3b0',
    ground: '#c98a3d',
    groundDark: '#a96f2c',
    accent: '#e07820',
    tagline: 'The fair is open and the farmer is watching.',
    farmerSpeed: 118,
    pumpkinEvery: 2.6,
    knifeEvery: 99,
    pressCount: 0,
    ovenCount: 0,
    creekCount: 0,
  },
  {
    id: 'maze',
    name: 'CORN MAZE',
    startMetres: 300,
    skyTop: '#6fb7e8',
    skyBottom: '#f7e3a1',
    sun: '#ffedb0',
    ground: '#8a6b34',
    groundDark: '#6f5527',
    accent: '#5d8a2a',
    tagline: 'Tall corn, short sightlines. Mind his lantern.',
    farmerSpeed: 132,
    pumpkinEvery: 3.4,
    knifeEvery: 99,
    pressCount: 0,
    ovenCount: 0,
    creekCount: 0,
  },
  {
    id: 'mill',
    name: 'CIDER MILL',
    startMetres: 650,
    skyTop: '#e8a34c',
    skyBottom: '#f9d976',
    sun: '#ffe9a8',
    ground: '#9c6b3f',
    groundDark: '#7d5430',
    accent: '#a83226',
    tagline: 'The press slams on the count. Run between beats.',
    farmerSpeed: 148,
    pumpkinEvery: 3.0,
    knifeEvery: 99,
    pressCount: 3,
    ovenCount: 0,
    creekCount: 0,
  },
  {
    id: 'kitchen',
    name: 'FARMHOUSE KITCHEN',
    startMetres: 950,
    skyTop: '#f2b879',
    skyBottom: '#fbe3b0',
    sun: '#ffd98a',
    ground: '#7a5230',
    groundDark: '#5f3e23',
    accent: '#c94f1e',
    tagline: 'The oven roars and the carving knife falls.',
    farmerSpeed: 165,
    pumpkinEvery: 99,
    knifeEvery: 3.4,
    pressCount: 0,
    ovenCount: 3,
    creekCount: 0,
  },
  {
    id: 'river',
    name: 'RIVERBANK DASH',
    startMetres: 1250,
    skyTop: '#f7b267',
    skyBottom: '#ffd9a0',
    sun: '#ffcf5e',
    ground: '#6f8f4a',
    groundDark: '#55703a',
    accent: '#2f6fb2',
    tagline: 'One creek, one farmer, one open gate. Run!',
    farmerSpeed: 185,
    pumpkinEvery: 2.8,
    knifeEvery: 4.0,
    pressCount: 0,
    ovenCount: 0,
    creekCount: 4,
  },
];

export function zoneForMetres(metres) {
  let zone = ZONE_LIST[0];
  for (const z of ZONE_LIST) if (metres >= z.startMetres) zone = z;
  return zone;
}

export function zoneIndexForMetres(metres) {
  let index = 0;
  for (let i = 0; i < ZONE_LIST.length; i += 1) if (metres >= ZONE_LIST[i].startMetres) index = i;
  return index;
}
