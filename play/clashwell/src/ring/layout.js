







import { WIDTH, HEIGHT } from '../../../../web-engine/clashwell/duel/well.js';

export const GUTTER = 16;

export const GAP = 0.45;

export const PAD = 5;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const box = (x, y, w, h) => ({ x, y, w, h });
const wellAt = (x, y, cell) => ({ ...box(x, y, cell * WIDTH, cell * HEIGHT), cell });

function tall(width, height, mine, watch) {
  const least = clamp(Math.round(height * 0.37), 150, 220);
  const under = 14 + PAD + 10; 
  
  const column = watch ? 0 : 112;
  const widest = watch ? (width - GUTTER * 3 - PAD * 4) / (WIDTH * 2) : (width - GUTTER * 2 - PAD * 2 - 12 - column) / WIDTH;
  let cell = Math.floor(Math.min(30, widest, (height - least - under) / HEIGHT));
  let stageH = Math.min(300, height - under - cell * HEIGHT);
  cell = Math.floor(Math.min(38, widest, (height - stageH - under) / HEIGHT));
  stageH = Math.min(360, height - under - cell * HEIGHT);
  const y = stageH + 14 + PAD;
  const wells = [null, null];
  const nexts = [null, null];
  const other = 1 - mine;
  const wellH = cell * HEIGHT;
  let buttons = null;
  wells[mine] = wellAt(GUTTER + PAD, y, cell);
  if (watch) {
    wells[other] = wellAt(width - GUTTER - PAD - cell * WIDTH, y, cell);
  } else {
    const x = wells[mine].x + wells[mine].w + PAD + 12;
    const w = width - GUTTER - x;
    const small = Math.floor(Math.min((w * 0.56 - PAD) / WIDTH, (wellH * 0.42 - PAD) / HEIGHT));
    wells[other] = wellAt(x + w - PAD - small * WIDTH, y, small);
    nexts[mine] = box(x, y - PAD, wells[other].x - PAD - 8 - x, small * HEIGHT + PAD * 2);
    const by = y + small * HEIGHT + PAD + 12;
    const bh = (y + wellH + PAD - by - 12) / 2;
    buttons = [box(x, by, w, bh), box(x, by + bh + 12, w, bh)];
  }
  const H = Math.min(stageH * 0.66, width * 0.42);
  const plateW = Math.min(132, (width - GUTTER * 2 - 60) / 2);
  return {
    kind: 'tall', stage: box(0, 0, width, stageH), wells, nexts, buttons,
    floor: stageH - 22, fighter: H, mid: width / 2, half: width / 2,
    plates: [box(GUTTER - 6, 8, plateW, 28), box(width - GUTTER + 6 - plateW, 8, plateW, 28)],
    trays: [box(GUTTER, 41, plateW - 12, 16), box(width - GUTTER - plateW + 12, 41, plateW - 12, 16)],
    pause: box(width / 2 - 22, 2, 44, 44),
    
    word: { x: width / 2, y: stageH - 7, size: clamp(H * 0.16, 18, 32), most: width - GUTTER * 2 },
  };
}

function wide(width, height, mine, touch, watch) {
  const pads = touch && !watch;
  const side = pads ? clamp(width * 0.11, 84, 140) + GUTTER : 0;
  const edge = clamp(width * 0.04, GUTTER, 56) + PAD;
  const top = height > 560 ? 74 : 12;
  const bottom = height > 560 ? 30 : 12;
  const cell = Math.floor(Math.min(60, (height - top - bottom) / HEIGHT, (width * 0.6 - side * 2) / (WIDTH * 2)));
  const y = height - bottom - cell * HEIGHT;
  const left = wellAt(edge + side, y, cell);
  const right = wellAt(width - edge - side - cell * WIDTH, y, cell);
  const from = left.x + left.w + PAD + GUTTER;
  const room = right.x - PAD - GUTTER - from;
  const middle = from + room / 2;
  const H = Math.min(360, height * 0.44, room * 0.56);
  const plateW = Math.min(250, room / 2 - 34);
  const plateH = clamp(height * 0.05, 26, 42);
  const nextW = clamp(cell * 1.4, 34, 80);
  const nextY = 16 + plateH + 14;
  const floor = height - Math.max(24, height * 0.1);
  const pair = (l, r) => (mine === 0 ? [l, r] : [r, l]);
  
  const free = room / 2 - nextW - 14;
  const trayW = Math.min(H * 0.62, free);
  const trayX = Math.max(from + nextW + 10, middle - H * GAP - trayW / 2);
  const trayH = Math.min(H * 0.09, (trayW - 6) / 3.9); 
  const trayY = floor - H * 1.42; 
  const by = height - bottom - 130;
  return {
    kind: 'wide', stage: box(0, 0, width, height), wells: pair(left, right),
    nexts: pair(box(from, nextY, nextW, nextW * 2.5), box(from + room - nextW, nextY, nextW, nextW * 2.5)),
    buttons: pads ? [box(edge - PAD, by, side - GUTTER, 124), box(width - edge + PAD - side + GUTTER, by, side - GUTTER, 124)] : null,
    floor, fighter: H, mid: middle, half: room / 2 + GUTTER,
    plates: [box(from, 16, plateW, plateH), box(from + room - plateW, 16, plateW, plateH)],
    trays: [box(trayX, trayY, trayW, trayH), box(middle * 2 - trayX - trayW, trayY, trayW, trayH)],
    pause: box(middle - 22, 16 + plateH / 2 - 22, 44, 44),
    word: { x: middle, y: Math.max(16 + plateH + 40, trayY - H * 0.16), size: clamp(H * 0.17, 18, 56), most: room - nextW * 2 - 24 },
  };
}





export function trayRow({ trays, kind }, side, n) {
  const b = trays[side];
  const step = b.h + 3;
  const most = Math.max(2, Math.floor((b.w - b.h * 1.8) / step));
  const shown = Math.min(n, most);
  const spare = b.w - shown * step - (n > most ? b.h * 1.6 : 0);
  const left = b.x + (kind === 'tall' ? (side ? spare : 0) : spare / 2);
  return { left, step, shown, number: n > most ? left + shown * step + b.h * 0.9 : null };
}








export function ringLayout(width, height, { mine = 0, touch = false } = {}) {
  const seat = mine ?? 0;
  const watch = mine === null;
  const made = width < 700 && height > width ? tall(width, height, seat, watch) : wide(width, height, seat, touch, watch);
  return { width, height, left: seat, ...made };
}
