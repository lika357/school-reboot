// Independent touch pointers let the player walk and turn at the same time.
export function mountTouchStick(host, signal, onManualMove) {
  const pad = host.querySelector('[data-stick]');
  const knob = pad?.querySelector('i');
  const movement = { x: 0, y: 0 };
  if (!pad || !knob) return { movement, reset() {} };
  let pointer = null;
  let centerX = 0;
  let centerY = 0;
  const listen = { signal };
  const update = event => {
    if (event.pointerId !== pointer) return;
    const dx = event.clientX - centerX;
    const dy = event.clientY - centerY;
    const radius = pad.clientWidth * .32;
    const distance = Math.hypot(dx, dy);
    const visualScale = distance ? Math.min(1, radius / distance) : 1;
    knob.style.transform = `translate(${dx * visualScale}px,${dy * visualScale}px)`;
    const deadZone = 5;
    const strength = Math.min(1, Math.max(0, (distance - deadZone) / (radius - deadZone)));
    movement.x = distance ? dx / distance * strength : 0;
    movement.y = distance ? dy / distance * strength : 0;
  };
  function reset() {
    const previous = pointer;
    pointer = null;
    if (previous !== null && pad.hasPointerCapture(previous)) pad.releasePointerCapture(previous);
    movement.x = movement.y = 0;
    knob.style.transform = '';
  }
  pad.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0) return;
    event.preventDefault();
    onManualMove();
    pointer = event.pointerId;
    const rect = pad.getBoundingClientRect();
    centerX = rect.left + rect.width / 2;
    centerY = rect.top + rect.height / 2;
    pad.setPointerCapture(pointer);
    update(event);
  }, listen);
  pad.addEventListener('pointermove', update, listen);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    pad.addEventListener(type, event => { if (pointer === event.pointerId) reset(); }, listen);
  }
  window.addEventListener('blur', reset, listen);
  return { movement, reset };
}
