// Ember Valley: a seeded valley with fields, a river, a town and two runways.
export const RINGS = [
  { x: 0, y: 150, z: 420, r: 62 },
  { x: 430, y: 205, z: 1180, r: 62 },
  { x: -390, y: 255, z: 1960, r: 62 },
  { x: 360, y: 195, z: 2740, r: 62 },
  { x: 0, y: 165, z: 3450, r: 62 },
];
export const HOME_RUNWAY = { x: 0, z0: -420, z1: 300, w: 112 };
export const FAR_RUNWAY = { x: 0, z0: 3920, z1: 4680, w: 112 };
export const TOWN = { x: 560, z: 1250 };

function hash(a, b) {
  let n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function riverX(z) {
  return -620 + Math.sin(z * 0.0011) * 260 + Math.sin(z * 0.00037) * 140;
}

export function groundHeight(x, z) {
  const side = Math.max(0, Math.abs(x) - 760) / 900;
  const ridge = Math.pow(side, 1.65) * 330;
  const bumps = Math.sin(x * 0.004 + z * 0.0016) * 26 + Math.cos(z * 0.0031 - x * 0.0012) * 20;
  const far = Math.max(0, (Math.abs(z - 2100) - 2900) / 1600) * 120;
  let h = ridge + far + bumps * Math.min(1, Math.abs(x) / 700);
  if (Math.abs(x) < 190 && z > -700 && z < 500) h *= 0.04;
  if (Math.abs(x) < 190 && z > 3700 && z < 4900) h *= 0.04;
  return h;
}

export function fieldColor(x, z, h) {
  if (h > 305) return '#eef3f7';
  if (h > 185) return '#77879a';
  if (h > 82) return '#4d7250';
  const cell = Math.floor((x + 4000) / 300) * 7 + Math.floor((z + 4000) / 300) * 13;
  const palette = ['#7fae4c', '#c9b458', '#5d9448', '#a8bf57', '#8a6f3e', '#6fa653'];
  if (Math.abs(x - riverX(z)) < 95) return '#3f9db8';
  if (Math.abs(x) < 330 && z > -650 && z < 560) return '#79a84f';
  if (Math.abs(x) < 330 && z > 3750 && z < 4900) return '#79a84f';
  return palette[Math.abs(cell) % palette.length];
}

export const BUILDINGS = [];
for (let i = 0; i < 64; i++) {
  const gx = (i % 8) - 3.5;
  const gz = Math.floor(i / 8) - 3.5;
  const jitter = hash(i, 9) * 34 - 17;
  BUILDINGS.push({
    x: TOWN.x + gx * 92 + jitter,
    z: TOWN.z + gz * 96 + hash(i, 4) * 30 - 15,
    w: 42 + hash(i, 1) * 30,
    d: 42 + hash(i, 2) * 30,
    h: 34 + hash(i, 3) * 96,
    tone: ['#e8dcc8', '#d9b48c', '#b8c7d6', '#e5c9a8', '#c7d3b8'][i % 5],
    roof: ['#9c4a38', '#6e4a3a', '#54677c', '#a85f3d'][i % 4],
  });
}

export const TREES = [];
for (let i = 0; i < 260; i++) {
  const x = hash(i, 21) * 3400 - 1700;
  const z = hash(i, 22) * 6200 - 900;
  if (Math.abs(x) < 150) continue;
  TREES.push({ x, z, s: 13 + hash(i, 23) * 15 });
}

export const CLOUDS = [];
for (let i = 0; i < 42; i++) {
  CLOUDS.push({
    x: hash(i, 31) * 4200 - 2100,
    y: 540 + hash(i, 32) * 280,
    z: hash(i, 33) * 6800 - 1000,
    s: 75 + hash(i, 34) * 115,
  });
}

export function onRunway(x, z) {
  for (const r of [HOME_RUNWAY, FAR_RUNWAY]) {
    if (Math.abs(x - r.x) < r.w / 2 && z > r.z0 && z < r.z1) return r;
  }
  return null;
}
