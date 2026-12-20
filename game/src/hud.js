// Glass-cockpit HUD plus a lit steam-gauge panel: speed and altitude tapes,
// compass ribbon, attitude ball, altimeter, fuel and hull, chart minimap.
import { PALETTE as P, VIEW, clamp, deg, pad3, roundRect } from './config.js';

function tape(ctx, x, y, value, step, label, unit, colour) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,28,0.72)';
  roundRect(ctx, x - 38, y - 118, 76, 236, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(140,210,240,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.beginPath(); ctx.rect(x - 38, y - 112, 76, 224); ctx.clip();
  ctx.font = '600 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  const base = Math.round(value / step) * step;
  for (let v = base - step * 5; v <= base + step * 5; v += step) {
    if (v < 0) continue;
    const yy = y - (v - value) * (44 / step);
    ctx.strokeStyle = 'rgba(190,230,250,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 30, yy); ctx.lineTo(x - 14, yy); ctx.stroke();
    ctx.fillStyle = P.ink; ctx.fillText(String(v), x + 10, yy + 5);
  }
  ctx.restore();
  // Current-value window with a pointer.
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.moveTo(x + 40, y); ctx.lineTo(x + 52, y - 9); ctx.lineTo(x + 52, y + 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(4,14,22,0.92)';
  roundRect(ctx, x - 36, y - 17, 74, 34, 6); ctx.fill();
  ctx.strokeStyle = colour; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '800 21px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(value)), x + 1, y + 7);
  ctx.fillStyle = P.dim; ctx.font = '700 11px system-ui, sans-serif';
  ctx.fillText(`${label} ${unit}`, x, y - 128);
}

function compass(ctx, heading) {
  const cx = VIEW.width / 2, y = 40, w = 430;
  ctx.fillStyle = 'rgba(6,18,28,0.72)';
  roundRect(ctx, cx - w / 2, 14, w, 52, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(140,210,240,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.rect(cx - w / 2 + 4, 16, w - 8, 48); ctx.clip();
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  ctx.textAlign = 'center';
  for (let d = -90; d <= 90; d += 15) {
    const shown = ((Math.round(deg(heading) / 15) * 15 + d) % 360 + 360) % 360;
    const x = cx + (d - (deg(heading) % 15)) * 3.1;
    ctx.strokeStyle = 'rgba(190,230,250,0.8)'; ctx.lineWidth = shown % 45 === 0 ? 2.4 : 1.2;
    ctx.beginPath(); ctx.moveTo(x, 52); ctx.lineTo(x, shown % 45 === 0 ? 38 : 45); ctx.stroke();
    if (names[shown]) {
      ctx.fillStyle = shown === 0 ? P.amber : P.ink;
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.fillText(names[shown], x, 34);
    } else if (shown % 30 === 0) {
      ctx.fillStyle = P.dim; ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillText(pad3(shown), x, 34);
    }
  }
  ctx.restore();
  ctx.fillStyle = P.amber;
  ctx.beginPath(); ctx.moveTo(cx, 66); ctx.lineTo(cx - 8, 52); ctx.lineTo(cx + 8, 52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(4,14,22,0.92)';
  roundRect(ctx, cx - 34, 68, 68, 26, 6); ctx.fill();
  ctx.strokeStyle = P.amber; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${pad3(deg(heading))}°`, cx, 86);
}

function gauge(ctx, x, y, r, label, frac, text, colour) {
  ctx.fillStyle = P.gaugeFace;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = P.panelEdge; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,200,120,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, y, r - 3, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i >= 9 ? P.bad : P.dim; ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 11), y + Math.sin(a) * (r - 11)); ctx.stroke();
  ctx.fillStyle = '#dfeaf2'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.dim; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r - 13);
  ctx.fillStyle = '#fff'; ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(text, x, y + 17);
}

function attitude(ctx, x, y, r, bank, pitch) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y); ctx.rotate(-bank); ctx.translate(0, pitch * 26);
  ctx.fillStyle = '#1d5f86'; ctx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.6);
  ctx.fillStyle = '#6b4a2c'; ctx.fillRect(-r * 1.6, 0, r * 3.2, r * 1.6);
  ctx.fillStyle = '#fff'; ctx.fillRect(-r * 1.6, -1.4, r * 3.2, 2.8);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.6;
  for (const dy of [-22, -11, 11, 22]) {
    ctx.beginPath(); ctx.moveTo(-16, dy); ctx.lineTo(16, dy); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = P.panelEdge; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = P.amber; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 30, y); ctx.lineTo(x - 11, y); ctx.lineTo(x, y + 7); ctx.lineTo(x + 11, y); ctx.lineTo(x + 30, y);
  ctx.stroke();
  ctx.fillStyle = P.dim; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', x, y + r - 8);
}

export function drawPanel(ctx, f, state) {
  const y = VIEW.height - 74, x0 = VIEW.width / 2 - 330;
  ctx.fillStyle = 'rgba(10,20,30,0.88)';
  roundRect(ctx, x0, y - 62, 660, 128, 18); ctx.fill();
  ctx.strokeStyle = P.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  // Warm backlight wash so the instruments look lit, not drawn.
  const glow = ctx.createRadialGradient(VIEW.width / 2, y, 40, VIEW.width / 2, y, 360);
  glow.addColorStop(0, 'rgba(255,180,90,0.14)'); glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = glow; roundRect(ctx, x0, y - 62, 660, 128, 18); ctx.fill();
  gauge(ctx, x0 + 66, y, 48, 'AIRSPEED KT', f.speed / 120, String(Math.round(f.speed * 1.94)), P.good);
  attitude(ctx, x0 + 180, y, 50, f.bank, f.pitch);
  gauge(ctx, x0 + 294, y, 48, 'ALTITUDE M', f.z / 650, String(Math.round(f.z)), '#7fd4ff');
  gauge(ctx, x0 + 408, y, 48, 'HEADING', deg(f.heading) / 360, `${pad3(deg(f.heading))}°`, P.amber);
  gauge(ctx, x0 + 522, y, 48, 'FUEL', f.fuel / 100, `${Math.round(f.fuel)}%`, f.fuel < 22 ? P.bad : P.warn);
  // Hull bar and throttle quadrant at the right end of the panel.
  ctx.fillStyle = P.dim; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('HULL', x0 + 592, y - 34);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(ctx, x0 + 592, y - 28, 52, 10, 5); ctx.fill();
  ctx.fillStyle = f.hull > 45 ? P.good : P.bad;
  roundRect(ctx, x0 + 592, y - 28, 52 * clamp(f.hull / 100, 0, 1), 10, 5); ctx.fill();
  ctx.fillStyle = P.dim; ctx.fillText('THROTTLE', x0 + 592, y + 2);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(ctx, x0 + 592, y + 8, 52, 10, 5); ctx.fill();
  ctx.fillStyle = f.boost ? P.amberHot : P.amber;
  roundRect(ctx, x0 + 592, y + 8, 52 * f.throttle, 10, 5); ctx.fill();
  // Warning lamps.
  const lamps = [
    ['STALL', f.stalled, P.bad], ['FUEL', f.fuel < 22, P.warn],
    ['WIND', Math.abs(f.windX) > 6, P.warn], ['BOOST', f.boost, P.amberHot],
  ];
  lamps.forEach(([label, on, col], i) => {
    const lx = x0 + 592 + (i % 2) * 30, ly = y + 34 + Math.floor(i / 2) * 0;
    ctx.fillStyle = on ? col : 'rgba(255,255,255,0.12)';
    if (on) { ctx.shadowColor = col; ctx.shadowBlur = 10; }
    ctx.beginPath(); ctx.arc(lx + 6, ly, 5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    if (i < 2) { ctx.fillStyle = P.dim; ctx.font = '700 8px system-ui, sans-serif'; ctx.fillText(label, lx - 4, ly + 16); }
  });
  void state;
}

export function drawMinimap(ctx, world, f, target) {
  const x = VIEW.width - 196, y = VIEW.height - 196, w = 172, h = 172;
  ctx.fillStyle = 'rgba(6,20,32,0.78)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(140,210,240,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  const mx = (wx) => x + w / 2 + wx / 26, my = (wy) => y + h - 18 - wy / 22;
  ctx.fillStyle = 'rgba(87,184,201,0.5)';
  for (const l of world.lakes) { ctx.beginPath(); ctx.ellipse(mx(l.x), my(l.y), l.rx / 26, l.ry / 22, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = P.amber;
  for (const v of world.villages) { ctx.beginPath(); ctx.arc(mx(v.x), my(v.y), 3.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mx(world.runway.x) - 3, my(world.runway.y + 260), 6, 24);
  if (target) {
    ctx.strokeStyle = P.good; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx(target.x), my(target.y), 8 + Math.sin(f.time * 4) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.save();
  ctx.translate(mx(f.x), my(f.y)); ctx.rotate(f.heading);
  ctx.fillStyle = P.amberHot;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = P.dim; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('WHITE COAST CHART', x + 10, y + 16);
  ctx.fillStyle = P.amber; ctx.fillText('N ↑', x + w - 34, y + 16);
}

export function drawHud(ctx, f, state, target) {
  compass(ctx, f.heading);
  tape(ctx, 74, 330, f.speed * 1.94, 20, 'SPEED', 'KT', P.good);
  tape(ctx, VIEW.width - 74, 330, f.z, 50, 'ALTITUDE', 'M', '#7fd4ff');
  // Vertical-speed readout under the altitude tape.
  ctx.fillStyle = 'rgba(6,18,28,0.72)';
  roundRect(ctx, VIEW.width - 122, 462, 96, 30, 8); ctx.fill();
  ctx.fillStyle = f.climb >= 0 ? P.good : P.warn;
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${f.climb >= 0 ? '▲' : '▼'} ${Math.abs(f.climb).toFixed(1)} m/s`, VIEW.width - 74, 482);
  drawPanel(ctx, f, state);
  drawMinimap(ctx, state.world, f, target);
  // Mission card, top-left.
  ctx.fillStyle = 'rgba(6,18,28,0.78)';
  roundRect(ctx, 22, 22, 360, 92, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,180,84,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = P.amber; ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(state.sortie.title, 38, 48);
  ctx.fillStyle = P.ink; ctx.font = '600 15px system-ui, sans-serif';
  wrapText(ctx, state.objectiveText, 38, 72, 330, 19);
  // Score, top-right.
  ctx.fillStyle = 'rgba(6,18,28,0.78)';
  roundRect(ctx, VIEW.width - 232, 22, 210, 92, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(140,210,240,0.5)'; ctx.stroke();
  ctx.textAlign = 'right';
  ctx.fillStyle = P.dim; ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW.width - 42, 46);
  ctx.fillStyle = '#fff'; ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(String(state.score), VIEW.width - 42, 82);
  ctx.fillStyle = P.dim; ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(state.crates !== undefined ? `crates aboard ${state.crates}` : '', VIEW.width - 42, 104);
  if (state.banner) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(4,14,22,0.82)';
    roundRect(ctx, VIEW.width / 2 - 300, 128, 600, 54, 12); ctx.fill();
    ctx.strokeStyle = P.good; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(state.banner, VIEW.width / 2, 163);
  }
  if (f.stalled) {
    ctx.textAlign = 'center'; ctx.fillStyle = P.bad;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText('STALL — NOSE DOWN, ADD POWER', VIEW.width / 2, 214);
  }
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { ctx.fillText(line, x, yy); line = word; yy += lineHeight; }
    else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
