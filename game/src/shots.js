// Frozen screenshot scenes selected with ?shot=<name>&seed=1.
// Each scene poses the plane, camera and mission so a capture shows the
// game at its best: runway ahead, rings ahead, instruments lit.
export function applyShot(name, state, missionApi) {
  if (!name) return null;
  if (name === 'takeoff') {
    Object.assign(state, { x: 0, y: 8, z: 198, heading: 0, pitch: -0.03, roll: 0, speed: 17, throttle: 0.92, fuel: 96, onGround: true });
    return { view: 'chase', mission: 'landing', frozen: true, showTitle: false };
  }
  if (name === 'rings') {
    Object.assign(state, { x: 6, y: 150, z: -300, heading: 0.06, pitch: 0.02, roll: -0.24, speed: 38, throttle: 0.78, fuel: 81, onGround: false, vspeed: 0.6 });
    return { view: 'chase', mission: 'rings', frozen: true, showTitle: false };
  }
  if (name === 'cockpit') {
    Object.assign(state, { x: -60, y: 172, z: -620, heading: Math.PI - 0.35, pitch: 0.01, roll: 0.12, speed: 41, throttle: 0.7, fuel: 74, onGround: false, vspeed: -0.2 });
    return { view: 'cockpit', mission: 'rings', frozen: true, showTitle: false };
  }
  if (name === 'approach') {
    Object.assign(state, { x: 6, y: 84, z: 520, heading: 0, pitch: 0.09, roll: 0, speed: 27, throttle: 0.34, fuel: 58, onGround: false, vspeed: -2.6 });
    return { view: 'chase', mission: 'landing', frozen: true, showTitle: false };
  }
  if (name === 'title') {
    Object.assign(state, { x: 0, y: 8, z: 235, heading: 0, pitch: 0, roll: 0, speed: 0, throttle: 0, fuel: 100, onGround: true });
    return { view: 'chase', mission: 'free', frozen: true, showTitle: true };
  }
  return null;
}
