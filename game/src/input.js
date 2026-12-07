// Neon Street Cup — keyboard and mouse input: WASD or arrows to move,
// Space to shoot (with the ball) or tackle (without it), S to pass, Shift
// to sprint, Tab or a click to switch to another teammate.

export function createInput(canvas, onSwitchPlayer) {
  const keys = new Set();
  const input = {
    mx: 0,
    my: 0,
    sprint: false,
    shoot: false,
    pass: false,
    tackle: false,
    enabled: true,
  };

  const GAME_KEYS = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ',
  ]);

  function onKeyDown(event) {
    if (GAME_KEYS.has(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    if (event.key === 'Tab') {
      event.preventDefault();
      onSwitchPlayer('tab');
    }
    // Edge-triggered actions are consumed by the game loop each tick.
    // Space shoots (or tackles without the ball); K or X passes. S stays
    // purely a movement key so running down never fires an accidental pass.
    if (event.key === ' ') input.shoot = true;
    if (event.key.toLowerCase() === 'k' || event.key.toLowerCase() === 'x') input.pass = true;
  }

  function onKeyUp(event) {
    keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    onSwitchPlayer('click', x, y);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  // Read the held keys into a movement vector once per frame.
  input.poll = () => {
    let mx = 0;
    let my = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('w') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) my += 1;
    input.mx = mx;
    input.my = my;
    input.sprint = keys.has('Shift');
    // Tackle is held-space without the ball: Space sets shoot, and the
    // match treats it as a tackle when the player has no ball.
    input.tackle = keys.has(' ');
  };

  // Edge-triggered flags are cleared after the game loop reads them.
  input.consumeEdges = () => {
    const edges = { shoot: input.shoot, pass: input.pass };
    input.shoot = false;
    input.pass = false;
    return edges;
  };

  return input;
}
