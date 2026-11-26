// Keyboard and mouse input for the pilot.
export function createInput() {
  const keys = new Set();
  const input = {
    keys, pitchUp: false, pitchDown: false, rollLeft: false, rollRight: false,
    yawLeft: false, yawRight: false, throttleUp: false, throttleDown: false,
    mousePitch: 0, mouseRoll: 0, toggleView: false, pausePressed: false,
    restartPressed: false, missionPressed: 0,
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyC' && !keys.has('KeyC')) input.toggleView = true;
    if ((e.code === 'KeyP' || e.code === 'Escape') && !keys.has(e.code)) input.pausePressed = true;
    if (e.code === 'KeyR' && !keys.has('KeyR')) input.restartPressed = true;
    if (e.code === 'Digit1') input.missionPressed = 1;
    if (e.code === 'Digit2') input.missionPressed = 2;
    if (e.code === 'Digit3') input.missionPressed = 3;
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('mousemove', (e) => {
    input.mouseRoll = -((e.clientX / window.innerWidth) - 0.5) * 0.9;
    input.mousePitch = ((e.clientY / window.innerHeight) - 0.5) * 0.35;
  });
  input.update = function updateInput() {
    input.pitchUp = keys.has('ArrowUp') || keys.has('KeyW');
    input.pitchDown = keys.has('ArrowDown') || keys.has('KeyS');
    input.rollLeft = keys.has('ArrowLeft') || keys.has('KeyA');
    input.rollRight = keys.has('ArrowRight') || keys.has('KeyD');
    input.yawLeft = keys.has('KeyQ');
    input.yawRight = keys.has('KeyE');
    input.throttleUp = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyF');
    input.throttleDown = keys.has('ControlLeft') || keys.has('KeyV') || keys.has('Space');
  };
  input.consume = function consumeEdges() {
    input.toggleView = false; input.pausePressed = false;
    input.restartPressed = false; input.missionPressed = 0;
  };
  return input;
}
