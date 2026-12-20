// Flight model: throttle discipline, banked turns, stall, crosswind, fuel, landing.
import { PLANE, clamp, wrapAngle } from './config.js';
import { groundHeight } from './world.js';

export function freshFlight(start) {
  return {
    x: start.x, y: start.y, z: start.z, heading: start.heading, speed: start.speed,
    throttle: 0.62, bank: 0, pitch: 0, climb: 0, fuel: PLANE.tank, hull: 100,
    stalled: false, boost: false, gust: 0, windX: 0, time: 0,
  };
}

// One step of flying. input: {turn, pitch, throttleDelta, boost}; wind: sortie crosswind.
export function stepFlight(f, input, dt, wind, world) {
  f.time += dt;
  f.throttle = clamp(f.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  f.boost = input.boost && f.fuel > 1;
  const targetSpeed = PLANE.minSpeed + f.throttle * (PLANE.maxSpeed - PLANE.minSpeed) + (f.boost ? 24 : 0);
  // Climbing trades speed, diving buys it back: throttle and pitch discipline matter.
  const pitchInput = input.pitch;
  f.pitch += (pitchInput - f.pitch) * Math.min(1, dt * 3.2);
  const speedGoal = targetSpeed - f.pitch * 16;
  f.speed += (speedGoal - f.speed) * Math.min(1, dt * 0.55);
  f.speed = clamp(f.speed, 12, PLANE.boostSpeed);

  f.stalled = f.speed < PLANE.stallSpeed && f.z > 26;
  const bankGoal = input.turn * 0.85;
  f.bank += (bankGoal - f.bank) * Math.min(1, dt * 3.6);
  const turnAuthority = clamp(f.speed / PLANE.cruiseSpeed, 0.35, 1.25);
  f.heading = wrapAngle(f.heading + Math.sin(f.bank) * PLANE.turnRate * turnAuthority * dt);

  let climb = f.pitch * PLANE.climbRate * clamp(f.speed / 46, 0.25, 1.3);
  if (f.stalled) climb = -15; // nose drops, height pays for speed
  f.climb += (climb - f.climb) * Math.min(1, dt * 2.4);
  f.z = clamp(f.z + f.climb * dt, 0, PLANE.ceiling);

  // Gusting crosswind, stronger and meaner on the blizzard sortie.
  f.gust = wind * (Math.sin(f.time * 0.7) + Math.sin(f.time * 1.9 + 1.3) * 0.6);
  f.windX = f.gust;
  f.x += (Math.sin(f.heading) * f.speed + f.windX) * dt;
  f.y += Math.cos(f.heading) * f.speed * dt;
  f.x = clamp(f.x, -2400, 2400);
  f.y = clamp(f.y, -700, 3400);

  const burn = (PLANE.fuelBurn * (0.35 + f.throttle) + (f.boost ? PLANE.boostBurn : 0)) * dt;
  f.fuel = clamp(f.fuel - burn, 0, PLANE.tank);
  if (f.fuel <= 0) { f.throttle = Math.max(0, f.throttle - dt * 0.4); }
  return f;
}

// What happens when the skis meet the snow. Returns null while still airborne.
export function touchdownVerdict(f, world) {
  const ground = groundHeight(world, f.x, f.y);
  if (f.z > ground + 2) return null;
  const r = world.runway;
  const onStrip = Math.abs(f.x - r.x) < r.width / 2 + 14 && f.y > r.y - r.length / 2 && f.y < r.y + r.length / 2;
  const aligned = Math.abs(wrapAngle(f.heading - r.heading)) < 0.22;
  if (onStrip && aligned && f.speed < 52 && f.climb > -7 && Math.abs(f.bank) < 0.3) {
    const quality = f.speed < 40 && f.climb > -3.5 ? 'greased' : 'firm';
    return { kind: 'landed', quality, onStrip };
  }
  if (onStrip && f.speed >= 52) return { kind: 'crashed', reason: 'Too fast — the skis dug in and she nosed over.' };
  if (f.climb <= -9) return { kind: 'crashed', reason: 'Came down like a dropped piano.' };
  if (ground > 60) return { kind: 'crashed', reason: 'Flew into the mountain in the dark.' };
  return { kind: 'crashed', reason: onStrip ? 'Touched down crooked on the ice.' : 'Forced down on rough snow, far from the strip.' };
}

export function ringHit(f, ring) {
  const d = Math.hypot(f.x - ring.x, f.z - ring.z);
  const through = Math.abs(f.y - ring.y) < 26;
  if (!through || d > ring.r) return 0;
  return d < ring.r * 0.42 ? 2 : 1; // 2 = centre hit, pays double
}
