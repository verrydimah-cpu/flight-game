// Compact software 3D renderer: painter-sorted flat-shaded polygons.
import { terrainHeight, RUNWAY } from './world.js';
import { planeFaces, transformPoint } from './plane.js';

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

export function cameraFor(state, view) {
  const fx = -Math.sin(state.heading), fz = -Math.cos(state.heading);
  if (view === 'cockpit') {
    return { x: state.x + fx * 1.2, y: state.y + 1.15, z: state.z + fz * 1.2, heading: state.heading, pitch: state.pitch, roll: state.roll * 0.85 };
  }
  const back = 25, up = 7.5;
  return { x: state.x - fx * back, y: state.y + up, z: state.z - fz * back, heading: state.heading, pitch: state.pitch + 0.1, roll: state.roll * 0.6 };
}

export function renderScene(ctx, W, H, state, world, view, time) {
  const cam = cameraFor(state, view);
  // Sky gradient + sun.
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  sky.addColorStop(0, '#2e6db4'); sky.addColorStop(0.55, '#79b4e0'); sky.addColorStop(1, '#dceef7');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const focal = H * 0.95;
  const ch = Math.cos(cam.heading), sh = Math.sin(cam.heading);
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const cr = Math.cos(cam.roll), sr = Math.sin(cam.roll);
  function toCam(x, y, z) {
    let dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
    let x1 = dx * ch + dz * sh, z1 = -dx * sh + dz * ch, y1 = dy;
    let y2 = y1 * cp - z1 * sp, z2 = y1 * sp + z1 * cp;
    let x3 = x1 * cr - y2 * sr, y3 = x1 * sr + y2 * cr;
    return [x3, y3, z2];
  }
  function project(x, y, z) {
    const [x3, y3, z2] = toCam(x, y, z);
    const depth = -z2;
    if (depth < 2) return null;
    return { sx: W / 2 + (x3 / depth) * focal, sy: H / 2 - (y3 / depth) * focal, depth };
  }
  // Clip a camera-space polygon against the near plane (depth >= 2) so
  // ground tiles that straddle the camera still paint the screen bottom.
  function clipNear(poly) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const da = -a[2], db = -b[2];
      if (da >= 2) out.push(a);
      if ((da >= 2) !== (db >= 2)) {
        const t = (2 - da) / (db - da);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
      }
    }
    return out;
  }
  // Sun disc toward the south-east.
  const sun = project(cam.x + 700, cam.y + 420, cam.z + 900);
  if (sun) { ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(sun.sx, sun.sy, 26, 0, 7); ctx.fill(); }

  const faces = [];
  const pushQuad = (pts, color) => {
    const clipped = clipNear(pts.map((p) => toCam(p[0], p[1], p[2])));
    if (clipped.length < 3) return;
    const pr = clipped.map(([x3, y3, z2]) => {
      const depth = -z2;
      return { sx: W / 2 + (x3 / depth) * focal, sy: H / 2 - (y3 / depth) * focal, depth };
    });
    const depth = pr.reduce((a, p) => a + p.depth, 0) / pr.length;
    if (depth > 2600) return;
    faces.push({ pr, color, depth });
  };
  // Water base.
  pushQuad([[cam.x - 2600, 0, cam.z - 2600], [cam.x + 2600, 0, cam.z - 2600], [cam.x + 2600, 0, cam.z + 2600], [cam.x - 2600, 0, cam.z + 2600]], '#2f7fa8');
  // Terrain tiles near the camera.
  const TILE = 55, RANGE = 15;
  const cx = Math.round(cam.x / TILE), cz = Math.round(cam.z / TILE);
  for (let ix = cx - RANGE; ix < cx + RANGE; ix++) {
    for (let iz = cz - RANGE; iz < cz + RANGE; iz++) {
      const x0 = ix * TILE, z0 = iz * TILE, x1 = x0 + TILE, z1 = z0 + TILE;
      const hs = [terrainHeight(x0, z0, world.seed), terrainHeight(x1, z0, world.seed), terrainHeight(x1, z1, world.seed), terrainHeight(x0, z1, world.seed)];
      const avg = (hs[0] + hs[1] + hs[2] + hs[3]) / 4;
      if (avg < 1) continue;
      let color = avg < 14 ? '#c9b078' : avg < 45 ? '#5da24e' : avg < 85 ? '#4a8a42' : avg < 125 ? '#7d8a6a' : '#b9beb4';
      if (Math.abs(x0 + TILE / 2) < 62 && Math.abs(z0 + TILE / 2) < RUNWAY.length / 2 + 30) color = '#8a8f7a';
      pushQuad([[x0, hs[0], z0], [x1, hs[1], z0], [x1, hs[2], z1], [x0, hs[3], z1]], color);
    }
  }
  // Runway strip with centreline dashes and threshold bars.
  const ry = 7.4, hw = RUNWAY.width / 2, hl = RUNWAY.length / 2;
  pushQuad([[-hw, ry, -hl], [hw, ry, -hl], [hw, ry, hl], [-hw, ry, hl]], '#3c4148');
  for (let d = -hl + 24; d < hl - 10; d += 44) pushQuad([[-1.1, ry + 0.15, d], [1.1, ry + 0.15, d], [1.1, ry + 0.15, d + 18], [-1.1, ry + 0.15, d + 18]], '#f5f2e4');
  pushQuad([[-hw + 3, ry + 0.15, -hl + 4], [hw - 3, ry + 0.15, -hl + 4], [hw - 3, ry + 0.15, -hl + 14], [-hw + 3, ry + 0.15, -hl + 14]], '#f5f2e4');
  // Houses: simple boxes with pitched roofs.
  for (const hs of world.scenery.houses) {
    if (Math.hypot(hs.x - cam.x, hs.z - cam.z) > 1300) continue;
    const w = hs.w, d = w * 0.8, top = hs.y + 7;
    pushQuad([[hs.x - w, hs.y, hs.z - d], [hs.x + w, hs.y, hs.z - d], [hs.x + w, top, hs.z - d], [hs.x - w, top, hs.z - d]], hs.warm ? '#e8dcc3' : '#cfd6da');
    pushQuad([[hs.x + w, hs.y, hs.z - d], [hs.x + w, hs.y, hs.z + d], [hs.x + w, top, hs.z + d], [hs.x + w, top, hs.z - d]], '#b9c0c4');
    pushQuad([[hs.x - w, top, hs.z - d], [hs.x + w, top, hs.z - d], [hs.x, top + 5, hs.z], [hs.x, top + 5, hs.z]], '#a34a32');
    pushQuad([[hs.x - w, top, hs.z + d], [hs.x, top + 5, hs.z], [hs.x, top + 5, hs.z], [hs.x + w, top, hs.z + d]], '#8f3f2a');
  }
  // Trees: trunk quad + two crossed canopy quads read as low-poly pines.
  for (const t of world.scenery.trees) {
    if (Math.hypot(t.x - cam.x, t.z - cam.z) > 900) continue;
    const s = t.s * 9;
    pushQuad([[t.x - s * 0.7, t.y, t.z], [t.x + s * 0.7, t.y, t.z], [t.x, t.y + s * 1.5, t.z], [t.x, t.y + s * 1.5, t.z]], '#2e6b34');
    pushQuad([[t.x, t.y, t.z - s * 0.7], [t.x, t.y, t.z + s * 0.7], [t.x, t.y + s * 1.5, t.z], [t.x, t.y + s * 1.5, t.z]], '#357a3b');
  }
  // Target rings as glowing segmented circles facing the course direction.
  for (const ring of world.rings) {
    if (ring.passed) continue;
    const isNext = world.rings.find((r) => !r.passed) === ring;
    const color = isNext ? '#ffd23e' : '#7ee0ff';
    const SEG = 14;
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * Math.PI * 2, a1 = ((i + 1) / SEG) * Math.PI * 2;
      const p = (a, rr) => [ring.x + Math.cos(a) * rr, ring.y + Math.sin(a) * rr, ring.z];
      pushQuad([p(a0, ring.r - 2.2), p(a1, ring.r - 2.2), p(a1, ring.r + 2.2), p(a0, ring.r + 2.2)], color);
    }
  }
  faces.sort((a, b) => b.depth - a.depth);
  for (const f of faces) {
    const fog = Math.max(0.45, 1 - f.depth / 3200);
    ctx.fillStyle = shade(f.color.startsWith('#') ? f.color : '#888888', fog);
    ctx.beginPath();
    f.pr.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
    ctx.closePath(); ctx.fill();
  }
  // The aircraft is painted last in chase view: it is the closest thing to
  // the camera, and one depth value per ground tile cannot prove that where
  // a tile straddles the camera. Hidden in cockpit view (panel instead).
  if (view !== 'cockpit') {
    const own = [];
    for (const f of planeFaces(state.propSpin)) {
      const clipped = clipNear(f.pts.map((p) => transformPoint(p, state)).map((p) => toCam(p[0], p[1], p[2])));
      if (clipped.length < 3) continue;
      const pr = clipped.map(([x3, y3, z2]) => {
        const depth = -z2;
        return { sx: W / 2 + (x3 / depth) * focal, sy: H / 2 - (y3 / depth) * focal, depth };
      });
      own.push({ pr, color: f.color, depth: pr.reduce((a, p) => a + p.depth, 0) / pr.length });
    }
    own.sort((a, b) => b.depth - a.depth);
    for (const f of own) {
      ctx.fillStyle = f.color;
      ctx.beginPath();
      f.pr.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath(); ctx.fill();
    }
  }
  // Clouds as soft billboards above the sorted world.
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  for (const c of world.scenery.clouds) {
    const p = project(c.x, c.y, c.z);
    if (!p) continue;
    const r = (c.s / p.depth) * focal * 0.5;
    if (r < 4 || r > 300) continue;
    ctx.beginPath(); ctx.ellipse(p.sx, p.sy, r, r * 0.36, 0, 0, 7); ctx.fill();
  }
  return cam;
}
