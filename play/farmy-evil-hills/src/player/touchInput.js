







export function onAnyTouch(target, use) {
  target.addEventListener('touchstart', () => use('touch'), { capture: true, passive: true });
}
