










export const SWIPE_PX = 22;
export const TAP_MS = 300;
export const LEAD_MS = TAP_MS; 




export const STILL_PX = 10; 
export const FLICK_MS = 100;
export const LEAD_SLACK_CELLS = 0.5; 
export const LEAD_REACHED_CELLS = 0.7; 
export const PALM_PX = 56; 
export const HAND_TOUCHES = 3;
export const UNDO_MS = 250; 
export const LINGER_MS = 900; 
const PALM_PAD = 1.1;

const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const horizontal = (d) => d === 'left' || d === 'right';




export function leadTurn(heading, dx, dy, cell) {
  if (Math.hypot(dx, dy) < cell * LEAD_REACHED_CELLS) return null;
  return chooseTurn(heading, dx, dy, cell * LEAD_SLACK_CELLS);
}






export function chooseTurn(heading, dx, dy, slack = Infinity) {
  const h = dx > 0 ? 'right' : 'left', v = dy > 0 ? 'down' : 'up';
  const main = Math.abs(dx) > Math.abs(dy) ? h : v;
  if (horizontal(main) !== horizontal(heading)) return main;
  const side = horizontal(heading) ? v : h;
  const across = Math.abs(horizontal(heading) ? dy : dx);
  if (across >= slack) return side;
  return main === OPPOSITE[heading] ? main : null;
}

export function createTouch({ onSteer = () => {}, onUndo = () => {} } = {}) {
  const touches = new Map();
  let lingering = [];
  let lastSteer = -Infinity;

  const size = (e) => Math.max(e.width || 0, e.height || 0);
  function makeHand(t, now) {
    if (t.hand) return;
    t.hand = true;
    if (t.steered && now - lastSteer < UNDO_MS) onUndo();
  }
  function classify(now) {
    
    const live = [...touches.values()];
    if (live.filter((t) => t.touch).length >= HAND_TOUCHES) for (const t of live) if (t.touch) makeHand(t, now);
    for (const t of live) if (t.touch && t.size >= PALM_PX) makeHand(t, now);
  }

  return {
    down(e, now) {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY, ax: e.clientX, ay: e.clientY, at: now, size: size(e),
        touch: e.pointerType !== 'mouse', hand: false, steered: false, lead: false,
        sx: e.clientX, sy: e.clientY, stillAt: now, trail: [{ x: e.clientX, y: e.clientY, at: now }] });
      classify(now);
    },
    move(e, now) {
      const t = touches.get(e.pointerId);
      if (!t) return;
      t.x = e.clientX; t.y = e.clientY;
      t.size = Math.max(t.size, size(e));
      
      if (Math.hypot(t.x - t.sx, t.y - t.sy) > STILL_PX) { t.sx = t.x; t.sy = t.y; t.stillAt = now; }
      t.trail = t.trail.filter((p) => now - p.at <= FLICK_MS);
      const base = t.trail[0];
      t.trail.push({ x: t.x, y: t.y, at: now });
      classify(now);
      if (t.hand) return; 
      if (t.lead) {
        
        if (!base || Math.max(Math.abs(t.x - base.x), Math.abs(t.y - base.y)) < SWIPE_PX) return;
        t.lead = false; t.ax = base.x; t.ay = base.y;
        onUndo(); 
      }
      const dx = t.x - t.ax, dy = t.y - t.ay;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
      const first = !t.steered;
      t.ax = t.x; t.ay = t.y; t.steered = true; 
      lastSteer = now;
      onSteer({ kind: 'swipe', dx, dy, x: t.x, y: t.y, first });
    },
    up(e, now) {
      const t = touches.get(e.pointerId);
      if (!t) return;
      touches.delete(e.pointerId);
      if (t.hand || t.lead || t.steered || now - t.at > TAP_MS) return;
      onSteer({ kind: 'tap', dx: 0, dy: 0, x: t.x, y: t.y, first: true });
    },
    cancel(e, now) {
      const t = touches.get(e.pointerId);
      if (!t) return;
      touches.delete(e.pointerId);
      
      if (t.hand) lingering.push({ x: t.x, y: t.y, size: t.size, until: now + LINGER_MS });
    },
    
    lead(now) {
      let best = null;
      for (const t of touches.values()) {
        if (!t.hand && !t.steered && now - t.stillAt >= LEAD_MS) t.lead = true;
        if (t.lead && !t.hand && (!best || t.at >= best.at)) best = t;
      }
      return best && { x: best.x, y: best.y };
    },
    clear() { touches.clear(); lingering = []; },
    
    hands(now, minR) {
      lingering = lingering.filter((l) => l.until > now);
      return [...[...touches.values()].filter((t) => t.hand), ...lingering]
        .map((t) => ({ x: t.x, y: t.y, r: Math.max(minR, (t.size / 2) * PALM_PAD) }));
    },
  };
}
