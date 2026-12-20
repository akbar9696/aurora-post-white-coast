// Aurora Post game loop: three sorties, scoring, crates, fuel caches, endings.
// Screenshot scenes (?shot=title|ring|drop|landing) pose the real game for the dossier.
import { VIEW, clamp } from './config.js';
import { buildWorld } from './world.js';
import { SORTIES } from './missions.js';
import { freshFlight, stepFlight, touchdownVerdict, ringHit } from './physics.js';
import { attachInput } from './input.js';
import { createSound } from './sound.js';
import { drawScene, drawTitle, drawBrief, drawPause, drawEnd } from './render.js';
import { drawHud } from './hud.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width; canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const sound = createSound();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  world: buildWorld(), sortieIndex: 0, sortie: SORTIES[0], objective: 0,
  flight: freshFlight(SORTIES[0].start), screen: 'title', score: 0,
  crates: 3, cratesFalling: [], banner: '', bannerUntil: 0, time: 0,
  objectiveText: '', target: null, won: false, endReason: '', alarmAt: 0,
};

function banner(text, seconds = 2.6) {
  state.banner = text;
  state.bannerUntil = state.time + seconds;
}

function startSortie(index, keepScore) {
  state.sortieIndex = index;
  state.sortie = SORTIES[index];
  state.objective = 0;
  const fuel = keepScore ? state.flight.fuel : 100;
  const hull = keepScore ? state.flight.hull : 100;
  state.flight = freshFlight(state.sortie.start);
  state.flight.fuel = clamp(fuel + 34, 0, 100); // ground crew tops her up between sorties
  state.flight.hull = clamp(hull + 22, 0, 100);
  state.crates = 3;
  state.cratesFalling = [];
  if (state.sortie.id === 'drops') state.world.zones.forEach((z) => { z.done = false; });
  if (index === 0) state.world.fuelCaches.forEach((c) => { c.taken = false; });
  updateObjective();
}

function startNight() {
  state.score = 0;
  state.world = buildWorld();
  startSortie(0, false);
  state.screen = 'brief';
}

function updateObjective() {
  state.objectiveText = state.sortie.objective(state);
  const w = state.world;
  if (state.sortie.id === 'rings') state.target = w.rings[state.objective] || null;
  else if (state.sortie.id === 'drops') state.target = w.zones[state.objective] ? { ...w.zones[state.objective], z: 60 } : null;
  else if (state.objective < 3) state.target = w.gates[state.objective];
  else state.target = { x: w.runway.x, y: w.runway.y - 120, z: 40 };
}

function finishSortie(points, text) {
  state.score += points;
  banner(text, 3.2);
  sound.fanfare();
  if (state.sortieIndex >= SORTIES.length - 1) {
    state.won = true;
    state.endReason = 'Every village lit, every crate home, and the skis singing on ICE 36 as the aurora fades.';
    state.screen = 'end';
  } else {
    startSortie(state.sortieIndex + 1, true);
    state.screen = 'brief';
  }
}

function crash(reason) {
  state.won = false;
  state.endReason = reason;
  state.screen = 'end';
  sound.thump();
  sound.engine(0, 0, false);
}

function dropCrate() {
  if (state.screen !== 'fly' || state.sortie.id !== 'drops' || state.crates <= 0) return;
  const f = state.flight;
  state.crates -= 1;
  state.cratesFalling.push({
    x: f.x, y: f.y, z: f.z - 4,
    vx: Math.sin(f.heading) * f.speed * 0.72 + f.windX, vy: Math.cos(f.heading) * f.speed * 0.72,
  });
  sound.drop();
  banner('Crate away — watch the parachute drift', 1.8);
}

function updateCrates(dt) {
  for (const crate of state.cratesFalling) {
    crate.z -= 13 * dt;
    crate.x += crate.vx * dt; crate.y += crate.vy * dt;
    crate.vx *= (1 - dt * 0.55); crate.vy *= (1 - dt * 0.55);
    if (crate.z > 1) continue;
    crate.z = 0; crate.landed = true;
    const zone = state.world.zones[state.objective];
    if (!zone) continue;
    const dist = Math.hypot(crate.x - zone.x, crate.y - zone.y);
    if (dist < zone.r) {
      const accuracy = Math.round(650 * (1 - dist / zone.r)) + 350;
      state.score += accuracy;
      zone.done = true;
      state.objective += 1;
      sound.delivered();
      banner(`${zone.name} supplied +${accuracy}`, 3);
      if (state.objective >= 3) finishSortie(500, 'All three villages supplied +500');
      else updateObjective();
    } else {
      banner(`Crate lost in the snow, ${Math.round(dist)} m from ${zone.name}`, 3);
      if (state.crates <= 0 && state.cratesFalling.every((c) => c.landed)) {
        crash('Out of crates with a village still waiting in the dark.');
      }
    }
  }
  state.cratesFalling = state.cratesFalling.filter((c) => !c.landed || c.z > -1).slice(-4);
  state.cratesFalling = state.cratesFalling.filter((c) => !c.landed);
}

function updateObjectives(dt) {
  const f = state.flight, w = state.world;
  if (state.sortie.id === 'rings') {
    const ring = w.rings[state.objective];
    if (ring) {
      const hit = ringHit(f, ring);
      if (hit) {
        const points = hit === 2 ? 600 : 300;
        state.score += points;
        sound.ring(hit === 2);
        banner(hit === 2 ? `Centre hit! Ring ${state.objective + 1} +${points}` : `Ring ${state.objective + 1} threaded +${points}`);
        state.objective += 1;
        if (state.objective >= w.rings.length) { finishSortie(500, 'Aurora relay complete +500'); return; }
        updateObjective();
      } else if (f.y > ring.y + 130) {
        banner('You slipped past the ring — circle back for it', 2.2);
      }
    }
  }
  if (state.sortie.id === 'storm' && state.objective < 3) {
    const gate = w.gates[state.objective];
    const d = Math.hypot(f.x - gate.x, f.z - gate.z);
    if (Math.abs(f.y - gate.y) < 26 && d < gate.r) {
      state.score += 450;
      sound.ring(true);
      banner(`Storm gate ${state.objective + 1} cleared +450`);
      state.objective += 1;
      updateObjective();
    } else if (f.y > gate.y + 140) {
      f.hull = clamp(f.hull - 6, 0, 100);
      banner('Missed the gate — ice raked the wing, hull -6', 2.6);
      state.objective += 1;
      updateObjective();
    }
  }
  // Fuel caches: skim one to top up the tank.
  for (const cache of w.fuelCaches) {
    if (cache.taken) continue;
    if (Math.hypot(f.x - cache.x, f.y - cache.y, f.z - cache.z) < 58) {
      cache.taken = true;
      f.fuel = clamp(f.fuel + 42, 0, 100);
      state.score += 120;
      sound.delivered();
      banner('Fuel cache scooped +42% tank, +120');
    }
  }
  updateCrates(dt);
  // Touchdown only ends the night on the final approach or a genuine crash.
  const verdict = touchdownVerdict(f, w);
  if (verdict) {
    if (verdict.kind === 'landed' && state.sortie.id === 'storm' && state.objective >= 3) {
      const bonus = verdict.quality === 'greased' ? 900 : 550;
      finishSortie(bonus, verdict.quality === 'greased' ? `Greased onto ICE 36 +${bonus}` : `Firm arrival on ICE 36 +${bonus}`);
    } else if (verdict.kind === 'landed') {
      banner('Touched down early — throttle up and climb away', 2.4);
      f.z = 30; f.climb = 6; f.speed = Math.max(f.speed, 44);
    } else {
      crash(verdict.reason);
    }
  }
  if (f.hull <= 0) crash('The airframe gave up over the White Coast.');
  if (f.fuel <= 0 && f.z < 24) crash('Tanks dry and nowhere soft to put her down.');
}

const input = attachInput(canvas, {
  onDrop: dropCrate,
  onConfirm() {
    sound.unlock();
    if (state.screen === 'title') startNight();
    else if (state.screen === 'brief') { state.screen = 'fly'; banner(state.sortie.brief, 3.4); }
    else if (state.screen === 'end') startNight();
  },
  onPause() {
    if (state.screen === 'fly') state.screen = 'pause';
    else if (state.screen === 'pause') state.screen = 'fly';
  },
  onRestart() { startNight(); },
  onMute() { banner(sound.toggleMute() ? 'Sound off' : 'Sound on', 1.4); },
});

// Pose the real game for dossier screenshots: same code, frozen heroic moments.
function poseShot(name) {
  startNight();
  if (name === 'title') { state.screen = 'title'; Object.assign(state.flight, { x: -30, y: -140, z: 205, heading: 0.04, speed: 57, bank: -0.14 }); }
  if (name === 'ring') {
    state.screen = 'fly'; state.score = 1250; state.objective = 2; updateObjective();
    Object.assign(state.flight, { x: 128, y: 952, z: 252, heading: 0.14, speed: 61, bank: 0.2, pitch: 0.18, throttle: 0.74 });
    banner('Centre hit! Ring 2 +600', 99);
  }
  if (name === 'drop') {
    startSortie(1, true); state.screen = 'fly'; state.score = 2650; state.objective = 1;
    state.world.zones[0].done = true; updateObjective();
    Object.assign(state.flight, { x: 142, y: 1118, z: 228, heading: 0.2, speed: 52, bank: 0.24, throttle: 0.58 });
    state.cratesFalling.push({ x: 438, y: 1496, z: 150, vx: 4, vy: 9 });
    state.crates = 2;
    banner('Kallik supplied +812', 99);
  }
  if (name === 'landing') {
    startSortie(2, true); state.screen = 'fly'; state.score = 4380; state.objective = 3; updateObjective();
    Object.assign(state.flight, { x: -78, y: 2012, z: 98, heading: 0.1, speed: 46, bank: 0.08, pitch: -0.14, throttle: 0.44, fuel: 38 });
    banner('Storm gate 3 cleared +450 — land on ICE 36', 99);
  }
  state.time = 14.2;
}
if (shot) poseShot(shot);
else updateObjective();

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!shot) state.time += dt;
  if (state.banner && state.time > state.bannerUntil && !shot) state.banner = '';
  if (state.screen === 'fly' && !shot) {
    const controls = input.poll();
    stepFlight(state.flight, controls, dt, state.sortie.wind, state.world);
    updateObjectives(dt);
    state.score += Math.round(dt * 2); // every second aloft counts a little
    sound.engine(state.flight.throttle, state.flight.speed, true);
    if ((state.flight.stalled || state.flight.fuel < 14) && state.time - state.alarmAt > 1.6) {
      state.alarmAt = state.time; sound.alarm();
    }
  } else if (state.screen !== 'fly') {
    sound.engine(0, 0, false);
    if (!shot) state.flight.bank *= 0.98;
  }
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'brief') { drawBrief(ctx, state); drawHud(ctx, state.flight, state, state.target); }
  else if (state.screen === 'pause') drawPause(ctx, state);
  else if (state.screen === 'end') { drawEnd(ctx, state); }
  else { drawScene(ctx, state); drawHud(ctx, state.flight, state, state.target); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
