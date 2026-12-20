// Aurora Post — tuning, palette and small math helpers shared by every module.
export const VIEW = { width: 1280, height: 720, horizon: 318, focal: 640 };
export const PLANE = {
  minSpeed: 24, cruiseSpeed: 58, maxSpeed: 96, boostSpeed: 118,
  stallSpeed: 31, ceiling: 620, turnRate: 0.62, climbRate: 17,
  fuelBurn: 0.55, boostBurn: 2.4, tank: 100,
};
export const PALETTE = {
  nightTop: '#04101f', nightMid: '#0a2340', nightLow: '#14506b',
  auroraGreen: 'rgba(64,255,170,', auroraTeal: 'rgba(40,220,255,',
  auroraViolet: 'rgba(165,110,255,',
  snowFar: '#9fc4d8', snowNear: '#e8f4fa', ice: '#57b8c9', iceDeep: '#1d6f8e',
  pine: '#0d2f33', pineLit: '#17504a', rock: '#33506b', rockDark: '#1c3249',
  amber: '#ffb454', amberHot: '#ff8a3c', lamp: '#ffd98a',
  panel: '#101c26', panelEdge: '#2b4356', gaugeFace: '#0a141d',
  ink: '#eaf6ff', dim: '#9fc0d4', good: '#4dff9d', warn: '#ffd23c', bad: '#ff5a5a',
  fuselage: '#d94f30', fuselageDark: '#a8351f', cream: '#f6ead2', ski: '#24313d',
};
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const deg = (rad) => ((rad * 180) / Math.PI % 360 + 360) % 360;
export const pad3 = (n) => String(Math.round(n)).padStart(3, '0');
// Deterministic seeded random so the coast is the same on every machine.
export function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
