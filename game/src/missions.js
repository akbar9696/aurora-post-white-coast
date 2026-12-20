// Three sorties, one long polar night: rings, medicine drops, blizzard run home.
export const SORTIES = [
  {
    id: 'rings', title: 'SORTIE 1 · AURORA RINGS',
    brief: 'Thread the five aurora rings in order. Centre hits pay double.',
    objective: (s) => `Ring ${Math.min(s.objective + 1, 5)} of 5 — fly through the glowing hoop`,
    start: { x: 0, y: -260, z: 150, heading: 0, speed: 56 },
    wind: 0, snow: 0.25,
  },
  {
    id: 'drops', title: 'SORTIE 2 · MEDICINE RUN',
    brief: 'Drop a crate on each lit village green. Low and slow scores best.',
    objective: (s) => `Deliver to ${['Kallik', 'Sirmiq', 'Aput'][Math.min(s.objective, 2)]} — SPACE drops the crate`,
    start: { x: -60, y: 520, z: 190, heading: 0.12, speed: 54 },
    wind: 2.5, snow: 0.45,
  },
  {
    id: 'storm', title: 'SORTIE 3 · BLIZZARD RUN HOME',
    brief: 'Slip the three storm gates in gusting crosswind, then land on ICE 36.',
    objective: (s) => (s.objective < 3 ? `Storm gate ${s.objective + 1} of 3 — mind the gusts` : 'Land slow and level on the lit ice runway 36'),
    start: { x: 120, y: 980, z: 230, heading: -0.08, speed: 58 },
    wind: 8, snow: 1,
  },
];
export function gradeForScore(score) {
  if (score >= 5200) return 'S';
  if (score >= 4200) return 'A';
  if (score >= 3200) return 'B';
  if (score >= 2200) return 'C';
  return 'D';
}
export const CONTROLS = [
  ['← → / A D', 'turn'], ['↑ ↓', 'climb / sink'], ['W / S', 'throttle'],
  ['SHIFT', 'boost (burns fuel)'], ['SPACE', 'drop crate'], ['mouse drag', 'steer'],
  ['wheel', 'throttle'], ['P', 'pause'], ['R', 'restart'], ['M', 'mute'],
];
