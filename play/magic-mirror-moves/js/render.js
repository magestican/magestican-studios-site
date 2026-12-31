





import { bodyUnit, hipCentre, shoulderCentre, torsoLength } from './pose/framing.js';
import { seen } from './pose/pose.js';


export const COSTUMES = {
  wizard: { pieces: ['wizard_robe', 'wizard_hat', 'wizard_wand'] },
  princess: { pieces: ['gown', 'crown', 'star_wand'] },
  ghost: { pieces: ['ghost_sheet', 'ghost_hood'] },
  fairy: { pieces: ['fairy_wings', 'flower_crown', 'star_wand'] },
  dragon: { pieces: ['dragon_tail', 'dragon_wings', 'dragon_horns'] },
  
  ice_queen: { pieces: ['frost_cape', 'ice_crown', 'ice_wand'] },
  astronaut: { pieces: ['jetpack', 'space_helmet', 'star_blaster'] },
  
  robot: { pieces: ['robot_chest', 'robot_upper_arm', 'robot_forearm', 'robot_thigh', 'robot_shin', 'robot_head'] },
  
  pirate: { pieces: ['pirate_coat', 'pirate_hat', 'cutlass'] },
  mermaid: { pieces: ['mermaid_tail', 'shell_tiara', 'trident'] },
  superhero: { pieces: ['hero_cape', 'hero_emblem', 'hero_mask'] },
};

const LAYER = { back: 0, body: 1, limb: 2, head: 3, hand: 4 };

const BONE_ON = { upper_arm: ['shoulder', 'elbow'], forearm: ['elbow', 'wrist'], thigh: ['hip', 'knee'], shin: ['knee', 'ankle'] };
const SVG_PER_GRID = 2; 
const HEAD_TOP = 0.85; 

const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);






export function landmarks(pose) {
  
  const L = {};
  const torso = torsoLength(pose);
  const sc = shoulderCentre(pose);
  const hc = hipCentre(pose);
  const measures = { head_w: 0, shoulder_w: 0, hip_w: 0, torso: torso ?? 0 };

  
  let torsoAngle = 0;
  if (torso && sc && hc) {
    const d = { x: (hc.x - sc.x) / torso, y: (hc.y - sc.y) / torso };
    torsoAngle = Math.atan2(-d.x, d.y);
    
    measures.shoulder_w = Math.max(dist(pose.left_shoulder, pose.right_shoulder), 0.5 * torso);
    measures.hip_w = Math.max(dist(pose.left_hip, pose.right_hip), 0.35 * torso);
    const along = (k) => ({ x: sc.x + d.x * k * torso, y: sc.y + d.y * k * torso, angle: torsoAngle });
    L.neck = { ...sc, angle: torsoAngle };
    L.chest = along(0.3);
    L.waist = along(0.75);
    L.hip = { ...hc, angle: torsoAngle };
  } else if (sc) {
    
    
    const T = bodyUnit(pose) ?? 0;
    const [a, b] = [pose.left_shoulder, pose.right_shoulder].sort((p, q) => p.x - q.x);
    const w = dist(a, b);
    if (T && w) {
      const d = { x: -(b.y - a.y) / w, y: (b.x - a.x) / w };
      torsoAngle = Math.atan2(-d.x, d.y);
      measures.torso = T;
      measures.shoulder_w = Math.max(w, 0.5 * T);
      measures.hip_w = 0.8 * measures.shoulder_w;
      const along = (k) => ({ x: sc.x + d.x * k * T, y: sc.y + d.y * k * T, angle: torsoAngle });
      L.neck = { ...sc, angle: torsoAngle };
      L.chest = along(0.3);
      L.waist = along(0.75);
      L.hip = along(1);
    }
  }

  
  const pair =
    seen(pose.left_ear) && seen(pose.right_ear)
      ? ['left_ear', 'right_ear', 1]
      : seen(pose.left_eye) && seen(pose.right_eye)
        ? ['left_eye', 'right_eye', 2.6]
        : null;
  if (pair) {
    const [a, b] = [pose[pair[0]], pose[pair[1]]].sort((p, q) => p.x - q.x);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    measures.head_w = dist(a, b) * pair[2];
    const c = mid(a, b);
    const up = { x: Math.sin(angle), y: -Math.cos(angle) };
    L.head_top = { x: c.x + up.x * HEAD_TOP * measures.head_w, y: c.y + up.y * HEAD_TOP * measures.head_w, angle };
    if (seen(pose.nose)) L.face = { x: pose.nose.x, y: pose.nose.y, angle };
  }

  
  for (const side of ['left', 'right']) {
    const w = pose[`${side}_wrist`];
    const e = pose[`${side}_elbow`];
    if (!seen(w) || !seen(e)) continue;
    const tip = seen(pose[`${side}_index`]) ? pose[`${side}_index`] : w;
    L[`hand_${side}`] = { x: w.x, y: w.y, angle: Math.atan2(tip.x - e.x, -(tip.y - e.y)) };
  }
  
  for (const [on, [a, b]] of Object.entries(BONE_ON))
    for (const side of ['left', 'right']) {
      const p = pose[`${side}_${a}`];
      const q = pose[`${side}_${b}`];
      if (!seen(p) || !seen(q)) continue;
      const len = dist(p, q);
      if (len < 1) continue;
      L[`${on}_${side}`] = { x: p.x, y: p.y, angle: Math.atan2(-(q.x - p.x), q.y - p.y), len };
    }
  return { ...L, measures };
}









export function placePiece(icon, pose, opts = {}) {
  const L = opts.L ?? landmarks(pose);
  const key = icon.on === 'hand' ? `hand_${opts.hand ?? 'right'}` : icon.on in BONE_ON ? `${icon.on}_${opts.side ?? 'left'}` : icon.on;
  const at = L[key];
  const measure = icon.measure === 'limb' ? at?.len : L.measures[icon.measure];
  if (!at || !measure) return null;
  const width = measure * icon.scale;
  const s = width / (icon.span * SVG_PER_GRID);
  return {
    id: icon.id,
    x: at.x,
    y: at.y,
    angle: at.angle,
    s,
    width,
    ax: icon.anchor[0] * SVG_PER_GRID,
    ay: icon.anchor[1] * SVG_PER_GRID,
    size: icon.width ?? 128,
  };
}





export function placeCostume(costume, pose, set, hand = 'right') {
  const L = landmarks(pose);
  const byId = new Map(set.icons.map((i) => [i.id, i]));
  return COSTUMES[costume].pieces
    .map((id) => byId.get(id))
    .sort((a, b) => LAYER[a.group] - LAYER[b.group])
    .flatMap((icon) =>
      icon.on in BONE_ON
        ? ['left', 'right'].map((side) => placePiece(icon, pose, { hand, side, L }))
        : [placePiece(icon, pose, { hand, L })],
    )
    .filter(Boolean);
}







export function torsoOccluder(pose) {
  const T = torsoLength(pose);
  if (!T) return [];
  const sc = shoulderCentre(pose);
  const hc = hipCentre(pose);
  const up = { x: (sc.x - hc.x) / T, y: (sc.y - hc.y) / T };
  
  const across = (a, b, min) => {
    const half = Math.max(dist(a, b), min) * 0.5 * 1.15;
    return [-up.y * half, up.x * half];
  };
  const [sx, sy] = across(pose.left_shoulder, pose.right_shoulder, 0.5 * T);
  const [hx, hy] = across(pose.left_hip, pose.right_hip, 0.4 * T);
  const top = { x: sc.x + up.x * 0.1 * T, y: sc.y + up.y * 0.1 * T };
  return [
    { x: top.x + sx, y: top.y + sy },
    { x: top.x - sx, y: top.y - sy },
    { x: hc.x - hx, y: hc.y - hy },
    { x: hc.x + hx, y: hc.y + hy },
  ];
}




function drawPieces(ctx, placed, images) {
  for (const p of placed) {
    const img = images.get(p.id);
    if (!img) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.drawImage(img, -p.ax * p.s, -p.ay * p.s, p.size * p.s, p.size * p.s);
    ctx.restore();
  }
}

const LIMBS = [
  ['left_shoulder', 'left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow', 'right_wrist'],
  ['left_hip', 'left_knee', 'left_ankle'],
  ['right_hip', 'right_knee', 'right_ankle'],
];










export function drawCostume(ctx, scratch, placed, images, back, pose) {
  const behind = placed.filter((p) => back.has(p.id));
  const front = placed.filter((p) => !back.has(p.id));
  const T = torsoLength(pose);
  if (behind.length && T) {
    const c = scratch.canvas;
    scratch.setTransform(1, 0, 0, 1, 0, 0);
    scratch.clearRect(0, 0, c.width, c.height);
    scratch.setTransform(ctx.getTransform());
    drawPieces(scratch, behind, images);
    scratch.globalCompositeOperation = 'destination-out';
    const body = torsoOccluder(pose);
    scratch.beginPath();
    for (const [i, q] of body.entries()) (i ? scratch.lineTo : scratch.moveTo).call(scratch, q.x, q.y);
    scratch.closePath();
    scratch.fill();
    scratch.lineCap = 'round';
    scratch.lineJoin = 'round';
    scratch.lineWidth = 0.28 * T;
    scratch.beginPath();
    for (const limb of LIMBS) {
      const pts = limb.map((n) => pose[n]).filter((j) => seen(j));
      if (pts.length < 2) continue;
      scratch.moveTo(pts[0].x, pts[0].y);
      for (const q of pts.slice(1)) scratch.lineTo(q.x, q.y);
    }
    scratch.stroke();
    scratch.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(c, 0, 0);
    ctx.restore();
  } else drawPieces(ctx, behind, images);
  drawPieces(ctx, front, images);
}






export const PLAYER_CLOTHES = { shirt: '#ffc83d', trousers: '#3e7be0', shoes: '#f0483e', skin: '#ffd9b8' };
const INK = '#2a1f3d'; 








export function playerParts(pose) {
  const T = torsoLength(pose);
  const U = T ?? bodyUnit(pose); 
  if (!U) return [];
  const { shirt, trousers, shoes, skin } = PLAYER_CLOTHES;
  
  const parts = [];
  const line = (part, colour, width, ...names) => {
    const pts = names.map((n) => pose[n]);
    if (pts.every((q) => seen(q))) parts.push({ part, colour, pts, width: width * U });
  };
  for (const side of ['left', 'right']) {
    line('shoe', shoes, 0.24, `${side}_ankle`, `${side}_foot_index`);
    line('leg', trousers, 0.22, `${side}_hip`, `${side}_knee`, `${side}_ankle`);
    line('arm', skin, 0.17, `${side}_elbow`, `${side}_wrist`);
  }
  const sc = shoulderCentre(pose);
  if (sc && seen(pose.nose)) parts.push({ part: 'neck', colour: skin, pts: [sc, pose.nose], width: 0.2 * U });
  for (const side of ['left', 'right']) line('sleeve', shirt, 0.23, `${side}_shoulder`, `${side}_elbow`);
  if (T) parts.push({ part: 'shirt', colour: shirt, pts: torsoOccluder(pose), width: 0.1 * T, fill: true });
  else line('shirt', shirt, 0.28, 'left_shoulder', 'right_shoulder');
  return parts;
}





export function drawPlayer(ctx, pose) {
  const parts = playerParts(pose);
  if (!parts.length) return;
  const edge = 0.05 * (torsoLength(pose) ?? bodyUnit(pose) ?? 0);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const paint = (p, colour, more) => {
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = p.width + more;
    ctx.beginPath();
    for (const [i, q] of p.pts.entries()) (i ? ctx.lineTo : ctx.moveTo).call(ctx, q.x, q.y);
    if (p.fill) {
      ctx.closePath();
      ctx.fill();
    }
    ctx.stroke();
  };
  for (const p of parts) {
    paint(p, INK, edge);
    paint(p, p.colour, 0);
  }
  const head = headCircle(pose);
  if (head) {
    ctx.fillStyle = PLAYER_CLOTHES.skin;
    ctx.strokeStyle = INK;
    ctx.lineWidth = edge / 2;
    ctx.beginPath();
    ctx.arc(head.x, head.y, head.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}


function headCircle(pose) {
  const L = landmarks(pose);
  if (!L.head_top || !seen(pose.nose)) return null;
  const up = { x: Math.sin(L.head_top.angle), y: -Math.cos(L.head_top.angle) };
  const chin = { x: pose.nose.x - up.x * 0.3 * L.measures.head_w, y: pose.nose.y - up.y * 0.3 * L.measures.head_w };
  return { ...mid(L.head_top, chin), r: dist(L.head_top, chin) / 2 };
}

const BONES = [
  ['left_shoulder', 'left_elbow'],
  ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'],
  ['right_elbow', 'right_wrist'],
  ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'],
  ['right_hip', 'right_knee'],
  ['right_knee', 'right_ankle'],
  ['left_shoulder', 'right_shoulder'],
  ['left_hip', 'right_hip'],
];






export function drawFigure(ctx, pose, style) {
  ctx.save();
  ctx.strokeStyle = style.colour ?? '#ffd9b8';
  ctx.fillStyle = style.colour ?? '#ffd9b8';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = style.width;
  const sc = shoulderCentre(pose);
  const hc = hipCentre(pose);
  ctx.beginPath();
  if (sc && hc) {
    ctx.moveTo(sc.x, sc.y);
    ctx.lineTo(hc.x, hc.y);
  }
  for (const [a, b] of BONES) {
    if (!seen(pose[a]) || !seen(pose[b])) continue;
    ctx.moveTo(pose[a].x, pose[a].y);
    ctx.lineTo(pose[b].x, pose[b].y);
  }
  if (sc && seen(pose.nose)) {
    ctx.moveTo(sc.x, sc.y);
    ctx.lineTo(pose.nose.x, pose.nose.y);
  }
  ctx.stroke();
  const head =
    style.head ??
    (seen(pose.nose) ? { x: pose.nose.x, y: pose.nose.y - (style.headR ?? style.width) * 0.2, r: style.headR ?? style.width * 1.4 } : null);
  if (head) {
    ctx.beginPath();
    ctx.arc(head.x, head.y, head.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
