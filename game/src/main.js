// Kestrel Isles — bootstrap, game loop, overlays and mission flow.
import { createInput } from './input.js';
import { createPlaneState, resetOnRunway, stepFlight } from './flight.js';
import { buildScenery, buildRings } from './world.js';
import { renderScene } from './render.js';
import { drawHud } from './hud.js';
import { MISSIONS, createMissionState, updateMission } from './missions.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;

const world = { seed, scenery: buildScenery(seed), rings: buildRings() };
const state = createPlaneState();
const input = createInput();
const audio = createAudio();
let view = 'chase';
let paused = false;
let showTitle = true;
let missionIndex = 0;
let mission = createMissionState(MISSIONS[0].id, world.rings);
let frozen = false;

function startMission(index) {
  missionIndex = ((index % MISSIONS.length) + MISSIONS.length) % MISSIONS.length;
  world.rings = buildRings();
  mission = createMissionState(MISSIONS[missionIndex].id, world.rings);
  resetOnRunway(state);
  showTitle = false;
}

const shot = applyShot(params.get('shot'), state, null);
if (shot) {
  view = shot.view; frozen = shot.frozen; showTitle = shot.showTitle;
  const idx = MISSIONS.findIndex((m) => m.id === shot.mission);
  missionIndex = idx >= 0 ? idx : 0;
  mission = createMissionState(shot.mission, world.rings);
  if (shot.mission === 'landing') mission.hasTakenOff = params.get('shot') === 'approach';
  state.propSpin = 2.2;
}

function resize() {
  canvas.width = window.innerWidth * devicePixelRatio;
  canvas.height = window.innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
window.addEventListener('resize', resize);
resize();
canvas.addEventListener('pointerdown', () => audio.start());

function drawOverlay(W, H) {
  if (showTitle) {
    ctx.fillStyle = 'rgba(8,14,22,0.62)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 54px system-ui';
    ctx.fillText('KESTREL ISLES', W / 2, H * 0.3);
    ctx.fillStyle = '#eaf6ff'; ctx.font = '20px system-ui';
    ctx.fillText('A hand-built prop-plane adventure over one small, windy island.', W / 2, H * 0.3 + 38);
    ctx.font = '16px system-ui'; ctx.fillStyle = '#bfe0f5';
    MISSIONS.forEach((m, i) => ctx.fillText(`${i + 1} · ${m.name} — ${m.blurb}`, W / 2, H * 0.44 + i * 26));
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px system-ui';
    ctx.fillText('Press 1, 2 or 3 to choose a mission · Shift/F throttle up · Ctrl/V down', W / 2, H * 0.62);
    ctx.font = '14px system-ui'; ctx.fillStyle = '#bfe0f5';
    ctx.fillText('Arrows / WASD pitch & roll · Q/E rudder · mouse steers gently · C cockpit · P pause · R restart', W / 2, H * 0.62 + 26);
    ctx.textAlign = 'left';
    return;
  }
  if (paused) {
    ctx.fillStyle = 'rgba(8,14,22,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px system-ui';
    ctx.fillText('PAUSED', W / 2, H / 2); ctx.textAlign = 'left';
  }
  if (mission.finished && mission.resultText) {
    ctx.fillStyle = 'rgba(8,14,22,0.6)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 330, H * 0.3, 660, 150, 12); ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = state.crashed ? '#ff8a7a' : '#ffd23e'; ctx.font = 'bold 30px system-ui';
    ctx.fillText(mission.resultTitle, W / 2, H * 0.3 + 52);
    ctx.fillStyle = '#eaf6ff'; ctx.font = '16px system-ui';
    ctx.fillText(mission.resultText, W / 2, H * 0.3 + 84);
    ctx.fillText('Press R to fly again · 1/2/3 switch mission', W / 2, H * 0.3 + 112);
    ctx.textAlign = 'left';
  }
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const W = window.innerWidth, H = window.innerHeight;
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  input.update();
  if (input.toggleView) view = view === 'chase' ? 'cockpit' : 'chase';
  if (input.pausePressed && !showTitle) paused = !paused;
  if (input.missionPressed) startMission(input.missionPressed - 1);
  if (input.restartPressed) startMission(missionIndex);
  input.consume();
  if (showTitle && frozen && params.get('shot') !== 'title') showTitle = false;
  if (!paused && !showTitle && !frozen) {
    stepFlight(state, input, dt, seed);
    updateMission(mission, state, dt);
    audio.update(state);
  }
  if (frozen) state.propSpin = 2.2 + state.throttle * 1.4;
  renderScene(ctx, W, H, state, world, view, now / 1000);
  drawHud(ctx, W, H, state, mission, view);
  drawOverlay(W, H);
  const status = document.getElementById('status');
  if (status) status.textContent = `${MISSIONS[missionIndex].name}: altitude ${Math.round(state.y)} metres, speed ${Math.round(state.speed * 3.6)} kilometres per hour`;
}
requestAnimationFrame(frame);
