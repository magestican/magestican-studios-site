




export const BREATH_MS = 11000;
export const breath = (ms) => {
  const t = (ms % BREATH_MS) / 1000;
  const k = t < 2 ? t / 2 : Math.max(0, 1 - (t - 2) / 5);
  return k * k * (3 - 2 * k);
};


export const WIPE = 0.35;
export const createWipe = () => {
  let last = null;
  let far = 0;
  return {
    
    move(x, y) {
      const before = far;
      if (last) far += Math.hypot(x - last[0], y - last[1]);
      last = [x, y];
      return before < WIPE && far >= WIPE;
    },
    up() { last = null; far = 0; },
  };
};

export const MOTES = 16;

export const mote = (i, ms) => {
  const way = 9000 + (i % 5) * 1700;
  const t = ((ms + i * 2311) % way) / way;
  return {
    x: ((i * 0.618034) % 1) + 0.05 * Math.sin(t * 2 * Math.PI + i),
    y: 0.85 - t * 0.7 * (0.5 + (i % 3) / 4),
    a: Math.sin(t * Math.PI) * (0.25 + (i % 4) * 0.08),
    r: 0.8 + (i % 3) * 0.45,
  };
};

export function createAir(canvas, { still = false, onWipe = () => {} } = {}) {
  const ctx = canvas.getContext('2d');
  const clear = document.createElement('canvas').getContext('2d'); 
  const wipe = createWipe();
  let puffs = [];
  let bead = null; 
  let from = null;
  let bare = false; 
  let wiped = -1e9;
  let misted = 0;
  let then = 0;

  const line = (a, b, wide) => {
    const { width: w, height: h } = clear.canvas;
    clear.lineWidth = w * wide;
    clear.lineCap = 'round';
    clear.shadowColor = '#000'; 
    clear.shadowBlur = w * wide * 0.45;
    clear.beginPath();
    clear.moveTo(a[0] * w, a[1] * h);
    clear.lineTo(b[0] * w, b[1] * h + 0.01);
    clear.stroke();
  };
  const finger = {
    move(e) {
      const b = canvas.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width;
      const y = (e.clientY - b.top) / b.height;
      if (still || !(x >= 0 && x <= 1 && y >= 0 && y <= 1)) { finger.up(); return; }
      if (from) line(from, [x, y], 0.09);
      from = [x, y];
      if (wipe.move(x, y * b.height / b.width)) { wiped = performance.now(); onWipe(); }
    },
    up() {
      if (from && wiped > performance.now() - 1500) bead = { x: from[0], y: from[1], v: 0.05 };
      from = null;
      wipe.up();
    },
  };

  
  const mist = () => {
    clear.globalCompositeOperation = 'destination-out';
    clear.fillStyle = 'rgba(0,0,0,.1)';
    clear.fillRect(0, 0, clear.canvas.width, clear.canvas.height);
    clear.globalCompositeOperation = 'source-over';
  };
  const glass = (ms, dt) => {
    const { width: w, height: h } = canvas;
    
    const k = Math.max(breath(ms), 0.9 * Math.min(1, Math.max(0, 1 - (ms - wiped - 2500) / 2500)));
    if (k < 0.01) { if (!bare) ctx.clearRect(0, 0, w, h); bare = true; bead = null; return; }
    bare = false;
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w * 0.52, h * 0.98, 0, w * 0.52, h * 0.98, w * 0.54);
    g.addColorStop(0, `rgba(214,224,240,${0.46 * k})`);
    g.addColorStop(0.55, `rgba(206,216,236,${0.3 * k})`);
    g.addColorStop(1, 'rgba(206,216,236,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(clear.canvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    if (!bead) return;
    const y = bead.y + bead.v * dt / 1000;
    line([bead.x, bead.y], [bead.x, y], 0.012);
    ctx.fillStyle = `rgba(240,246,255,${0.8 * k})`;
    ctx.beginPath();
    ctx.ellipse(bead.x * w, y * h, w * 0.008, w * 0.013, 0, 0, 2 * Math.PI);
    ctx.fill();
    bead = y > 1 ? null : { x: bead.x, y, v: bead.v + dt * 1e-4 };
  };
  const dust = (ms, dt) => {
    const { width: w, height: h } = canvas;
    bare = false;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffe2ac';
    const grain = (x, y, r, a) => {
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(x * w, y * h, r * w / 390, 0, 2 * Math.PI);
      ctx.fill();
    };
    for (let i = 0; i < MOTES; i += 1) { const m = mote(i, ms); grain(m.x, m.y, m.r, m.a); }
    puffs = puffs.filter((p) => ms < p.end);
    for (const p of puffs) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy *= 0.985;
      grain(p.x, p.y, p.r, Math.min(1, (p.end - ms) / 900) * 0.55);
    }
    ctx.globalAlpha = 1;
  };

  return {
    finger,
    
    puff(x) {
      if (still) return;
      const ms = performance.now();
      for (let i = 0; i < 9; i += 1) {
        puffs.push({ x: x + (Math.random() - 0.5) * 0.12, y: 1, vx: (Math.random() - 0.5) * 5e-5, vy: -(4 + Math.random() * 14) * 1e-5, r: 0.8 + Math.random(), end: ms + 900 + Math.random() * 900 });
      }
    },
    draw(ms, inside) {
      if (still) return;
      const w = Math.round(Math.min(780, canvas.clientWidth));
      const h = Math.round(w * canvas.clientHeight / (canvas.clientWidth || 1));
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) for (const c of [canvas, clear.canvas]) { c.width = w; c.height = h; }
      const dt = Math.min(50, ms - then);
      then = ms;
      if (inside) { dust(ms, dt); return; }
      if (!from && ms > wiped + 2500 && ms > misted + 120) { mist(); misted = ms; }
      glass(ms, dt);
    },
  };
}
