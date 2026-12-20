// The Aurora Post bush plane from the chase camera: high wing, skis, lit windows,
// blinking nav lights, exhaust puffs and snow spray when she flies low.
import { PALETTE as P } from './config.js';

export function drawBushPlane(ctx, cx, cy, scale, bank, pitch, time, throttle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank * 0.72);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.08));
  const bob = Math.sin(time * 2.1) * 1.6;
  ctx.translate(0, bob);

  // Exhaust puffs drifting back from the cowling.
  for (let i = 0; i < 5; i++) {
    const t = ((time * (0.7 + throttle) + i / 5) % 1);
    ctx.fillStyle = `rgba(210,230,245,${0.20 * (1 - t)})`;
    ctx.beginPath();
    ctx.ellipse(-14 - t * 26, 16 + t * 30, 5 + t * 13, 3.5 + t * 8, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tailplane and fin, cream with the red post stripe.
  ctx.fillStyle = P.cream;
  ctx.beginPath(); ctx.moveTo(-58, 26); ctx.lineTo(58, 26); ctx.lineTo(44, 38); ctx.lineTo(-44, 38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.fuselage;
  ctx.beginPath(); ctx.moveTo(-7, 30); ctx.lineTo(0, -34); ctx.lineTo(9, 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.cream;
  ctx.beginPath(); ctx.moveTo(-3.4, -6); ctx.lineTo(0, -30); ctx.lineTo(4.4, -6); ctx.closePath(); ctx.fill();
  // Red beacon on the fin, blinking.
  if (Math.sin(time * 5.2) > 0.25) {
    ctx.fillStyle = '#ff4040';
    ctx.shadowColor = '#ff4040'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(0, -34, 4, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Fuselage: tapered body seen from behind-above, lit cabin windows.
  const body = ctx.createLinearGradient(-30, 0, 30, 0);
  body.addColorStop(0, P.fuselageDark); body.addColorStop(0.5, P.fuselage); body.addColorStop(1, P.fuselageDark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-17, 42); ctx.quadraticCurveTo(-27, 4, -19, -44);
  ctx.quadraticCurveTo(0, -58, 19, -44);
  ctx.quadraticCurveTo(27, 4, 17, 42);
  ctx.quadraticCurveTo(0, 52, -17, 42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.cream;
  ctx.beginPath(); ctx.ellipse(0, -40, 17, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#bfe9ff';
  ctx.shadowColor = '#9fdcff'; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.ellipse(-8, -41, 6.5, 8, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(8, -41, 6.5, 8, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // Cargo door outline and the white post cross.
  ctx.strokeStyle = 'rgba(70,20,10,0.55)'; ctx.lineWidth = 1.6;
  ctx.strokeRect(-11, -14, 22, 30);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-2.4, -8, 4.8, 15); ctx.fillRect(-7.4, -3.2, 14.8, 4.8);

  // High wing with cream tips, struts down to the fuselage.
  const wing = ctx.createLinearGradient(-150, 0, 150, 0);
  wing.addColorStop(0, P.fuselageDark); wing.addColorStop(0.5, '#e85f3a'); wing.addColorStop(1, P.fuselageDark);
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-152, -30); ctx.lineTo(-138, -44); ctx.lineTo(138, -44); ctx.lineTo(152, -30);
  ctx.lineTo(120, -22); ctx.lineTo(-120, -22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.cream;
  ctx.fillRect(-152, -36, 26, 8); ctx.fillRect(126, -36, 26, 8);
  ctx.strokeStyle = 'rgba(40,26,18,0.8)'; ctx.lineWidth = 3;
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sx * 84, -26); ctx.lineTo(sx * 15, 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx * 46, -25); ctx.lineTo(sx * 14, 24); ctx.stroke();
  }
  // Aileron lines.
  ctx.strokeStyle = 'rgba(90,25,12,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-128, -29); ctx.lineTo(-52, -29); ctx.moveTo(52, -29); ctx.lineTo(128, -29); ctx.stroke();
  // Nav lights: red left, green right, white strobe flash.
  const strobe = (time % 1.4) < 0.07;
  for (const [x, col] of [[-152, '#ff3b30'], [152, '#2bff6a']]) {
    ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = strobe ? 26 : 12;
    ctx.beginPath(); ctx.arc(x, -31, strobe ? 5 : 3.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Ski undercarriage: legs, spreader bars and long upturned skis.
  ctx.strokeStyle = P.ski; ctx.lineWidth = 4;
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sx * 12, 30); ctx.lineTo(sx * 34, 58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx * 16, 6); ctx.lineTo(sx * 34, 56); ctx.stroke();
  }
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-34, 58); ctx.lineTo(34, 58); ctx.stroke();
  for (const sx of [-1, 1]) {
    ctx.fillStyle = P.ski;
    ctx.beginPath();
    ctx.moveTo(sx * 34 - 34, 66); ctx.lineTo(sx * 34 + 30, 66);
    ctx.quadraticCurveTo(sx * 34 + 44, 64, sx * 34 + 46, 54);
    ctx.lineTo(sx * 34 + 34, 60); ctx.lineTo(sx * 34 - 34, 60);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.fuselage;
    ctx.fillRect(sx * 34 - 34, 60, 68, 3);
  }
  ctx.restore();
}

// Snow spray kicked up when the skis skim the surface.
export function drawSnowSpray(ctx, cx, cy, strength, time) {
  if (strength <= 0) return;
  for (let i = 0; i < 26; i++) {
    const t = ((time * 1.7 + i / 26) % 1);
    const side = i % 2 ? 1 : -1;
    ctx.fillStyle = `rgba(240,250,255,${0.5 * strength * (1 - t)})`;
    ctx.beginPath();
    ctx.ellipse(cx + side * (34 + t * 90), cy + 58 + t * 46, 4 + t * 16, 2.5 + t * 8, side * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}
