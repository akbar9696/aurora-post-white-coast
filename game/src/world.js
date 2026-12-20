// The White Coast: frozen lakes, pine forest, peaks, lit villages, the ice runway,
// aurora rings, medicine drop zones and blizzard gates. All placed once, seeded.
import { mulberry } from './config.js';

export const RUNWAY = { x: 0, y: 2600, heading: 0, length: 520, width: 46, name: 'ICE 36' };

export function buildWorld() {
  const rnd = mulberry(20261220);
  const pines = [], peaks = [], lakes = [], shards = [], houses = [], drifts = [];
  for (let i = 0; i < 520; i++) {
    const x = (rnd() - 0.5) * 5200, y = rnd() * 4200 - 500;
    if (Math.abs(x) < 90 && y > 2200) continue; // keep the strip clear
    pines.push({ x, y, s: 0.7 + rnd() * 1.5, tone: rnd() });
  }
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    peaks.push({ x: side * (950 + rnd() * 1900), y: rnd() * 4600 - 600, h: 190 + rnd() * 330, w: 260 + rnd() * 380, snow: 0.35 + rnd() * 0.3 });
  }
  for (let i = 0; i < 14; i++) lakes.push({ x: (rnd() - 0.5) * 3600, y: rnd() * 3800, rx: 180 + rnd() * 420, ry: 90 + rnd() * 190, rot: rnd() * 3 });
  for (let i = 0; i < 130; i++) shards.push({ x: (rnd() - 0.5) * 4200, y: rnd() * 4000 - 300, s: 0.5 + rnd() * 1.6, lean: (rnd() - 0.5) * 0.7 });
  for (let i = 0; i < 90; i++) drifts.push({ x: (rnd() - 0.5) * 4400, y: rnd() * 4000 - 300, rx: 60 + rnd() * 200, ry: 14 + rnd() * 30 });
  const villages = [
    { name: 'Kallik', x: -520, y: 1250 }, { name: 'Sirmiq', x: 610, y: 1780 }, { name: 'Aput', x: -380, y: 2280 },
  ];
  for (const v of villages) {
    for (let i = 0; i < 16; i++) {
      houses.push({ x: v.x + (rnd() - 0.5) * 260, y: v.y + (rnd() - 0.5) * 200, s: 0.8 + rnd() * 0.9, warm: rnd() });
    }
  }
  // Sortie 1: five aurora rings climbing and turning over the coast.
  const rings = [
    { x: 0, y: 420, z: 150, r: 34 }, { x: -260, y: 820, z: 210, r: 32 },
    { x: 190, y: 1240, z: 265, r: 30 }, { x: -140, y: 1680, z: 205, r: 30 },
    { x: 60, y: 2120, z: 300, r: 28 },
  ];
  // Sortie 2: medicine crates onto the three village greens.
  const zones = villages.map((v, i) => ({ x: v.x, y: v.y, r: 95 - i * 10, name: v.name, done: false }));
  // Sortie 3: blizzard gates on the run home to the ice strip.
  const gates = [
    { x: -300, y: 1500, z: 190, r: 40 }, { x: 260, y: 1950, z: 150, r: 38 }, { x: 0, y: 2320, z: 110, r: 36 },
  ];
  const fuelCaches = [
    { x: -180, y: 980, z: 90, taken: false }, { x: 330, y: 1560, z: 110, taken: false },
    { x: -60, y: 2050, z: 80, taken: false },
  ];
  const beacons = [
    { x: -700, y: 700, name: 'North Light' }, { x: 760, y: 1420, name: 'Fox Point' }, { x: -620, y: 2480, name: 'Home Light' },
  ];
  return { pines, peaks, lakes, shards, houses, drifts, villages, rings, zones, gates, fuelCaches, beacons, runway: RUNWAY };
}

// Height of the ground under a point: flat snow plain, peaks only at the edges.
export function groundHeight(world, x, y) {
  let h = 0;
  for (const p of world.peaks) {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < p.w) h = Math.max(h, p.h * (1 - d / p.w));
  }
  return h;
}
