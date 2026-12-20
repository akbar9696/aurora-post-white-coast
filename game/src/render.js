// Rendering the polar night: aurora sky, snow coast, villages, rings, ice runway.
// A chase camera projects the world; everything is drawn, nothing is loaded.
import { PALETTE as P, VIEW, clamp, mulberry, roundRect } from './config.js';
import { drawBushPlane, drawSnowSpray } from './aircraft.js';
import { wrapText } from './hud.js';
import { CONTROLS, gradeForScore } from './missions.js';

const stars = (() => {
  const rnd = mulberry(777);
  return Array.from({ length: 240 }, () => ({ x: rnd(), y: rnd() * 0.52, s: 0.6 + rnd() * 1.8, tw: rnd() * 6 }));
})();

// Project a world point into the chase camera. Returns null behind the plane.
export function project(f, x, y, z) {
  const dx = x - f.x, dy = y - f.y;
  const sin = Math.sin(f.heading), cos = Math.cos(f.heading);
  const fwd = dx * sin + dy * cos;
  const side = dx * cos - dy * sin;
  if (fwd < 14) return null;
  const camZ = f.z + 20;
  const horizon = VIEW.horizon + f.pitch * 54;
  return {
    x: VIEW.width / 2 + (side / fwd) * VIEW.focal,
    y: horizon - ((z - camZ) / fwd) * VIEW.focal,
    scale: VIEW.focal / fwd, fwd, side,
  };
}

function drawSky(ctx, f, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 90);
  sky.addColorStop(0, P.nightTop); sky.addColorStop(0.55, P.nightMid); sky.addColorStop(1, P.nightLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const s of stars) {
    const x = ((s.x - f.heading / (Math.PI * 2)) % 1 + 1) % 1 * VIEW.width;
    ctx.fillStyle = `rgba(230,245,255,${0.35 + 0.4 * Math.abs(Math.sin(time * 0.8 + s.tw))})`;
    ctx.fillRect(x, s.y * VIEW.height, s.s, s.s);
  }
  // Moon with a halo, fixed over the coast.
  const mx = VIEW.width * 0.82 - Math.sin(f.heading) * 60, my = 92;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 90);
  halo.addColorStop(0, 'rgba(220,240,255,0.5)'); halo.addColorStop(1, 'rgba(220,240,255,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 90, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#eef6fb'; ctx.beginPath(); ctx.arc(mx, my, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(170,195,215,0.55)';
  for (const [ox, oy, r] of [[-8, -5, 6], [9, 8, 4.5], [4, -13, 3.5]]) {
    ctx.beginPath(); ctx.arc(mx + ox, my + oy, r, 0, Math.PI * 2); ctx.fill();
  }
  drawAurora(ctx, time, f.heading);
}

function drawAurora(ctx, time, heading) {
  const bands = [
    { base: 58, amp: 34, col: P.auroraGreen, a: 0.34, speed: 0.16 },
    { base: 96, amp: 44, col: P.auroraTeal, a: 0.26, speed: 0.11 },
    { base: 140, amp: 30, col: P.auroraViolet, a: 0.20, speed: 0.21 },
  ];
  for (const b of bands) {
    for (let layer = 3; layer >= 1; layer--) {
      ctx.beginPath();
      for (let x = -40; x <= VIEW.width + 40; x += 32) {
        const w = Math.sin(x * 0.004 + time * b.speed + heading * 2) * b.amp
          + Math.sin(x * 0.011 - time * b.speed * 1.7) * b.amp * 0.35;
        const y = b.base + w + layer * 15;
        if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let x = VIEW.width + 40; x >= -40; x -= 32) {
        const w = Math.sin(x * 0.004 + time * b.speed + heading * 2) * b.amp
          + Math.sin(x * 0.011 - time * b.speed * 1.7) * b.amp * 0.35;
        ctx.lineTo(x, b.base + w + layer * 15 + 44 + Math.sin(x * 0.02 + time) * 9);
      }
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, b.base - 30, 0, b.base + 130);
      grad.addColorStop(0, `${b.col}${b.a / layer})`);
      grad.addColorStop(1, `${b.col}0)`);
      ctx.fillStyle = grad; ctx.fill();
    }
    // Bright lower edge with hanging rays.
    ctx.beginPath();
    for (let x = -40; x <= VIEW.width + 40; x += 24) {
      const w = Math.sin(x * 0.004 + time * b.speed + heading * 2) * b.amp
        + Math.sin(x * 0.011 - time * b.speed * 1.7) * b.amp * 0.35;
      const y = b.base + w + 15;
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `${b.col}0.55)`; ctx.lineWidth = 2.4; ctx.stroke();
  }
}

function drawGround(ctx, f) {
  const horizon = VIEW.horizon + f.pitch * 54;
  const g = ctx.createLinearGradient(0, horizon, 0, VIEW.height);
  g.addColorStop(0, '#7fa8c2'); g.addColorStop(0.35, '#c3dcea'); g.addColorStop(1, P.snowNear);
  ctx.fillStyle = g; ctx.fillRect(0, horizon, VIEW.width, VIEW.height - horizon);
  // Frozen-lake crack lines sweeping past under the plane.
  ctx.strokeStyle = 'rgba(70,140,175,0.35)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 14; i++) {
    const yy = ((i * 173 - (f.y % 173)) + 173) % 173;
    const p1 = project(f, f.x - 900, f.y + 60 + yy * 6, 0);
    const p2 = project(f, f.x + 900, f.y + 60 + yy * 6, 0);
    if (p1 && p2) { ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  }
}

function groundEllipse(ctx, f, x, y, rx, ry, fill) {
  const p = project(f, x, y, 0);
  if (!p || p.fwd > 2600) return;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx * p.scale, Math.max(1.5, ry * p.scale * 0.34), 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPeak(ctx, f, peak) {
  const p = project(f, peak.x, peak.y, 0);
  if (!p || p.fwd > 3400) return;
  const w = peak.w * p.scale, h = peak.h * p.scale;
  ctx.fillStyle = P.rockDark;
  ctx.beginPath(); ctx.moveTo(p.x - w / 2, p.y); ctx.lineTo(p.x, p.y - h); ctx.lineTo(p.x + w / 2, p.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.rock;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - h); ctx.lineTo(p.x + w / 2, p.y); ctx.lineTo(p.x + w * 0.08, p.y); ctx.closePath(); ctx.fill();
  // Snow cap with a jagged lower edge.
  const capH = h * peak.snow, capW = w * peak.snow;
  ctx.fillStyle = '#f2f9fd';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - h);
  ctx.lineTo(p.x + capW / 2, p.y - h + capH);
  ctx.lineTo(p.x + capW * 0.22, p.y - h + capH * 0.78);
  ctx.lineTo(p.x - capW * 0.1, p.y - h + capH * 1.05);
  ctx.lineTo(p.x - capW / 2, p.y - h + capH);
  ctx.closePath(); ctx.fill();
}

function drawPine(ctx, f, pine) {
  const p = project(f, pine.x, pine.y, 0);
  if (!p || p.fwd > 1500) return;
  const h = clamp(30 * pine.s * p.scale, 2, 130), w = h * 0.42;
  ctx.fillStyle = pine.tone > 0.5 ? P.pineLit : P.pine;
  for (let i = 0; i < 3; i++) {
    const yy = p.y - h * (i * 0.26), ww = w * (1 - i * 0.24);
    ctx.beginPath();
    ctx.moveTo(p.x - ww / 2, yy); ctx.lineTo(p.x, yy - h * 0.52); ctx.lineTo(p.x + ww / 2, yy);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(240,250,255,0.75)';
  ctx.beginPath(); ctx.moveTo(p.x - w * 0.13, p.y - h * 0.86); ctx.lineTo(p.x, p.y - h * 1.04); ctx.lineTo(p.x + w * 0.13, p.y - h * 0.86); ctx.closePath(); ctx.fill();
}

function drawHouse(ctx, f, house, time) {
  const p = project(f, house.x, house.y, 0);
  if (!p || p.fwd > 1700) return;
  const w = clamp(26 * house.s * p.scale, 2, 90), h = w * 0.62;
  ctx.fillStyle = house.warm > 0.5 ? '#5a3d2c' : '#4a3a34';
  ctx.fillRect(p.x - w / 2, p.y - h, w, h);
  ctx.fillStyle = '#eef6fb';
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.62, p.y - h); ctx.lineTo(p.x, p.y - h * 1.55); ctx.lineTo(p.x + w * 0.62, p.y - h);
  ctx.closePath(); ctx.fill();
  if (w > 12) {
    ctx.fillStyle = P.lamp; ctx.shadowColor = P.amber; ctx.shadowBlur = 8;
    ctx.fillRect(p.x - w * 0.3, p.y - h * 0.72, w * 0.18, h * 0.3);
    ctx.fillRect(p.x + w * 0.12, p.y - h * 0.72, w * 0.18, h * 0.3);
    ctx.shadowBlur = 0;
    // Chimney smoke curling into the night.
    const t = ((time * 0.24 + house.warm) % 1);
    ctx.fillStyle = `rgba(225,240,250,${0.32 * (1 - t)})`;
    ctx.beginPath(); ctx.ellipse(p.x + w * 0.28 + t * 14, p.y - h * 1.6 - t * 26, 3 + t * 9, 2.4 + t * 6, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBeacon(ctx, f, beacon, time) {
  const p = project(f, beacon.x, beacon.y, 0);
  if (!p || p.fwd > 2600) return;
  const h = clamp(64 * p.scale, 4, 190), w = h * 0.2;
  ctx.fillStyle = '#e8eef2';
  ctx.beginPath();
  ctx.moveTo(p.x - w / 2, p.y); ctx.lineTo(p.x - w * 0.3, p.y - h); ctx.lineTo(p.x + w * 0.3, p.y - h); ctx.lineTo(p.x + w / 2, p.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.fuselage;
  ctx.fillRect(p.x - w * 0.42, p.y - h * 0.62, w * 0.84, h * 0.16);
  ctx.fillRect(p.x - w * 0.34, p.y - h * 0.3, w * 0.68, h * 0.14);
  const sweep = Math.sin(time * 0.9 + beacon.x) ;
  const grad = ctx.createLinearGradient(p.x, p.y - h, p.x + sweep * 320, p.y - h + 60);
  grad.addColorStop(0, 'rgba(255,230,160,0.5)'); grad.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - h);
  ctx.lineTo(p.x + sweep * 340, p.y - h - 26);
  ctx.lineTo(p.x + sweep * 340, p.y - h + 74);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.lamp; ctx.shadowColor = P.amber; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(p.x, p.y - h - 3, Math.max(2.4, w * 0.22), 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
}

function drawRunway(ctx, f, runway, time) {
  const r = runway;
  const corners = [
    [r.x - r.width / 2, r.y - r.length / 2], [r.x + r.width / 2, r.y - r.length / 2],
    [r.x + r.width / 2, r.y + r.length / 2], [r.x - r.width / 2, r.y + r.length / 2],
  ].map(([x, y]) => project(f, x, y, 0));
  if (corners.some((c) => !c) || corners[0].fwd > 1700) return;
  ctx.fillStyle = '#3d6d86';
  ctx.beginPath();
  corners.forEach((c, i) => (i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(240,250,255,0.85)'; ctx.lineWidth = 2; ctx.stroke();
  // Centreline dashes and threshold piano keys.
  ctx.fillStyle = '#ffffff';
  for (let d = -r.length / 2 + 30; d < r.length / 2 - 20; d += 52) {
    const a = project(f, r.x, r.y + d, 0), b = project(f, r.x, r.y + d + 26, 0);
    if (a && b) { ctx.lineWidth = Math.max(1, 3.4 * a.scale); ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (let i = -2; i <= 2; i++) {
    const a = project(f, r.x + i * 8, r.y - r.length / 2 + 8, 0);
    const b = project(f, r.x + i * 8, r.y - r.length / 2 + 44, 0);
    if (a && b) { ctx.lineWidth = Math.max(1, 4 * a.scale); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  // Edge lights and green threshold bar, sequenced flashers down the strip.
  for (let d = -r.length / 2; d <= r.length / 2; d += 44) {
    for (const sx of [-1, 1]) {
      const p = project(f, r.x + sx * (r.width / 2 + 5), r.y + d, 0);
      if (!p) continue;
      const seq = ((d / 44 + Math.floor(time * 3)) % 6) === 0;
      ctx.fillStyle = seq ? '#ffffff' : P.lamp;
      ctx.shadowColor = P.amber; ctx.shadowBlur = seq ? 14 : 7;
      ctx.beginPath(); ctx.arc(p.x, p.y - 2, clamp(2.6 * p.scale, 1.2, 5), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
  const th = project(f, r.x, r.y - r.length / 2, 0);
  if (th && th.fwd < 780) {
    ctx.fillStyle = P.good; ctx.shadowColor = P.good; ctx.shadowBlur = 12;
    ctx.fillRect(th.x - 34 * th.scale, th.y - 3, 68 * th.scale, 4);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff'; ctx.font = `800 ${clamp(30 * th.scale, 10, 42)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('36', th.x, th.y + clamp(58 * th.scale, 16, 76));
  }
}

function drawRing(ctx, f, ring, index, active, done, time) {
  const p = project(f, ring.x, ring.y, ring.z);
  if (!p || p.fwd > 2400) return;
  const rx = ring.r * p.scale, ry = rx * 0.94;
  if (rx < 3) return;
  const col = done ? 'rgba(120,200,170,0.35)' : active ? '#ffd23c' : 'rgba(120,230,255,0.55)';
  if (active) { ctx.shadowColor = '#ffb454'; ctx.shadowBlur = 26; }
  ctx.strokeStyle = col; ctx.lineWidth = clamp(7 * p.scale, 1.6, 13);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = active ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = clamp(2.2 * p.scale, 0.8, 4);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2); ctx.stroke();
  // Aurora sparkles around the hoop and a numbered badge.
  if (active && rx > 22) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + time * 1.6;
      ctx.fillStyle = i % 2 ? '#4dff9d' : '#7fd4ff';
      ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * rx, p.y + Math.sin(a) * ry, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(6,18,28,0.85)';
    ctx.beginPath(); ctx.arc(p.x, p.y - ry - 16, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(index + 1), p.x, p.y - ry - 10);
  }
}

function drawGate(ctx, f, gate, active, time) {
  const p = project(f, gate.x, gate.y, gate.z);
  if (!p || p.fwd > 2400) return;
  const w = gate.r * p.scale, h = w * 1.15;
  if (w < 4) return;
  const col = active ? '#c792ff' : 'rgba(170,140,255,0.45)';
  if (active) { ctx.shadowColor = '#a55eff'; ctx.shadowBlur = 24; }
  ctx.strokeStyle = col; ctx.lineWidth = clamp(8 * p.scale, 2, 14); ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - w, p.y + h); ctx.lineTo(p.x - w, p.y - h * 0.4);
  ctx.quadraticCurveTo(p.x, p.y - h * 1.25, p.x + w, p.y - h * 0.4);
  ctx.lineTo(p.x + w, p.y + h);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Icicles hanging from the arch.
  ctx.fillStyle = 'rgba(210,240,255,0.85)';
  for (let i = -3; i <= 3; i++) {
    const ix = p.x + (i / 3.4) * w, iy = p.y - h * (0.72 + (1 - Math.abs(i) / 3.4) * 0.3);
    ctx.beginPath();
    ctx.moveTo(ix - 4 * p.scale, iy); ctx.lineTo(ix + 4 * p.scale, iy); ctx.lineTo(ix, iy + 20 * p.scale);
    ctx.closePath(); ctx.fill();
  }
  if (active) {
    ctx.fillStyle = 'rgba(6,18,28,0.85)';
    roundRect(ctx, p.x - 52, p.y - h * 1.32 - 30, 104, 26, 8); ctx.fill();
    ctx.fillStyle = '#e6d5ff'; ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('STORM GATE', p.x, p.y - h * 1.32 - 12);
    void time;
  }
}

function drawZone(ctx, f, zone, active, time) {
  groundEllipse(ctx, f, zone.x, zone.y, zone.r, zone.r, zone.done ? 'rgba(77,255,157,0.30)' : active ? 'rgba(255,180,84,0.34)' : 'rgba(255,180,84,0.15)');
  const p = project(f, zone.x, zone.y, 0);
  if (!p || p.fwd > 2400) return;
  ctx.strokeStyle = zone.done ? P.good : P.amber;
  ctx.lineWidth = clamp(4 * p.scale, 1.2, 7);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, zone.r * p.scale, zone.r * p.scale * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, zone.r * 0.45 * p.scale, zone.r * 0.45 * p.scale * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Light pillar so the village green reads from far off.
  const top = project(f, zone.x, zone.y, 130);
  if (top && active) {
    const grad = ctx.createLinearGradient(0, top.y, 0, p.y);
    grad.addColorStop(0, 'rgba(255,200,110,0)'); grad.addColorStop(1, 'rgba(255,200,110,0.4)');
    ctx.fillStyle = grad;
    ctx.fillRect(p.x - 13 * p.scale, top.y, 26 * p.scale, p.y - top.y);
  }
  if (p.scale > 0.22) {
    ctx.fillStyle = 'rgba(6,18,28,0.85)';
    const label = zone.done ? `${zone.name} ✓` : zone.name.toUpperCase();
    ctx.font = '800 15px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 22;
    roundRect(ctx, p.x - w / 2, p.y - 64 * p.scale - 34, w, 26, 8); ctx.fill();
    ctx.strokeStyle = zone.done ? P.good : P.amber; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(label, p.x, p.y - 64 * p.scale - 16);
  }
  void time;
}

function drawFuelCache(ctx, f, cache, time) {
  if (cache.taken) return;
  const p = project(f, cache.x, cache.y, cache.z);
  if (!p || p.fwd > 2000) return;
  const s = clamp(p.scale, 0.1, 2.4);
  ctx.fillStyle = 'rgba(77,255,157,0.22)';
  ctx.beginPath(); ctx.arc(p.x, p.y, 30 * s, 0, Math.PI * 2); ctx.fill();
  for (const ox of [-13, 0, 13]) {
    ctx.fillStyle = ox === 0 ? '#2e9e5b' : '#237a46';
    roundRect(ctx, p.x + ox * s - 8 * s, p.y - 15 * s, 16 * s, 30 * s, 3 * s); ctx.fill();
    ctx.fillStyle = '#eafff2';
    ctx.fillRect(p.x + ox * s - 5 * s, p.y - 8 * s, 10 * s, 3 * s);
  }
  ctx.fillStyle = P.good; ctx.font = `800 ${clamp(15 * s, 9, 20)}px system-ui, sans-serif`; ctx.textAlign = 'center';
  ctx.fillText('FUEL', p.x, p.y - 24 * s - Math.sin(time * 3) * 3);
}

function drawSnowfall(ctx, state, f, time) {
  const n = Math.floor(state.sortie.snow * 190);
  ctx.strokeStyle = 'rgba(245,252,255,0.75)';
  for (let i = 0; i < n; i++) {
    const seed = i * 137.5;
    const x = ((seed * 7 + time * (60 + f.windX * 14) + i * 53) % (VIEW.width + 80)) - 40;
    const y = ((seed + time * (150 + (i % 5) * 46)) % (VIEW.height + 40)) - 20;
    const len = 5 + (i % 4) * 3 + f.speed * 0.08;
    ctx.lineWidth = 1 + (i % 3) * 0.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - f.windX * 1.6 - 3, y + len); ctx.stroke();
  }
}

export function drawScene(ctx, state) {
  const f = state.flight, world = state.world, time = state.time;
  ctx.save();
  ctx.translate(VIEW.width / 2, VIEW.height / 2);
  ctx.rotate(-f.bank * 0.16);
  ctx.translate(-VIEW.width / 2, -VIEW.height / 2);
  drawSky(ctx, f, time);
  drawGround(ctx, f);
  for (const l of world.lakes) groundEllipse(ctx, f, l.x, l.y, l.rx, l.ry, 'rgba(64,160,190,0.55)');
  for (const d of world.drifts) groundEllipse(ctx, f, d.x, d.y, d.rx, d.ry, 'rgba(255,255,255,0.35)');
  if (state.sortie.id === 'drops') world.zones.forEach((z, i) => drawZone(ctx, f, z, i === state.objective, time));
  drawRunway(ctx, f, world.runway, time);
  // Everything standing on the coast, far to near.
  const standing = [];
  for (const p of world.peaks) standing.push({ y: p.y, draw: () => drawPeak(ctx, f, p) });
  for (const b of world.beacons) standing.push({ y: b.y, draw: () => drawBeacon(ctx, f, b, time) });
  for (const h of world.houses) standing.push({ y: h.y, draw: () => drawHouse(ctx, f, h, time) });
  for (const t of world.pines) standing.push({ y: t.y, draw: () => drawPine(ctx, f, t) });
  standing.sort((a, b) => Math.hypot(b.y - f.y, 0) - Math.hypot(a.y - f.y, 0));
  for (const item of standing) item.draw();
  for (const s of world.shards) {
    const p = project(f, s.x, s.y, 0);
    if (!p || p.fwd > 1200) continue;
    const h = clamp(20 * s.s * p.scale, 2, 80);
    ctx.fillStyle = 'rgba(150,220,245,0.8)';
    ctx.beginPath();
    ctx.moveTo(p.x - h * 0.3, p.y); ctx.lineTo(p.x + s.lean * h, p.y - h); ctx.lineTo(p.x + h * 0.3, p.y);
    ctx.closePath(); ctx.fill();
  }
  if (state.sortie.id === 'rings') world.rings.forEach((r, i) => drawRing(ctx, f, r, i, i === state.objective, i < state.objective, time));
  if (state.sortie.id === 'storm') world.gates.forEach((g, i) => drawGate(ctx, f, g, i === state.objective, time));
  for (const c of world.fuelCaches) drawFuelCache(ctx, f, c, time);
  // Falling medicine crates under their parachutes.
  for (const crate of state.cratesFalling) {
    const p = project(f, crate.x, crate.y, crate.z);
    if (!p) continue;
    const s = clamp(p.scale, 0.15, 2);
    ctx.fillStyle = '#ff8a3c';
    ctx.beginPath(); ctx.arc(p.x, p.y - 20 * s, 21 * s, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p.x - 20 * s, p.y - 20 * s); ctx.lineTo(p.x, p.y);
    ctx.moveTo(p.x + 20 * s, p.y - 20 * s); ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.fillStyle = '#8a5a30'; ctx.fillRect(p.x - 10 * s, p.y, 20 * s, 16 * s);
    ctx.fillStyle = '#fff';
    ctx.fillRect(p.x - 2 * s, p.y + 3 * s, 4 * s, 10 * s);
    ctx.fillRect(p.x - 6 * s, p.y + 6 * s, 12 * s, 4 * s);
  }
  ctx.restore();

  // The plane herself, low centre, with spray when she skims the snow.
  const planeY = VIEW.height - 238 + f.pitch * 26;
  drawSnowSpray(ctx, VIEW.width / 2, planeY, clamp((46 - f.z) / 46, 0, 1) * clamp(f.speed / 60, 0, 1), time);
  drawBushPlane(ctx, VIEW.width / 2, planeY, 1.12, f.bank, f.pitch, time, f.throttle);
  drawSnowfall(ctx, state, f, time);
  // Vignette to seat the night around the edges.
  const vig = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 380, VIEW.width / 2, VIEW.height / 2, 820);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(2,8,16,0.42)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawTargetArrow(ctx, state);
}

function drawTargetArrow(ctx, state) {
  const target = state.target;
  if (!target || state.screen !== 'fly') return;
  const f = state.flight;
  const p = project(f, target.x, target.y, target.z ?? 120);
  const dist = Math.round(Math.hypot(target.x - f.x, target.y - f.y));
  ctx.textAlign = 'center';
  if (p && p.x > 90 && p.x < VIEW.width - 90 && p.y > 110 && p.y < VIEW.height - 190) {
    ctx.fillStyle = 'rgba(6,18,28,0.8)';
    roundRect(ctx, p.x - 44, p.y - 88, 88, 26, 8); ctx.fill();
    ctx.fillStyle = P.good; ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(`${dist} m`, p.x, p.y - 70);
    return;
  }
  const bearing = Math.atan2(target.x - f.x, target.y - f.y);
  let rel = bearing - f.heading;
  rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  const cx = VIEW.width / 2 + Math.sin(rel) * 330, cy = 252 - Math.cos(rel) * 40;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(rel);
  ctx.fillStyle = P.good; ctx.shadowColor = P.good; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(17, 14); ctx.lineTo(0, 5); ctx.lineTo(-17, 14); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(`${dist} m`, cx, cy + 42);
}

function panelCard(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5,16,27,0.86)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,180,84,0.7)'; ctx.lineWidth = 2; ctx.stroke();
}

export function drawTitle(ctx, state) {
  drawScene(ctx, state);
  ctx.fillStyle = 'rgba(3,10,20,0.34)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = P.amber; ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('✦  POLAR NIGHT FREIGHT  ✦', VIEW.width / 2, 104);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 92px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(64,255,170,0.65)'; ctx.shadowBlur = 34;
  ctx.fillText('AURORA POST', VIEW.width / 2, 196);
  ctx.shadowBlur = 0;
  ctx.fillStyle = P.ink; ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('One bush plane, three villages, and the long dark between them.', VIEW.width / 2, 238);
  panelCard(ctx, VIEW.width / 2 - 430, 428, 860, 196);
  ctx.textAlign = 'left'; ctx.fillStyle = P.amber; ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('TONIGHT\'S SORTIES', VIEW.width / 2 - 398, 466);
  ctx.fillStyle = P.ink; ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('1  Aurora Rings — thread five glowing hoops over the coast', VIEW.width / 2 - 398, 500);
  ctx.fillText('2  Medicine Run — parachute crates onto three lit village greens', VIEW.width / 2 - 398, 532);
  ctx.fillText('3  Blizzard Run Home — storm gates, crosswind, land on ICE 36', VIEW.width / 2 - 398, 564);
  ctx.fillStyle = P.dim; ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('←→ turn · ↑↓ climb/sink · W/S throttle · SHIFT boost · SPACE drop · drag mouse to steer', VIEW.width / 2 - 398, 598);
  ctx.textAlign = 'center';
  ctx.fillStyle = P.good; ctx.font = '900 27px system-ui, sans-serif';
  if (Math.sin(state.time * 3.4) > -0.35) ctx.fillText('PRESS ENTER OR CLICK TO FLY', VIEW.width / 2, 678);
}

export function drawBrief(ctx, state) {
  drawScene(ctx, state);
  ctx.fillStyle = 'rgba(3,10,20,0.45)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panelCard(ctx, VIEW.width / 2 - 380, 196, 760, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = P.amber; ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(state.sortie.title, VIEW.width / 2, 272);
  ctx.fillStyle = P.ink; ctx.font = '600 22px system-ui, sans-serif';
  wrapText(ctx, state.sortie.brief, VIEW.width / 2 - 320, 322, 640, 30);
  ctx.fillStyle = P.dim; ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(`Score so far ${state.score} · fuel and hull carry over`, VIEW.width / 2, 420);
  ctx.fillStyle = P.good; ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('ENTER — TAKE OFF', VIEW.width / 2, 466);
}

export function drawPause(ctx, state) {
  drawScene(ctx, state);
  ctx.fillStyle = 'rgba(3,10,20,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panelCard(ctx, VIEW.width / 2 - 300, 170, 600, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff'; ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 240);
  ctx.textAlign = 'left'; ctx.font = '600 19px system-ui, sans-serif';
  CONTROLS.forEach(([key, what], i) => {
    const x = VIEW.width / 2 - 240 + (i % 2) * 270, y = 292 + Math.floor(i / 2) * 42;
    ctx.fillStyle = P.amber; ctx.fillText(key, x, y);
    ctx.fillStyle = P.ink; ctx.fillText(what, x + 118, y);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = P.good; ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('P — RESUME · R — RESTART THE NIGHT', VIEW.width / 2, 518);
}

export function drawEnd(ctx, state) {
  drawScene(ctx, state);
  ctx.fillStyle = state.won ? 'rgba(4,24,18,0.5)' : 'rgba(28,6,6,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panelCard(ctx, VIEW.width / 2 - 400, 150, 800, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.won ? P.good : P.bad;
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.fillText(state.won ? 'HOME BEFORE DAWN' : 'DOWN IN THE SNOW', VIEW.width / 2, 238);
  ctx.fillStyle = P.ink; ctx.font = '600 21px system-ui, sans-serif';
  wrapText(ctx, state.endReason, VIEW.width / 2 - 330, 286, 660, 28);
  ctx.fillStyle = P.dim; ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 382);
  ctx.fillStyle = '#fff'; ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(String(state.score), VIEW.width / 2, 448);
  if (state.won) {
    ctx.fillStyle = P.amber; ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillText(`GRADE ${gradeForScore(state.score)}`, VIEW.width / 2, 500);
  }
  ctx.fillStyle = P.good; ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText('ENTER OR R — FLY THE NIGHT AGAIN', VIEW.width / 2, 544);
}
