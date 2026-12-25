







export const FIT = 0.86; 
export const FIT_BOTTOM = 0.93; 

export const THING_FOOT = 0.06 + FIT_BOTTOM - 0.56;
export const HUD_BOTTOM = 76; 
export const MUD = 0.075; 
export const GUTTER = 16;


export const DOCK = { x: GUTTER, y: 72, size: 48 };
export const DOCK_GAP = 12;

export const tableFront = (H) => Math.max(36, Math.min(56, H * 0.06));




const SHELF_Y0 = HUD_BOTTOM + 8;
const SLOT_GAP = 6;

export const shelfCap = (H) => Math.max(28, Math.min(64, H * 0.12 - 22));

export const stageTop = (H) => SHELF_Y0 + shelfCap(H) + 10 + 12;

export function lumpBox(W, H, ar = 1) {
  const wShare = FIT * Math.min(1, ar) + 2 * MUD; 
  
  const hShare = FIT * Math.min(1, 1 / ar) + 0.06;
  const top0 = stageTop(H);
  const bottom = H - tableFront(H); 
  const room = bottom - top0;
  const s = Math.max(120, Math.min((W - 2 * GUTTER) / wShare, room / hShare, 820));
  const lumpH = hShare * s;
  
  const top = top0 + Math.max(0, (room - lumpH) / 2);
  const base = top + lumpH;
  return { s, cx: W / 2, cy: base - THING_FOOT * s, base, top, lumpW: wShare * s };
}






export function shelfSlots(W, H, n, b, docked = true) { 
  const out = [];
  if (n < 1) return out;
  const cap = shelfCap(H);
  const dockR = DOCK.x + DOCK.size + DOCK_GAP;
  const rowW = (size) => n * (size + SLOT_GAP) - SLOT_GAP;
  
  const R = W - GUTTER - PLANK_LIP; 
  let size = Math.min(cap, (W - 2 * GUTTER - 2 * PLANK_LIP + SLOT_GAP) / n - SLOT_GAP);
  let left = W / 2 - rowW(size) / 2;
  if (docked && left < dockR) {
    size = Math.min(cap, (R - dockR + SLOT_GAP) / n - SLOT_GAP);
    left = Math.max(dockR, W / 2 - rowW(size) / 2);
    if (left + rowW(size) > R) left = (dockR + R) / 2 - rowW(size) / 2;
  }
  const y = SHELF_Y0 + (cap - size) / 2 + size;
  for (let i = 0; i < n; i++) {
    out.push({ x: left + size / 2 + i * (size + SLOT_GAP), y, size, row: 't0', rowW: rowW(size) + 16 });
  }
  return out;
}



export const PLANK_LIP = 8;
export function plankSpan(rowSlots) {
  const left = Math.min(...rowSlots.map((s) => s.x - s.size / 2)) - PLANK_LIP;
  const right = Math.max(...rowSlots.map((s) => s.x + s.size / 2)) + PLANK_LIP;
  return { x: left, w: right - left };
}



export function wordSpot(W, H, x, y, em) {
  const size = Math.min(Math.max(44, Math.min(84, Math.min(W, H) * 0.15)), (W - 2 * GUTTER) / em);
  const half = (size * em) / 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  return {
    size,
    x: clamp(x, GUTTER + half, W - GUTTER - half),
    y: clamp(y - 36 - size / 2, stageTop(H) + size / 2, H - GUTTER - size / 2),
  };
}
