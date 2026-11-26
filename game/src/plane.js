// The Kestrel K-1 prop plane, built from flat-shaded boxes and prisms.
// Local axes: +z is the tail, -z is the nose, +x is the right wing.
export function planeFaces(propAngle) {
  const faces = [];
  const box = (cx, cy, cz, sx, sy, sz, colors) => {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    const v = [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
    const quads = [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]];
    quads.forEach((q, i) => faces.push({ pts: q.map((k) => v[k]), color: colors[i % colors.length] }));
  };
  // Fuselage, nose, canopy, wings, tail.
  box(0, 0, 0.6, 1.5, 1.5, 6.4, ['#e8542f', '#c74324', '#f2f2ee']);
  box(0, 0.05, -3.4, 1.25, 1.25, 1.6, ['#d94826', '#b93a1e', '#e8e8e2']);
  box(0, 0.95, -0.4, 1.15, 0.7, 2.0, ['#2b4a5e', '#223c4d', '#3a6076']);
  box(0, 0.25, -0.5, 11.5, 0.22, 1.7, ['#f0b429', '#d99e1c', '#ffd35c']);
  box(0, 0.55, 3.7, 4.6, 0.18, 1.1, ['#f0b429', '#d99e1c', '#ffd35c']);
  box(0, 1.05, 3.8, 0.18, 1.9, 1.0, ['#e8542f', '#c74324', '#f2f2ee']);
  // Wheels.
  box(-0.9, -1.0, -1.4, 0.4, 0.7, 0.7, ['#22262b']);
  box(0.9, -1.0, -1.4, 0.4, 0.7, 0.7, ['#22262b']);
  box(0, -0.8, 3.4, 0.3, 0.45, 0.45, ['#22262b']);
  // Spinning propeller: two blades plus hub, rotated by propAngle.
  const c = Math.cos(propAngle), s = Math.sin(propAngle);
  const blade = [];
  for (const [bx, by] of [[0, 1.65], [0, -1.65]]) {
    blade.push([bx * c - by * s, bx * s + by * c, -4.35]);
  }
  faces.push({ pts: [[-0.16, -0.16, -4.35], [0.16, -0.16, -4.35], blade[0], blade[1]], color: '#2b2f36' });
  faces.push({ pts: [[-0.3, -0.3, -4.3], [0.3, -0.3, -4.3], [0.3, 0.3, -4.3], [-0.3, 0.3, -4.3]], color: '#f0b429' });
  return faces;
}

export function transformPoint(p, state) {
  const ch = Math.cos(state.heading), sh = Math.sin(state.heading);
  const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
  const cr = Math.cos(state.roll), sr = Math.sin(state.roll);
  let [x, y, z] = p;
  // roll, then pitch, then heading (yaw)
  let y1 = y * cr - x * sr, x1 = x * cr + y * sr;
  let z2 = z * cp - y1 * sp, y2 = y1 * cp + z * sp;
  let x3 = x1 * ch - z2 * sh, z3 = x1 * sh + z2 * ch;
  return [state.x + x3, state.y + y2, state.z + z3];
}
