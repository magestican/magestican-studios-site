




export const REST = 150; 
export const STILL = 1000; 
export const ROUNDS = 2;
const SEEN = 0.75; 
const GONE = 0.5; 

const shown = (b, view) => Math.max(0, Math.min(b.bottom, view.bottom) - Math.max(b.top, view.top)) / Math.max(1, b.bottom - b.top);


export function pickRow(boxes, view) {
  const mid = (view.top + view.bottom) / 2;
  const off = (b) => Math.abs((b.top + b.bottom) / 2 - mid);
  const seen = boxes.filter((b) => shown(b, view) >= SEEN);
  if (!seen.length) return [];
  const best = seen.reduce((a, b) => (off(b) < off(a) ? b : a));
  return seen.filter((b) => Math.abs(b.top - best.top) < 8).sort((a, b) => a.left - b.left).map((b) => b.id);
}

export function filmRule({ play, stop, allowed, boxes, view, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let on = null; 
  let mouse = null; 
  let row = []; 
  let turn = 0;
  let fingers = 0;
  let touched = false;
  let timer = 0;

  const start = (id) => { on = id; play(id); };
  const end = () => { if (on !== null) stop(); on = null; row = []; };
  const wait = (f, ms) => { clearTimer(timer); timer = setTimer(f, ms); };
  const rest = () => wait(() => { if (mouse !== null && on !== mouse && allowed()) { end(); start(mouse); } }, REST);
  const still = () => {
    if (!touched || fingers || mouse !== null) return;
    wait(() => {
      if (on !== null || !allowed()) return;
      row = pickRow(boxes(), view());
      turn = 0;
      if (row.length) start(row[0]);
    }, STILL);
  };

  return {
    
    over(id) {
      if (id === mouse) return;
      mouse = id;
      clearTimer(timer);
      end();
      if (id !== null) rest();
    },
    
    finger(n) {
      touched = true;
      fingers = n;
      if (!n) { still(); return; }
      clearTimer(timer);
      if (mouse !== null) { mouse = null; end(); }
    },
    scrolled() {
      if (on !== null && !allowed()) end();
      if (mouse !== null) { if (on === null) rest(); return; }
      if (on !== null) {
        const b = boxes().find((x) => x.id === on);
        if (!b || shown(b, view()) < GONE) end();
      }
      still();
    },
    
    ended() {
      if (on === null) return;
      if (!row.length) { play(on); return; }
      turn += 1;
      if (turn >= row.length * ROUNDS || !allowed()) end();
      else start(row[turn % row.length]);
    },
    
    halt() { clearTimer(timer); end(); },
  };
}
