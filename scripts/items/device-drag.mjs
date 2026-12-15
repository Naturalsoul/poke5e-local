/**
 * The module's devices (the PC, the Pokédex) stand on the table without a window frame: their casing carries them.
 * `event` is a pointerdown on the application; it starts a drag when it lands on the casing, never on a control.
 */
export function dragByCasing(app, event, casingSelector) {
  if (
    event.button !== 0 ||
    !event.target.closest?.(casingSelector) ||
    event.target.closest("button, input, select, a")
  ) {
    return;
  }
  event.preventDefault();
  const from = {
    x: event.clientX,
    y: event.clientY,
    left: app.position.left,
    top: app.position.top,
  };
  const move = moved =>
    app.setPosition({
      left: from.left + moved.clientX - from.x,
      top: from.top + moved.clientY - from.y,
    });
  const stop = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", stop);
  window.addEventListener("pointercancel", stop);
}
