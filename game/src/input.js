// Keyboard and mouse: arrows/A-D turn, up/down climb, W/S throttle, drag to steer.
export function attachInput(canvas, hooks) {
  const keys = new Set();
  const state = { turn: 0, pitch: 0, throttleDelta: 0, boost: false, dragX: 0, dragY: 0, dragging: false };
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') hooks.onDrop();
    if (e.code === 'Enter') hooks.onConfirm();
    if (e.code === 'KeyP') hooks.onPause();
    if (e.code === 'KeyR') hooks.onRestart();
    if (e.code === 'KeyM') hooks.onMute();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', (e) => { state.dragging = true; state.dragX = e.clientX; state.dragY = e.clientY; hooks.onConfirm(); });
  addEventListener('pointerup', () => { state.dragging = false; state.turn = 0; state.pitch = 0; });
  addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    state.turn = Math.max(-1, Math.min(1, (e.clientX - state.dragX) / 130));
    state.pitch = Math.max(-1, Math.min(1, (state.dragY - e.clientY) / 110));
  });
  addEventListener('wheel', (e) => { state.throttleDelta += e.deltaY < 0 ? 0.5 : -0.5; }, { passive: true });

  // Fold held keys and mouse drag into one flight input each frame.
  function poll() {
    let turn = state.dragging ? state.turn : 0;
    let pitch = state.dragging ? state.pitch : 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) turn -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) turn += 1;
    if (keys.has('ArrowUp')) pitch += 1;
    if (keys.has('ArrowDown')) pitch -= 1;
    let throttleDelta = state.throttleDelta;
    state.throttleDelta = 0;
    if (keys.has('KeyW')) throttleDelta += 1;
    if (keys.has('KeyS')) throttleDelta -= 1;
    return {
      turn: Math.max(-1, Math.min(1, turn)),
      pitch: Math.max(-1, Math.min(1, pitch)),
      throttleDelta, boost: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    };
  }
  return { poll };
}
