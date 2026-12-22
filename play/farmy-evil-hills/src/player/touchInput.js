







export function onAnyTouch(target, use) {
  target.addEventListener('touchstart', () => use('touch'), { capture: true, passive: true });
}


export const RUN_PUSH = 0.75;








export const stickRuns = (touch) => touch.active && Math.hypot(touch.fwd, touch.turn) > RUN_PUSH;
