// Three missions with different goals, plus landing scoring.
import { RUNWAY } from './world.js';

export const MISSIONS = [
  { id: 'rings', name: 'Ring Run', blurb: 'Thread every glowing ring, gold ones first, against the clock.' },
  { id: 'landing', name: 'Landing Challenge', blurb: 'Take off, circle back and land gently on the runway for a rating.' },
  { id: 'free', name: 'Free Flight', blurb: 'No clock, no rings. Explore the Kestrel Isles and practise.' },
];

export function createMissionState(id, rings) {
  return {
    id, rings, nextRing: 0, ringsPassed: 0, time: 0, started: false,
    finished: false, resultTitle: '', resultText: '', rating: '',
    hasTakenOff: false,
    hudText(state) {
      if (this.id === 'rings') {
        if (this.finished) return this.resultTitle;
        return `RING RUN · ring ${Math.min(this.nextRing + 1, this.rings.length)}/${this.rings.length} · ${this.time.toFixed(1)}s · next ring glows gold`;
      }
      if (this.id === 'landing') {
        if (this.finished) return this.resultTitle;
        return this.hasTakenOff ? 'LANDING · line up on the runway, slow and gentle wins' : 'LANDING · take off first, then circle back to land';
      }
      return 'FREE FLIGHT · C toggles cockpit · P pauses · R restarts';
    },
  };
}

export function updateMission(m, state, dt) {
  if (m.finished) return;
  if (!state.onGround) m.hasTakenOff = true;
  if (m.id === 'rings') {
    if (!state.onGround) { m.started = true; }
    if (m.started) m.time += dt;
    const ring = m.rings[m.nextRing];
    if (ring && !state.onGround) {
      const d = Math.hypot(state.x - ring.x, state.y - ring.y, state.z - ring.z);
      if (d < ring.r) {
        ring.passed = true; m.ringsPassed++; m.nextRing++;
        if (m.nextRing >= m.rings.length) {
          m.finished = true;
          m.rating = m.time < 95 ? 'S — Sky Ace' : m.time < 130 ? 'A — Sharp flying' : m.time < 175 ? 'B — Solid circuit' : 'C — Completed';
          m.resultTitle = `RING RUN COMPLETE — ${m.time.toFixed(1)}s`;
          m.resultText = `All ${m.rings.length} rings threaded. Rating: ${m.rating}. Press R to fly it again.`;
        }
      }
    }
  }
  if (m.id === 'landing' && state.landed && m.hasTakenOff) {
    m.finished = true;
    const vs = Math.abs(state.vspeed);
    m.rating = state.damage < 12 ? 'S — Greased it in' : state.damage < 35 ? 'A — Firm but fair' : 'B — Walked away';
    m.resultTitle = `TOUCHDOWN — rating ${m.rating}`;
    m.resultText = `Damage ${Math.round(state.damage)}%, fuel left ${Math.round(state.fuel)}%. Press R to try for a cleaner one.`;
  }
  if (state.crashed) {
    m.finished = true;
    m.resultTitle = 'CRASHED';
    m.resultText = 'The Kestrel is bent. Press R to roll out a fresh one.';
  }
  if (state.fuel <= 0 && state.onGround && state.speed < 1 && !m.finished) {
    m.finished = true;
    m.resultTitle = 'OUT OF FUEL';
    m.resultText = 'Dry tanks on the ground. Press R to refuel and retry.';
  }
}

export function runwayDistance(state) {
  return Math.hypot(state.x - RUNWAY.x, state.z - RUNWAY.z);
}
