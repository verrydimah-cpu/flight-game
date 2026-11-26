// Flight model: throttle, lift, stall, banked turns, wind and damage.
import { groundHeight, RUNWAY } from './world.js';

export function createPlaneState() {
  return {
    x: 0, y: 8, z: 235, heading: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0, vspeed: 0, fuel: 100, damage: 0,
    propSpin: 0, onGround: true, crashed: false, landed: false,
    stall: false, gearDown: true, windX: 0, windZ: 0, gust: 0, elapsed: 0,
  };
}

export function resetOnRunway(state) {
  Object.assign(state, createPlaneState());
  return state;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function stepFlight(state, input, dt, seed = 1) {
  if (state.crashed || state.landed) return state;
  state.elapsed += dt;
  // Wind: slow sine drift plus sharper gusts that grow with altitude.
  const gustAmp = state.y > 60 ? 2.6 : 0.7;
  state.gust = Math.sin(state.elapsed * 0.7) * gustAmp + Math.sin(state.elapsed * 2.3) * gustAmp * 0.4;
  state.windX = Math.sin(state.elapsed * 0.11) * 3 + state.gust * 0.4;
  state.windZ = Math.cos(state.elapsed * 0.09) * 2;

  if (input.throttleUp) state.throttle = clamp(state.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) state.throttle = clamp(state.throttle - dt * 0.55, 0, 1);
  if (state.fuel <= 0) state.throttle = Math.max(0, state.throttle - dt);
  state.fuel = Math.max(0, state.fuel - dt * (0.22 + state.throttle * 0.85));

  const targetRoll = (input.rollLeft ? 0.85 : 0) + (input.rollRight ? -0.85 : 0) + (input.mouseRoll || 0);
  state.roll += (clamp(targetRoll, -1, 1) - state.roll) * Math.min(1, dt * 5);
  const targetPitch = (input.pitchUp ? -0.34 : 0) + (input.pitchDown ? 0.3 : 0) + (input.mousePitch || 0);
  state.pitch += (clamp(targetPitch, -0.5, 0.45) - state.pitch) * Math.min(1, dt * 4);
  const yawRate = (input.yawLeft ? -0.35 : 0) + (input.yawRight ? 0.35 : 0);

  const thrust = state.throttle * 26;
  const drag = 0.011 * state.speed * state.speed * 0.12 + state.speed * 0.055;
  const slopeAccel = -Math.sin(state.pitch) * 13;
  state.speed = Math.max(0, state.speed + (thrust - drag + slopeAccel) * dt);
  if (state.onGround) state.speed = Math.max(0, state.speed + (thrust - state.speed * 0.12) * dt * 0.6);

  // Banked turn: heading change comes mostly from roll, yaw is a fine trim.
  state.heading += (-Math.sin(state.roll) * (state.speed / 46) * 0.9 + yawRate * (state.speed > 4 ? 1 : 0.2)) * dt;

  const liftNeeded = 30;
  const liftFactor = clamp(state.speed / liftNeeded, 0, 1.6);
  state.stall = !state.onGround && state.speed < 24;
  let climb = Math.sin(-state.pitch) * state.speed * 0.85;
  climb += (liftFactor - 0.72) * 7.5;
  if (state.stall) climb -= (24 - state.speed) * 0.55;
  climb -= Math.abs(Math.sin(state.roll)) * state.speed * 0.16; // steep turns bleed height
  if (state.onGround && state.speed < 26) climb = Math.min(climb, 0);
  state.vspeed += (climb - state.vspeed) * Math.min(1, dt * 3.2);

  const fx = -Math.sin(state.heading), fz = -Math.cos(state.heading);
  state.x += (fx * state.speed + state.windX) * dt;
  state.z += (fz * state.speed + state.windZ) * dt;
  state.y += state.vspeed * dt;
  state.propSpin += dt * (2 + state.throttle * 42);

  const ground = groundHeight(state.x, state.z, seed);
  const onRunway = Math.abs(state.x - RUNWAY.x) < RUNWAY.width / 2 + 3
    && Math.abs(state.z - RUNWAY.z) < RUNWAY.length / 2;
  const floorY = onRunway ? 7 : ground + 1.6;
  if (state.y <= floorY) {
    const impact = -state.vspeed;
    if (!state.onGround && state.speed > 2) {
      if (onRunway && impact < 4.5 && state.speed < 62 && Math.abs(state.roll) < 0.35) {
        state.landed = true;
      } else if (impact > 9 || !onRunway) {
        state.crashed = true; state.damage = 100;
      } else {
        state.damage = Math.min(100, state.damage + impact * 4);
        if (state.damage >= 100) state.crashed = true;
      }
    }
    state.y = floorY; state.onGround = true;
    if (state.vspeed < 0) state.vspeed = 0;
    if (state.speed < 1 && state.throttle === 0) state.speed = 0;
  } else if (state.y > floorY + 0.4) {
    state.onGround = false;
  }
  return state;
}

export function headingDegrees(state) {
  let deg = (-state.heading * 180 / Math.PI) % 360;
  if (deg < 0) deg += 360;
  return deg;
}
