// Island world: terrain heights, runway, scenery and ring courses.
import { createRng, valueNoise } from './random.js';

export const RUNWAY = { x: 0, z: 0, length: 520, width: 34, heading: 0 };
export const SEA_LEVEL = 0;

export function terrainHeight(x, z, seed = 1) {
  const dist = Math.hypot(x, z);
  const island = Math.max(0, 1 - dist / 2000);
  const dome = island * island * 82;
  const hills = valueNoise(x / 260 + 40, z / 260 + 40, seed) * 52 * island
    + valueNoise(x / 80 + 9, z / 80 + 9, seed) * 13 * island;
  let h = dome + hills - 16;
  // Flatten a wide corridor for the runway (runs north-south along z).
  const across = Math.abs(x - RUNWAY.x);
  const along = Math.abs(z - RUNWAY.z);
  if (across < 170 && along < RUNWAY.length / 2 + 170) {
    const blend = Math.max(0, Math.min(1, (across - 58) / 110));
    const endBlend = Math.max(0, Math.min(1, (along - RUNWAY.length / 2 - 30) / 140));
    const flat = Math.max(blend, endBlend);
    h = h * flat + 6 * (1 - flat);
  }
  return h;
}

export function groundHeight(x, z, seed = 1) {
  return Math.max(SEA_LEVEL, terrainHeight(x, z, seed));
}

export function buildScenery(seed = 1) {
  const rng = createRng(seed * 7919 + 13);
  const trees = [], houses = [], clouds = [];
  for (let i = 0; i < 260; i++) {
    const x = (rng() - 0.5) * 2600, z = (rng() - 0.5) * 2600;
    const h = terrainHeight(x, z, seed);
    if (h < 9 || Math.abs(x) < 55) continue;
    trees.push({ x, z, y: h, s: 0.8 + rng() * 0.9 });
  }
  for (let i = 0; i < 26; i++) {
    const x = (rng() - 0.5) * 1500, z = (rng() - 0.5) * 1500;
    const h = terrainHeight(x, z, seed);
    if (h < 9 || Math.abs(x) < 70) continue;
    houses.push({ x, z, y: h, w: 12 + rng() * 10, rot: rng() * Math.PI, warm: rng() > 0.5 });
  }
  for (let i = 0; i < 22; i++) {
    clouds.push({ x: (rng() - 0.5) * 3200, z: (rng() - 0.5) * 3200, y: 300 + rng() * 170, s: 60 + rng() * 110 });
  }
  return { trees, houses, clouds };
}

export function buildRings() {
  const pts = [
    [0, 150, -520], [210, 175, -830], [90, 150, -1180], [-260, 185, -1330],
    [-470, 160, -980], [-380, 140, -560], [-120, 165, -300], [170, 150, -60],
  ];
  return pts.map(([x, y, z], i) => ({ x, y, z, r: 34, index: i, passed: false }));
}
