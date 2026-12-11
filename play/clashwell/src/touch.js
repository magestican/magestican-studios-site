












export const TAP_SLOP_PX = 12;

export const TAP_MS = 350;

export const FLICK_CELLS = 2;

export const FLICK_MS = 250;






export function createDrag({ press, cellPx, hold = () => {} }) {
  let finger = null;

  const letGo = () => {
    if (finger?.dropping) hold('soft', false);
  };

  return {
    
    down(id, x, y, at, { tap = 'cw' } = {}) {
      if (finger) return; 
      finger = { id, anchor: x, x0: x, y0: y, y: y, at, travelled: 0, axis: null, dropping: false, tap };
    },
    move(id, x, y) {
      if (!finger || finger.id !== id) return;
      finger.travelled = Math.max(finger.travelled, Math.hypot(x - finger.x0, y - finger.y0));
      finger.y = y;
      if (!finger.axis && finger.travelled >= TAP_SLOP_PX) {
        finger.axis = Math.abs(x - finger.x0) >= Math.abs(y - finger.y0) ? 'x' : 'y';
      }
      const cell = Math.max(8, cellPx());
      if (finger.axis === 'x') {
        while (x - finger.anchor >= cell) { press('right'); finger.anchor += cell; }
        while (finger.anchor - x >= cell) { press('left'); finger.anchor -= cell; }
      } else if (finger.axis === 'y') {
        const down = y - finger.y0 >= cell;
        if (down !== finger.dropping) { finger.dropping = down; hold('soft', down); }
      }
    },
    up(id, at) {
      if (!finger || finger.id !== id) return;
      const f = finger;
      letGo();
      finger = null;
      const quick = at - f.at;
      if (f.travelled < TAP_SLOP_PX && quick <= TAP_MS) press(f.tap);
      else if (f.axis === 'y' && quick <= FLICK_MS && f.y - f.y0 >= FLICK_CELLS * Math.max(8, cellPx())) press('hard');
    },
    cancel() { letGo(); finger = null; },
  };
}
