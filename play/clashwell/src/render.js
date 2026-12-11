





import { containBox, gemPicture, megaPicture, palArt, twistArt, stagePicture, coverCrop } from './art.js';
import { drawFx, shakeOffset, wellOffset } from './fx.js';
import {
  GEM, INK, LEMON, CLOUD, TANGERINE, STONE_EDGE, STONE_FILL, FRAME, CANDY, ROUNDED, wellTheme,
} from './palette.js';
import { frameThickness } from './layout.js';
import { HEIGHT, WIDTH, STONE, fits, baseColour, isStar } from '../../../web-engine/clashwell/well.js';
import { cellsOf } from '../../../web-engine/clashwell/pieces.js';
import { LIGHT_WINDUP_TICKS, HEAVY_WINDUP_TICKS, PHASE } from '../../../web-engine/clashwell/match.js';
import { JAR_FULL, TWIST_SIGN_TICKS, TWIST_ON_TICKS, arenaOf } from '../../../web-engine/clashwell/mega.js';


const BAR_LIGHT = '#f2f4fa';
const BAR_DARK = '#0b0f1c';
const FONT = ROUNDED;
const GEM_ART = { 1: 'red', 2: 'blue', 3: 'green', 4: 'gold' };

function drawMark(ctx, mark, x, y, size) {
  const m = size / 2;
  const r = size * 0.2;
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.strokeStyle = 'rgba(255,255,255,0.78)';
  ctx.lineWidth = Math.max(1.5, size * 0.11);
  ctx.beginPath();
  if (mark === 'circle') {
    ctx.arc(x + m, y + m, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (mark === 'diamond') {
    ctx.moveTo(x + m, y + m - r * 1.3);
    ctx.lineTo(x + m + r * 1.3, y + m);
    ctx.lineTo(x + m, y + m + r * 1.3);
    ctx.lineTo(x + m - r * 1.3, y + m);
    ctx.closePath();
    ctx.fill();
  } else if (mark === 'bar') {
    ctx.moveTo(x + m - r * 1.3, y + m);
    ctx.lineTo(x + m + r * 1.3, y + m);
    ctx.stroke();
  } else {
    ctx.moveTo(x + m - r, y + m - r);
    ctx.lineTo(x + m + r, y + m + r);
    ctx.moveTo(x + m + r, y + m - r);
    ctx.lineTo(x + m - r, y + m + r);
    ctx.stroke();
  }
}

function roundedCell(ctx, x, y, size, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, radius);
}






function drawPicture(ctx, image, cx, cy, size, alpha = 1) {
  if (!image) return false;
  const { dx, dy, dw, dh } = containBox(image.naturalWidth, image.naturalHeight, cx - size / 2, cy - size / 2, size);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, dx, dy, dw, dh);
  ctx.restore();
  return true;
}







export function drawStarMark(ctx, x, y, size, alpha = 1) {
  const r = size * 0.24;
  drawStarSticker(ctx, x + size - r - size * 0.02, y + r + size * 0.02, r, true, alpha);
}






function drawStarSticker(ctx, cx, cy, r, full, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = CLOUD;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1, r * 0.3);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (!full) return;
  if (!drawPicture(ctx, megaPicture('star'), cx, cy, r * 1.75, alpha)) drawStar(ctx, cx, cy, r * 0.8, LEMON, alpha);
}

function starPath(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.45 : r;
    ctx.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k);
  }
  ctx.closePath();
}

function drawStar(ctx, cx, cy, r, fill = LEMON, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  starPath(ctx, cx, cy, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.22);
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}


function drawPalFace(ctx, x, y, size, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const e = size * 0.09;
  for (const ex of [0.33, 0.67]) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x + size * ex, y + size * 0.42, e, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CLOUD;
    ctx.beginPath();
    ctx.arc(x + size * ex - e * 0.35, y + size * 0.42 - e * 0.35, e * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size * 0.55, size * 0.14, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,120,150,0.55)';
  for (const cx of [0.2, 0.8]) {
    ctx.beginPath();
    ctx.ellipse(x + size * cx, y + size * 0.6, size * 0.07, size * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}





export function drawPal(ctx, colour, x, y, size, alpha = 1) {
  return drawPicture(ctx, megaPicture(palArt(baseColour(colour))), x + size / 2, y + size / 2, size, alpha);
}


function drawPiece(ctx, piece, cells, box, dy, alpha) {
  if (piece.pal) {
    const xs = cells.map((c) => c[0]);
    const top = Math.max(...cells.map((c) => c[1] - dy));
    
    if (top >= HEIGHT) return;
    const x = cellX(box, Math.min(...xs));
    const y = cellY(box, top);
    if (drawPal(ctx, cells[0][2], x, y, box.cell * 2, alpha)) return;
    for (const [cx, cy, c] of cells) {
      if (cy - dy < HEIGHT) drawGem(ctx, c, cellX(box, cx), cellY(box, cy - dy), box.cell, alpha);
    }
    drawPalFace(ctx, x, y, box.cell * 2, alpha < 1 ? 0.3 : 1);
    return;
  }
  for (const [x, y, c] of cells) {
    if (y - dy < HEIGHT) drawGem(ctx, c, cellX(box, x), cellY(box, y - dy), box.cell, alpha);
  }
}

export function drawGem(ctx, colour, x, y, size, alpha = 1) {
  if (isStar(colour)) {
    drawGem(ctx, baseColour(colour), x, y, size, alpha);
    drawStarMark(ctx, x, y, size, alpha);
    return;
  }
  const inset = Math.max(0.5, size * 0.05);
  const s = size - inset * 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  const picture = gemPicture(colour === STONE ? 'stone' : GEM_ART[colour] ?? GEM_ART[1]);
  if (picture) {
    const { dx, dy, dw, dh } = containBox(picture.naturalWidth, picture.naturalHeight, x + inset, y + inset, s);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(picture, dx, dy, dw, dh);
  } else if (colour === STONE) {
    ctx.fillStyle = STONE_FILL;
    roundedCell(ctx, x + inset, y + inset, s, s * 0.12);
    ctx.fill();
    ctx.strokeStyle = STONE_EDGE;
    ctx.lineWidth = Math.max(1, size * 0.06);
    ctx.stroke();
    if (size >= 12) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x + size * 0.17, y + size * 0.14, size * 0.66, size * 0.1);
    }
  } else {
    const gem = GEM[colour] ?? GEM[1];
    ctx.fillStyle = gem.fill;
    roundedCell(ctx, x + inset, y + inset, s, s * 0.22);
    ctx.fill();
    ctx.strokeStyle = gem.edge;
    ctx.lineWidth = Math.max(1, size * 0.07);
    ctx.stroke();
    if (size >= 12) {
      
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.roundRect(x + size * 0.17, y + size * 0.13, size * 0.66, size * 0.14, size * 0.07);
      ctx.fill();
    }
    if (size >= 8) drawMark(ctx, gem.mark, x, y, size);
  }
  ctx.restore();
}





function drawFrame(ctx, box, cell, theme = wellTheme()) {
  const t = frameThickness(cell);
  const r = Math.max(4, t * 1.6);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = t + 2;
  ctx.strokeStyle = FRAME;
  ctx.beginPath();
  ctx.roundRect(box.x - t / 2 - 1, box.y - t / 2 - 1, box.w + t + 2, box.h + t + 2, r);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.5, t - 2);
  ctx.strokeStyle = theme.light;
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = theme.shade;
  ctx.beginPath();
  ctx.roundRect(box.x - 0.5, box.y - 0.5, box.w + 1, box.h + 1, Math.max(2, r - t));
  ctx.stroke();
  ctx.restore();
}

const cellX = (box, x) => box.x + x * box.cell;
const cellY = (box, y) => box.y + (HEIGHT - 1 - y) * box.cell;

function drawWell(ctx, box, player, live, shattered, theme = wellTheme()) {
  ctx.fillStyle = theme.well;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.strokeStyle = theme.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < WIDTH; x += 1) {
    ctx.moveTo(cellX(box, x) + 0.5, box.y);
    ctx.lineTo(cellX(box, x) + 0.5, box.y + box.h);
  }
  for (let y = 1; y < HEIGHT; y += 1) {
    ctx.moveTo(box.x, box.y + y * box.cell + 0.5);
    ctx.lineTo(box.x + box.w, box.y + y * box.cell + 0.5);
  }
  ctx.stroke();
  for (let y = 0; y < HEIGHT; y += 1) {
    for (let x = 0; x < WIDTH; x += 1) {
      const c = player.well[y][x];
      
      if (c && !shattered) drawGem(ctx, c, cellX(box, x), cellY(box, y), box.cell);
    }
  }
  if (live && player.piece) {
    let drop = 0;
    const cells = cellsOf(player.piece);
    while (fits(player.well, cells.map(([x, y]) => [x, y - drop - 1]))) drop += 1;
    drawPiece(ctx, player.piece, cells, box, drop, 0.22);
    drawPiece(ctx, player.piece, cells, box, 0, 1);
  }
  drawFrame(ctx, box, box.cell, theme);
  drawJar(ctx, box, player.jar ?? 0);
  if (player.pending > 0) {
    
    const h = Math.min(HEIGHT, player.pending) * box.cell;
    ctx.fillStyle = CANDY;
    ctx.fillRect(box.x + 2, box.y + box.h - h, Math.max(3, box.cell * 0.18), h);
  }
}

function drawNext(ctx, box, player, theme = wellTheme()) {
  ctx.fillStyle = theme.well;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  drawFrame(ctx, box, box.cell, theme);
  const pieces = player.nextPieces.slice(0, 2);
  const rowH = (box.h - 16) / 2;
  pieces.forEach((piece, i) => {
    const cells = cellsOf({ ...piece, x: 0, y: 0, rot: 0 });
    const xs = cells.map((c) => c[0]);
    const ys = cells.map((c) => c[1]);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const cell = Math.min(box.cell, Math.floor((rowH - 4) / (maxY - minY + 1)));
    const left = box.x + (box.w - (maxX - minX + 1) * cell) / 2;
    const top = box.y + 8 + i * rowH + (rowH - (maxY - minY + 1) * cell) / 2;
    if (piece.pal && drawPal(ctx, cells[0][2], left, top, cell * 2)) return;
    for (const [x, y, c] of cells) drawGem(ctx, c, left + (x - minX) * cell, top + (maxY - y) * cell, cell);
    if (piece.pal) drawPalFace(ctx, left, top, cell * 2);
  });
}





export function drawJar(ctx, box, jar) {
  const r = Math.max(4, Math.min(9, box.cell * 0.32));
  const gap = r * 2.4;
  
  
  const jarSize = r * 3;
  const rowW = jarSize + r * 0.6 + gap * (JAR_FULL - 1);
  const jarX = box.x + box.w / 2 - rowW / 2 + jarSize / 2;
  const x0 = jarX + jarSize / 2 + r * 0.6;
  const y = box.y + box.h + frameThickness(box.cell) + r + 3;
  if (jar >= JAR_FULL) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,207,58,0.28)';
    ctx.beginPath();
    ctx.roundRect(jarX - jarSize / 2 - r * 0.4, y - r * 1.6, rowW + r * 0.8 + r, r * 3.2, r * 1.6);
    ctx.fill();
    ctx.restore();
  }
  if (!drawPicture(ctx, megaPicture('jar'), jarX, y, jarSize)) drawStar(ctx, jarX, y, r * 1.2, CLOUD);
  
  for (let i = 0; i < JAR_FULL; i += 1) {
    const filled = i < jar;
    drawStarSticker(ctx, x0 + i * gap, y, r * 1.05, filled, filled ? 1 : 0.45);
  }
}


function drawTwistIcon(ctx, kind, cx, cy, r, tick) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  if (kind === 'breeze') {
    for (const [dy, w] of [[-0.35, 0.9], [0, 1.2], [0.35, 0.8]]) {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.6, cy + dy * r);
      ctx.quadraticCurveTo(cx, cy + dy * r - r * 0.25, cx + r * 0.6 * w - r * 0.1, cy + dy * r);
      ctx.stroke();
    }
  } else if (kind === 'tide') {
    for (const dx of [-0.45, 0, 0.45]) {
      ctx.fillStyle = CANDY;
      ctx.beginPath();
      ctx.arc(cx + dx * r, cy + r * 0.1, r * 0.24, Math.PI, 0);
      ctx.lineTo(cx + dx * r + r * 0.24, cy + r * 0.3);
      ctx.lineTo(cx + dx * r - r * 0.24, cy + r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'firefly') {
    for (const [dx, dy] of [[-0.4, -0.2], [0.35, -0.35], [0.05, 0.35]]) {
      const glow = 0.6 + 0.4 * Math.sin(tick / 8 + dx * 9);
      ctx.fillStyle = `rgba(255,236,120,${glow})`;
      ctx.beginPath();
      ctx.arc(cx + dx * r, cy + dy * r, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'shake') {
    for (let i = 0; i < 3; i += 1) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(a) * r * 0.6, cy - Math.sin(a) * r * 0.6);
      ctx.lineTo(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6);
      ctx.stroke();
    }
  } else {
    const spin = tick / 20;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.6, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const a = spin + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6);
      ctx.stroke();
    }
  }
  ctx.restore();
}





export function drawTwist(ctx, box, twist, tick) {
  if (!twist) return;
  const sign = !twist.on;
  const r = sign ? Math.min(box.w * 0.22, 46) : Math.min(box.w * 0.1, 20);
  const cx = sign ? box.x + box.w / 2 : box.x + box.w - r - 8;
  const cy = sign ? box.y + box.h * 0.34 + Math.sin(tick / 6) * 4 : box.y + r + 26;
  ctx.save();
  
  const name = twistArt(twist.kind);
  if (!drawPicture(ctx, name && megaPicture(name), cx, cy, r * 2)) {
    ctx.fillStyle = sign ? LEMON : CLOUD;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawTwistIcon(ctx, twist.kind, cx, cy, r, tick);
  }
  const share = twist.left / (sign ? TWIST_SIGN_TICKS : TWIST_ON_TICKS);
  ctx.strokeStyle = sign ? TANGERINE : LEMON;
  ctx.lineWidth = Math.max(3, r * 0.14);
  ctx.beginPath();
  ctx.arc(cx, cy, r + ctx.lineWidth, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
  ctx.stroke();
  ctx.restore();
}


export function drawStage(ctx, box, match, labels) {
  const theme = wellTheme(match.arena);
  ctx.fillStyle = theme.well;
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.fill();
  const scene = stagePicture(match.arena);
  if (scene) {
    
    
    const { sx, sy, sw, sh } = coverCrop(scene.naturalWidth, scene.naturalHeight, box.w, box.h, box.w > box.h ? 1 : 0.5);
    ctx.save();
    ctx.clip();
    ctx.drawImage(scene, sx, sy, sw, sh, box.x, box.y, box.w, box.h);
    ctx.restore();
  }
  drawFrame(ctx, box, 16, theme);
  
  drawArenaName(ctx, box, match, labels);
  const barH = 26;
  const pad = 10;
  let y = box.y + pad;
  for (const attack of match.attacks) {
    if (y + barH > box.y + box.h - pad) break;
    const total = attack.kind === 'heavy' ? HEAVY_WINDUP_TICKS : LIGHT_WINDUP_TICKS;
    const done = 1 - attack.left / total;
    const w = box.w - pad * 2;
    ctx.fillStyle = INK;
    ctx.fillRect(box.x + pad, y, w, barH);
    
    const closing = attack.left < 24 && Math.floor(attack.left / 4) % 2 === 0;
    const base = attack.kind === 'heavy' ? TANGERINE : LEMON;
    ctx.fillStyle = closing ? CLOUD : base;
    const fill = w * done;
    const fillX = attack.from === 0 ? box.x + pad : box.x + pad + w - fill;
    ctx.fillRect(fillX, y, fill, barH);
    ctx.fillStyle = CLOUD;
    ctx.fillRect(attack.from === 0 ? fillX + fill - 2 : fillX, y, 2, barH);
    ctx.font = `800 ${Math.min(14, box.w / 8)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = `${attack.kind === 'heavy' ? labels.heavy : labels.light} ${attack.stones}`;
    drawBarLabel(ctx, text, { x: box.x + pad, y, w, h: barH }, fillX, fill);
    y += barH + 8;
  }
}






export function drawBarLabel(ctx, text, bar, fillX, fillW) {
  const passes = [
    { x: bar.x, w: fillX - bar.x, ink: BAR_LIGHT },
    { x: fillX, w: fillW, ink: BAR_DARK },
    { x: fillX + fillW, w: bar.x + bar.w - fillX - fillW, ink: BAR_LIGHT },
  ];
  for (const { x, w, ink } of passes) {
    if (w <= 0) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, bar.y, w, bar.h);
    ctx.clip();
    ctx.fillStyle = ink;
    ctx.fillText(text, bar.x + bar.w / 2, bar.y + bar.h / 2);
    ctx.restore();
  }
}


function drawPlate(ctx, x, y, text, wins, maxW) {
  const h = 28;
  const seal = 6;
  ctx.font = `800 14px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const textW = ctx.measureText(text).width;
  const seals = wins === null ? 0 : 2;
  const w = Math.min(maxW, textW + 24 + (seals ? 6 + seals * (seal * 2 + 3) : 0));
  ctx.fillStyle = CLOUD;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, w - 2, h - 2, h / 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillText(text, x + 12, y + h / 2 + 1, Math.max(10, w - 24 - (seals ? 6 + seals * (seal * 2 + 3) : 0)));
  for (let i = 0; i < seals; i += 1) {
    const cx = x + w - 11 - seal - (seals - 1 - i) * (seal * 2 + 3);
    ctx.beginPath();
    ctx.arc(cx, y + h / 2, seal - 0.5, 0, Math.PI * 2);
    if (i < wins) {
      ctx.fillStyle = CANDY;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}

function drawHud(ctx, layout, match, labels) {
  const y = 8;
  for (const seat of [0, 1]) {
    const box = layout.wells[seat];
    
    const big = !layout.wide && box.cell >= layout.wells[1 - seat].cell;
    drawPlate(ctx, box.x, y, labels.seats[seat], Math.min(2, match.wins[seat]), big ? Math.round(box.w * 0.4) : box.w);
  }
  if (!layout.wide) return;
  const text = labels.round.replace('{n}', match.round + 1);
  ctx.font = `800 14px ${FONT}`;
  const w = ctx.measureText(text).width + 20;
  drawPlate(ctx, layout.stage.x + (layout.stage.w - w) / 2, y, text, null, layout.stage.w);
}

function drawBreather(ctx, layout, match, labels) {
  for (const box of layout.wells) {
    ctx.fillStyle = 'rgba(13,38,112,0.62)';
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  const box = layout.wells[0].cell >= layout.wells[1].cell ? layout.wells[0] : layout.wells[1];
  ctx.fillStyle = CLOUD;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.min(34, box.w / 6)}px ${FONT}`;
  ctx.fillText(labels.round.replace('{n}', match.round + 1), box.x + box.w / 2, box.y + box.h * 0.62, box.w - 16);
}





export function drawArenaSign(ctx, box, match) {
  const name = twistArt(arenaOf(match.arena).twist);
  const size = Math.min(box.w, box.h) * 0.9;
  const bob = Math.sin((match.tick ?? 0) / 40) * Math.min(4, box.h * 0.03);
  return drawPicture(ctx, name && megaPicture(name), box.x + box.w / 2, box.y + box.h / 2 + bob, size);
}


function drawArenaName(ctx, box, match, labels) {
  const text = labels.arenas?.[match.arena];
  if (!text || box.w < 200 || box.h < 80) return;
  drawPlate(ctx, box.x + 10, box.y + box.h - 38, text, null, box.w - 20);
}


export function drawMatch(ctx, size, layout, match, fx, labels) {
  ctx.clearRect(0, 0, size.width, size.height);
  const shake = shakeOffset(fx, layout);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  
  const theme = wellTheme(match.arena);
  drawHud(ctx, layout, match, labels);
  if (layout.stage) drawStage(ctx, layout.stage, match, labels);
  if (layout.sign) drawArenaSign(ctx, layout.sign, match);
  for (const seat of [0, 1]) {
    const nudge = wellOffset(fx, layout, seat);
    ctx.save();
    ctx.translate(nudge.x, nudge.y);
    drawWell(ctx, layout.wells[seat], match.players[seat], match.phase === PHASE.PLAY, fx.ko === seat, theme);
    ctx.restore();
    if (layout.nexts[seat]) drawNext(ctx, layout.nexts[seat], match.players[seat], theme);
    if (match.phase === PHASE.PLAY) drawTwist(ctx, layout.wells[seat], match.twist, match.tick);
  }
  if (match.phase === PHASE.BREATHER) drawBreather(ctx, layout, match, labels);
  drawFx(ctx, size, layout, fx);
  ctx.restore();
}
