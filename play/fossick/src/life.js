









export const SHRINK = 3;
export const FRAME_MS = 1000 / 30;

export const BREATH_HZ = 0.4;
export const MOST_MOTES = 40;

const STILL_T = 8;

const TAU = Math.PI * 2;
const SHADE = '58,38,20';
const { sin, cos, min, max, abs } = Math;

const ABROAD_BENCHES = ['china', 'egypt', 'australia', 'antarctica'];

export function placeFor(screen, country) {
  if (screen === 'bench') return ABROAD_BENCHES.includes(country) ? country : 'bench';
  return screen;
}


const hash = (n) => { const s = sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const breath = (t) => sin(t * TAU * BREATH_HZ) * 0.6 + sin(t * TAU * BREATH_HZ * 0.37 + 1) * 0.4;

function glow(g, x, y, r, colour, a, squash = 1) {
  if (a <= 0 || r <= 0) return;
  g.save();
  g.translate(x, y);
  g.scale(1, squash);
  const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
  f.addColorStop(0, `rgba(${colour},${a})`);
  f.addColorStop(0.45, `rgba(${colour},${a * 0.6})`);
  f.addColorStop(1, `rgba(${colour},0)`);
  g.fillStyle = f;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
}

function leaf(g, x, y, angle, len, fat, a) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.fillStyle = `rgba(${SHADE},${a})`;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.45, -fat, len, 0);
  g.quadraticCurveTo(len * 0.45, fat, 0, 0);
  g.fill();
  g.restore();
}


function bird(g, x, y, span, flap, a) {
  g.strokeStyle = `rgba(${SHADE},${a})`;
  g.lineWidth = max(1.6, span * 0.16);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - span, y - flap * span * 0.5);
  g.quadraticCurveTo(x - span * 0.4, y - span * 0.34, x, y);
  g.quadraticCurveTo(x + span * 0.4, y - span * 0.34, x + span, y - flap * span * 0.5);
  g.stroke();
}

function wash(g, W, H, a) { g.fillStyle = `rgba(${SHADE},${a})`; g.fillRect(0, 0, W, H); }


const PLACES = {
  
  title({ t, W, H, M, kick }, g) {
    const cloud = 0.75 + 0.25 * sin(t * 0.21);
    wash(g, W, H, 0.07);
    const x = W * 0.12 + sin(t * 0.05) * M * 0.03, y = H * 0.05, w = M * 0.4, h = M * 0.62, skew = 0.32;
    g.save();
    g.transform(1, 0.1, skew, 1, x, y);
    for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) {
      g.fillStyle = `rgba(255,244,190,${0.85 * cloud})`;
      g.fillRect(c * w * 1.07, r * h * 0.56, w, h * 0.5);
    }
    g.restore();
    const sway = sin(t * 0.9) * 0.05 + sin(t * 2.3) * 0.02 + sin(t * 9) * 0.22 * kick;
    for (let k = 0; k < 16; k++) {
      const u = k / 16, px = W * 1.02 - u * W * 0.66, py = H * 0.03 + u * H * 0.2 + sway * u * M * 0.5;
      leaf(g, px, py, 2.2 + (k % 2 ? 0.9 : -0.7) + sway * (1.4 + u * 3) + sin(t * 1.7 + k) * 0.08, M * (0.11 + 0.05 * hash(k)), M * 0.034, 0.16 * cloud);
    }
    const f = (t % 21) / 3;
    if (f < 1) bird(g, W * (1.15 - f * 1.3), H * (0.62 - f * 0.34), M * 0.1, sin(t * 11), 0.2);
  },

  
  bench({ t, W, H, M, kick }, g) {
    const b = breath(t), cx = W * 0.5, cy = H * 0.36;
    wash(g, W, H, 0.09);
    glow(g, cx, cy, M * (0.92 + 0.02 * b), '255,236,178', 0.78 + 0.05 * b);
    for (let k = 0; k < 26; k++) {
      const v = 0.012 + 0.014 * hash(k + 40), life = (hash(k) + t * v) % 1, side = hash(k + 9) * 2 - 1;
      const out = kick * 0.22 * (side < 0 ? -1 : 1);
      const x = cx + (side + sin(t * 0.3 + k * 2) * 0.1 + out) * M * 0.55, y = cy + (0.62 - life * 1.2) * M * 0.8;
      glow(g, x, y, M * (0.008 + 0.008 * hash(k + 5)), k % 3 ? '255,250,226' : '176,132,66', 0.85 * sin(life * Math.PI));
    }
    const lap = t % 26, gone = min(1, kick * 1.6);
    const still = lap > 15, a = (still ? 15 : lap) * 1.15, r = M * (0.34 + 0.1 * sin(a * 0.7)) * (1 + gone * 2.4);
    const mx = cx + cos(a) * r, my = cy * 0.55 + sin(a * 1.4) * r * 0.42, wing = still ? 0.95 : 0.35 + 0.65 * abs(sin(t * 7));
    const fade = 0.24 * (1 - gone);
    for (const s of [-1, 1]) {
      leaf(g, mx, my, s > 0 ? -0.5 : Math.PI + 0.5, M * 0.075 * wing, M * 0.04, fade);
      leaf(g, mx, my, s > 0 ? 0.6 : Math.PI - 0.6, M * 0.05 * wing, M * 0.028, fade);
    }
  },

  
  china({ t, W, H, M, kick }, g) {
    wash(g, W, H, 0.1);
    const swing = [sin(t * 0.8) * 0.06 + sin(t * 5) * 0.16 * kick, sin(t * 0.67 + 2) * 0.07 + sin(t * 5.6 + 1) * 0.18 * kick];
    glow(g, W * 0.22 + swing[0] * M, H * 0.24, M * 0.62, '255,196,150', 0.62 + 0.03 * breath(t));
    glow(g, W * 0.8 + swing[1] * M, H * 0.34, M * 0.56, '255,206,140', 0.58 + 0.03 * breath(t + 3));
    for (let k = 0; k < 3; k++) {
      const x = W * (0.9 + k * 0.05), lean = sin(t * 0.5 + k) * 0.02 + 0.1 * kick;
      g.strokeStyle = `rgba(${SHADE},.1)`;
      g.lineWidth = M * 0.022;
      g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x, H * 0.5, x - (0.08 + lean) * M, 0); g.stroke();
      for (let j = 0; j < 5; j++) leaf(g, x - (0.08 + lean) * M * (0.35 + j * 0.12), H * (0.42 - j * 0.085), 2.5 + sin(t * 1.1 + j + k * 3) * 0.1 + (j % 2) * 0.5, M * 0.17, M * 0.018, 0.14);
    }
    for (let k = 0; k < 4; k++) glow(g, ((hash(k) + t * 0.012) % 1.4 - 0.2) * W, H * (0.72 + 0.06 * k), M * 0.5, '250,244,232', 0.3, 0.16);
    for (let k = 0; k < 3; k++) glow(g, W * (0.2 + 0.3 * k + 0.1 * sin(t * 0.31 + k * 2)), H * (0.6 + 0.12 * sin(t * 0.23 + k * 4)), M * 0.03, '196,214,74', 0.9 * max(0, sin(t * 0.6 + k * 2.1)));
  },

  
  egypt({ t, W, H, M, kick }, g) {
    wash(g, W, H, 0.09);
    glow(g, W * 1.02, H * 0.16, max(M * 1.25, W * 0.7), '255,214,120', 0.6 + 0.05 * sin(t * 0.23));
    const hang = sin(t * 0.55) * 0.03 + sin(t * 6.2) * 0.06 * kick, slat = M * 0.085;
    const slide = (t * 0.006 * M + sin(t * 0.8) * M * 0.012 + sin(t * 7) * M * 0.03 * kick) % slat;
    g.save();
    g.transform(1, 0.34 + hang, 0, 1, 0, -W * 0.3);
    for (let y = -slat, k = 0; y < H + W * 0.6; y += slat, k++) {
      g.fillStyle = `rgba(255,240,180,${0.2 + 0.1 * sin(t * 0.4 + k * 1.3)})`;
      g.fillRect(0, y + slide, W, slat * (0.34 + 0.1 * hash(k % 7)));
    }
    g.restore();
    const lift = 0.05 * kick;
    for (let k = 0; k < 6; k++) {
      const x = ((hash(k + 11) + t * (0.03 + 0.02 * hash(k))) % 1.5 - 0.25) * W;
      glow(g, x, H * (0.985 - 0.035 * (k % 3) - lift * (1 + k % 2)), M * 0.46, '226,176,104', 0.34 + 0.2 * kick, 0.13);
    }
    for (let k = 0; k < 22; k++) {
      const u = (hash(k + 2) + t * (0.07 + 0.06 * hash(k + 8))) % 1;
      glow(g, (u * 1.1 - 0.05) * W, H * (0.95 - 0.1 * hash(k + 4) - lift * 2 * hash(k + 6)) + sin(t * 2 + k) * M * 0.006, M * 0.007, '168,112,48', 0.8 * sin(u * Math.PI));
    }
    
    const lap = (t % 24) / 24, go = [0, 0.16, 0.3, 0.58, 0.74, 1.15], leg = min(4, Math.floor(lap * 5)), part = min(1, (lap * 5 - leg) * 5);
    const up = go[leg] + (go[leg + 1] - go[leg]) * part, run = part < 1 ? 1 : 0, wag = sin(t * 14) * run;
    const lx = W * 0.045 - M * 0.16 * min(1, kick * 2), ly = H * (1.04 - up), body = M * 0.06;
    g.save();
    g.translate(lx, ly);
    g.strokeStyle = `rgba(${SHADE},.3)`;
    g.lineCap = 'round';
    g.lineWidth = body * 0.12;
    g.beginPath();
    for (const s of [-1, 1]) for (const y of [-0.35, 0.4]) {
      g.moveTo(0, y * body);
      g.lineTo(s * body * 0.62, y * body - body * 0.1 + wag * s * (y < 0 ? 1 : -1) * body * 0.25);
    }
    const tail = run ? wag : sin(t * 0.9) * 0.5;
    g.moveTo(0, body * 0.7);
    g.bezierCurveTo(body * 0.3 * tail, body * 1.3, -body * 0.4 * tail, body * 1.7, body * 0.25 * tail, body * 2.2);
    g.stroke();
    leaf(g, 0, body, -Math.PI / 2, body * 1.9, body * 0.56, 0.3);
    g.rotate(run ? 0 : sin(t * 1.1) * 0.5);
    leaf(g, 0, -body * 0.4, -Math.PI / 2, body * 0.75, body * 0.4, 0.3);
    g.restore();
  },

  
  
  australia({ t, W, H, M, kick }, g) {
    wash(g, W, H, 0.08);
    const px = W * 0.14, py = H * 0.2, reach = max(M * 1.1, W * 0.62), spin = t * 0.32 + 0.5 * sin(t * 0.21);
    glow(g, px, py, reach, '255,206,150', 0.46);
    for (let k = 0; k < 8; k++) {
      const a = spin + (k / 8) * TAU;
      g.fillStyle = 'rgba(112,48,22,.12)';
      g.beginPath();
      g.moveTo(px + cos(a) * reach * 0.06, py + sin(a) * reach * 0.06);
      g.lineTo(px + cos(a - 0.17) * reach, py + sin(a - 0.17) * reach);
      g.lineTo(px + cos(a + 0.17) * reach, py + sin(a + 0.17) * reach);
      g.fill();
    }
    const shake = M * 0.02 * kick;
    for (let k = 0; k < 14; k++) {
      const x = ((hash(k + 31) + t * 0.004) % 1.1 - 0.05) * W + sin(t * 9 + k) * shake, y = (0.06 + 0.86 * hash(k + 47)) * H + cos(t * 8 + k * 2) * shake;
      glow(g, x, y, M * (0.02 + 0.016 * hash(k)), '255,248,220', 0.72 + 0.12 * sin(t * 0.5 + k));
    }
    const dx = ((t * 0.035) % 1.5 - 0.25) * W;
    for (let k = 0; k < 9; k++) {
      const u = k / 8, sway = sin(t * 1.5 + u * 4) * M * 0.035 * u;
      glow(g, dx + sway + M * 0.05 * kick * sin(k), H * (1 - 0.34 * u * (1 + 0.5 * kick)), M * (0.035 + 0.09 * u), '190,88,44', 0.36 - 0.2 * u);
    }
    
    const pass = (t % 31) / 13;
    if (pass < 1) {
      const hop = (pass * 7) % 1, air = sin(hop * Math.PI), x = W * (1.1 - 1.2 * pass), y = H * 0.9 - air * M * 0.09, s = M * 0.1;
      g.save();
      g.translate(x, y);
      g.rotate(-0.25 + 0.3 * air);
      leaf(g, 0, 0, -2.3, s * 1.15, s * 0.5, 0.26);
      leaf(g, -s * 0.72, -s * 0.8, -2.6, s * 0.42, s * 0.2, 0.28);
      leaf(g, -s * 0.8, -s * 0.95, -1.2, s * 0.3, s * 0.09, 0.28);
      leaf(g, s * 0.1, 0, 0.5 - air * 0.6, s * 1.3, s * 0.15, 0.26);
      leaf(g, 0, s * 0.1, 2.4 - air * 1.2, s * 0.75, s * 0.16, 0.26);
      g.restore();
    }
  },

  
  
  antarctica({ t, W, H, M, kick }, g) {
    g.fillStyle = 'rgba(40,72,104,.07)';
    g.fillRect(0, 0, W, H);
    const sx = W * (0.15 + 0.03 * sin(t * 0.07)), sy = H * 0.15, ring = M * 0.3;
    glow(g, sx, sy, M * 0.85, '255,238,196', 0.66);
    g.strokeStyle = `rgba(255,252,236,${0.4 + 0.1 * sin(t * 0.3)})`;
    g.lineWidth = M * 0.018;
    g.beginPath();
    g.arc(sx, sy, ring, 0, TAU);
    g.stroke();
    for (const side of [-1, 1]) glow(g, sx + side * ring, sy, M * 0.07, side < 0 ? '255,214,160' : '214,236,255', 0.5 + 0.12 * sin(t * 0.4 + side), 1.5);
    for (let k = 0; k < 18; k++) {
      const x = ((hash(k + 61) + t * (0.004 + 0.004 * hash(k))) % 1.1 - 0.05) * W, fall = (hash(k + 83) + t * 0.011 + kick * 0.05 * hash(k + 9)) % 1;
      glow(g, x + sin(t * 0.7 + k) * M * 0.02, fall * H, M * (0.008 + 0.01 * hash(k + 5)), '255,255,255', 0.55 + 0.35 * sin(t * 0.9 + k * 2.1));
    }
    for (let k = 0; k < 10; k++) {
      const x = ((k / 10 + t * 0.06 + 0.04 * hash(k + 17)) % 1.3 - 0.15) * W, lift = M * (0.03 + 0.2 * kick * hash(k + 3));
      glow(g, x, H * 0.985 - lift, M * 0.17, '252,254,255', 0.5, 0.3);
    }
    
    const pass = (t % 37) / 22;
    if (pass < 1) {
      const going = pass < 0.45 ? pass : pass < 0.6 ? 0.45 : pass - 0.15;
      const halted = going === 0.45, x = W * (-0.06 + 1.3 * going), s = M * 0.09;
      g.save();
      g.translate(x, H * 0.93);
      g.rotate(halted ? 0.05 * sin(t * 0.8) : 0.16 * sin(t * 5));
      leaf(g, 0, s * 0.8, -TAU / 4, s * 2.1, s * 0.62, 0.3);
      leaf(g, -s * 0.05, -s * 0.75, halted ? -2.4 : -0.35, s * 0.6, s * 0.2, 0.3);
      leaf(g, s * 0.1, -s * 0.2, 1.1 + 0.5 * kick, s * 0.9, s * 0.15, 0.28);
      leaf(g, -s * 0.1, -s * 0.2, 2.05 - 0.5 * kick, s * 0.9, s * 0.15, 0.28);
      g.restore();
    }
  },

  
  cabinet({ t, W, H, M, kick }, g) {
    wash(g, W, H, 0.07);
    const w = M * (0.26 + 0.05 * sin(t * 0.37) + 0.16 * kick), x = W * 0.56;
    const f = g.createLinearGradient(x - w, 0, x + w, 0);
    f.addColorStop(0, 'rgba(255,248,216,0)'); f.addColorStop(0.3, 'rgba(255,248,216,.6)');
    f.addColorStop(0.7, 'rgba(255,248,216,.6)'); f.addColorStop(1, 'rgba(255,248,216,0)');
    g.save(); g.transform(1, 0, -0.25, 1, H * 0.12, 0);
    g.fillStyle = f; g.fillRect(x - w, -2, w * 2, H + 4);
    g.restore();
    for (let k = 0; k < 4; k++) {
      const fx = W - M * (0.02 + k * 0.05);
      g.strokeStyle = `rgba(${SHADE},.09)`;
      g.lineWidth = M * 0.026;
      g.beginPath(); g.moveTo(fx, 0);
      g.bezierCurveTo(fx + sin(t * 0.6 + k) * M * 0.03, H * 0.35, fx + sin(t * 0.6 + k - 1.4) * M * 0.05, H * 0.7, fx + sin(t * 0.6 + k - 2.4) * M * 0.07, H);
      g.stroke();
    }
    const sx = W * 0.965 + sin(t * 1.3) * M * 0.006 + sin(t * 7) * M * 0.03 * kick, sy = H * (0.2 + 0.14 * sin(t * 0.17));
    g.strokeStyle = `rgba(${SHADE},.3)`;
    g.lineWidth = 0.6;
    g.beginPath(); g.moveTo(W * 0.965, 0); g.lineTo(sx, sy);
    const leg = M * 0.02;
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const up = -0.7 + k * 0.45 + sin(t * 2 + k) * 0.08;
      g.moveTo(sx, sy); g.lineTo(sx + s * leg, sy + up * leg - leg * 0.4); g.lineTo(sx + s * leg * 1.35, sy + up * leg + leg * 0.4);
    }
    g.stroke();
    glow(g, sx, sy, leg * 0.8, SHADE, 0.6);
  },

  
  dealer({ t, W, H, M, kick }, g) {
    const b = breath(t), x = W * 0.86, y = H * (0.86 - 0.05 * kick);
    wash(g, W, H, 0.1);
    glow(g, x, y, M * (0.85 + 0.03 * b + 0.3 * kick), '255,222,128', 0.72 + 0.05 * b);
    for (let k = 0; k < 18; k++) {
      const u = (k / 18 + t * 0.045) % 1;
      glow(g, x + sin(u * 7 - t * 0.5) * M * 0.16 * u, y - u * H * 0.8, M * (0.018 + 0.07 * u), '96,84,72', 0.2 * (1 - u) * min(1, u * 8));
    }
    const pass = (t % 17) / 5;
    if (pass < 1) {
      const hx = W * (-0.2 + pass * 0.5), hy = H * 0.66;
      for (let k = 0; k < 4; k++) leaf(g, hx, hy, -0.5 + k * 0.17 + sin(t * 3 + k) * 0.05, M * 0.24, M * 0.022, 0.12 * sin(pass * Math.PI));
      glow(g, hx - M * 0.06, hy + M * 0.03, M * 0.16, SHADE, 0.2 * sin(pass * Math.PI), 0.6);
    }
    for (let k = 0; k < 12 && kick > 0.02; k++) glow(g, x - M * (0.1 + 0.8 * hash(k)) * (1.2 - kick), y - M * 0.9 * hash(k + 3) * (1.2 - kick), M * 0.02, '222,160,20', kick);
  },

  
  travel({ t, W, H, M, kick }, g) {
    const dim = 0.72 + 0.28 * sin(t * 0.19);
    wash(g, W, H, 0.06);
    g.lineWidth = M * 0.014;
    for (let k = 0; k < 11; k++) {
      const y0 = H * (k + 0.5) / 11;
      g.strokeStyle = `rgba(255,252,232,${0.55 * dim * (0.6 + 0.4 * sin(t * 0.8 + k * 1.9))})`;
      g.beginPath();
      for (let i = 0; i <= 56; i++) {
        const u = i / 4, x = W * u / 14, y = y0 + sin(u * 0.9 + t * 0.8 + k * 2) * M * 0.035 + sin(u * 1.7 - t * 0.55 + k) * M * 0.025;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke();
    }
    glow(g, ((t * 0.016) % 1.8 - 0.4) * W, H * 0.4, M * 0.7, SHADE, 0.12, 0.5);
    for (let k = 0; k < 2; k++) {
      const a = t * (0.32 - k * 0.1) + k * 2.4;
      bird(g, W * 0.5 + cos(a) * W * (0.44 - 0.1 * k), H * 0.5 + sin(a) * H * 0.4, M * (0.075 - 0.03 * k), sin(t * 2.4 + k) * 0.7, 0.24);
    }
    if (kick > 0.02) {
      g.strokeStyle = `rgba(86,132,150,${0.5 * kick})`;
      g.lineWidth = M * 0.02;
      for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(W / 2, H / 2, M * (0.1 + (1 - kick) * (0.9 + k * 0.4)), 0, TAU); g.stroke(); }
    }
  },

  
  lobby({ t, W, H, M, kick, guests }, g) {
    const b = breath(t), lean = sin(t * 0.5) * 0.04;
    wash(g, W, H, 0.12);
    
    glow(g, -M * 0.05, H * (0.8 + lean), max(M * 1.15, W * 0.95) * (1 + 0.035 * b), '255,178,92', 0.72 + 0.05 * b);
    glow(g, W * (0.72 + lean), H * 0.2, max(M * 0.5, W * 0.34), '255,206,140', 0.22 + 0.1 * sin(t * 0.7), 0.6);
    for (let k = 0; k < 4; k++) {
      const hx = W * (0.3 + 0.2 * k), nod = max(0, sin(t * 0.4 + k * 1.8)) * M * 0.016, hy = H * 0.93 - (k % 2) * M * 0.04;
      glow(g, hx, hy + nod, M * 0.085, SHADE, 0.34);
      glow(g, hx, hy + M * 0.15, M * 0.18, SHADE, 0.34, 0.7);
    }
    const n = min(MOST_MOTES, 14 + guests * 2 + Math.round(kick * 12));
    for (let k = 0; k < n; k++) {
      const u = (hash(k) + t * (0.05 + 0.05 * hash(k + 7))) % 1;
      glow(g, M * (0.04 + 0.42 * hash(k + 3) * (0.4 + u)) + sin(t + k * 2) * M * 0.03, H * 0.92 - u * H * 0.75, M * 0.011, '226,84,20', (0.9 + 0.1 * kick) * sin(u * Math.PI));
    }
  },
};





export const CUES = Object.freeze({
  title: [['leaves', 23, 12], ['sash', 61, 40]],
  bench: [['moth', 26, 0]],
  china: [['bamboo', 29, 13], ['frog', 43, 22]],
  egypt: [['rigging', 37, 17], ['dune', 53, 31]],
  australia: [['windpump', 33, 15], ['tinroof', 49, 27]],
  antarctica: [['floe', 41, 19], ['hutbeam', 57, 34]],
  cabinet: [['clock', 13, 9]],
  dealer: [['purse', 31, 11], ['chair', 47, 25]],
  travel: [['harbour', 11, 9]],
  lobby: [['embers', 9, 9], ['ember_log', 37, 20]],
});

export const HUSH = 0.25;


export function cuesBetween(place, from, to) {
  return (CUES[place] ?? []).filter(([, every, at]) => Math.floor((to - at) / every) > Math.floor((from - at) / every)).map(([name]) => name);
}

export const LIFE_PLACES = Object.freeze(Object.keys(PLACES));


export function drawLife(place, s, g) {
  g.clearRect(0, 0, s.W, s.H);
  PLACES[place]?.({ kick: 0, guests: 0, ...s, M: min(s.W, s.H) }, g);
}

export function createLife(canvas, { still = () => false, cue = () => {} } = {}) {
  const g = canvas.getContext('2d');
  let place = 'title', t = STILL_T, last = 0, kick = 0, guests = 0, drawnStill = '';
  const size = () => {
    const W = max(1, Math.ceil(innerWidth / SHRINK)), H = max(1, Math.ceil(innerHeight / SHRINK));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; drawnStill = ''; }
  };
  return {
    get place() { return place; },
    set(next) { if (next !== place) { place = next; kick = 0; } },
    
    stir(strength = 1) { if (!still()) kick = max(kick, min(1, strength)); },
    seats(n) { if (n > guests) this.stir(1); guests = n; },
    frame(now) {
      size();
      const due = now - last >= FRAME_MS - 2;
      if (due) {
        const from = t, dt = min(0.1, (now - last) / 1000);
        last = now;
        t += dt;
        kick *= Math.exp(-dt * 1.6);
        
        if (kick < HUSH) for (const name of cuesBetween(place, from, t)) cue(name);
      }
      if (still()) {
        const key = `${place}|${guests}`;
        if (key !== drawnStill) { drawnStill = key; drawLife(place, { t: STILL_T, W: canvas.width, H: canvas.height, guests }, g); }
        return;
      }
      drawnStill = '';
      if (!due) return;
      drawLife(place, { t, W: canvas.width, H: canvas.height, kick, guests }, g);
    },
  };
}
