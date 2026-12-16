








export const FIT = 0.86; 
export const FIT_BOTTOM = 0.93; 

export const THING_FOOT = 0.06 + FIT_BOTTOM - 0.56;
export const HUD_BOTTOM = 76; 
export const MUD = 0.075; 
export const GUTTER = 16;


export const DOCK = { x: GUTTER, y: 72, size: 48 };
export const DOCK_GAP = 12;

export const tableFront = (H) => Math.max(36, Math.min(56, H * 0.06));

export function lumpBox(W, H, ar = 1) {
  const base = H - tableFront(H);
  const wShare = FIT * Math.min(1, ar) + 2 * MUD; 
  
  
  const hShare = FIT * Math.min(1, 1 / ar) + 0.06;
  const s = Math.max(120, Math.min((W - 2 * GUTTER) / wShare, (base - HUD_BOTTOM - 24) / hShare, 820));
  const top = base - hShare * s; 
  return { s, cx: W / 2, cy: base - THING_FOOT * s, base, top, lumpW: wShare * s };
}



export function shelfSlots(W, H, n, b) {
  const y0 = HUD_BOTTOM + 8;
  const band = b.top - 12 - y0;
  const out = [];
  if (band >= 52) {
    
    
    const dockR = DOCK.x + DOCK.size + DOCK_GAP;
    const fit = (r) => Math.min(band / r - 16, (W - 2 * GUTTER) / Math.ceil(n / r) - 8, (W - GUTTER - dockR) / Math.ceil(n / r) - 8, 140);
    
    
    const best = Math.max(fit(1), fit(2), fit(3));
    let rows = 1;
    for (let r = 2; r <= 3; r++) if (fit(r) >= best * 0.85 && r * (fit(r) + 16) > rows * (fit(rows) + 16)) rows = r;
    if (fit(rows) < best * 0.85) rows = [1, 2, 3].find((r) => fit(r) === best);
    const cols = Math.ceil(n / rows);
    const size = fit(rows);
    const rowH = size + 16;
    
    const gap = Math.max(0, band - rows * rowH) / (rows + 1);
    const rowY = (r) => y0 + gap * (r + 1) + r * rowH + size;
    const inRowOf = (r) => Math.min(cols, n - r * cols);
    
    
    let shift = 0;
    for (let r = 0; r < rows; r++) {
      const y = rowY(r);
      if (y - size < DOCK.y + DOCK.size + DOCK_GAP && y + 10 > DOCK.y - DOCK_GAP) {
        shift = Math.max(shift, dockR - (W / 2 - (inRowOf(r) * (size + 8) - 8) / 2));
      }
    }
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols);
      const inRow = inRowOf(r);
      const c = i % cols;
      const y = rowY(r);
      out.push({ x: W / 2 + shift + (c - (inRow - 1) / 2) * (size + 8), y, size, row: `t${r}`, rowW: inRow * (size + 8) });
    }
    return out;
  }
  const sideW = (W - b.lumpW) / 2 - 2 * GUTTER;
  if (sideW < 72) return out;
  const per = Math.ceil(n / 2);
  
  const yS = DOCK.y + DOCK.size + DOCK_GAP;
  const size = Math.min(sideW, (b.base - yS) / per - 16, 170);
  const gy = yS + (b.base - yS - per * (size + 16)) / 2;
  for (let i = 0; i < n; i++) {
    const left = i < per;
    const j = left ? i : i - per;
    const y = gy + j * (size + 16) + size;
    const x = left ? GUTTER + sideW / 2 : W - GUTTER - sideW / 2;
    out.push({ x, y, size, row: `${left ? 'l' : 'r'}${j}`, rowW: size + 16 });
  }
  return out;
}



export const PLANK_LIP = 8;
export function plankSpan(rowSlots) {
  const left = Math.min(...rowSlots.map((s) => s.x - s.size / 2)) - PLANK_LIP;
  const right = Math.max(...rowSlots.map((s) => s.x + s.size / 2)) + PLANK_LIP;
  return { x: left, w: right - left };
}
