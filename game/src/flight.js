// Flight model and mission rules: throttle, pitch, roll, stall, fuel, landing.
import { RINGS, groundHeight, onRunway } from './world.js';

export function newFlight() {
  return {
    mode: 'menu', x: 0, y: 118, z: -980, heading: 0, pitch: 0.04, roll: 0,
    speed: 118, throttle: 0.72, vy: 0, fuel: 100, damage: 0,
    ring: 0, score: 0, time: 0, message: '', messageT: 0, stall: false,
    landed: false, crashed: false, best: Number(localStorage.getItem('ember-best') || 0),
  };
}

export function headingDeg(s) {
  return ((Math.round(s.heading * 180 / Math.PI) % 360) + 360) % 360;
}

export function stepFlight(s, input, dt) {
  if (s.mode !== 'flying') return;
  s.time += dt;
  s.messageT = Math.max(0, s.messageT - dt);
  if (input.throttleUp) s.throttle = Math.min(1, s.throttle + dt * 0.55);
  if (input.throttleDown) s.throttle = Math.max(0, s.throttle - dt * 0.55);
  const authority = Math.min(1, s.speed / 95);
  s.roll += ((input.roll * 0.95) - s.roll) * Math.min(1, dt * 3.2);
  s.pitch += ((input.pitch * 0.42) - s.pitch) * Math.min(1, dt * 2.4);
  s.heading += Math.sin(s.roll) * dt * 0.62 * authority;
  const targetSpeed = 42 + s.throttle * 165 - Math.sin(s.pitch) * 58 - (input.brake ? 34 : 0);
  s.speed += (targetSpeed - s.speed) * Math.min(1, dt * 0.55);
  s.stall = s.speed < 68 && s.y > groundHeight(s.x, s.z) + 26;
  const lift = authority * Math.cos(s.roll * 0.8);
  s.vy = Math.sin(s.pitch) * s.speed * 0.62 - (1 - lift) * 26 - (s.stall ? 30 : 0);
  const ground = groundHeight(s.x, s.z);
  const runway = onRunway(s.x, s.z);
  const floor = runway ? 7 : ground + 7;
  s.x += Math.sin(s.heading) * s.speed * dt;
  s.z += Math.cos(s.heading) * s.speed * dt;
  s.y += s.vy * dt;
  s.fuel = Math.max(0, s.fuel - dt * (0.22 + s.throttle * 0.5));
  if (s.fuel <= 0) s.throttle = Math.max(0, s.throttle - dt * 0.4);
  if (s.fuel < 20 && s.fuel > 0 && s.messageT <= 0) {
    s.message = 'LOW FUEL — FINISH THE SORTIE SOON';
    s.messageT = 1.6;
  }

  const ring = RINGS[s.ring];
  if (ring) {
    const dx = s.x - ring.x, dy = s.y - ring.y, dz = s.z - ring.z;
    if (Math.abs(dz) < 46 && dx * dx + dy * dy < ring.r * ring.r) {
      s.ring += 1;
      const bonus = 500 + Math.round(Math.max(0, 240 - s.time));
      s.score += bonus;
      s.message = s.ring >= RINGS.length ? 'ALL RINGS CLEAR — LAND ON THE FAR RUNWAY' : `RING ${s.ring} CLEAR  +${bonus}`;
      s.messageT = 3.2;
    }
  }

  if (s.y <= floor) {
    s.y = floor;
    const gentle = s.vy > -17 && Math.abs(s.roll) < 0.34 && s.speed < 128;
    if (runway && gentle && s.ring >= RINGS.length) {
      s.mode = 'landed'; s.landed = true;
      s.score += 1500 + Math.round(s.fuel * 8) + Math.max(0, 900 - Math.round(s.time * 3));
      if (s.score > s.best) { s.best = s.score; localStorage.setItem('ember-best', String(s.best)); }
    } else if (runway && gentle) {
      s.message = 'TOUCHDOWN — TAKE OFF AND FINISH THE RINGS';
      s.messageT = 2.6; s.vy = 0; s.pitch = Math.max(s.pitch, 0.02);
      if (s.speed < 62) s.speed += dt * 22;
    } else {
      s.mode = 'crashed'; s.crashed = true; s.damage = 100;
    }
  }
  if (Math.abs(s.x) > 2600 || s.z < -1800 || s.z > 6200 || s.y > 1150) {
    s.message = 'TURN BACK TO EMBER VALLEY';
    s.messageT = Math.max(s.messageT, 0.4);
  }
}

export function missionText(s) {
  if (s.mode === 'landed') return 'MISSION COMPLETE — PERFECT LANDING';
  if (s.mode === 'crashed') return 'AIRCRAFT DOWN — PRESS R TO FLY AGAIN';
  if (s.ring < RINGS.length) return `FLY THROUGH RING ${s.ring + 1} OF ${RINGS.length}`;
  return 'LAND ON THE FAR RUNWAY AHEAD';
}
